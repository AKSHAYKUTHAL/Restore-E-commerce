import { z } from "zod";

/** The same rules as in the API. */
export const passwordRules = [
  { label: "At least 6 characters", test: (x: string) => x.length >= 6 },
  { label: "A lowercase letter", test: (x: string) => /[a-z]/.test(x) },
  { label: "An uppercase letter", test: (x: string) => /[A-Z]/.test(x) },
  { label: "A number", test: (x: string) => /\d/.test(x) },
  {
    label: "A symbol, such as ! or ?",
    test: (x: string) => /[^a-zA-Z\d]/.test(x),
  },
];

const email = z.email("Type your email address");
const newPassword = z
  .string()
  .max(100, "The password can be at most 100 characters")
  .refine(
    (text) => passwordRules.every((rule) => rule.test(text)),
    "The password doesn't follow all the rules yet",
  );

export const nameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Type your name")
    .max(100, "Your name can be at most 100 characters"),
});

export const loginSchema = z.object({
  email,
  // Older passwords may follow other rules
  password: z.string().min(1, "Type your password"),
  rememberMe: z.boolean(),
});

export const registerSchema = nameSchema.extend({
  email,
  password: newPassword,
  rememberMe: z.boolean(),
});

export const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Type your current password"),
  newPassword,
});

// For accounts made with Google, which have no password yet
export const firstPasswordSchema = z.object({
  currentPassword: z.string(),
  newPassword,
});

export const forgotSchema = z.object({ email });

export const resetSchema = z.object({ newPassword });

export type ForgotSchema = z.infer<typeof forgotSchema>;
export type ResetSchema = z.infer<typeof resetSchema>;
export type NameSchema = z.infer<typeof nameSchema>;
export type LoginSchema = z.infer<typeof loginSchema>;
export type RegisterSchema = z.infer<typeof registerSchema>;
export type PasswordSchema = z.infer<typeof passwordSchema>;
