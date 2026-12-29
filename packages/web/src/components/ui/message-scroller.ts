import type { Texts } from "@lad2/texts/texts";
import { Effect, Queue, Schema, Stream } from "effect";
import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";
import { ArrowDown } from "lucide";
import { cn, Icon, type Styled, styled } from "./lib/ui.ts";
import { Button, type ButtonOptions } from "./button.ts";

/** Whether there is more to scroll to at each end. The caller keeps it. */
export const MessageScrollerState = Schema.Struct({
  start: Schema.Boolean,
  end: Schema.Boolean,
  currentAnchorId: Schema.optional(Schema.String),
  visibleMessageIds: Schema.optional(Schema.Array(Schema.String)),
});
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
        const spacer = content.querySelector<HTMLElement>(slot("spacer"));
        if (spacer === null) return;

        let mode: "free-scrolling" | "following-bottom" | "anchored-to-message" | "settling-jump" =
          autoScroll ? "following-bottom" : "free-scrolling";
        let anchor: HTMLElement | undefined;
        let frame = 0;
        let reported: MessageScrollerState | undefined;
        let reading: { item: HTMLElement; top: number } | undefined;
        const visible = new Set<Element>();
        const items = () => Array.from(content.querySelectorAll<HTMLElement>(`:scope > ${slot("item")}`));
        let messages = items();
        const isAnchor = (item: HTMLElement) => item.dataset.scrollAnchor === "true";
        const handled = new WeakSet(messages.filter(isAnchor));
        const top = (item: HTMLElement) => item.getBoundingClientRect().top - viewport.getBoundingClientRect().top;

        // The spacer lets a short turn reach the top. It isn't part of the conversation.
        const height = () => {
          const last = messages.at(-1);
          if (!last) return 0;
          const padding = Number.parseFloat(getComputedStyle(content).paddingBottom);
          return last.getBoundingClientRect().bottom - viewport.getBoundingClientRect().top + viewport.scrollTop + padding;
        };
        const gap = () => height() - viewport.clientHeight - viewport.scrollTop;
        const reserve = (room: number) => {
          const size = Math.max(0, Math.ceil(room));
          spacer.hidden = size === 0;
          spacer.style.height = `${size}px`;
          spacer.style.marginTop = size ? `-${getComputedStyle(content).rowGap}` : "";
        };

        const report = () => {
          const bounds = viewport.getBoundingClientRect();
          const ids: string[] = [];
          let currentAnchorId: string | undefined;
          reading = undefined;
          for (const item of messages) {
            const id = item.dataset.messageId;
            if (!id) continue;
            const rect = item.getBoundingClientRect();
            if (!reading && rect.bottom > bounds.top && rect.top < bounds.bottom) reading = { item, top: rect.top };
            if (isAnchor(item) && rect.top <= bounds.top + peek + 0.5) currentAnchorId = id;
            if (visible.has(item)) ids.push(id);
          }
          const start = viewport.scrollTop > threshold;
          const end = mode !== "following-bottom" && gap() > threshold;
          if (reported?.start === start && reported.end === end && reported.currentAnchorId === currentAnchorId &&
            reported.visibleMessageIds?.length === ids.length && reported.visibleMessageIds.every((id, index) => id === ids[index])) return;
          reported = { start, end, currentAnchorId, visibleMessageIds: ids };
          Queue.offerUnsafe(queue, reported);
        };

        const release = () => {
          anchor = undefined;
          mode = "free-scrolling";
          viewport.removeAttribute("data-autoscrolling");
        };
        const settle = () => {
          viewport.removeAttribute("data-autoscrolling");
          if (mode === "settling-jump") mode = autoScroll && gap() <= threshold ? "following-bottom" : "free-scrolling";
          report();
        };
        const scroll = (target: number, smooth: boolean) => {
          const top = Math.max(0, target);
          const animate = smooth && Math.abs(viewport.scrollTop - top) > 0.5 && !matchMedia("(prefers-reduced-motion: reduce)").matches;
          viewport.toggleAttribute("data-autoscrolling", animate);
          viewport.scrollTo({ top, behavior: animate ? "smooth" : "instant" });
          if (!animate) settle();
        };
        const toEnd = (smooth = false) => {
          anchor = undefined;
          mode = smooth ? "settling-jump" : autoScroll ? "following-bottom" : "free-scrolling";
          reserve(0);
          scroll(height() - viewport.clientHeight, smooth);
        };
        const pin = (item: HTMLElement, smooth: boolean) => {
          const target = Math.max(0, top(item) + viewport.scrollTop - peek);
          const room = target + viewport.clientHeight - height();
          if (!smooth && room <= 0 && autoScroll) return toEnd();
          anchor = item;
          mode = "anchored-to-message";
          reserve(room);
          scroll(target, smooth);
        };

        const schedule = () => {
          if (frame) return;
          frame = requestAnimationFrame(() => {
            frame = 0;
            report();
          });
        };
        const intersections = new IntersectionObserver((entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) visible.add(entry.target);
            else visible.delete(entry.target);
          }
          schedule();
        }, { root: viewport, rootMargin: `-${peek}px 0px 0px` });
        const changed = () => {
          const previous = messages;
          messages = items();
          const current = new Set(messages);
          for (const item of previous) {
            if (current.has(item)) continue;
            intersections.unobserve(item);
            visible.delete(item);
          }
          for (const item of messages) intersections.observe(item);

          const prepended = previous[0] && messages.indexOf(previous[0]) > 0;
          const next = messages.findLast((item) => isAnchor(item) && !handled.has(item));
          for (const item of messages) if (isAnchor(item)) handled.add(item);
          if (prepended) {
            if (reading && current.has(reading.item)) viewport.scrollTop += reading.item.getBoundingClientRect().top - reading.top;
          } else if (next && previous.length) pin(next, true);
          else if (mode === "following-bottom") toEnd();
          schedule();
        };

        yield* Effect.acquireRelease(
          Effect.sync(() => {
            const controller = new AbortController();
            const options = { signal: controller.signal, passive: true };
            let last = viewport.scrollTop;
            viewport.addEventListener("scroll", () => {
              if (mode === "free-scrolling" && autoScroll && viewport.scrollTop > last && gap() <= threshold) mode = "following-bottom";
              last = viewport.scrollTop;
              schedule();
            }, options);
            viewport.addEventListener("scrollend", settle, options);
            for (const type of ["wheel", "touchmove", "pointerdown"]) viewport.addEventListener(type, release, options);
            viewport.addEventListener("keydown", (event) => {
              if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) release();
            }, options);
            root.addEventListener("click", (event) => {
              const button = (event.target as Element).closest(slot("button"));
              if (!button) return;
              if (button.getAttribute("data-direction") === "end") return toEnd(true);
              release();
              reserve(0);
              mode = "settling-jump";
              scroll(0, true);
            }, options);

            let resizeFrame = 0;
            const observer = new ResizeObserver(() => {
              cancelAnimationFrame(resizeFrame);
              resizeFrame = requestAnimationFrame(() => {
                if (mode === "following-bottom") toEnd();
                else if (anchor?.isConnected && !viewport.hasAttribute("data-autoscrolling")) pin(anchor, false);
                else report();
              });
            });
            observer.observe(viewport);
            observer.observe(content);
            const mutations = new MutationObserver(changed);
            mutations.observe(content, { childList: true });
            for (const item of messages) intersections.observe(item);
            return () => {
              controller.abort();
              mutations.disconnect();
              observer.disconnect();
              intersections.disconnect();
              cancelAnimationFrame(frame);
              cancelAnimationFrame(resizeFrame);
            };
          }),
          (dispose) => Effect.sync(dispose),
        );
        if (autoScroll) toEnd();
        else report();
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

export const MessageScrollerSpacer = <M>(h: Html.H<M>) =>
  h.div.key("message-scroller-spacer").attrs({ "data-slot": "message-scroller-spacer", "aria-hidden": "true", hidden: "" }).class("shrink-0");

/** A new item with `scrollAnchor` is scrolled to the top, as a chat does with the reader's turn. */
export const MessageScrollerItem = <M>(h: Html.H<M>, options: Styled & { readonly messageId?: string; readonly scrollAnchor?: boolean } = {}) =>
  h.div
    .attrs({ "data-slot": "message-scroller-item", "data-message-id": options.messageId, "data-scroll-anchor": String(options.scrollAnchor ?? false) })
    .class(cn("min-w-0 shrink-0", options.class));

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
