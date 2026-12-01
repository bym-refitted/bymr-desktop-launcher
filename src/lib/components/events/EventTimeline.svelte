<script lang="ts">
  import { fly } from "svelte/transition";
  import { runDays, type KnownEvent } from "#lib/events.js";
  import { fullTime, shortDate, timeLeft } from "#lib/format.js";
  import { rowIn } from "#lib/motion.js";

  interface Props {
    events: KnownEvent[];
    now: number;
  }

  let { events, now }: Props = $props();
</script>

<ol class="-mx-2 grid auto-cols-[minmax(220px,1fr)] grid-flow-col overflow-x-auto px-2 pb-2">
  {#each events as event, index (`${event.event}-${event.start}`)}
    {@const isLast = index === events.length - 1}
    <li class="group relative pr-5" in:fly={rowIn(index)}>
      <p class="eyebrow" title={fullTime(event.start)}>{shortDate(event.start)}</p>

      <div class="relative my-3.5 flex h-3.5 items-center">
        <span
          class="absolute inset-x-0 h-0.5 {isLast ? 'bg-linear-to-r from-border-strong to-transparent' : 'bg-border-strong'}"
          class:rounded-l-full={index === 0}
        ></span>
        <span
          class="relative size-3.5 rounded-full border-2 border-primary bg-background transition-transform group-hover:scale-125 {index === 0 ? 'shadow-[0_0_0_4px_hsl(174_100%_40%/0.15)]' : ''}"
        ></span>
      </div>

      <div class="flex items-center gap-3">
        <img src={event.art} alt="" class="size-11 shrink-0 object-contain drop-shadow-[0_3px_5px_rgb(0_0_0/0.4)]" />
        <div class="min-w-0">
          <p class="line-clamp-2 text-sm leading-snug font-semibold">{event.name}</p>
          <p class="mt-0.5 text-[12px] text-muted-foreground">
            in {timeLeft((event.start - now) * 1000)} · {runDays(event)} days
          </p>
        </div>
      </div>
    </li>
  {/each}
</ol>
