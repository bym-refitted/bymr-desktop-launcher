import { z } from "zod";

/** A custom server's address: http or https, with an optional port and path */
export const ServerUrl = z.url({ protocol: /^https?$/, error: "Enter the full address, like http://203.0.113.5:3001" });

/**
 * The player saved in localStorage when "Remember me" is ticked, with the server their session belongs to.
 * Fields that are missing or broken fall back to empty, so an older save still loads; only a missing token
 * or user id discards it
 */
export const SavedUser = z.object({
  token: z.string().min(1),
  userId: z.number(),
  username: z.string().catch(""),
  language: z.string().catch(""),
  avatar: z.string().catch(""),
  server: z.string().catch(""),
});
export type SavedUser = z.infer<typeof SavedUser>;

/** The languages the game can be played in, e.g. "English" */
export const Languages = z.array(z.string());
