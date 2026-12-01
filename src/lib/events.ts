import bandito from "#lib/assets/art/bandito.png";
import blitzkrieg from "#lib/assets/art/blitzkrieg.png";
import brain from "#lib/assets/art/brain.png";
import brukkarg from "#lib/assets/art/brukkarg.png";
import carnage from "#lib/assets/art/carnage.png";
import korath from "#lib/assets/art/korath.png";
import rezghul from "#lib/assets/art/rezghul.png";
import type { ScheduledEvent } from "#lib/schemas/events.js";

export interface EventInfo {
  name: string;
  blurb: string;
  art: string;
  audience?: string;
}

export type KnownEvent = ScheduledEvent & EventInfo;

const EVENT_INFO: Record<string, EventInfo> = {
  wmi1: {
    name: "Wild Monster Invasion I",
    blurb: "Waves of wild monsters march on every yard. Hold out as long as you can for the rewards.",
    art: bandito,
  },
  wmi2: {
    name: "Wild Monster Invasion II",
    blurb: "The invasion is back, with tougher waves and bigger rewards for the yards that last.",
    art: brain,
  },
  brukkargWar: {
    name: "Brukkarg War",
    blurb: "Fight through the Brukkarg's bases, scoring points for every one you take down.",
    art: brukkarg,
  },
  monsterMadness: {
    name: "Monster Madness",
    blurb: "Rack up points by raiding to earn the Korath champion.",
    art: korath,
  },
  hellRaisers: {
    name: "Hell Raisers",
    blurb: "An Inferno event for the yards out on Map Room 3.",
    art: rezghul,
    audience: "Map Room 3",
  },
  monsterBlitzkrieg: {
    name: "Monster Blitzkrieg",
    blurb: "A weekly attack challenge for growing yards.",
    art: blitzkrieg,
    audience: "Town Hall 3–4",
  },
  creatureCarnage: {
    name: "Creature Carnage",
    blurb: "A weekly challenge for the youngest yards.",
    art: carnage,
    audience: "Town Hall 2–4",
  },
  kingOfTheHill: {
    name: "King of the Hill",
    blurb: "Hold your ground against everyone who comes for the top.",
    art: korath,
  },
};

/**
 * Pairs each scheduled event with how it's shown, dropping any the launcher doesn't know yet.
 *
 * @param {ScheduledEvent[]} events - The events from the server.
 * @returns {KnownEvent[]} The events the page can show, in the order given.
 */
export const describeEvents = (events: ScheduledEvent[]) =>
  events.flatMap((scheduled) => {
    const info = EVENT_INFO[scheduled.event];

    return info ? [{ ...scheduled, ...info }] : [];
  });

/**
 * Whether an event has started and hasn't ended.
 *
 * @param {ScheduledEvent} event - The event to check.
 * @param {number} now - The current time, in Unix seconds.
 * @returns {boolean} True while it's running.
 */
export const isLive = (event: ScheduledEvent, now: number) => event.start <= now && now < event.end;

/**
 * Whether an event is counting down in-game or running.
 *
 * @param {ScheduledEvent} event - The event to check.
 * @param {number} now - The current time, in Unix seconds.
 * @returns {boolean} True from its announcement until it ends.
 */
export const isOnNow = (event: ScheduledEvent, now: number) => event.countdown <= now && now < event.end;

/**
 * How many days an event runs for.
 *
 * @param {ScheduledEvent} event - The event.
 * @returns {number} Its length in whole days.
 */
export const runDays = (event: ScheduledEvent) => Math.round((event.end - event.start) / 86_400);
