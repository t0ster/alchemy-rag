import { ChevronDown, ChevronLeft, ChevronRight } from "lucide";
import * as DateTime from "effect/DateTime";
import type { Html } from "effect/ui/html";
import type { Calendar as KitCalendar, RangeCalendar } from "effect/ui/kit";
import { cn, Icon, type Parts, type Styled } from "../../lib/ui.ts";
import { Button, type ButtonOptions, buttonVariants } from "./button.ts";

export { Calendar, RangeCalendar } from "effect/ui/kit";

type CalendarParts = Parts<typeof KitCalendar> | Parts<typeof RangeCalendar>;

const day = (date: DateTime.DateTime) => DateTime.toEpochMillis(DateTime.removeTime(date));

export interface CalendarOptions<M> extends Styled {
  /** The value of the calendar around it. */
  readonly value:
    | DateTime.DateTime
    | { readonly start: DateTime.DateTime; readonly end: DateTime.DateTime }
    | null;
  readonly today: DateTime.DateTime;
  readonly locale?: string;
  readonly buttonVariant?: ButtonOptions<M>["variant"];
  readonly showOutsideDays?: boolean;
  readonly showWeekNumber?: boolean;
  /** `"dropdown"` draws month and year lists, whose picks come back through `onMonth`. */
  readonly captionLayout?: "label" | "dropdown";
  readonly years?: readonly [from: number, to: number];
  readonly onMonth?: (month: DateTime.Utc) => M;
}

/** The markup and classes react-day-picker gives shadcn's `Calendar`. */
export const CalendarRoot = <M>(h: Html.H<M>, calendar: CalendarParts, options: CalendarOptions<M>) => {
  const { buttonVariant = "ghost", captionLayout = "label", locale = "en-US", showOutsideDays = true } = options;
  const value = options.value;
  const start = value === null ? null : day(DateTime.isDateTime(value) ? value : value.start);
  const end = value === null ? null : day(DateTime.isDateTime(value) ? value : value.end);
  const single = value === null || DateTime.isDateTime(value);
  // While a range is being drawn, the kit marks the draft on the day buttons.
  const drafting = "anchor" in calendar && calendar.anchor !== null;
  const navigation = buttonVariants({ variant: buttonVariant });
  return calendar
    .root(h.div.attr("data-slot", "calendar").class(cn("group/calendar bg-background p-2 [--cell-radius:var(--radius-md)] [--cell-size:--spacing(7)] in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent", "w-fit", options.class)))
    .children(
      h.div.class("relative flex flex-col gap-4 md:flex-row").children(
        h.nav.class("absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1").attr("aria-label", "Month").children(
          calendar
            .previous(h.button.class(cn(navigation, "size-(--cell-size) p-0 select-none aria-disabled:opacity-50", "z-10")))
            .children(Icon(h, ChevronLeft, { class: "rtl:rotate-180" })),
          calendar
            .next(h.button.class(cn(navigation, "size-(--cell-size) p-0 select-none aria-disabled:opacity-50", "z-10")))
            .children(Icon(h, ChevronRight, { class: "rtl:rotate-180" })),
        ),
        calendar.months.map((month) => {
          const shown = DateTime.toPartsUtc(month.month);
          const goTo = (year: number, index: number) =>
            options.onMonth!(DateTime.makeUnsafe({ year, month: index, day: 1 }));
          return h.div
            .key(DateTime.formatIsoDate(month.month))
            .class("flex w-full flex-col gap-4")
            .children(
              h.div.class("flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)").children(
                captionLayout === "label" || options.onMonth === undefined
                  ? month
                      .heading(h.span.class(cn("font-medium select-none", "cn-calendar-caption text-sm")))
                      .children(month.title)
                  : h.div.class("flex h-(--cell-size) w-full items-center justify-center gap-1.5 text-sm font-medium").children(
                      month.heading(h.span.class("sr-only")).children(month.title),
                      Dropdown(h, {
                        label: "Choose the month",
                        value: String(shown.month),
                        items: Array.from({ length: 12 }, (_, index) => ({
                          value: String(index + 1),
                          label: DateTime.formatUtc(DateTime.makeUnsafe({ year: 2024, month: index + 1, day: 1 }), {
                            locale,
                            month: "short",
                          }),
                        })),
                        onUpdate: (picked) => goTo(shown.year, Number(picked)),
                      }),
                      Dropdown(h, {
                        label: "Choose the year",
                        value: String(shown.year),
                        items: years(options.years ?? [shown.year - 10, shown.year + 10]).map((year) => ({
                          value: String(year),
                          label: String(year),
                        })),
                        onUpdate: (picked) => goTo(Number(picked), shown.month),
                      }),
                    ),
              ),
              month.grid(h.table.class("w-full border-collapse")).children(
                h.thead(
                  h.tr.class("flex").children(
                    options.showWeekNumber && h.th.class("w-(--cell-size) select-none").children(h.span.class("sr-only").children("Week")),
                    calendar.weekdays.map((weekday, index) =>
                      calendar.weekday({ element: h.th.class("flex-1 rounded-(--cell-radius) text-[0.8rem] font-normal text-muted-foreground select-none"), index }).children(weekday.short.slice(0, 2)),
                    ),
                  ),
                ),
                h.tbody(
                  month.weeks.map((week) =>
                    h.tr
                      .key(DateTime.formatIsoDate(week[0]!))
                      .class("mt-2 flex w-full")
                      .children(
                        options.showWeekNumber &&
                          h.td
                            .class("text-[0.8rem] text-muted-foreground select-none")
                            .children(
                              h.div.class("flex size-(--cell-size) items-center justify-center text-center").children(String(isoWeek(week[0]!))),
                            ),
                        week.map((date) => {
                          const at = day(date);
                          const outside = DateTime.toPartsUtc(date).month !== shown.month;
                          const hidden = outside && !showOutsideDays;
                          const selected = !drafting && start !== null && end !== null && at >= start && at <= end;
                          const isStart = selected && !single && at === start;
                          const isEnd = selected && !single && at === end;
                          return month
                            .cell({
                              element: h.td
                                .attrs({
                                  "data-selected": selected ? "true" : undefined,
                                  "data-outside": outside ? "true" : undefined,
                                })
                                .class(
                                  cn(
                                    "group/day relative aspect-square h-full w-full rounded-(--cell-radius) p-0 text-center select-none [&:last-child[data-selected=true]_button]:rounded-r-(--cell-radius)",
                                    options.showWeekNumber ? "[&:nth-child(2)[data-selected=true]_button]:rounded-l-(--cell-radius)" : "[&:first-child[data-selected=true]_button]:rounded-l-(--cell-radius)",
                                    at === day(options.today) && "rounded-(--cell-radius) bg-muted text-foreground data-[selected=true]:rounded-none",
                                    outside && "text-muted-foreground aria-selected:text-muted-foreground",
                                    isStart && start !== end && "relative isolate z-0 rounded-l-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:right-0 after:w-4 after:bg-muted",
                                    isEnd && start !== end && "relative isolate z-0 rounded-r-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:left-0 after:w-4 after:bg-muted",
                                    selected && !single && !isStart && !isEnd && "rounded-none",
                                    "has-disabled:opacity-50 has-disabled:text-muted-foreground",
                                    hidden && "invisible",
                                  ),
                                ),
                              date,
                            })
                            .children(
                              month
                                .day({
                                  element: Button(h, {
                                    variant: "ghost",
                                    size: "icon",
                                    class: "relative isolate z-10 flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 border-0 leading-none font-normal group-data-[focused=true]/day:relative group-data-[focused=true]/day:z-10 group-data-[focused=true]/day:border-ring group-data-[focused=true]/day:ring-[3px] group-data-[focused=true]/day:ring-ring/50 data-range-end:rounded-(--cell-radius) data-range-end:rounded-r-(--cell-radius) data-range-end:bg-primary data-range-end:text-primary-foreground data-in-range:not-data-range-start:not-data-range-end:rounded-none data-in-range:not-data-range-start:not-data-range-end:bg-muted data-in-range:not-data-range-start:not-data-range-end:text-foreground data-range-start:rounded-(--cell-radius) data-range-start:rounded-l-(--cell-radius) data-range-start:bg-primary data-range-start:text-primary-foreground data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground dark:hover:text-foreground [&>span]:text-xs [&>span]:opacity-70",
                                  }).attrs({
                                    "data-day": DateTime.formatIsoDateUtc(date),
                                    "data-selected-single": String(selected && single),
                                  }),
                                  date,
                                })
                                .children(calendar.dayNumber(date)),
                            );
                        }),
                      ),
                  ),
                ),
              ),
            );
        }),
      ),
    );
};

const years = ([from, to]: readonly [number, number]) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

const isoWeek = (date: DateTime.DateTime) => {
  const parts = DateTime.toPartsUtc(date);
  const thursday = day(date) + (4 - (parts.weekDay || 7)) * 86_400_000;
  const first = DateTime.toEpochMillis(
    DateTime.makeUnsafe({ year: DateTime.toPartsUtc(DateTime.makeUnsafe(thursday)).year, month: 1, day: 1 }),
  );
  return Math.floor((thursday - first) / 604_800_000) + 1;
};

const Dropdown = <M>(
  h: Html.H<M>,
  options: {
    readonly label: string;
    readonly value: string;
    readonly items: ReadonlyArray<{ readonly value: string; readonly label: string }>;
    readonly onUpdate: (value: string) => M;
  },
) =>
  h.span.class(cn("cn-calendar-dropdown-root relative rounded-(--cell-radius)", "z-10")).children(
    h.select
      .attr("aria-label", options.label)
      .class("absolute inset-0 bg-popover opacity-0")
      .value(options.value)
      .on("change", ({ value }) => options.onUpdate(value))
      .children(options.items.map((item) => h.option.attr("value", item.value).children(item.label))),
    h.span
      .class(cn("font-medium select-none", "cn-calendar-caption-label flex items-center gap-1 rounded-(--cell-radius) text-sm [&>svg]:size-3.5 [&>svg]:text-muted-foreground"))
      .attr("aria-hidden", "true")
      .children(options.items.find((item) => item.value === options.value)?.label, Icon(h, ChevronDown)),
  );
