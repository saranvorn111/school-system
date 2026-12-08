import { publicRoute, readBody } from "@/lib/api/handler";
import { resetPassword } from "@/lib/services/password-reset";
import { resetPasswordSchema } from "@/lib/validation/auth";

/** POST /api/auth/reset-password — { token, newPassword, confirmPassword } from the emailed link. */
export const POST = publicRoute(async ({ req }) => resetPassword(await readBody(req, resetPasswordSchema)));
