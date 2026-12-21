import { z } from "zod";

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .email("Invalid email address");

const passwordField = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/\d/, "Password must contain at least one number")
  .regex(
    /[!@#$%^&*(),.?":{}|<>]/,
    "Password must contain at least one special character",
  );

export const AuthValidation = {
  signupSchema: z.object({
    body: z.object({
      name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
      username: z
        .string()
        .trim()
        .toLowerCase()
        .min(3, "Username must be at least 3 characters")
        .max(30),
      email: emailField,
      phone: z
        .string()
        .trim()
        .min(10, "Phone number must be at least 10 characters")
        .max(20),
      password: passwordField,
    }),
  }),

  loginSchema: z.object({
    body: z.object({
      email: emailField,
      password: z.string().min(1, "Password is required"),
    }),
  }),

  verifyEmailSchema: z.object({
    query: z.object({
      email: emailField,
      code: z.string().trim().min(6, "Verification code is required").max(12),
    }),
  }),

  resendVerificationSchema: z.object({
    body: z.object({
      email: emailField,
    }),
  }),

  forgotPasswordSchema: z.object({
    body: z.object({
      email: emailField,
    }),
  }),

  resetPasswordSchema: z.object({
    body: z.object({
      email: emailField,
      token: z.string().trim().min(1, "Password reset token is required"),
      newPassword: passwordField,
    }),
  }),

  changeRoleSchema: z.object({
    body: z.object({
      email: emailField,
      newRole: z.enum(["customer", "seller", "moderator", "admin"]),
    }),
  }),
};
