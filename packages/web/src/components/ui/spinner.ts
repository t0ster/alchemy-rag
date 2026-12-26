import { LoaderCircle } from "lucide";
import type { Html } from "effect/ui/html";
import { cn, Icon, type Styled } from "./lib/ui.ts";

export const Spinner = <M>(h: Html.H<M>, options: Styled & { readonly label?: string } = {}) =>
  Icon(h, LoaderCircle, { class: cn("size-4 animate-spin", options.class) }).attrs({
    "data-slot": "spinner",
    role: "status",
    "aria-label": options.label ?? "Loading",
    "aria-hidden": undefined,
  });
