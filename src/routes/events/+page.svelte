<script lang="ts">
  import { onMount } from "svelte";
  import { fade } from "svelte/transition";
  import CalendarDays from "@lucide/svelte/icons/calendar-days";
  import Clock from "@lucide/svelte/icons/clock";
  import { toErrorMessage } from "#lib/api/errors.js";
  import { getEventSchedule } from "#lib/api/events.js";
  import brukkarg from "#lib/assets/art/brukkarg.png";
  import EventTimeline from "#lib/components/events/EventTimeline.svelte";
  import LiveEventCard from "#lib/components/events/LiveEventCard.svelte";
  import WeeklyEvents from "#lib/components/events/WeeklyEvents.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import { describeEvents, isLive, isOnNow } from "#lib/events.js";
  import { timeLeft } from "#lib/format.js";
  import type { EventSchedule } from "#lib/schemas/events.js";
  import { logs } from "#lib/state/logs.svelte.js";

  const TICK_MS = 30_000;

  const UPCOMING_LIMIT = 4;

  let schedule = $state<EventSchedule>();
  let clockOffset = $state(0);
  let localNow = $state(Date.now());
  let loading = $state(true);
  let error = $state("");

  const now = $derived(Math.floor((localNow + clockOffset) / 1000));
  const events = $derived(describeEvents(schedule?.events ?? []));

  const onNow = $derived(events.filter((event) => event.enabled && isOnNow(event, now)));
  const upcoming = $derived(events.filter((event) => event.enabled && !event.weekly && event.countdown > now).slice(0, UPCOMING_LIMIT));
  
  const weekly = $derived(events.filter((event) => event.weekly));
  const disabled = $derived(events.filter((event) => !event.enabled && !event.weekly));

  const comingSoon = $derived([...new Map(disabled.map((event) => [event.event, event])).values()]);
  const liveCount = $derived(onNow.filter((event) => isLive(event, now)).length);
  const nextEnd = $derived(Math.min(...events.map((event) => event.end), schedule?.krallenRoundEnd ?? Infinity));

  /**
   * Fetches the schedule and lines the page's clock up with the server's, so countdowns match the game.
   *
   * @returns {Promise<void>} Resolves once the schedule is shown or the request failed.
   */
  const load = async () => {
    error = "";

    try {
      const result = await getEventSchedule();

      localNow = Date.now();
      clockOffset = result.now * 1000 - localNow;
      schedule = result;
    } catch (failure) {
      error = toErrorMessage(failure);
      logs.error(`Could not load the event schedule: ${error}`);
    } finally {
      loading = false;
    }
  };

  /**
   * Moves the clock on, and fetches the schedule again once something on it has ended, so the next round shows.
   */
  const tick = () => {
    localNow = Date.now();

    if (schedule && now >= nextEnd) load();
  };

  onMount(() => {
    load();

    const timer = setInterval(tick, TICK_MS);

    return () => clearInterval(timer);
  });
</script>

<div class="flex h-full flex-col">
  <header class="flex shrink-0 justify-between gap-6 border-b px-7 pt-6 pb-5">
    <div>
      <p class="eyebrow text-primary">Events</p>
      <h1 class="mt-3 display text-[40px] leading-[1.1]">What's on <em>in the yard.</em></h1>
      {#if schedule}
        <p class="mt-2 flex items-center gap-4 text-[13px] text-muted-foreground" in:fade={{ duration: 150 }}>
          <span class="flex items-center gap-1.5"><span class="size-2 rounded-full bg-success"></span>{liveCount} live now</span>
          {#if upcoming[0]}
            <span class="flex items-center gap-1.5">
              <CalendarDays class="size-4" />{upcoming[0].name} in {timeLeft((upcoming[0].start - now) * 1000)}
            </span>
          {/if}
          <span class="flex items-center gap-1.5"><Clock class="size-4" />Shown in your local time</span>
        </p>
      {:else}
        <p class="mt-2 text-[13px] text-muted-foreground">Every event running in the game, and what's coming next.</p>
      {/if}
    </div>
    <img src={brukkarg} alt="" class="h-24 w-auto self-center drop-shadow-[0_6px_10px_rgb(0_0_0/0.45)]" />
  </header>

  <div class="min-h-0 flex-1 overflow-auto">
    {#if loading}
      <div class="grid grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-4 p-7">
        {#each { length: 2 }, index (index)}
          <div class="flex gap-5 rounded-xl border bg-card p-5">
            <div class="size-24 animate-pulse rounded-xl bg-accent"></div>
            <div class="flex-1">
              <div class="h-3 w-20 animate-pulse rounded bg-accent"></div>
              <div class="mt-3 h-6 w-40 animate-pulse rounded bg-accent"></div>
              <div class="mt-3 h-3 w-full animate-pulse rounded bg-accent"></div>
            </div>
          </div>
        {/each}
      </div>
    {:else if !schedule}
      <div class="grid gap-3 px-7 py-6">
        <p class="text-[13px] text-muted-foreground">{error}</p>
        <Button variant="outline" class="w-fit" onclick={load}>Try again</Button>
      </div>
    {:else}
      <div class="grid grid-cols-1 gap-9 px-7 pt-6 pb-8" in:fade={{ duration: 150 }}>
        <section>
          <h2 class="mb-3.5 flex items-center gap-2 eyebrow">On now <span class="num">{onNow.length}</span></h2>
          {#if onNow.length > 0}
            <div class="grid grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-4">
              {#each onNow as event, index (`${event.event}-${event.start}`)}
                <LiveEventCard {event} {now} {index} />
              {/each}
            </div>
          {:else}
            <div class="rounded-xl border border-dashed px-5 py-6 text-center">
              <p class="text-sm font-semibold">Nothing's running right now</p>
              <p class="mt-1 text-[13px] text-muted-foreground">
                {#if upcoming[0]}
                  {upcoming[0].name} is announced in-game in {timeLeft((upcoming[0].countdown - now) * 1000)}.
                {:else}
                  Check back soon.
                {/if}
              </p>
            </div>
          {/if}
        </section>

        {#if upcoming.length > 0}
          <section>
            <h2 class="mb-4 eyebrow">Coming up</h2>
            <EventTimeline events={upcoming} {now} />
          </section>
        {/if}

        <section>
          <h2 class="mb-3.5 eyebrow">Every week</h2>
          <WeeklyEvents events={weekly} krallenRoundEnd={schedule.krallenRoundEnd} {now} />
        </section>

        {#if comingSoon.length > 0}
          <section>
            <h2 class="mb-3.5 eyebrow">In the works</h2>
            <div class="flex flex-wrap gap-3">
              {#each comingSoon as event (event.event)}
                <div class="flex items-center gap-3 rounded-xl border bg-card py-2.5 pr-4 pl-3">
                  <img src={event.art} alt="" class="size-10 object-contain opacity-70 grayscale" />
                  <div>
                    <p class="text-sm font-semibold">{event.name}</p>
                    <p class="text-[12px] text-muted-foreground">Coming soon</p>
                  </div>
                </div>
              {/each}
            </div>
          </section>
        {/if}

        <p class="text-[12px] text-muted-foreground">
          Events start at 00:00 UTC and are announced in-game 7 days before, or 1 day before for weekly events.
        </p>
      </div>
    {/if}
  </div>
</div>
