import { ChevronLeft, ChevronRight, Ellipsis } from "lucide";
import type { Html } from "effect/ui/html";
import { cn, Icon, type Styled, styled } from "../../lib/ui.ts";
import { ButtonLink, type ButtonOptions } from "./button.ts";

export const Pagination = styled("nav", "pagination", "mx-auto flex w-full justify-center", { "aria-label": "pagination" });
export const PaginationContent = styled("ul", "pagination-content", "flex items-center gap-0.5");
export const PaginationItem = styled("li", "pagination-item");

export const PaginationLink = <M>(
  h: Html.H<M>,
  options: Styled & { readonly isActive?: boolean; readonly size?: ButtonOptions<M>["size"] } = {},
) =>
  ButtonLink(h, {
    variant: options.isActive ? "outline" : "ghost",
    size: options.size ?? "icon",
    class: options.class,
  }).attrs({
    "data-slot": "pagination-link",
    "aria-current": options.isActive ? "page" : undefined,
    "data-active": options.isActive ? "true" : undefined,
  });

export const PaginationPrevious = <M>(h: Html.H<M>, options: Styled & { readonly text?: string } = {}) =>
  PaginationLink(h, { size: "default", class: cn("pl-1.5!", options.class) })
    .attr("aria-label", "Go to previous page")
    .children(
      Icon(h, ChevronLeft, { class: "rtl:rotate-180" }).attr("data-icon", "inline-start"),
      h.span.class("hidden sm:block").children(options.text ?? "Previous"),
    );

export const PaginationNext = <M>(h: Html.H<M>, options: Styled & { readonly text?: string } = {}) =>
  PaginationLink(h, { size: "default", class: cn("pr-1.5!", options.class) })
    .attr("aria-label", "Go to next page")
    .children(
      h.span.class("hidden sm:block").children(options.text ?? "Next"),
      Icon(h, ChevronRight, { class: "rtl:rotate-180" }).attr("data-icon", "inline-end"),
    );

export const PaginationEllipsis = <M>(h: Html.H<M>, options: Styled = {}) =>
  h.span
    .attrs({ "aria-hidden": "true", "data-slot": "pagination-ellipsis" })
    .class(cn("flex size-8 items-center justify-center [&_svg:not([class*='size-'])]:size-4", options.class))
    .children(Icon(h, Ellipsis), h.span.class("sr-only").children("More pages"));
