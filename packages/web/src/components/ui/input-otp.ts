import { Minus } from "lucide";
import type { Html } from "effect/ui/html";
import type { OTPField } from "effect/ui/kit";
import { cn, Icon, type Parts, type Styled, styled } from "../../lib/ui.ts";

/**
 * input-otp draws the slots over one hidden input. The kit's `OTPField` gives
 * each slot its own input, so a slot's caret is the browser's.
 */
export { OTPField as InputOTP } from "effect/ui/kit";

type InputOTPParts = Parts<typeof OTPField>;

export const InputOTPRoot = <M>(
  h: Html.H<M>,
  otp: InputOTPParts,
  options: Styled & { readonly label: string },
) =>
  otp.root(
    h.div.attrs({ "data-slot": "input-otp", "aria-label": options.label }).class(cn("cn-input-otp flex items-center has-disabled:opacity-50", options.class)),
  );

export const InputOTPGroup = styled("div", "input-otp-group", "flex items-center rounded-lg has-aria-invalid:border-destructive has-aria-invalid:ring-3 has-aria-invalid:ring-destructive/20 dark:has-aria-invalid:ring-destructive/40");

export const InputOTPSlot = <M>(
  h: Html.H<M>,
  otp: InputOTPParts,
  options: Styled & { readonly index: number },
) =>
  otp.input({
    element: h.input
      .attr("data-slot", "input-otp-slot")
      .class(cn("relative flex size-8 items-center justify-center border-y border-r border-input text-sm transition-all outline-none first:rounded-l-lg first:border-l last:rounded-r-lg aria-invalid:border-destructive focus:z-10 focus:border-ring focus:ring-3 focus:ring-ring/50 focus:aria-invalid:border-destructive focus:aria-invalid:ring-destructive/20 dark:bg-input/30 dark:focus:aria-invalid:ring-destructive/40", "disabled:cursor-not-allowed", "bg-transparent text-center", options.class)),
    index: options.index,
  });

export const InputOTPSeparator = <M>(h: Html.H<M>, options: Styled = {}) =>
  h.div
    .attrs({ "data-slot": "input-otp-separator", role: "separator" })
    .class(cn("flex items-center [&_svg:not([class*='size-'])]:size-4", options.class))
    .children(Icon(h, Minus));
