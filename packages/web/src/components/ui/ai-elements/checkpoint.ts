import type { Html } from "effect/ui/html";
import { Button } from "../button.ts";
import { Marker, MarkerContent } from "../marker.ts";

/** A point in the conversation to return to. Without `onRestore` there is nothing after it. */
export const Checkpoint = <M>(h: Html.H<M>, options: { readonly label: string; readonly onRestore?: M | undefined }) =>
  Marker(h, { variant: "separator" }).children(
    MarkerContent(h, { class: "inline-flex items-center gap-2" }).children(
      options.label,
      options.onRestore !== undefined &&
        Button(h, { size: "xs", variant: "outline", onPress: options.onRestore })
          .attr("aria-label", `Restore to ${options.label}`)
          .children("Restore"),
    ),
  );
