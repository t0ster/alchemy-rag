import { ChevronRight, Ellipsis } from "lucide";
import type { Html } from "effect/ui/html";
import { type AnyEl, cn, type El, Icon, type Styled, styled } from "../../lib/ui.ts";

export const Breadcrumb = styled("nav", "breadcrumb", "", { "aria-label": "breadcrumb" });
export const BreadcrumbList = styled("ol", "breadcrumb-list", "flex flex-wrap items-center gap-1.5 text-sm wrap-break-word text-muted-foreground");
export const BreadcrumbItem = styled("li", "breadcrumb-item", "inline-flex items-center gap-1");

export const BreadcrumbLink = <M, E extends AnyEl<M> = El<M, "a">>(
  h: Html.H<M>,
  options: Styled & { readonly element?: E } = {},
): E => ((options.element ?? h.a) as E).attr("data-slot", "breadcrumb-link").class(cn("transition-colors hover:text-foreground", options.class));

export const BreadcrumbPage = styled("span", "breadcrumb-page", "font-normal text-foreground", {
  role: "link",
  "aria-disabled": "true",
  "aria-current": "page",
});

/** Draws a chevron, or `icon` in its place. */
export const BreadcrumbSeparator = <M>(h: Html.H<M>, options: Styled & { readonly icon?: AnyIcon } = {}) =>
  h.li
    .attrs({ "data-slot": "breadcrumb-separator", role: "presentation", "aria-hidden": "true" })
    .class(cn("[&>svg]:size-3.5", options.class))
    .children(Icon(h, options.icon ?? ChevronRight, { class: "rtl:rotate-180" }));

type AnyIcon = typeof ChevronRight;

export const BreadcrumbEllipsis = <M>(h: Html.H<M>, options: Styled = {}) =>
  h.span
    .attrs({ "data-slot": "breadcrumb-ellipsis", role: "presentation", "aria-hidden": "true" })
    .class(cn("flex size-5 items-center justify-center [&>svg]:size-4", options.class))
    .children(Icon(h, Ellipsis), h.span.class("sr-only").children("More"));
