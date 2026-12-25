import type { Html } from "effect/ui/html";
import type { Progress as KitProgress } from "effect/ui/kit";
import { cn, type Parts, type Styled } from "../../lib/ui.ts";

export { Progress } from "effect/ui/kit";

type ProgressParts = Parts<typeof KitProgress>;

/** Draws the track after its children, as shadcn's `Progress` does. */
export const ProgressRoot = <M>(h: Html.H<M>, progress: ProgressParts, options: Styled = {}) =>
  progress
    .root(h.div.attr("data-slot", "progress").class(cn("flex flex-wrap gap-3", options.class)))
    .forward((root) => root.children(ProgressTrack(h, progress).children(ProgressIndicator(h, progress))));

export const ProgressTrack = <M>(h: Html.H<M>, progress: ProgressParts, options: Styled = {}) =>
  progress.track(h.div.attr("data-slot", "progress-track").class(cn("relative flex h-1 w-full items-center overflow-x-hidden rounded-full bg-muted", options.class)));

export const ProgressIndicator = <M>(h: Html.H<M>, progress: ProgressParts, options: Styled = {}) =>
  progress.indicator(h.div.attr("data-slot", "progress-indicator").class(cn("h-full bg-primary transition-all", options.class)));

export const ProgressLabel = <M>(h: Html.H<M>, progress: ProgressParts, options: Styled = {}) =>
  progress.label(h.span.attr("data-slot", "progress-label").class(cn("text-sm font-medium", options.class)));

export const ProgressValue = <M>(h: Html.H<M>, progress: ProgressParts, options: Styled = {}) =>
  progress.value(h.span.attr("data-slot", "progress-value").class(cn("ml-auto text-sm text-muted-foreground tabular-nums", options.class)));
