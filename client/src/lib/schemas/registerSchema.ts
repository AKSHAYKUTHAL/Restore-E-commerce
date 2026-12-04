import { z } from "zod";

const passwordValidation =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z\d]).{6,10}$/;

export const registerSchema = z.object({
  email: z.email(),
  password: z.string().regex(passwordValidation, {
    message:
      "Password must contain 6-10 chars with 1 lowercase, 1 uppercase, 1 digit and 1 special character",
  }),
});

export type RegisterSchema = z.infer<typeof registerSchema>;

// import { z } from "zod";

// export const registerSchema = z.object({
//   email: z.email(),
//   password: z
//     .string()
//     .min(6, { message: "Password must be at least 6 characters" })
//     .max(10, { message: "Password must be at most 10 characters" })
//     .regex(/[a-z]/, { message: "Must contain a lowercase letter" })
//     .regex(/[A-Z]/, { message: "Must contain an uppercase letter" })
//     .regex(/[0-9]/, { message: "Must contain a digit" })
//     .regex(/[^a-zA-Z0-9]/, { message: "Must contain a special character" }),
// });

// export type RegisterSchema = z.infer<typeof registerSchema>;
