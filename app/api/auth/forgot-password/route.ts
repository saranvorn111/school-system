import { publicRoute, readBody } from "@/lib/api/handler";
import { requestPasswordReset } from "@/lib/services/password-reset";
import { forgotPasswordSchema } from "@/lib/validation/auth";

/** POST /api/auth/forgot-password — { identifier }. Always gives the same answer. */
export const POST = publicRoute(async ({ req }) => requestPasswordReset(await readBody(req, forgotPasswordSchema)));
