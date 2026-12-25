import { CircleCheck, Info, LoaderCircle, OctagonX, TriangleAlert, X } from "lucide";
import type { Html } from "effect/ui/html";
import type { ToastItem, ToastProvider as KitToastProvider } from "effect/ui/kit";
import { ToastProvider } from "effect/ui/kit";
import type { View } from "effect/ui";
import { cn, Icon, type Parts, type Styled } from "../../lib/ui.ts";
import { Button } from "./button.ts";

export { ToastProvider } from "effect/ui/kit";

type ToastParts = Parts<typeof KitToastProvider>;
type WithToast = Styled & { readonly toast: ToastItem };

export const ToastViewport = <M>(h: Html.H<M>, toasts: ToastParts, options: Styled = {}) =>
  toasts.viewport(h.div.attr("data-slot", "toast-viewport").class(cn("pointer-events-none fixed inset-x-4 top-auto bottom-4 z-50 mx-auto w-auto max-w-sm outline-none sm:right-4 sm:left-auto sm:mx-0 sm:w-full", options.class)));

export const Toast = <M>(h: Html.H<M>, toasts: ToastParts, options: WithToast) =>
  toasts.root({
    element: h.div
      .attr("data-slot", "toast")
      .class(
        cn(
          "group/toast pointer-events-auto absolute right-0 bottom-0 z-[calc(1000-var(--toast-index))] w-full origin-bottom rounded-2xl border bg-popover text-popover-foreground shadow-lg will-change-transform outline-none select-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50", "[--toast-swipe-movement-x:0px] [--toast-swipe-movement-y:0px] [--gap:0.75rem] [--height:var(--toast-frontmost-height,var(--toast-height))] [--offset-y:calc(var(--toast-offset-y)*-1+calc(var(--toast-index)*var(--gap)*-1)+var(--toast-swipe-movement-y))] [--peek:0.75rem] [--scale:calc(max(0,1-(var(--toast-index)*0.1)))] [--shrink:calc(1-var(--scale))]", "h-(--height) [transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)-(var(--toast-index)*var(--peek))-(var(--shrink)*var(--height))))_scale(var(--scale))] [transition:transform_500ms_cubic-bezier(0.22,1,0.36,1),opacity_500ms,height_150ms]", "after:absolute after:top-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']", "data-expanded:h-(--toast-height) data-expanded:[transform:translateX(var(--toast-swipe-movement-x))_translateY(var(--offset-y))]", "data-limited:opacity-0 data-starting-style:[transform:translateY(150%)]", "[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateY(150%)]", "data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))]",
          "data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))]", "data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))]", "data-ending-style:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))]", "data-expanded:data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))]", "data-expanded:data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))]", "data-expanded:data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))]", "data-expanded:data-ending-style:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))]",
          options.class,
        ),
      ),
    toast: options.toast,
  });

export const ToastContent = <M>(h: Html.H<M>, toasts: ToastParts, options: WithToast) =>
  toasts.content({ element: h.div.attr("data-slot", "toast-content").class(cn("flex h-full items-center gap-3 overflow-hidden p-4 transition-opacity duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] data-behind:opacity-0 data-expanded:opacity-100", options.class)), toast: options.toast });

export const ToastTitle = <M>(h: Html.H<M>, toasts: ToastParts, options: WithToast) =>
  toasts.title({
    element: h.h2.attr("data-slot", "toast-title").class(cn("text-sm font-medium", options.class)),
    toast: options.toast,
  });

export const ToastDescription = <M>(h: Html.H<M>, toasts: ToastParts, options: WithToast) =>
  toasts.description({
    element: h.p.attr("data-slot", "toast-description").class(cn("text-sm text-muted-foreground", options.class)),
    toast: options.toast,
  });

export const ToastAction = <M>(h: Html.H<M>, toasts: ToastParts, options: WithToast & { readonly onPress: M }) =>
  toasts.action({
    element: Button(h, {
      slot: "toast-action",
      variant: "outline",
      size: "sm",
      class: cn("shrink-0", options.class),
      onPress: options.onPress,
    }),
    toast: options.toast,
  });

export const ToastClose = <M>(h: Html.H<M>, toasts: ToastParts, options: WithToast) =>
  toasts
    .close({
      element: Button(h, {
        slot: "toast-close",
        variant: "ghost",
        size: "icon-sm",
        class: cn("relative shrink-0 text-muted-foreground after:absolute after:-inset-2 after:content-[''] hover:text-foreground", options.class),
      }).attr("aria-label", "Close toast"),
      toast: options.toast,
    })
    .children(Icon(h, X));

export const ToastIcon = <M>(h: Html.H<M>, options: { readonly type: string | undefined }) => {
  const icon = {
    success: { node: CircleCheck, class: "" },
    info: { node: Info, class: "" },
    warning: { node: TriangleAlert, class: "" },
    error: { node: OctagonX, class: "text-destructive" },
    loading: { node: LoaderCircle, class: "animate-spin" },
  }[options.type ?? ""];
  return (
    icon &&
    h.span.attr("data-slot", "toast-icon").class("shrink-0 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4").children(Icon(h, icon.node, { class: icon.class }))
  );
};

/** What a toaster's toasts can offer: the toast's data can't hold a message, so the caller maps it. */
export type ToastActions<M> = (
  toast: ToastItem,
) => { readonly label: string; readonly onPress: M } | undefined;

/** Draws `children` and the toasts that they post with `$.send(ToastProvider, ...)`. */
export const Toaster = <M, C extends View.Content<M, any>>(
  h: Html.H<M>,
  options: { readonly key?: string; readonly children: C; readonly action?: ToastActions<M> },
) =>
  ToastProvider(h, {
    ...(options.key === undefined ? {} : { key: options.key }),
    props: { limit: 3, swipeDirections: ["down", "right"] },
    view: (toasts) =>
      h.div.class("contents").children(
        options.children,
        ToastViewport(h, toasts).children(
          toasts.toasts.map((toast) => {
            const action = options.action?.(toast);
            return Toast(h, toasts, { toast }).children(
              ToastContent(h, toasts, { toast }).children(
                ToastIcon(h, { type: toast.type }),
                h.div.class("flex min-w-0 flex-1 flex-col gap-1").children(
                  toast.title !== undefined && ToastTitle(h, toasts, { toast }).children(toast.title),
                  toast.description !== undefined &&
                    ToastDescription(h, toasts, { toast }).children(toast.description),
                ),
                action && ToastAction(h, toasts, { toast, onPress: action.onPress }).children(action.label),
                ToastClose(h, toasts, { toast }),
              ),
            );
          }),
        ),
      ),
  });
