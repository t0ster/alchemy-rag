import { textsIn } from "@lad2/texts/texts";
import { Effect, Schema } from "effect";
import { Command, Head, Mount, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { ChevronLeft, ChevronRight, House, Moon, Sun } from "lucide";
import { cn, Icon } from "#components/ui/lib/ui";
import { AppRoute } from "#routes";
import { Button, ButtonLink } from "#components/ui/button";
import { Separator } from "#components/ui/separator";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInput, SidebarInset,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarState, sidebarStart, SidebarTrigger,
} from "#components/ui/sidebar";
import type { Entry } from "./demo.ts";
import { Preview } from "./Preview.ts";
import { sections } from "./registry.ts";

// The gallery is in English.
const t = textsIn("en");

const GalleryMessage = UiSchema.TaggedEnum({
  ChangedSidebar: { sidebar: SidebarState },
  UpdatedFilter: { filter: Schema.String },
  ReadTheme: { dark: Schema.Boolean },
  ClickedTheme: {},
});

/** `index.html` picks the theme before the first paint. */
const ReadTheme = Mount.make("ReadTheme", {}, () =>
  Effect.sync(() => document.documentElement.classList.contains("dark")),
);

const SetTheme = Command.make("SetTheme", { args: { dark: Schema.Boolean } }, ({ dark }) =>
  Effect.sync(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }),
);

export const Gallery = Html.component({
  name: "Gallery",
  props: Schema.Struct({ section: Schema.Literals(["screens", "blocks", "components", "ai-elements"]), name: Schema.NullOr(Schema.String) }),
  model: Schema.Struct({ sidebar: SidebarState, filter: Schema.String, dark: Schema.Boolean }),
  message: GalleryMessage,
}).make({
  init: () => ({ sidebar: sidebarStart, filter: "", dark: false }),
  update: {
    ChangedSidebar: ($, { sidebar }) => $.evolve({ sidebar }),
    UpdatedFilter: ($, { filter }) => $.evolve({ filter }),
    ReadTheme: ($, { dark }) => $.evolve({ dark }),
    ClickedTheme: ($) =>
      $.evolve({ dark: !$.model.dark }).run(SetTheme.make({ dark: !$.model.dark }).pipe(Command.asNoop)),
  },
  head: ({ props }) => [
    Head.title(
      props.name === null
        ? sections[props.section].title
        : (sections[props.section].entries.find(([name]) => name === props.name)?.[1].title ?? "Not found"),
    ),
  ],
  view: (h, model) => {
    const { name, section } = h.props;
    const { description, entries, href, title } = sections[section];
    const sidebar = {
      state: model.sidebar,
      onChange: (sidebar: SidebarState) => GalleryMessage.ChangedSidebar({ sidebar }),
    };
    const matching = (list: typeof entries) =>
      list.filter(([, { title }]) => title.toLowerCase().includes(model.filter.trim().toLowerCase()));
    const shown = matching(entries);
    const at = entries.findIndex(([key]) => key === name);
    const entry = entries[at];
    return SidebarProvider(h, sidebar).children(
      Sidebar(h, sidebar, { t }).children(
        SidebarHeader(h).children(
          h.a.attr("href", AppRoute.Gallery.href()).class("px-2 py-1 font-semibold").children("lad2 / ui"),
          SidebarInput(h, {
            value: model.filter,
            placeholder: "Filter components...",
            onUpdate: (filter) => GalleryMessage.UpdatedFilter({ filter }),
          }).attr("aria-label", "Filter components"),
        ),
        SidebarContent(h).children(
          (["screens", "blocks", "ai-elements", "components"] as const).map((group) => SidebarGroup(h).key(group).children(
            SidebarGroupLabel(h, { element: h.a.attr("href", sections[group].index) }).children(sections[group].title),
            SidebarGroupContent(h).children(
              SidebarMenu(h, { class: "gap-0.5" }).children(
                matching(sections[group].entries).map(([key, { title }]) =>
                  SidebarMenuItem(h).key(key).children(
                    SidebarMenuButton(h, {
                      size: "sm",
                      isActive: group === section && key === name,
                      element: h.a
                        .attrs({
                          href: sections[group].href(key),
                          "aria-current": group === section && key === name ? "page" : undefined,
                        })
                        .on("click", GalleryMessage.ChangedSidebar({ sidebar: { ...model.sidebar, openMobile: false } })),
                    }).children(h.span(title)),
                  ),
                ),
              ),
            ),
          )),
        ),
      ),
      SidebarInset(h, { class: "min-w-0" }).children(
        h.header.class("sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur").children(
          SidebarTrigger(h, sidebar, { class: "-ml-1", t }),
          Separator(h, { orientation: "vertical", class: "mr-1 data-vertical:h-4 data-vertical:self-center" }),
          h.span.class("truncate text-sm font-medium").children(entry?.[1].title ?? title),
          h.div.class("ml-auto flex items-center gap-1").children(
            ButtonLink(h, { variant: "ghost", size: "icon-sm" })
              .attrs({ href: AppRoute.Counter.href(), "aria-label": "Counter" })
              .children(Icon(h, House)),
            Button(h, { variant: "ghost", size: "icon-sm", onPress: GalleryMessage.ClickedTheme() })
              .attr("aria-label", model.dark ? "Use the light theme" : "Use the dark theme")
              .onMount(ReadTheme().pipe(Mount.map((dark) => GalleryMessage.ReadTheme({ dark }))))
              .children(Icon(h, model.dark ? Sun : Moon)),
          ),
        ),
        (section === "screens" || section === "blocks") && (name === null || entry !== undefined)
          ? h.div.key(`${section}/${name}`).class("flex w-full flex-col gap-12 p-4 md:p-8").children(
              name === null && heading(h, title, description),
              (entry === undefined ? shown : [entry]).map(([name]) => Preview(h, { key: name, props: { section, name } })),
            )
          : name === null
          ? h.div.class("mx-auto w-full max-w-7xl p-4 md:p-8").children(
              heading(h, title, description),
              h.div.class("mt-8 columns-1 gap-4 lg:columns-2 2xl:columns-3").children(
                shown.map(([key, { examples, title }]) =>
                  h.section.key(`${section}/${key}`).class("mb-4 break-inside-avoid rounded-xl border").children(
                    h.h2.children(
                      h.a
                        .attr("href", href(key))
                        .class("flex items-center justify-between border-b px-4 py-2 text-sm font-medium hover:underline")
                        .children(title, Icon(h, ChevronRight, { class: "size-4 text-muted-foreground" })),
                    ),
                    frame(h, examples[0]!, "min-h-32 p-6"),
                  ),
                ),
              ),
            )
          : entry === undefined
            ? h.div.class("p-8").children(heading(h, "Component not found", `There is no component called “${name}”.`))
            : h.div.key(`${section}/${entry[0]}`).class("mx-auto w-full max-w-4xl p-4 md:p-8").children(
                heading(h, entry[1].title, entry[1].description),
                entry[1].examples.map((example) =>
                  h.section.key(example.name).class("mt-8").children(
                    h.h2.class("mb-3 text-sm font-medium text-muted-foreground").children(example.name),
                    h.div.class("rounded-xl border").children(frame(h, example, "min-h-[300px] p-4 sm:p-10")),
                  ),
                ),
                h.nav.attr("aria-label", title).class("mt-10 flex justify-between gap-2").children(
                  ...([-1, 1] as const).map((step) => {
                    const next = entries[at + step];
                    return next === undefined
                      ? h.span
                      : ButtonLink(h, { variant: "secondary", size: "sm" })
                          .attr("href", href(next[0]))
                          .children(
                            step === -1 && Icon(h, ChevronLeft),
                            next[1].title,
                            step === 1 && Icon(h, ChevronRight),
                          );
                  }),
                ),
              ),
      ),
    );
  },
});

const heading = <M>(h: Html.H<M>, title: string, text: string) =>
  h.div.children(
    h.h1.class("scroll-m-20 text-3xl font-semibold tracking-tight").children(title),
    h.p.class("mt-1.5 text-[1.05rem] text-balance text-muted-foreground").children(text),
  );

const frame = <M>(h: Html.H<M>, { demo, flush }: Entry["examples"][number], padding: string) =>
  h.div.class(cn("flex items-center justify-center", flush ? "" : padding)).children(demo(h, {}));
