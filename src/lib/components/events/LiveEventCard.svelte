<script lang="ts">
  import { fly } from "svelte/transition";
  import { isLive, runDays, type KnownEvent } from "#lib/events.js";
  import { fullTime, timeLeft } from "#lib/format.js";
  import { rowIn } from "#lib/motion.js";

  interface Props {
    event: KnownEvent;
    now: number;
    index: number;
  }

  let { event, now, index }: Props = $props();

  const live = $derived(isLive(event, now));
  const from = $derived(live ? event.start : event.countdown);
  const to = $derived(live ? event.end : event.start);
  const progress = $derived(Math.min(1, Math.max(0, (now - from) / (to - from))));
  const day = $derived(Math.min(runDays(event), Math.floor((now - event.start) / 86_400) + 1));
</script>

<article
  class="relative flex flex-col overflow-hidden rounded-xl border bg-card transition-colors hover:border-border-strong"
  in:fly={rowIn(index)}
>
  <div
    class="pointer-events-none absolute -top-16 -left-16 size-56 rounded-full blur-3xl {live ? 'bg-success/10' : 'bg-warning/10'}"
  ></div>

  {#if live}
    <span class="absolute top-3 right-3 flex items-center gap-1.5 rounded-full bg-success/15 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-success uppercase">
      <span class="relative flex size-1.5">
        <span class="absolute inset-0 animate-ping rounded-full bg-success opacity-75 motion-reduce:hidden"></span>
        <span class="relative size-1.5 rounded-full bg-success"></span>
      </span>
      Live
    </span>
  {:else}
    <span class="absolute top-3 right-3 rounded-full bg-warning/15 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-warning uppercase">
      Announced
    </span>
  {/if}

  <div class="relative flex flex-1 gap-5 px-5 pt-5 pb-4">
    <img src={event.art} alt="" class="size-24 shrink-0 object-contain drop-shadow-[0_6px_10px_rgb(0_0_0/0.45)]" />
    <div class="min-w-0 flex-1">
      <p class="eyebrow truncate pr-24">{event.audience ?? "Every yard"}</p>
      <h3 class="mt-2 display text-[26px] leading-[1.05]">{event.name}</h3>
      <p class="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{event.blurb}</p>
    </div>
  </div>

  <div class="relative border-t bg-sunken/40 px-5 py-3.5">
    <div class="flex items-baseline justify-between gap-3 text-[12.5px]">
      {#if live}
        <span class="font-semibold" title="Ends {fullTime(event.end)}">Ends in {timeLeft((event.end - now) * 1000)}</span>
        <span class="text-muted-foreground tabular-nums">Day {day} of {runDays(event)}</span>
      {:else}
        <span class="font-semibold" title="Starts {fullTime(event.start)}">Starts in {timeLeft((event.start - now) * 1000)}</span>
        <span class="text-muted-foreground">Runs {runDays(event)} days</span>
      {/if}
    </div>
    <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-accent">
      <div
        class="h-full rounded-full transition-[width] duration-700 {live ? 'bg-success' : 'bg-warning'}"
        style:width="{progress * 100}%"
      ></div>
    </div>
  </div>
</article>
