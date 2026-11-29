import { z } from "zod";

/** A Map Room world, named after whoever holds hex 0x0 */
export const World = z.object({
  uuid: z.string(),
  name: z.string(),
  playerCount: z.number(),
  map_version: z.number(),
});
export type World = z.infer<typeof World>;

/** Every world, across all Map Rooms */
export const Worlds = z.object({ worlds: z.array(World) });

/**
 * One player's ranking on a world. Counts arrive as strings, since Postgres returns COUNT as a bigint.
 * Strongholds are only counted on Map Room 3
 */
export const LeaderboardEntry = z.object({
  username: z.string(),
  discord_tag: z.string().nullish(),
  pic_square: z.string().nullish(),
  outpost_count: z.coerce.number(),
  stronghold_count: z.coerce.number().optional(),
});
export type LeaderboardEntry = z.infer<typeof LeaderboardEntry>;

/** A world's rankings, best first */
export const Leaderboard = z.object({ leaderboard: z.array(LeaderboardEntry) });
