import { toErrorMessage } from "#lib/api/errors.js";
import {
  FriendRelation,
  FriendshipStatus,
  getFriends,
  removeFriend,
  respondToRequest,
  searchPlayers,
  sendFriendRequest,
  sendGifts,
  GiftTarget,
} from "#lib/api/friends.js";
import { countOf } from "#lib/format.js";
import type { Friend, FriendPlayer, FriendRequest, GiftResult, PlayerResult } from "#lib/schemas/friends.js";
import { logs } from "#lib/state/logs.svelte.js";

const GIFT_COOLDOWN_SECONDS = 24 * 60 * 60;

export const SEARCH_MIN_LENGTH = 2;

/**
 * Whether a friend's daily cooldown has ended.
 *
 * @param {Friend} friend - The friend to check.
 * @returns {boolean} True once their cooldown has ended, or if they've never been sent a sack.
 */
const offCooldown = (friend: Friend) => !friend.gift_ready_at || friend.gift_ready_at * 1000 <= Date.now();

/**
 * Sums up a gift request for the notice above the list, e.g. "Sent 12 sacks. 2 friends had a full sack pile."
 *
 * @param {GiftResult} result - What the server did.
 * @returns {string} One to three sentences.
 */
const describeGifts = ({ sent, skipped }: GiftResult) =>
  [
    sent.length > 0 ? `Sent ${countOf(sent.length, "sack")}.` : "No sacks sent.",
    skipped.full.length > 0 && `${countOf(skipped.full.length, "friend")} had a full sack pile.`,
    skipped.cooldown.length > 0 && `${countOf(skipped.cooldown.length, "friend")} had already been sent one today.`,
  ]
    .filter(Boolean)
    .join(" ");

class Friends {
  friends = $state<Friend[]>([]);
  incoming = $state<FriendRequest[]>([]);
  outgoing = $state<FriendRequest[]>([]);
  loading = $state(false);
  term = $state("");
  results = $state<PlayerResult[]>([]);
  searching = $state(false);
  searched = $state(false);
  busy = $state<number[]>([]);
  error = $state("");
  notice = $state("");
  sending = $state(false);
  selecting = $state(false);
  selected = $state<number[]>([]);
  fullPiles = $state<number[]>([]);

  onlineFirst = $derived(this.friends.toSorted((a, b) => Number(b.online) - Number(a.online)));
  onlineCount = $derived(this.friends.filter((friend) => friend.online).length);
  giftable = $derived(this.friends.filter((friend) => this.canGift(friend)));
  sacksReady = $derived(this.giftable.length);

  /**
   * Whether an action on a player is still waiting on the server.
   *
   * @param {number} userId - The player to check.
   * @returns {boolean} True while their buttons should stay disabled.
   */
  isBusy(userId: number) {
    return this.busy.includes(userId);
  }

  /**
   * Whether a friend's sack pile was full the last time a sack was sent their way.
   * Only known after trying, and forgotten when the page loads again.
   *
   * @param {number} userId - The friend to check.
   * @returns {boolean} True while their pile is known to be full.
   */
  hasFullPile(userId: number) {
    return this.fullPiles.includes(userId);
  }

  /**
   * Whether a friend can be sent a mystery sack right now.
   *
   * @param {Friend} friend - The friend to check.
   * @returns {boolean} True when they're off cooldown and their pile isn't known to be full.
   */
  canGift(friend: Friend) {
    return offCooldown(friend) && !this.hasFullPile(friend.user_id);
  }

  /**
   * Whether a friend is picked to be sent a sack.
   *
   * @param {number} userId - The friend to check.
   * @returns {boolean} True while they're selected.
   */
  isSelected(userId: number) {
    return this.selected.includes(userId);
  }

  /**
   * Turns picking friends on or off, starting each time with nobody picked.
   */
  toggleSelecting() {
    this.selecting = !this.selecting;
    this.selected = [];
  }

  /**
   * Picks or unpicks a friend, if they can be sent a sack.
   *
   * @param {Friend} friend - The friend to pick or unpick.
   */
  toggleSelected(friend: Friend) {
    if (this.isSelected(friend.user_id)) {
      this.selected = this.selected.filter((id) => id !== friend.user_id);
    } else if (this.canGift(friend)) {
      this.selected = [...this.selected, friend.user_id];
    }
  }

  /**
   * Fetches the friends list, showing the loading state while it arrives.
   *
   * @returns {Promise<void>} Resolves once the list is shown or the request failed.
   */
  async load() {
    this.fullPiles = [];
    this.selecting = false;
    this.selected = [];
    this.loading = true;
    await this.#refresh();
    this.loading = false;
  }

  /**
   * Searches players by the current term, dropping the answer if the term changed meanwhile.
   *
   * @returns {Promise<void>} Resolves once the results are shown or the request failed.
   */
  async search() {
    const query = this.term.trim();

    if (query.length < SEARCH_MIN_LENGTH) {
      this.results = [];
      this.searched = false;
      return;
    }

    this.searching = true;

    try {
      const players = await searchPlayers(query);
      if (query === this.term.trim()) this.results = players;
    } catch (failure) {
      this.#fail(failure, "Could not search players");
    } finally {
      if (query === this.term.trim()) {
        this.searching = false;
        this.searched = true;
      }
    }
  }

  /**
   * Sends a friend request, which becomes a friendship straight away if they had already asked.
   *
   * @param {FriendPlayer} player - The player to befriend.
   * @returns {Promise<void>} Resolves once the request is sent or failed.
   */
  async add(player: FriendPlayer) {
    await this.#act([player.user_id], `Could not add ${player.username}`, async () => {
      const status = await sendFriendRequest(player.user_id);
      const accepted = status === FriendshipStatus.accepted;

      this.#setRelation(player.user_id, accepted ? FriendRelation.friends : FriendRelation.pendingOutgoing);
    });
  }

  /**
   * Accepts or declines a request someone sent the player.
   *
   * @param {FriendPlayer & { request_id: number | null }} player - The player who asked, with their request.
   * @param {boolean} accept - True to accept, false to decline.
   * @returns {Promise<void>} Resolves once the answer is sent or failed.
   */
  async respond(player: FriendPlayer & { request_id: number | null }, accept: boolean) {
    const requestId = player.request_id;

    if (!requestId) return;

    await this.#act([player.user_id], `Could not answer ${player.username}`, async () => {
      await respondToRequest(requestId, accept);

      this.#setRelation(player.user_id, accept ? FriendRelation.friends : FriendRelation.none);
    });
  }

  /**
   * Removes a friend, or cancels a request the player sent them.
   *
   * @param {FriendPlayer} player - The other player.
   * @returns {Promise<void>} Resolves once they're removed or the request failed.
   */
  async remove(player: FriendPlayer) {
    await this.#act([player.user_id], `Could not remove ${player.username}`, async () => {
      await removeFriend(player.user_id);

      this.#setRelation(player.user_id, FriendRelation.none);
    });
  }

  /**
   * Sends one friend a mystery sack. Only says anything if it couldn't be sent,
   * since the card already shows the cooldown.
   *
   * @param {Friend} friend - The friend to gift.
   * @returns {Promise<void>} Resolves once the sack is sent or the request failed.
   */
  async gift(friend: Friend) {
    const result = await this.#sendSacks([friend.user_id], `Could not send ${friend.username} a sack`);

    if (result && result.sent.length === 0) this.notice = describeGifts(result);
  }

  /**
   * Sends a mystery sack to every friend who can take one.
   *
   * @returns {Promise<void>} Resolves once the sacks are sent or the request failed.
   */
  async giftAll() {
    const result = await this.#sendSacks(GiftTarget.all, "Could not send sacks");

    if (result) this.notice = describeGifts(result);
  }

  /**
   * Sends a mystery sack to each picked friend, then leaves picking mode.
   *
   * @returns {Promise<void>} Resolves once the sacks are sent or the request failed.
   */
  async giftSelected() {
    const result = await this.#sendSacks(this.selected, "Could not send sacks");

    if (!result) return;

    this.notice = describeGifts(result);
    this.selecting = false;
    this.selected = [];
  }

  /**
   * Sends sacks, then starts the cooldown of everyone sent one and remembers whose
   * pile was full, so the cards settle before the list refreshes.
   *
   * @param {GiftTarget | number[]} recipients - GiftTarget.all, or the friends picked.
   * @param {string} failureMessage - What to log if it fails.
   * @returns {Promise<GiftResult | undefined>} What the server did, or undefined if the request failed.
   */
  async #sendSacks(recipients: GiftTarget | number[], failureMessage: string) {
    const userIds = recipients === GiftTarget.all ? this.giftable.map((friend) => friend.user_id) : recipients;
    let result: GiftResult | undefined;

    this.sending = true;

    await this.#act(userIds, failureMessage, async () => {
      result = await sendGifts(recipients);

      const sent = new Set(result.sent);
      const readyAt = Math.floor(Date.now() / 1000) + GIFT_COOLDOWN_SECONDS;

      this.friends = this.friends.map((entry) => (sent.has(entry.user_id) ? { ...entry, gift_ready_at: readyAt } : entry));
      this.fullPiles = [...new Set([...this.fullPiles, ...result.skipped.full])];
    });

    this.sending = false;

    return result;
  }

  /**
   * Fetches the friends list without the loading state, so it can refresh behind the current list.
   *
   * @returns {Promise<void>} Resolves once the list is updated or the request failed.
   */
  async #refresh() {
    try {
      const list = await getFriends();

      this.friends = list.friends;
      this.incoming = list.incoming;
      this.outgoing = list.outgoing;
    } catch (failure) {
      this.#fail(failure, "Could not load friends");
    }
  }

  /**
   * Runs an action on players, keeping their buttons disabled meanwhile and refreshing the list after.
   *
   * @param {number[]} userIds - The players being acted on.
   * @param {string} failureMessage - What to log if it fails, e.g. "Could not add Gorgo".
   * @param {() => Promise<void>} action - The request and any local update.
   * @returns {Promise<void>} Resolves once the action and the refresh have finished.
   */
  async #act(userIds: number[], failureMessage: string, action: () => Promise<void>) {
    this.busy = [...this.busy, ...userIds];
    this.error = "";
    this.notice = "";

    try {
      await action();
      await this.#refresh();
    } catch (failure) {
      this.#fail(failure, failureMessage);
    } finally {
      this.busy = this.busy.filter((id) => !userIds.includes(id));
    }
  }

  /**
   * Re-labels a search result after acting on them, so its button follows without searching again.
   *
   * @param {number} userId - The player to re-label.
   * @param {FriendRelation} relation - How they now relate to the searcher.
   */
  #setRelation(userId: number, relation: FriendRelation) {
    this.results = this.results.map((player) => (player.user_id === userId ? { ...player, relation, request_id: null } : player));
  }

  /**
   * Shows a failure above the list and logs it.
   *
   * @param {unknown} failure - What was thrown.
   * @param {string} message - What was being done, e.g. "Could not load friends".
   */
  #fail(failure: unknown, message: string) {
    this.error = toErrorMessage(failure);
    logs.error(`${message}: ${this.error}`);
  }
}

export const friends = new Friends();
