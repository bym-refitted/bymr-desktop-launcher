import { z } from "zod";

/** A player as the friends page shows them: who they are, their base level and whether they're online */
export const FriendPlayer = z.object({
  user_id: z.number(),
  username: z.string(),
  pic_square: z.string().nullish(),
  level: z.number(),
  online: z.boolean(),
});
export type FriendPlayer = z.infer<typeof FriendPlayer>;

/**
 * An accepted friend, with when a mystery sack can next be sent to them, in epoch seconds, and
 * whether their pile of uncollected sacks is full. Older servers leave the pile out, so it defaults to not full
 */
export const Friend = FriendPlayer.extend({
  since: z.coerce.date().nullable(),
  gift_ready_at: z.number().nullable(),
  gift_pile_full: z.boolean().default(false),
});
export type Friend = z.infer<typeof Friend>;

/** A friend request waiting on one side or the other */
export const FriendRequest = FriendPlayer.extend({
  request_id: z.number(),
  sent_at: z.coerce.date(),
});
export type FriendRequest = z.infer<typeof FriendRequest>;

/** A player found by name, with how they relate to the searcher */
export const PlayerResult = FriendPlayer.extend({
  relation: z.string(),
  request_id: z.number().nullable(),
});
export type PlayerResult = z.infer<typeof PlayerResult>;

/** The player's friends, the requests waiting on them and the requests they've sent */
export const FriendList = z.object({
  friends: z.array(Friend),
  incoming: z.array(FriendRequest),
  outgoing: z.array(FriendRequest),
});

/** Players matching a name search */
export const PlayerSearch = z.object({ players: z.array(PlayerResult) });

/** The answer to a friend request: pending, or accepted if they had already asked */
export const FriendRequestResult = z.object({ status: z.string() });

/** What a gift request did: who was sent a sack, and who was skipped and why */
export const GiftResult = z.object({
  sent: z.array(z.number()),
  skipped: z.object({
    not_friends: z.array(z.number()),
    cooldown: z.array(z.number()),
    full: z.array(z.number()),
  }),
});
export type GiftResult = z.infer<typeof GiftResult>;
