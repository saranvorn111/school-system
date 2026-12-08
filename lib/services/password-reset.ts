import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull, or } from "drizzle-orm";
import type * as z from "zod";
import { db } from "@/db";
import { passwordResets, users } from "@/db/schema";
import { ApiError, badRequest } from "@/lib/api/errors";
import { audit } from "@/lib/audit";
import { hashPassword } from "@/lib/auth/password";
import { revokeUserSessions } from "@/lib/auth/session";
import { appUrl, sendMail } from "@/lib/mail";
import { rateLimit } from "@/lib/rate-limit";
import { getClientInfo } from "@/lib/request";
import type { forgotPasswordSchema, resetPasswordSchema } from "@/lib/validation/auth";

const RESET_MINUTES = 30;
const INVALID_LINK = "This reset link is invalid or has expired. Please request a new one.";

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/**
 * Step 1: someone asks for a reset link.
 *
 * The answer is always the same, whether or not the account exists, so this
 * can't be used to find out who has an account. The email is sent in the
 * background for the same reason: waiting for it would make real accounts
 * respond more slowly than unknown ones.
 */
export async function requestPasswordReset({ identifier }: z.infer<typeof forgotPasswordSchema>) {
  const { ip } = await getClientInfo();
  const byIp = rateLimit(`reset-ip:${ip}`, 5, 15 * 60_000);
  const byAccount = rateLimit(`reset-id:${identifier.toLowerCase()}`, 3, 15 * 60_000);
  if (!byIp.ok || !byAccount.ok) {
    const wait = Math.max(byIp.retryAfterMs, byAccount.retryAfterMs);
    throw new ApiError(429, `Too many requests. Try again in ${Math.ceil(wait / 60_000)} minute(s).`);
  }

  const [user] = await db
    .select({ id: users.id, email: users.email, fullName: users.fullName, status: users.status })
    .from(users)
    .where(or(eq(users.email, identifier.toLowerCase()), eq(users.username, identifier)));

  if (user?.status === "active") {
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + RESET_MINUTES * 60_000);
    // Only the newest link works: older unused ones are cancelled.
    await db
      .update(passwordResets)
      .set({ usedAt: new Date() })
      .where(and(eq(passwordResets.userId, user.id), isNull(passwordResets.usedAt)));
    await db.insert(passwordResets).values({ id: hashToken(token), userId: user.id, ip, expiresAt });
    await audit({ actorUserId: null, action: "user.password_reset_requested", entityType: "user", entityId: user.id });

    const link = `${appUrl()}/reset-password?token=${token}`;
    void sendMail({
      to: user.email,
      subject: "Reset your password",
      text:
        `Hello ${user.fullName},\n\n` +
        `Someone asked to reset the password for your School Portal account. ` +
        `Open this link within ${RESET_MINUTES} minutes to choose a new password:\n\n${link}\n\n` +
        `If you didn't ask for this, you can ignore this email. Your password stays the same.`,
    }).catch((error) => console.error("[mail] password reset email failed:", error));
  }

  return { message: "If that account exists, we've sent a reset link to its email address." };
}

/**
 * Step 2: the link is opened and a new password chosen. The link works once,
 * for 30 minutes. Afterwards every session of the account is signed out, so
 * anyone who was using the old password loses access.
 */
export async function resetPassword({ token, newPassword }: z.infer<typeof resetPasswordSchema>) {
  const id = hashToken(token);
  const now = new Date();
  const [reset] = await db
    .select({ userId: passwordResets.userId, status: users.status })
    .from(passwordResets)
    .innerJoin(users, eq(users.id, passwordResets.userId))
    .where(and(eq(passwordResets.id, id), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, now)));
  if (!reset || reset.status !== "active") throw badRequest(INVALID_LINK);

  const passwordHash = await hashPassword(newPassword);
  await db.transaction(async (tx) => {
    // The WHERE on usedAt makes the link single-use even if it is submitted twice at once.
    const [result] = await tx
      .update(passwordResets)
      .set({ usedAt: now })
      .where(and(eq(passwordResets.id, id), isNull(passwordResets.usedAt)));
    if (result.affectedRows === 0) throw badRequest(INVALID_LINK);

    await tx
      .update(users)
      .set({ passwordHash, mustChangePassword: false, failedLoginCount: 0, lockedUntil: null })
      .where(eq(users.id, reset.userId));
    await audit({ actorUserId: reset.userId, action: "user.password_reset", entityType: "user", entityId: reset.userId }, tx);
  });
  await revokeUserSessions(reset.userId);

  return { message: "Your password has been changed. You can now sign in." };
}
