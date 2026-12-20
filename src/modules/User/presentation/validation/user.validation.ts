import { z } from "zod";

export const UserValidation = {
  userIdParamSchema: z.object({
    params: z.object({
      id: z.string().uuid("Invalid user ID format"),
    }),
  }),

  updateMeSchema: z.object({
    body: z
      .object({
        name: z.string().trim().min(2).max(100).optional(),
        phone: z.string().trim().min(10).max(20).optional(),
      })
      .refine((data) => data.name !== undefined || data.phone !== undefined, {
        message: "At least one field (name or phone) is required",
      }),
  }),

  updateProfileSchema: z.object({
    body: z.object({
      firstName: z.string().trim().min(1).max(50).optional(),
      lastName: z.string().trim().min(1).max(50).optional(),
      bio: z.string().trim().max(500).optional(),
      avatarUrl: z.string().url("Invalid avatar URL").optional(),
    }),
  }),
};
