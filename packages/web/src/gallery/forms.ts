import * as DateTime from "effect/DateTime";
import * as Redacted from "effect/Redacted";
import { ArrowUp, Check, ChevronDown, Mail, Search } from "lucide";
import { Icon, popupEvents } from "../lib/ui.ts";
import { Button } from "../components/ui/button.ts";
import { Calendar, CalendarRoot, RangeCalendar } from "../components/ui/calendar.ts";
import { Card } from "../components/ui/card.ts";
import { Checkbox, CheckboxRoot } from "../components/ui/checkbox.ts";
import {
  Combobox, ComboboxChip, ComboboxChips, ComboboxChipsInput, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem,
  ComboboxList, comboboxProps,
} from "../components/ui/combobox.ts";
import {
  Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSeparator, FieldSet, FieldTitle,
} from "../components/ui/field.ts";
import { FormDescription, FormField, FormItem, FormLabel, FormMessage, Form } from "../components/ui/form.ts";
import {
  InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, InputGroupText, InputGroupTextarea,
} from "../components/ui/input-group.ts";
import { InputOTP, InputOTPGroup, InputOTPRoot, InputOTPSeparator, InputOTPSlot } from "../components/ui/input-otp.ts";
import { Input } from "../components/ui/input.ts";
import { Label } from "../components/ui/label.ts";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "../components/ui/native-select.ts";
import { Popover, PopoverContent, popoverProps, PopoverTrigger } from "../components/ui/popover.ts";
import { RadioGroup, RadioGroupItem, RadioGroupRoot } from "../components/ui/radio-group.ts";
import {
  Select, SelectContent, SelectGroup, SelectItem, SelectLabel, selectProps, SelectSeparator, SelectTrigger, SelectValue,
} from "../components/ui/select.ts";
import { Slider, SliderRoot } from "../components/ui/slider.ts";
import { Spinner } from "../components/ui/spinner.ts";
import { Switch } from "../components/ui/switch.ts";
import { Textarea } from "../components/ui/textarea.ts";
import { demo, type Entry } from "./demo.ts";

const date = (iso: string) => DateTime.makeUnsafe(`${iso}T00:00:00Z`);
const today = DateTime.removeTime(DateTime.nowUnsafe());
const month = DateTime.startOf(today, "month");

const frameworks = ["Next.js", "SvelteKit", "Nuxt.js", "Remix", "Astro"].map((label) => ({ value: label, label }));
const fruits = [
  { group: "Fruits", value: "apple", label: "Apple" },
  { group: "Fruits", value: "banana", label: "Banana" },
  { group: "Fruits", value: "blueberry", label: "Blueberry" },
  { group: "Fruits", value: "grapes", label: "Grapes" },
  { group: "Vegetables", value: "carrot", label: "Carrot" },
  { group: "Vegetables", value: "leek", label: "Leek" },
  { group: "Vegetables", value: "spinach", label: "Spinach", disabled: true },
];
const plans = [
  ["default", "Default", "Standard spacing for most use cases."],
  ["comfortable", "Comfortable", "More space between elements."],
  ["compact", "Compact", "Minimal spacing for dense layouts."],
] as const;

export const forms = {
  calendar: {
    title: "Calendar",
    description: "A calendar component that allows users to select a date or a range of dates.",
    examples: [
      {
        name: "Single, with month and year lists",
        demo: demo("Calendar", { value: today as DateTime.Utc | null, month }, (h, model, set) =>
          Calendar(h, {
            props: { value: model.value, month: model.month, today },
            onEmit: { Picked: ({ date }) => set({ value: date }), RequestedMonth: ({ month }) => set({ month }) },
            view: (calendar) =>
              CalendarRoot(h, calendar, {
                value: model.value,
                today,
                captionLayout: "dropdown",
                onMonth: (month) => set({ month }),
                class: "rounded-lg border",
              }),
          }),
        ),
      },
      {
        name: "Range",
        demo: demo(
          "CalendarRange",
          { value: { start: date("2026-06-09"), end: date("2026-06-26") } as { start: DateTime.Utc; end: DateTime.Utc } | null, month: date("2026-06-01") },
          (h, model, set) =>
            RangeCalendar(h, {
              props: { value: model.value, month: model.month, today, months: 2 },
              onEmit: {
                Picked: ({ end, start }) => set({ value: { start, end } }),
                RequestedMonth: ({ month }) => set({ month }),
              },
              view: (calendar) =>
                Card(h, { class: "p-0" }).children(CalendarRoot(h, calendar, { value: model.value, today })),
            }),
        ),
      },
      {
        name: "Week numbers",
        demo: demo("CalendarWeeks", { value: today as DateTime.Utc | null, month }, (h, model, set) =>
          Calendar(h, {
            props: { value: model.value, month: model.month, today, firstDayOfWeek: 1 },
            onEmit: { Picked: ({ date }) => set({ value: date }), RequestedMonth: ({ month }) => set({ month }) },
            view: (calendar) =>
              CalendarRoot(h, calendar, { value: model.value, today, showWeekNumber: true, class: "rounded-lg border" }),
          }),
        ),
      },
    ],
  },
  checkbox: {
    title: "Checkbox",
    description: "A control that allows the user to toggle between checked and not checked.",
    examples: [
      {
        name: "Default",
        demo: demo("Checkbox", { terms: false, updates: true }, (h, model, set) => {
          const box = (name: "terms" | "updates", disabled = false) =>
            Checkbox(h, {
              key: name + String(disabled),
              props: { checked: disabled ? false : model[name], disabled },
              onEmit: { Toggled: ({ checked }) => set({ [name]: checked }) },
              view: (checkbox) => CheckboxRoot(h, checkbox, { element: h.button.attr("id", `checkbox-${name}-${disabled}`) }),
            });
          return FieldGroup(h, { class: "max-w-sm" }).children(
            Field(h, { orientation: "horizontal" }).children(
              box("terms"),
              FieldLabel(h, { for: "checkbox-terms-false" }).children("Accept terms and conditions"),
            ),
            Field(h, { orientation: "horizontal" }).children(
              box("updates"),
              FieldContent(h).children(
                FieldLabel(h, { for: "checkbox-updates-false" }).children("Email me updates"),
                FieldDescription(h).children("By clicking this checkbox, you agree to receive one email a month."),
              ),
            ),
            Field(h, { orientation: "horizontal", disabled: true }).children(
              box("terms", true),
              FieldLabel(h, { for: "checkbox-terms-true" }).children("Enable notifications"),
            ),
          );
        }),
      },
    ],
  },
  combobox: {
    title: "Combobox",
    description: "Autocomplete input with a list of suggestions.",
    examples: [
      {
        name: "Default",
        demo: demo("Combobox", { open: false, value: null as string | null, text: "" }, (h, model, set) =>
          Combobox(h, {
            props: { ...comboboxProps, open: model.open, value: model.value, inputValue: model.text, items: frameworks },
            onEmit: {
              ...popupEvents((open) => set({ open })),
              Picked: ({ value }) => set({ value: typeof value === "string" ? value : null }),
              RequestedInputValue: ({ inputValue }) => set({ text: inputValue }),
              Highlighted: () => undefined,
            },
            view: (combobox) =>
              h.div.class("w-full max-w-xs").children(
                ComboboxInput(h, combobox, {
                  placeholder: "Select a framework",
                  showClear: true,
                  element: h.input.attr("aria-label", "Framework"),
                }),
                ComboboxContent(h, combobox).children(
                  ComboboxEmpty(h, combobox).children("No items found."),
                  ComboboxList(h, combobox).children(
                    combobox.items.map((item) => ComboboxItem(h, combobox, { value: item.value }).key(item.value).children(item.label)),
                  ),
                ),
              ),
          }),
        ),
      },
      {
        name: "Multiple, with chips",
        demo: demo("ComboboxChips", { open: false, value: ["Next.js"] as ReadonlyArray<string>, text: "" }, (h, model, set) =>
          Combobox(h, {
            props: { ...comboboxProps, open: model.open, value: model.value, multiple: true, inputValue: model.text, items: frameworks },
            onEmit: {
              ...popupEvents((open) => set({ open })),
              Picked: ({ value }) => set({ value: Array.isArray(value) ? value : [] }),
              RequestedInputValue: ({ inputValue }) => set({ text: inputValue }),
              Highlighted: () => undefined,
            },
            view: (combobox) =>
              h.div.class("w-full max-w-xs").children(
                ComboboxChips(h, combobox, { class: "w-full" }).children(
                  model.value.map((value) => ComboboxChip(h, combobox, { value, label: value }).key(value)),
                  ComboboxChipsInput(h, combobox, { placeholder: "Add framework" }).attr("aria-label", "Frameworks"),
                ),
                ComboboxContent(h, combobox, { chips: true }).children(
                  ComboboxEmpty(h, combobox).children("No items found."),
                  ComboboxList(h, combobox).children(
                    combobox.items.map((item) => ComboboxItem(h, combobox, { value: item.value }).key(item.value).children(item.label)),
                  ),
                ),
              ),
          }),
        ),
      },
    ],
  },
  "date-picker": {
    title: "Date Picker",
    description: "A date picker built from the popover and the calendar.",
    examples: [
      {
        name: "Default",
        demo: demo("DatePicker", { open: false, value: null as DateTime.Utc | null, month }, (h, model, set) =>
          Popover(h, {
            props: { ...popoverProps, align: "start", open: model.open },
            onEmit: popupEvents((open) => set({ open })),
            view: (popover) =>
              h.div(
                PopoverTrigger(
                  h,
                  popover,
                  Button(h, { variant: "outline", class: "w-[212px] justify-between text-left font-normal data-[empty=true]:text-muted-foreground" })
                    .attr("data-empty", String(model.value === null)),
                ).children(
                  model.value === null ? "Pick a date" : DateTime.formatUtc(model.value, { locale: "en-US", dateStyle: "long" }),
                  Icon(h, ChevronDown).attr("data-icon", "inline-end"),
                ),
                PopoverContent(h, popover, { class: "w-auto p-0" })?.children(
                  Calendar(h, {
                    props: { value: model.value, month: model.month, today },
                    onEmit: {
                      Picked: ({ date }) => set({ value: date, open: false }),
                      RequestedMonth: ({ month }) => set({ month }),
                    },
                    view: (calendar) => CalendarRoot(h, calendar, { value: model.value, today }),
                  }),
                ),
              ),
          }),
        ),
      },
    ],
  },
  field: {
    title: "Field",
    description: "Combine labels, controls, and help text to compose accessible form fields and grouped inputs.",
    examples: [
      {
        name: "Payment form",
        demo: demo("Field", { name: "", card: "", month: "01", same: true, comments: "" }, (h, model, set) =>
          h.form.class("w-full max-w-md").children(
            FieldGroup(h).children(
              FieldSet(h).children(
                FieldLegend(h).children("Payment Method"),
                FieldDescription(h).children("All transactions are secure and encrypted"),
                FieldGroup(h).children(
                  Field(h).children(
                    FieldLabel(h, { for: "field-name" }).children("Name on Card"),
                    Input(h, { value: model.name, placeholder: "Evil Rabbit", onUpdate: (name) => set({ name }) }).attr("id", "field-name"),
                  ),
                  Field(h).children(
                    FieldLabel(h, { for: "field-card" }).children("Card Number"),
                    Input(h, { value: model.card, placeholder: "1234 5678 9012 3456", onUpdate: (card) => set({ card }) }).attrs({ id: "field-card", "aria-describedby": "field-card-help" }),
                    FieldDescription(h).attr("id", "field-card-help").children("Enter your 16-digit card number"),
                  ),
                  Field(h).children(
                    FieldLabel(h, { for: "field-month" }).children("Month"),
                    NativeSelect(h, {
                      value: model.month,
                      element: h.select.attr("id", "field-month"),
                      onUpdate: (month) => set({ month }),
                    }).children(["01", "02", "03", "04", "05", "06"].map((value) => NativeSelectOption(h).attr("value", value).children(value))),
                  ),
                ),
              ),
              FieldSeparator(h),
              FieldSet(h).children(
                FieldLegend(h).children("Billing Address"),
                FieldDescription(h).children("The billing address associated with your payment method"),
                Field(h, { orientation: "horizontal" }).children(
                  Checkbox(h, {
                    props: { checked: model.same },
                    onEmit: { Toggled: ({ checked }) => set({ same: checked }) },
                    view: (checkbox) => CheckboxRoot(h, checkbox, { element: h.button.attr("id", "field-same") }),
                  }),
                  FieldLabel(h, { for: "field-same", class: "font-normal" }).children("Same as shipping address"),
                ),
              ),
              Field(h).children(
                FieldLabel(h, { for: "field-comments" }).children("Comments"),
                Textarea(h, {
                  value: model.comments,
                  placeholder: "Add any additional comments",
                  class: "resize-none",
                  onUpdate: (comments) => set({ comments }),
                }).attr("id", "field-comments"),
              ),
              Field(h, { orientation: "horizontal" }).children(
                Button(h).children("Submit"),
                Button(h, { variant: "outline" }).children("Cancel"),
              ),
            ),
          ),
        ),
      },
      {
        name: "Error and separator",
        demo: demo("FieldError", { email: "not-an-email" }, (h, { email }, set) => {
          const invalid = !/^\S+@\S+\.\S+$/.test(email);
          return FieldGroup(h, { class: "max-w-xs" }).children(
            Field(h, { invalid }).children(
              FieldLabel(h, { for: "field-email" }).children("Email"),
              Input(h, { type: "email", value: email, onUpdate: (email) => set({ email }) }).attrs({
                id: "field-email",
                "aria-invalid": invalid ? "true" : undefined,
                "aria-describedby": invalid ? "field-email-error" : undefined,
              }),
              FieldError(h, { id: "field-email-error", errors: invalid ? ["Enter a valid email address."] : [] }),
            ),
            FieldSeparator(h, { text: "Or continue with" }),
            Button(h, { variant: "outline" }).children("Login with GitHub"),
          );
        }),
      },
    ],
  },
  form: {
    title: "Form",
    description: "Building forms with labels, descriptions and validation messages.",
    examples: [
      {
        name: "Default",
        demo: demo("Form", { username: "", tried: false, sent: false }, (h, model, set) => {
          const invalid = model.tried && model.username.trim().length < 2;
          return Form(h, {
            onEmit: () => set({ tried: true, sent: model.username.trim().length >= 2 }),
            view: (form) =>
              form.root(h.form.class("w-full max-w-sm space-y-6")).children(
                FormField(h, {
                  props: { invalid, filled: model.username !== "", described: true },
                  view: (field) =>
                    FormItem(h, field).children(
                      FormLabel(h, field).children("Username"),
                      Input(h, {
                        element: field.control(h.input),
                        placeholder: "shadcn",
                        value: model.username,
                        onUpdate: (username) => set({ username, sent: false }),
                      }),
                      FormDescription(h, field).children("This is your public display name."),
                      FormMessage(h, field)?.children("Username must be at least 2 characters."),
                    ),
                }),
                h.div.class("flex items-center gap-3").children(
                  Button(h, { type: "submit" }).children("Submit"),
                  h.p.attr("role", "status").class("text-sm text-muted-foreground").children(model.sent && `Submitted as ${model.username}.`),
                ),
              ),
          });
        }),
      },
    ],
  },
  input: {
    title: "Input",
    description: "Displays a form input field or a component that looks like an input field.",
    examples: [
      {
        name: "Default",
        demo: demo("Input", { email: "" }, (h, { email }, set) =>
          h.div.class("grid w-full max-w-sm gap-4").children(
            Input(h, { type: "email", placeholder: "Email", value: email, onUpdate: (email) => set({ email }) }).attr("aria-label", "Email"),
            Input(h, { placeholder: "Disabled", disabled: true }).attr("aria-label", "Disabled"),
            Input(h, { placeholder: "Invalid" }).attrs({ "aria-label": "Invalid", "aria-invalid": "true" }),
            h.div.class("grid gap-2").children(
              Label(h).attr("for", "input-picture").children("Picture"),
              Input(h, { type: "file" }).attr("id", "input-picture"),
            ),
          ),
        ),
      },
    ],
  },
  "input-group": {
    title: "Input Group",
    description: "Display additional information or actions to an input or textarea.",
    examples: [
      {
        name: "Default",
        demo: demo("InputGroup", { search: "", message: "" }, (h, model, set) =>
          h.div.class("grid w-full max-w-sm gap-6").children(
            InputGroup(h).children(
              InputGroupInput(h, { value: model.search, placeholder: "Search...", onUpdate: (search) => set({ search }) }).attr("aria-label", "Search"),
              InputGroupAddon(h).children(Icon(h, Search)),
              InputGroupAddon(h, { align: "inline-end" }).children(InputGroupText(h).children("12 results")),
            ),
            InputGroup(h).children(
              InputGroupInput(h, { type: "email", placeholder: "Enter your email" }).attr("aria-label", "Email"),
              InputGroupAddon(h).children(Icon(h, Mail)),
              InputGroupAddon(h, { align: "inline-end" }).children(InputGroupButton(h, { variant: "secondary" }).children("Subscribe")),
            ),
            InputGroup(h).children(
              InputGroupInput(h, { placeholder: "@shadcn", class: "pl-1!" }).attr("aria-label", "Username"),
              InputGroupAddon(h).children(InputGroupText(h).children("https://")),
              InputGroupAddon(h, { align: "inline-end" }).children(
                h.div.class("flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground").children(Icon(h, Check, { class: "size-3" })),
              ),
            ),
            InputGroup(h).children(
              InputGroupTextarea(h, { value: model.message, placeholder: "Ask, Search or Chat...", onUpdate: (message) => set({ message }) }).attr("aria-label", "Message"),
              InputGroupAddon(h, { align: "block-end" }).children(
                InputGroupButton(h, { variant: "ghost" }).children("Auto"),
                InputGroupText(h, { class: "ml-auto" }).children(`${model.message.length} characters`),
                InputGroupButton(h, { variant: "default", class: "rounded-full", size: "icon-xs" })
                  .attr("aria-label", "Send")
                  .children(Icon(h, ArrowUp)),
              ),
            ),
            InputGroup(h).children(
              InputGroupInput(h, { placeholder: "Searching...", disabled: true }).attr("aria-label", "Searching"),
              InputGroupAddon(h, { align: "inline-end" }).children(Spinner(h)),
            ),
          ),
        ),
      },
    ],
  },
  "input-otp": {
    title: "Input OTP",
    description: "Accessible one-time password component with copy paste functionality.",
    examples: [
      {
        name: "Default",
        demo: demo("InputOTP", { value: Redacted.make("") }, (h, { value }, set) =>
          h.div.class("flex flex-col items-center gap-2").children(
            InputOTP(h, {
              props: { value, length: 6 },
              onEmit: { Updated: ({ value }) => set({ value }), Completed: () => undefined, Rejected: () => undefined },
              view: (otp) =>
                InputOTPRoot(h, otp, { label: "One-time password" }).children(
                  InputOTPGroup(h).children([0, 1, 2].map((index) => InputOTPSlot(h, otp, { index }))),
                  InputOTPSeparator(h),
                  InputOTPGroup(h).children([3, 4, 5].map((index) => InputOTPSlot(h, otp, { index }))),
                ),
            }),
            h.div.class("text-center text-sm").children(
              Redacted.value(value) === "" ? "Enter your one-time password." : `You entered: ${Redacted.value(value)}`,
            ),
          ),
        ),
      },
    ],
  },
  "native-select": {
    title: "Native Select",
    description: "A styled native HTML select element with consistent design system integration.",
    examples: [
      {
        name: "Default",
        demo: demo("NativeSelect", { value: "" }, (h, { value }, set) =>
          h.div.class("flex flex-wrap items-center gap-3").children(
            NativeSelect(h, { value, element: h.select.attr("aria-label", "Status"), onUpdate: (value) => set({ value }) }).children(
              [["", "Select status"], ["todo", "Todo"], ["in-progress", "In Progress"], ["done", "Done"], ["cancelled", "Cancelled"]].map(
                ([value, label]) => NativeSelectOption(h).attr("value", value!).children(label),
              ),
            ),
            NativeSelect(h, { size: "sm", element: h.select.attr("aria-label", "Department") }).children(
              NativeSelectOptGroup(h).attr("label", "Engineering").children(
                NativeSelectOption(h).children("Frontend"),
                NativeSelectOption(h).children("Backend"),
              ),
              NativeSelectOptGroup(h).attr("label", "Sales").children(NativeSelectOption(h).children("Sales Rep")),
            ),
          ),
        ),
      },
    ],
  },
  "radio-group": {
    title: "Radio Group",
    description: "A set of checkable buttons where no more than one can be checked at a time.",
    examples: [
      {
        name: "Default",
        demo: demo("RadioGroup", { value: "comfortable" }, (h, { value }, set) =>
          RadioGroup(h, {
            props: { value, items: plans.map(([value]) => ({ value })) },
            onEmit: { Picked: ({ value }) => set({ value }) },
            view: (group) =>
              RadioGroupRoot(h, group, { class: "w-fit" }).attr("aria-label", "Density").children(
                plans.map(([value, title, text]) =>
                  Field(h, { orientation: "horizontal" }).children(
                    RadioGroupItem(h, group, { value, id: `radio-${value}` }),
                    FieldContent(h).children(
                      FieldLabel(h, { for: `radio-${value}` }).children(title),
                      FieldDescription(h).children(text),
                    ),
                  ),
                ),
              ),
          }),
        ),
      },
      {
        name: "Choice cards",
        demo: demo("RadioGroupCards", { value: "compact" }, (h, { value }, set) =>
          RadioGroup(h, {
            props: { value, items: plans.map(([value]) => ({ value })) },
            onEmit: { Picked: ({ value }) => set({ value }) },
            view: (group) =>
              RadioGroupRoot(h, group, { class: "max-w-sm" }).attr("aria-label", "Density").children(
                plans.map(([value, title, text]) =>
                  FieldLabel(h, { for: `radio-card-${value}` }).children(
                    Field(h, { orientation: "horizontal" }).children(
                      FieldContent(h).children(FieldTitle(h).children(title), FieldDescription(h).children(text)),
                      RadioGroupItem(h, group, { value, id: `radio-card-${value}` }),
                    ),
                  ),
                ),
              ),
          }),
        ),
      },
    ],
  },
  select: {
    title: "Select",
    description: "Displays a list of options for the user to pick from, triggered by a button.",
    examples: (["item-aligned", "popper"] as const).map((position) => ({
      name: position === "popper" ? "Below the trigger" : "Default",
      demo: demo(`Select${position}`, { open: false, value: position === "popper" ? "banana" : (null as string | null) }, (h, model, set) =>
        Select(h, {
          props: {
            ...selectProps,
            alignItemWithTrigger: position === "item-aligned",
            open: model.open,
            value: model.value,
            items: fruits,
            placeholder: "Select a fruit",
          },
          onEmit: {
            ...popupEvents((open) => set({ open })),
            Picked: ({ value }) => set({ value: typeof value === "string" ? value : null }),
          },
          view: (select) =>
            h.div(
              SelectTrigger(h, select, { class: "w-[180px]", element: h.button.attr("aria-label", "Fruit") }).children(SelectValue(h, select)),
              SelectContent(h, select).children(
                ["Fruits", "Vegetables"].flatMap((group, index) => [
                  index > 0 && SelectSeparator(h, select),
                  SelectGroup(h, select, { group }).children(
                    SelectLabel(h, select, { group }).children(group),
                    fruits
                      .filter((fruit) => fruit.group === group)
                      .map(({ label, value }) => SelectItem(h, select, { value }).children(label)),
                  ),
                ]),
              ),
            ),
        }),
      ),
    })),
  },
  slider: {
    title: "Slider",
    description: "An input where the user selects a value from within a given range.",
    examples: [
      {
        name: "Default, range and vertical",
        demo: demo("Slider", { volume: 75, range: [25, 60] as ReadonlyArray<number>, level: 40 }, (h, model, set) =>
          h.div.class("flex w-full max-w-sm flex-col items-center gap-10").children(
            Slider(h, {
              key: "single",
              props: { value: model.volume, step: 1 },
              onEmit: { Moved: ({ value }) => set({ volume: Number(value) }), Committed: () => undefined },
              view: (slider) => SliderRoot(h, slider, { labels: ["Volume"] }),
            }),
            Slider(h, {
              key: "range",
              props: { value: [...model.range] },
              onEmit: { Moved: ({ value }) => set({ range: Array.isArray(value) ? value : [value as number] }), Committed: () => undefined },
              view: (slider) => SliderRoot(h, slider, { labels: ["Lowest price", "Highest price"] }),
            }),
            Slider(h, {
              key: "vertical",
              props: { value: model.level, orientation: "vertical" },
              onEmit: { Moved: ({ value }) => set({ level: Number(value) }), Committed: () => undefined },
              view: (slider) => SliderRoot(h, slider, { labels: ["Level"], class: "h-40" }),
            }),
          ),
        ),
      },
    ],
  },
  switch: {
    title: "Switch",
    description: "A control that allows the user to toggle between checked and not checked.",
    examples: [
      {
        name: "Default",
        demo: demo("Switch", { airplane: false, focus: true }, (h, model, set) =>
          FieldGroup(h, { class: "max-w-sm" }).children(
            h.div.class("flex items-center gap-2").children(
              Switch(h, { checked: model.airplane, element: h.button.attr("id", "airplane"), onToggle: (airplane) => set({ airplane }) }),
              Label(h).attr("for", "airplane").children("Airplane Mode"),
            ),
            FieldLabel(h, { for: "focus-mode" }).children(
              Field(h, { orientation: "horizontal" }).children(
                FieldContent(h).children(
                  FieldTitle(h).children("Share across devices"),
                  FieldDescription(h).children("Focus is shared across devices, and turns off when you leave the app."),
                ),
                Switch(h, { checked: model.focus, element: h.button.attr("id", "focus-mode"), onToggle: (focus) => set({ focus }) }),
              ),
            ),
            h.div.class("flex items-center gap-2").children(
              Switch(h, { checked: true, disabled: true, size: "sm", element: h.button.attr("id", "switch-small") }),
              Label(h).attr("for", "switch-small").children("Small, disabled"),
            ),
          ),
        ),
      },
    ],
  },
  textarea: {
    title: "Textarea",
    description: "Displays a form textarea or a component that looks like a textarea.",
    examples: [
      {
        name: "Default",
        demo: demo("Textarea", { text: "" }, (h, { text }, set) =>
          h.div.class("grid w-full max-w-sm gap-2").children(
            Label(h).attr("for", "textarea-message").children("Your message"),
            Textarea(h, { value: text, placeholder: "Type your message here.", onUpdate: (text) => set({ text }) }).attr("id", "textarea-message"),
            h.p.class("text-sm text-muted-foreground").children("Your message will be copied to the support team."),
          ),
        ),
      },
    ],
  },
} satisfies Record<string, Entry>;
