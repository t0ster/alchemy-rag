import type { Texts } from "@lad2/texts/texts";
import { Effect, Queue, Schema, Stream } from "effect";
import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";
import { ArrowDown } from "lucide";
import { cn, Icon, type Styled, styled } from "./lib/ui.ts";
import { Button, type ButtonOptions } from "./button.ts";

/** Whether there is more to scroll to at each end. The caller keeps it. */
export const MessageScrollerState = Schema.Struct({ start: Schema.Boolean, end: Schema.Boolean });
export type MessageScrollerState = typeof MessageScrollerState.Type;

export interface MessageScrollerControl<M> {
  readonly state: MessageScrollerState;
  readonly onChange: (state: MessageScrollerState) => M;
  /** Follow the content's end while the reader is at it. */
  readonly autoScroll?: boolean;
  /** How much of the previous turn stays above a new message, in pixels. */
  readonly scrollPreviousItemPeek?: number;
}

/** How near an edge counts as at it, in pixels. */
const threshold = 8;

const slot = (name: string) => `[data-slot=message-scroller-${name}]`;

export const FollowMessages = Mount.makeStream(
  "FollowMessages",
  { args: { autoScroll: Schema.Boolean, peek: Schema.Number } },
  (root: HTMLElement, args, changes) =>
    Stream.callback<MessageScrollerState>(
      Effect.fnUntraced(function* (queue) {
        const viewport = root.querySelector<HTMLElement>(slot("viewport"));
        const content = root.querySelector<HTMLElement>(slot("content"));
        if (viewport === null || content === null) return;
        let autoScroll = args.autoScroll;
        let peek = args.peek;
        let following = autoScroll;
        let settle: ReturnType<typeof setTimeout> | undefined;
        let reported: MessageScrollerState | undefined;

        const toEnd = () => viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop;
        const report = () => {
          const state = { start: viewport.scrollTop > threshold, end: toEnd() > threshold };
          if (state.start === reported?.start && state.end === reported.end) return;
          reported = state;
          Queue.offerUnsafe(queue, state);
        };
        // A part that folds above the end shortens the content, and the browser
        // moves the reader up before `reserve` can make up for it.
        let pinned: HTMLElement | undefined;
        const pin = () => {
          if (pinned === undefined || viewport.hasAttribute("data-autoscrolling")) return;
          const top = offsetOf(pinned) - peek;
          if (Math.abs(viewport.scrollTop - top) > 1) viewport.scrollTop = top;
        };
        const scroll = (top: number, behavior: ScrollBehavior) => {
          viewport.toggleAttribute("data-autoscrolling", true);
          clearTimeout(settle);
          settle = setTimeout(() => {
            viewport.toggleAttribute("data-autoscrolling", false);
            pin();
          }, 500);
          viewport.scrollTo({
            top,
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : behavior,
          });
        };
        const anchors = () => content.querySelectorAll<HTMLElement>(`${slot("item")}[data-scroll-anchor=true]`);
        const offsetOf = (item: HTMLElement) =>
          item.getBoundingClientRect().top - viewport.getBoundingClientRect().top + viewport.scrollTop;

        // Room under the last turn, so that its anchor can reach the top.
        const reserve = (anchor: HTMLElement) => {
          const reserved = Number.parseFloat(content.style.paddingBottom) || 0;
          const end = content.lastElementChild as HTMLElement;
          const used = end.getBoundingClientRect().bottom - anchor.getBoundingClientRect().top;
          const room = Math.max(0, Math.ceil(viewport.clientHeight - peek - used));
          if (Math.abs(room - reserved) > 1) content.style.paddingBottom = `${room}px`;
          return room;
        };

        let count = anchors().length;
        let anchored = false;
        const changed = () => {
          const all = anchors();
          const last = all[all.length - 1];
          if (last !== undefined && all.length > count) {
            anchored = true;
            pinned = last;
            reserve(last);
            scroll(offsetOf(last) - peek, "smooth");
          } else if (last !== undefined && anchored) {
            const room = reserve(last);
            if (room === 0 && following && autoScroll) {
              pinned = undefined;
              scroll(viewport.scrollHeight, "instant");
            } else pin();
          } else if (following && autoScroll) scroll(viewport.scrollHeight, "instant");
          count = all.length;
          report();
        };

        yield* Effect.acquireRelease(
          Effect.sync(() => {
            const controller = new AbortController();
            const options = { signal: controller.signal, passive: true };
            viewport.addEventListener(
              "scroll",
              () => {
                if (toEnd() <= threshold) following = true;
                report();
              },
              options,
            );
            // Only the reader's own scrolling stops the following.
            const release = () => {
              following = false;
            };
            const unpin = () => {
              pinned = undefined;
            };
            for (const type of ["wheel", "touchmove", "pointerdown", "keydown"]) viewport.addEventListener(type, unpin, options);
            viewport.addEventListener("wheel", (event) => event.deltaY < 0 && release(), options);
            viewport.addEventListener("touchmove", release, options);
            viewport.addEventListener(
              "keydown",
              (event) => ["ArrowUp", "PageUp", "Home"].includes(event.key) && release(),
              options,
            );
            root.addEventListener(
              "click",
              (event) => {
                const button = (event.target as Element).closest(slot("button"));
                if (button === null) return;
                const start = button.getAttribute("data-direction") === "start";
                following = !start;
                unpin();
                scroll(start ? 0 : viewport.scrollHeight, "smooth");
              },
              options,
            );
            const observer = new ResizeObserver(changed);
            observer.observe(viewport);
            observer.observe(content);
            const mutations = new MutationObserver(changed);
            mutations.observe(content, { childList: true, subtree: true, characterData: true });
            return { controller, mutations, observer };
          }),
          ({ controller, mutations, observer }) =>
            Effect.sync(() => {
              controller.abort();
              mutations.disconnect();
              observer.disconnect();
              clearTimeout(settle);
            }),
        );
        if (autoScroll) scroll(viewport.scrollHeight, "instant");
        report();
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            autoScroll = next.autoScroll;
            peek = next.peek;
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);

/** shadcn's provider and root in one: the caller has the state, so there is no context. */
export const MessageScroller = <M>(h: Html.H<M>, scroller: MessageScrollerControl<M>, options: Styled = {}) =>
  h.div
    .attr("data-slot", "message-scroller")
    .class(cn("group/message-scroller relative flex size-full min-h-0 flex-col overflow-hidden", options.class))
    .onMount(
      FollowMessages({
        autoScroll: scroller.autoScroll ?? false,
        peek: scroller.scrollPreviousItemPeek ?? 64,
      }).pipe(Mount.map(scroller.onChange)),
    );

export const MessageScrollerViewport = styled("div", "message-scroller-viewport", "size-full min-h-0 min-w-0 scroll-fade-b scrollbar-thin scrollbar-gutter-stable overflow-y-auto overscroll-contain contain-content data-autoscrolling:scrollbar-thumb-transparent data-autoscrolling:scrollbar-track-transparent data-pending-scroll:invisible", { tabindex: "0", role: "region", "aria-label": "Messages" });
export const MessageScrollerContent = styled("div", "message-scroller-content", "flex h-max min-h-full flex-col gap-6", { role: "log" });

/** A new item with `scrollAnchor` is scrolled to the top, as a chat does with the reader's turn. */
export const MessageScrollerItem = <M>(h: Html.H<M>, options: Styled & { readonly scrollAnchor?: boolean } = {}) =>
  h.div
    .attrs({ "data-slot": "message-scroller-item", "data-scroll-anchor": String(options.scrollAnchor ?? false) })
    .class(cn("min-w-0 shrink-0 [contain-intrinsic-size:auto_10rem] [content-visibility:auto]", options.class));

export const MessageScrollerButton = <M>(
  h: Html.H<M>,
  scroller: MessageScrollerControl<M>,
  options: ButtonOptions<M> & { readonly t: Texts; readonly direction?: "start" | "end" },
) => {
  const { direction = "end", t, ...button } = options;
  const active = scroller.state[direction];
  return Button(h, {
    slot: "message-scroller-button",
    variant: "secondary",
    size: "icon-sm",
    ...button,
    class: cn("absolute inset-s-1/2 -translate-x-1/2 border-border bg-background text-foreground transition-[translate,scale,opacity] duration-200 hover:bg-muted hover:text-foreground data-[active=false]:pointer-events-none data-[active=false]:scale-95 data-[active=false]:opacity-0 data-[active=false]:duration-400 data-[active=false]:ease-[cubic-bezier(0.7,0,0.84,0)] data-[active=true]:translate-y-0 data-[active=true]:scale-100 data-[active=true]:opacity-100 data-[active=true]:ease-[cubic-bezier(0.23,1,0.32,1)] data-[direction=end]:bottom-4 data-[direction=end]:data-[active=false]:translate-y-full data-[direction=start]:top-4 data-[direction=start]:data-[active=false]:-translate-y-full rtl:translate-x-1/2 data-[direction=start]:[&_svg]:rotate-180", options.class),
  })
    .attrs({ "data-direction": direction, "data-active": String(active), tabindex: active ? undefined : "-1" })
    .children(Icon(h, ArrowDown), h.span.class("sr-only").children(t(direction === "end" ? "ui.scroller.toEnd" : "ui.scroller.toStart")));
};
