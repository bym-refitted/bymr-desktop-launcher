import { apiRequest } from "#lib/api/request.js";
import { FriendList, FriendRequestResult, GiftResult, PlayerSearch } from "#lib/schemas/friends.js";

export type FriendRelation = (typeof FriendRelation)[keyof typeof FriendRelation];

export type GiftTarget = (typeof GiftTarget)[keyof typeof GiftTarget];

export type FriendshipStatus = (typeof FriendshipStatus)[keyof typeof FriendshipStatus];

export const FriendRelation = {
  none: "none",
  pendingIncoming: "pending_incoming",
  pendingOutgoing: "pending_outgoing",
  friends: "friends",
} as const;

export const FriendshipStatus = {
  pending: "pending",
  accepted: "accepted",
} as const;

export const GiftTarget = {
  all: "all",
} as const;

/**
 * Fetches the player's friends and the requests waiting on either side.
 *
 * @returns {Promise<FriendList>} Friends with their gift cooldowns, incoming requests and outgoing requests.
 * @throws {ApiError | Error} When the request fails or the response isn't a friend list.
 */
export const getFriends = async () => FriendList.parse(await apiRequest("GET", "/friends"));

/**
 * Searches players by name.
 *
 * @param {string} search - At least 2 characters of a username.
 * @returns {Promise<PlayerResult[]>} Matching players, with how each relates to the searcher.
 * @throws {ApiError | Error} When the request fails or the response isn't a list of players.
 */
export const searchPlayers = async (search: string) =>
  PlayerSearch.parse(await apiRequest("GET", `/friends/search?${new URLSearchParams({ search })}`)).players;

/**
 * Sends a friend request, or accepts theirs if they had already asked.
 *
 * @param {number} userid - The player to befriend.
 * @returns {Promise<string>} The friendship's status afterwards, pending or accepted.
 * @throws {ApiError | Error} When the request fails.
 */
export const sendFriendRequest = async (userid: number) =>
  FriendRequestResult.parse(await apiRequest("POST", "/friends/request", { body: { userid } })).status;

/**
 * Accepts or declines an incoming friend request.
 *
 * @param {number} requestId - The request to answer.
 * @param {boolean} accept - True to accept, false to decline.
 * @returns {Promise<unknown>} The server's acknowledgement, which callers can ignore.
 * @throws {ApiError | Error} When the request fails.
 */
export const respondToRequest = (requestId: number, accept: boolean) =>
  apiRequest("POST", "/friends/respond", { body: { request_id: requestId, accept } });

/**
 * Removes a friend, or cancels a request the player sent them.
 *
 * @param {number} userid - The other player.
 * @returns {Promise<unknown>} The server's acknowledgement, which callers can ignore.
 * @throws {ApiError | Error} When the request fails.
 */
export const removeFriend = (userid: number) => apiRequest("POST", "/friends/remove", { body: { userid } });

/**
 * Sends mystery sacks to every friend or to the ones picked. Each waits on their
 * base until they next load it.
 *
 * @param {GiftTarget | number[]} recipients - GiftTarget.all for every friend, or the ids of the friends picked.
 * @returns {Promise<GiftResult>} Who was sent a sack, and who was skipped because they're not a friend,
 * were already sent one today, or have a full sack pile.
 * @throws {ApiError | Error} When the request fails or the response isn't a gift result.
 */
export const sendGifts = async (recipients: GiftTarget | number[]) =>
  GiftResult.parse(await apiRequest("POST", "/gifts/send", { body: { recipients } }));
