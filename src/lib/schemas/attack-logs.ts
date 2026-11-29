import { z } from "zod";

/** One battle the player fought, as attacker or defender. Inferno yards have no location */
export const AttackLog = z.object({
  id: z.number(),
  attacker_userid: z.number(),
  attacker_username: z.string(),
  attacker_pic_square: z.string().nullish(),
  defender_userid: z.number(),
  defender_username: z.string(),
  defender_pic_square: z.string().nullish(),
  type: z.string(),
  x: z.number().nullish(),
  y: z.number().nullish(),
  attacktime: z.coerce.date(),
});
export type AttackLog = z.infer<typeof AttackLog>;

/** The player's 50 most recent battles, newest first */
export const AttackLogs = z.object({ attackLogs: z.array(AttackLog) });
