import type { Html } from "effect/ui/html";
import { ChevronRight, File, Folder } from "lucide";
import type { Rows } from "../../lib/trace-rows.ts";
import { type Child, cn, Icon } from "../../lib/ui.ts";
import { Button } from "../ui/button.ts";
import { Collapsible, CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from "../ui/collapsible.ts";

export type FileNode =
  | { readonly type: "file"; readonly name: string; readonly path: string }
  | { readonly type: "folder"; readonly name: string; readonly path: string; readonly children: ReadonlyArray<FileNode> };

export interface FileTreeOptions<M> {
  readonly nodes: ReadonlyArray<FileNode>;
  readonly selected: string;
  readonly onSelect: (path: string) => M;
  readonly rows: Rows<M>;
}

export const FileTree = <M>(h: Html.H<M>, options: FileTreeOptions<M>): ReadonlyArray<Child<M>> =>
  options.nodes.map((node) =>
    node.type === "folder"
      ? Collapsible(h, {
          key: node.path,
          props: { open: options.rows.isOpen(node.path, true) },
          onEmit: { Toggled: ({ open }) => options.rows.toggle(node.path, open), Settled: () => undefined },
          view: (collapsible) =>
            CollapsibleRoot(h, collapsible).children(
              CollapsibleTrigger(h, collapsible, Button(h, {
                variant: "ghost",
                size: "sm",
                class: "w-full justify-start font-normal aria-expanded:bg-transparent aria-expanded:hover:bg-muted dark:aria-expanded:hover:bg-muted/50",
              })).children(
                Icon(h, ChevronRight, { class: "transition-transform group-aria-expanded/button:rotate-90" }),
                Icon(h, Folder),
                node.name,
              ),
              CollapsibleContent(h, collapsible)?.children(
                h.div.class("ml-4 flex flex-col").children(FileTree(h, { ...options, nodes: node.children })),
              ),
            ),
        })
      : Button(h, {
          variant: "ghost",
          size: "sm",
          class: cn("w-full justify-start font-normal", options.selected === node.path && "bg-accent text-accent-foreground"),
          onPress: options.onSelect(node.path),
        })
          .key(node.path)
          .attr("aria-current", options.selected === node.path ? "true" : undefined)
          .children(Icon(h, File), node.name),
  );
