import { z } from "zod";

/** A new player's username: 2 to 12 letters, numbers or underscores. Messages match the server's */
export const Username = z
  .string()
  .trim()
  .min(2, "Usernames must be between 2 and 12 characters")
  .max(12, "Usernames must be between 2 and 12 characters")
  .regex(/^[a-zA-Z0-9_]+$/, "Usernames can only contain letters, numbers and underscores");

/** An email address, trimmed and lowercased the way the server stores it */
export const Email = z.email("Invalid email address").trim().toLowerCase();

/** A password of at least 8 characters, with at least one special character. Messages match the server's */
export const Password = z
  .string()
  .trim()
  .min(8, "Password must be at least 8 characters long")
  .regex(/[^a-zA-Z0-9]/, "Password must contain at least one special character");

/** The sign-in form */
export const Credentials = z.object({ email: Email, password: Password });
export type Credentials = z.infer<typeof Credentials>;

/** The create-account form. The password has to be typed twice; only the first copy is sent */
export const Registration = z
  .object({ username: Username, email: Email, password: Password, confirmPassword: z.string() })
  .refine((details) => details.password === details.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
export type Registration = z.infer<typeof Registration>;

/** The forgot-password form */
export const ResetRequest = z.object({ email: Email });

/** The answer to signing in, with an email and password or a saved token. The token is fresh either way */
export const LoginResponse = z.object({
  token: z.string(),
  userId: z.number(),
  username: z.string(),
  pic_square: z.string().nullish(),
});
export type LoginResponse = z.infer<typeof LoginResponse>;
