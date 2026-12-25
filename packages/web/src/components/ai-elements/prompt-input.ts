import type { Html } from "effect/ui/html";
import { ArrowUp, FileText, Plus, X } from "lucide";
import { Icon, type Slot } from "../../lib/ui.ts";
import { Attachment, AttachmentAction, AttachmentActions, AttachmentContent, AttachmentMedia, AttachmentTitle } from "../ui/attachment.ts";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from "../ui/input-group.ts";

export interface PromptInputOptions<M> {
  readonly value: string;
  readonly onUpdate: (value: string) => M;
  /** Sent by the button, and by Enter without Shift. */
  readonly onSubmit: M;
  readonly canSend: boolean;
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
  options: Pick<PromptInputOptions<M>, "value" | "onUpdate" | "onSubmit" | "placeholder"> & { readonly class?: string },
) =>
  InputGroupTextarea(h, {
    value: options.value,
    placeholder: options.placeholder ?? "Ask the agent to change your code...",
    class: options.class ?? "p-3",
    onUpdate: options.onUpdate,
  })
    .attr("aria-label", "Message")
    .on("keydown", ({ composing, key, shift }) => (key === "Enter" && !shift && !composing ? options.onSubmit : undefined), {
      preventDefault: true,
    });

export const PromptInput = <M>(h: Html.H<M>, options: PromptInputOptions<M>) => {
  const { files = [], onRemove } = options;
  return h.form.on("submit", options.onSubmit).children(
    InputGroup(h, { class: promptGroupClass }).children(
      files.length > 0 &&
        InputGroupAddon(h, { align: "block-start", class: "flex-wrap" }).children(
          files.map((file) =>
            Attachment(h, { size: "sm" }).key(file.id).children(
              AttachmentMedia(h).children(Icon(h, FileText)),
              AttachmentContent(h).children(AttachmentTitle(h).children(file.name)),
              AttachmentActions(h).children(
                AttachmentAction(h, { type: "button", onPress: onRemove?.(file.id) })
                  .attr("aria-label", `Remove ${file.name}`)
                  .children(Icon(h, X)),
              ),
            ),
          ),
        ),
      promptTextarea(h, options),
      InputGroupAddon(h, { align: "block-end" }).children(
        InputGroupButton(h, { type: "button", size: "icon-sm", variant: "outline", class: "rounded-full", onPress: options.onAttach })
          .attr("aria-label", "Attach files")
          .children(Icon(h, Plus)),
        options.children,
        InputGroupButton(h, {
          type: "submit",
          size: "icon-sm",
          variant: "default",
          class: `rounded-full ${options.sendClass ?? ""}`,
          disabled: !options.canSend,
        })
          .attr("aria-label", "Send")
          .children(Icon(h, ArrowUp)),
      ),
    ),
  );
};
