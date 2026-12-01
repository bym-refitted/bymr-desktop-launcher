import { z } from "zod";

/**
 * One run of an event. Times are Unix seconds: it is announced in-game at `countdown`,
 * runs from `start` and is over at `end`. A disabled event is on the calendar but not running yet
 */
export const ScheduledEvent = z.object({
  event: z.string(),
  countdown: z.number(),
  start: z.number(),
  end: z.number(),
  enabled: z.boolean(),
  weekly: z.boolean(),
});

export type ScheduledEvent = z.infer<typeof ScheduledEvent>;

/** Every event that hasn't ended yet, in start order, with the server's clock and the end of the Hunt for Krallen round */
export const EventSchedule = z.object({
  now: z.number(),
  events: z.array(ScheduledEvent),
  krallenRoundEnd: z.number(),
});

export type EventSchedule = z.infer<typeof EventSchedule>;
