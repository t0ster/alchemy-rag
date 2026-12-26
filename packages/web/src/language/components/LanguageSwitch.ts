import { Language as LanguageCode, languages } from "@lad2/texts/Language";
import { textsIn } from "@lad2/texts/texts";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { ChevronDown, Globe } from "lucide";
import { Button } from "#components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  dropdownMenuProps,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "#components/ui/dropdown-menu";
import { Icon, menuEvents } from "#components/ui/lib/ui";
import { Language, LanguageMessage } from "./Language.ts";

const LanguageSwitchMessage = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
  Picked: { language: LanguageCode },
});

const isLanguage = Schema.is(LanguageCode);

/** A menu of the site's languages, each in its own words, with a tick at the one in use. */
export const LanguageSwitch = Html.component({
  name: "LanguageSwitch",
  model: Schema.Struct({ open: Schema.Boolean }),
  message: LanguageSwitchMessage,
  reads: { language: Language },
}).make({
  init: () => ({ open: false }),
  update: {
    ChangedOpen: ($, { open }) => $.evolve({ open }),
    // Picking an item leaves the menu open by itself, so it's closed here.
    Picked: ($, { language }) => $.evolve({ open: false }).send(Language, LanguageMessage.Chose({ language })),
  },
  view: (h, { open }) => {
    const { language } = h.reads;
    return DropdownMenu(h, {
      props: {
        ...dropdownMenuProps,
        align: "end",
        open,
        items: LanguageCode.literals.map((value) => ({ value, label: languages[value], checked: value === language })),
      },
      onEmit: menuEvents<typeof LanguageSwitchMessage.Type | undefined>(
        (open) => LanguageSwitchMessage.ChangedOpen({ open }),
        ({ value }) => (isLanguage(value) ? LanguageSwitchMessage.Picked({ language: value }) : undefined),
      ),
      view: (menu) =>
        h.div(
          DropdownMenuTrigger(h, menu, Button(h, { variant: "ghost", size: "sm" }))
            // A screen reader hears what the button is for, then the language in use.
            .attr("aria-label", `${textsIn(language)("app.language")}: ${languages[language]}`)
            .children(Icon(h, Globe), languages[language], Icon(h, ChevronDown, { class: "opacity-60" })),
          DropdownMenuContent(h, menu, { class: "w-40" }).children(
            DropdownMenuRadioGroup(h, menu).children(
              // Each name is read out in its own language.
              LanguageCode.literals.map((value) =>
                DropdownMenuRadioItem(h, menu, { value }).attr("lang", value).children(languages[value]),
              ),
            ),
          ),
        ),
    });
  },
});
