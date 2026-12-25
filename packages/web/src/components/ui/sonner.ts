import { CircleCheck, Info, LoaderCircle, OctagonX, TriangleAlert } from "lucide";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { ToastProvider } from "effect/ui/kit";
import { Icon } from "../../lib/ui.ts";
import type { ToastActions } from "./toast.ts";

export { ToastProvider } from "effect/ui/kit";

const icons = {
  success: { node: CircleCheck, class: "size-4" },
  info: { node: Info, class: "size-4" },
  warning: { node: TriangleAlert, class: "size-4" },
  error: { node: OctagonX, class: "size-4" },
  loading: { node: LoaderCircle, class: "size-4 animate-spin" },
};

/**
 * Sonner's look on the kit's toasts: `styles/sonner.css` is Sonner's own
 * stylesheet, and this gives it the attributes and variables it reads.
 */
export const Toaster = <M, C extends View.Content<M, any>>(
  h: Html.H<M>,
  options: {
    readonly key?: string;
    readonly children: C;
    readonly position?: "bottom-right" | "bottom-center" | "bottom-left" | "top-right" | "top-center" | "top-left";
    readonly action?: ToastActions<M>;
  },
) => {
  const [y, x] = (options.position ?? "bottom-right").split("-") as ["top" | "bottom", string];
  return ToastProvider(h, {
    ...(options.key === undefined ? {} : { key: options.key }),
    props: { limit: 3, timeout: 4000, swipeDirections: [y === "top" ? "up" : "down", x === "left" ? "left" : "right"] },
    view: (toasts) =>
      h.div.class("contents").children(
        options.children,
        toasts
          .viewport(
            h.div
              .class("toaster group")
              .attrs({
                "data-sonner-toaster": "true",
                "data-sonner-theme": "light",
                "data-y-position": y,
                "data-x-position": x,
                dir: "ltr",
              })
              .style({
                "--normal-bg": "var(--popover)",
                "--normal-text": "var(--popover-foreground)",
                "--normal-border": "var(--border)",
                "--border-radius": "var(--radius)",
                "--front-toast-height": "var(--toast-frontmost-height)",
                "--width": "356px",
                "--gap": "14px",
                "--offset-top": "24px",
                "--offset-right": "24px",
                "--offset-bottom": "24px",
                "--offset-left": "24px",
                "--mobile-offset-top": "16px",
                "--mobile-offset-right": "16px",
                "--mobile-offset-bottom": "16px",
                "--mobile-offset-left": "16px",
              }),
          )
          .children(
            toasts.toasts.map((toast, index) => {
              const action = options.action?.(toast);
              const icon = icons[toast.type as keyof typeof icons];
              return toasts
                .root({
                  element: h.div
                    .class("cn-toast")
                    .attrs({
                      "data-sonner-toast": "",
                      "data-styled": "true",
                      "data-mounted": String(toast.transitionStatus !== "starting"),
                      "data-removed": String(toast.transitionStatus === "ending"),
                      "data-visible": String(!toast.limited),
                      "data-front": String(index === 0),
                      "data-y-position": y,
                      "data-x-position": x,
                    })
                    .style({
                      "--index": String(index),
                      "--toasts-before": String(index),
                      "--z-index": String(toasts.toasts.length - index),
                      "--offset": `calc(var(--toast-offset-y) + ${index} * var(--gap))`,
                      "--initial-height": "var(--toast-height)",
                      translate: "var(--toast-swipe-movement-x, 0px) var(--toast-swipe-movement-y, 0px)",
                    }),
                  toast,
                })
                // After the kit's own `data-expanded`, which Sonner's stylesheet can't read.
                .attr("data-expanded", String(toasts.expanded))
                .children(
                  icon && h.div.attr("data-icon", "").children(Icon(h, icon.node, { class: icon.class })),
                  h.div.attr("data-content", "").children(
                    toast.title !== undefined &&
                      toasts.title({ element: h.div.attr("data-title", ""), toast }).children(toast.title),
                    toast.description !== undefined &&
                      toasts
                        .description({ element: h.div.attr("data-description", ""), toast })
                        .children(toast.description),
                  ),
                  action &&
                    toasts
                      .action({
                        element: h.button.attrs({ "data-button": "true", "data-action": "true" }).on("click", action.onPress),
                        toast,
                      })
                      .children(action.label),
                );
            }),
          ),
      ),
  });
};
