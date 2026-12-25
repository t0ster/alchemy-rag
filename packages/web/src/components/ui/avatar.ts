import type { Html } from "effect/ui/html";
import type { Avatar as KitAvatar } from "effect/ui/kit";
import { cn, type Parts, type Styled, styled } from "../../lib/ui.ts";

export { Avatar } from "effect/ui/kit";

type AvatarParts = Parts<typeof KitAvatar>;

export const AvatarRoot = <M>(
  h: Html.H<M>,
  avatar: AvatarParts,
  options: Styled & { readonly size?: "default" | "sm" | "lg" } = {},
) =>
  avatar.root(
    h.span.attrs({ "data-slot": "avatar", "data-size": options.size ?? "default" }).class(cn("group/avatar relative flex size-8 shrink-0 rounded-full select-none after:absolute after:inset-0 after:rounded-full after:border after:border-border after:mix-blend-darken data-[size=lg]:size-10 data-[size=sm]:size-6 dark:after:mix-blend-lighten", options.class)),
  );

export const AvatarImage = <M>(
  h: Html.H<M>,
  avatar: AvatarParts,
  options: Styled & { readonly alt: string },
) => avatar.image(h.img.attrs({ "data-slot": "avatar-image", alt: options.alt }).class(cn("aspect-square size-full rounded-full object-cover", options.class)));

export const AvatarFallback = <M>(h: Html.H<M>, avatar: AvatarParts, options: Styled = {}) =>
  avatar.fallback(h.span.attr("data-slot", "avatar-fallback").class(cn("flex size-full items-center justify-center rounded-full bg-muted text-sm text-muted-foreground group-data-[size=sm]/avatar:text-xs", options.class)));

export const AvatarBadge = styled("span", "avatar-badge", cn("absolute right-0 bottom-0 z-10 inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground bg-blend-color ring-2 ring-background select-none", "group-data-[size=sm]/avatar:size-2 group-data-[size=sm]/avatar:[&>svg]:hidden", "group-data-[size=default]/avatar:size-2.5 group-data-[size=default]/avatar:[&>svg]:size-2", "group-data-[size=lg]/avatar:size-3 group-data-[size=lg]/avatar:[&>svg]:size-2"));
export const AvatarGroup = styled("div", "avatar-group", "group/avatar-group flex -space-x-2 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background");
export const AvatarGroupCount = styled("div", "avatar-group-count", "relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm text-muted-foreground ring-2 ring-background group-has-data-[size=lg]/avatar-group:size-10 group-has-data-[size=sm]/avatar-group:size-6 [&>svg]:size-4 group-has-data-[size=lg]/avatar-group:[&>svg]:size-5 group-has-data-[size=sm]/avatar-group:[&>svg]:size-3");
