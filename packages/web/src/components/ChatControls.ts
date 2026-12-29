import type { Texts } from "@lad2/texts/texts";
import { Effect } from "effect";
import { Component, Mount } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Archive, ArchiveRestore, ChevronDown, Ellipsis, Pencil, Trash2 } from "lucide";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "#components/ui/alert-dialog";
import { SidebarInput, SidebarMenuAction } from "#components/ui/sidebar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, dropdownMenuProps,
} from "#components/ui/dropdown-menu";
import { Icon, menuEvents, popupEvents } from "#components/ui/lib/ui";
import { Button } from "#components/ui/button";
import { Input } from "#components/ui/input";
import type { ChatSummary, FrameOptions } from "#components/Frame";

const SelectTitle = Mount.make("SelectTitle", {}, (input: HTMLInputElement) =>
  Effect.sync(() => {
    input.select();
    return Component.noop;
  }),
);

interface ChatControlsOptions<M> {
  readonly t: Texts;
  readonly current: ChatSummary | undefined;
  readonly menu: string | null;
  readonly edit: { readonly id: string; readonly title: string; readonly header: boolean } | null;
  readonly onMenu: (id: string | null) => M;
  readonly onRename: (chat: ChatSummary, header: boolean) => M;
  readonly onUpdate: (title: string) => M;
  readonly save: M;
  readonly cancel: M;
  readonly archived?: ReadonlyArray<{ readonly id: string }>;
  readonly onArchive?: (id: string) => M;
  readonly onDelete?: (id: string) => M;
}

export const ChatControls = <M>(
  h: Html.H<M>,
  options: ChatControlsOptions<M>,
): Pick<FrameOptions<M>, "headerTitle" | "chatAction" | "chatEditor"> => {
  const { t, current, edit, onArchive, onDelete } = options;
  const editor = edit && (edit.header ? Input : SidebarInput)(h, {
    value: edit.title,
    onUpdate: options.onUpdate,
  })
    .attrs({ "aria-label": t("aiChat.chatTitle"), maxlength: "100" })
    .onMount(SelectTitle())
    .on("blur", options.save)
    .on("keydown", ({ key, composing }) => {
      if (composing) return;
      if (key === "Enter") return options.save;
      if (key === "Escape") return options.cancel;
    });

  const menuFor = (chat: ChatSummary, header: boolean) => {
    const { id, title } = chat;
    const key = header ? `header-${id}` : id;
    const restore = options.archived?.some((chat) => chat.id === id);
    const archiveLabel = restore ? "Unarchive" : "Archive";
    const items = [
      { value: "rename", label: t("aiChat.rename") },
      ...(onArchive ? [{ value: "archive", label: archiveLabel }] : []),
      ...(onDelete ? [{ value: "delete", label: t("aiChat.delete") }] : []),
    ];
    return DropdownMenu(h, {
      key,
      props: { ...dropdownMenuProps, open: options.menu === key, items, align: header ? "start" : "end" },
      onEmit: menuEvents<M>(
        (open) => options.onMenu(open ? key : null),
        ({ value }) => {
          if (value === "archive" && onArchive) return onArchive(id);
          if (value === "delete" && onDelete) return onDelete(id);
          return options.onRename(chat, header);
        },
      ),
      view: (menu) => h.div(
        header
          ? DropdownMenuTrigger(h, menu, Button(h, { variant: "ghost", size: "sm", class: "max-w-full" })).attr("aria-label", t("aiChat.menu")).children(
              h.span.class("truncate").children(title), Icon(h, ChevronDown, { class: "size-3.5 text-muted-foreground" }),
            )
          : DropdownMenuTrigger(h, menu, SidebarMenuAction(h, { showOnHover: id !== current?.id }))
              .attr("aria-label", t("aiChat.actionsFor", { title })).children(Icon(h, Ellipsis)),
        DropdownMenuContent(h, menu, { class: "w-40" }).children(
          DropdownMenuItem(h, menu, { value: "rename" }).children(Icon(h, Pencil), t("aiChat.rename")),
          onArchive && DropdownMenuItem(h, menu, { value: "archive" }).children(Icon(h, restore ? ArchiveRestore : Archive), archiveLabel),
          onDelete && DropdownMenuSeparator(h, menu),
          onDelete && DropdownMenuItem(h, menu, { value: "delete", variant: "destructive" }).children(Icon(h, Trash2), t("aiChat.delete")),
        ),
      ),
    });
  };

  return {
    headerTitle: current && (edit?.header && edit.id === current.id ? editor : menuFor(current, true)),
    chatEditor: ({ id }) => edit?.id === id && !edit.header ? editor : undefined,
    chatAction: (chat) => menuFor(chat, false),
  };
};

export const DeleteChatDialog = <M>(
  h: Html.H<M>,
  { t, title, cancel, confirm }: { readonly t: Texts; readonly title: string | undefined; readonly cancel: M; readonly confirm: M },
) =>
  AlertDialog(h, {
    props: { open: title !== undefined },
    onEmit: popupEvents(() => cancel),
    view: (dialog) => h.div(AlertDialogContent(h, dialog, { size: "sm" })?.children(
      AlertDialogHeader(h).children(
        AlertDialogTitle(h, dialog).children(t("aiChat.deleteChat")),
        AlertDialogDescription(h, dialog).children(t("aiChat.deleteDescription", { title: title ?? "" })),
      ),
      AlertDialogFooter(h).children(
        AlertDialogCancel(h, dialog).children(t("aiChat.cancel")),
        AlertDialogAction(h, { variant: "destructive", onPress: confirm }).children(t("aiChat.delete")),
      ),
    )),
  });
