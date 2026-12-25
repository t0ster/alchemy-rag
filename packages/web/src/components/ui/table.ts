import type { Html } from "effect/ui/html";
import { cn, type Styled, styled } from "../../lib/ui.ts";

export const Table = <M>(h: Html.H<M>, options: Styled = {}) =>
  h.table
    .attr("data-slot", "table")
    .class(cn("w-full caption-bottom text-sm", options.class))
    .forward((table) => h.div.attr("data-slot", "table-container").class("relative w-full overflow-x-auto").children(table));

export const TableHeader = styled("thead", "table-header", "[&_tr]:border-b");
export const TableBody = styled("tbody", "table-body", "[&_tr:last-child]:border-0");
export const TableFooter = styled("tfoot", "table-footer", "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0");
export const TableRow = styled("tr", "table-row", "border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted");
export const TableHead = styled("th", "table-head", "h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0");
export const TableCell = styled("td", "table-cell", "p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0");
export const TableCaption = styled("caption", "table-caption", "mt-4 text-sm text-muted-foreground");
