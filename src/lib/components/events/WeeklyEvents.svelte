<script lang="ts">
  import { fly } from "svelte/transition";
  import krallen from "#lib/assets/art/krallen.png";
  import { isLive, type KnownEvent } from "#lib/events.js";
  import { fullTime, shortDate, timeLeft } from "#lib/format.js";
  import { rowIn } from "#lib/motion.js";

  const WEEK_SECONDS = 7 * 86_400;

  interface Props {
    events: KnownEvent[];
    krallenRoundEnd: number;
    now: number;
  }

  let { events, krallenRoundEnd, now }: Props = $props();

  /**
   * When the next round of a weekly event starts. The page already shows the running round in its card.
   *
   * @param {KnownEvent} event - The weekly event's current or next round.
   * @returns {number} The next round's start, in Unix seconds.
   */
  const nextRound = (event: KnownEvent) => (isLive(event, now) ? event.start + WEEK_SECONDS : event.start);
</script>

<ul class="divide-y overflow-hidden rounded-xl border bg-card">
  {#each events as event, index (event.event)}
    <li class="flex items-center gap-4 px-5 py-3.5" class:opacity-60={!event.enabled} in:fly={rowIn(index)}>
      <img src={event.art} alt="" class="size-11 shrink-0 object-contain" class:grayscale={!event.enabled} />
      <div class="min-w-0 flex-1">
        <p class="truncate text-sm font-semibold">{event.name}</p>
        <p class="mt-0.5 truncate text-[12px] text-muted-foreground">{event.audience} · new round every Monday</p>
      </div>
      {#if !event.enabled}
        <span class="shrink-0 rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Coming soon</span>
      {:else}
        {@const next = nextRound(event)}
        <span class="shrink-0 text-[12.5px] text-muted-foreground" title={fullTime(next)}>Next round {shortDate(next)}</span>
      {/if}
    </li>
  {/each}

  <li class="flex items-center gap-4 px-5 py-3.5" in:fly={rowIn(events.length)}>
    <img src={krallen} alt="" class="size-11 shrink-0 object-contain" />
    <div class="min-w-0 flex-1">
      <p class="truncate text-sm font-semibold">Hunt for Krallen</p>
      <p class="mt-0.5 truncate text-[12px] text-muted-foreground">Map Room 2 & 3 · Town Hall 6+ · always on</p>
    </div>
    <span class="shrink-0 text-[12.5px] text-muted-foreground" title="Ends {fullTime(krallenRoundEnd)}">
      Round ends in {timeLeft((krallenRoundEnd - now) * 1000)}
    </span>
  </li>
</ul>
