import { apiRequest } from "#lib/api/request.js";
import { EventSchedule } from "#lib/schemas/events.js";

/**
 * Fetches the event schedule: what is running, announced and coming up, as the game sees it.
 *
 * @returns {Promise<EventSchedule>} The events that haven't ended, the server's clock and the Krallen round's end.
 * @throws {ApiError | Error} When the request fails or the response isn't a schedule.
 */
export const getEventSchedule = async () => EventSchedule.parse(await apiRequest("GET", "/events/schedule"));
