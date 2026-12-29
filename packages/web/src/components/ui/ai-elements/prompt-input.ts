import type { Texts } from "@lad2/texts/texts";
import type { Html } from "effect/ui/html";
import { ArrowUp, FileText, Plus, Square, X } from "lucide";
import { Icon, type Slot } from "../lib/ui.ts";
import { Attachment, AttachmentAction, AttachmentActions, AttachmentContent, AttachmentMedia, AttachmentTitle } from "../attachment.ts";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from "../input-group.ts";

export interface PromptInputOptions<M> {
  /** The texts, in the page's language. */
  readonly t: Texts;
  readonly value: string;
  readonly onUpdate: (value: string) => M;
  /** Sent by the button, and by Enter without Shift. */
  readonly onSubmit: M;
  readonly canSend: boolean;
  /** While the agent answers, the send button stops it instead. */
  readonly onStop?: M;
  readonly placeholder?: string;
  readonly onAttach?: M;
  readonly files?: ReadonlyArray<{ readonly id: string; readonly name: string }>;
  readonly onRemove?: (id: string) => M;
  /** Goes between the attach and the send button. */
  readonly children?: Slot<M>;
  readonly sendClass?: string;
}

/** The nova style dims a whole group for one disabled control. Here that is the send button, and the field still works. */
export const promptGroupClass = "has-disabled:[&:not(:has([popover]_:disabled))]:bg-transparent has-disabled:[&:not(:has([popover]_:disabled))]:opacity-100 dark:has-disabled:[&:not(:has([popover]_:disabled))]:bg-input/30";

/** Enter submits, Shift+Enter starts a line, and Enter that picks an input method's word does neither. */
export const promptTextarea = <M>(
  h: Html.H<M>,
  options: Pick<PromptInputOptions<M>, "t" | "value" | "onUpdate" | "onSubmit" | "placeholder"> & { readonly class?: string },
) =>
  InputGroupTextarea(h, {
    value: options.value,
    placeholder: options.placeholder ?? options.t("ui.prompt.placeholder"),
    class: options.class ?? "p-3",
    onUpdate: options.onUpdate,
  })
    .attr("aria-label", options.t("ui.prompt.message"))
    .on("keydown", ({ composing, key, shift }) => (key === "Enter" && !shift && !composing ? options.onSubmit : undefined), {
      preventDefault: true,
    });

export const PromptInput = <M>(h: Html.H<M>, options: PromptInputOptions<M>) => {
  const { files = [], onRemove, t } = options;
  return h.form.on("submit", options.onSubmit).children(
    InputGroup(h, { class: `@container/prompt ${promptGroupClass}` }).children(
      files.length > 0 &&
        InputGroupAddon(h, { align: "block-start", class: "flex-wrap" }).children(
          files.map((file) =>
            Attachment(h, { size: "sm" }).key(file.id).children(
              AttachmentMedia(h).children(Icon(h, FileText)),
              AttachmentContent(h).children(AttachmentTitle(h).children(file.name)),
              AttachmentActions(h).children(
                AttachmentAction(h, { type: "button", onPress: onRemove?.(file.id) })
                  .attr("aria-label", t("ui.prompt.remove", { name: file.name }))
                  .children(Icon(h, X)),
              ),
            ),
          ),
        ),
      promptTextarea(h, options),
      InputGroupAddon(h, { align: "block-end", class: "@max-sm/prompt:gap-1 @max-sm/prompt:px-1.5" }).children(
        options.onAttach !== undefined && InputGroupButton(h, { type: "button", size: "icon-sm", variant: "outline", class: "rounded-full", onPress: options.onAttach })
          .attr("aria-label", t("ui.prompt.attach"))
          .children(Icon(h, Plus)),
        options.children,
        (options.onStop === undefined || options.canSend) && InputGroupButton(h, {
          type: "submit",
          size: "icon-sm",
          variant: "default",
          class: `ml-auto rounded-full ${options.sendClass ?? ""}`,
          disabled: !options.canSend,
        })
          .attr("aria-label", t("ui.prompt.send"))
          .children(Icon(h, ArrowUp)),
        options.onStop !== undefined && InputGroupButton(h, {
          type: "button",
          size: "icon-sm",
          variant: "default",
          class: `${options.canSend ? "" : "ml-auto"} rounded-full ${options.sendClass ?? ""}`,
          onPress: options.onStop,
        })
          .attr("aria-label", t("ui.prompt.stop"))
          .children(Icon(h, Square, { class: "fill-current" })),
      ),
    ),
  );
};
