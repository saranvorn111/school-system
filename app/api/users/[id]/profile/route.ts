import { idParam, readBody, route } from "@/lib/api/handler";
import { updateUserProfile } from "@/lib/services/users";
import { updateProfileSchema } from "@/lib/validation/users";

/** PATCH /api/users/:id/profile — teacher (department, title, phone) or student (program, status, …) details. */
export const PATCH = route(async ({ req, user, params }) => {
  await updateUserProfile(user, idParam(params), await readBody(req, updateProfileSchema));
});
