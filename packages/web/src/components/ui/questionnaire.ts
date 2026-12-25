import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Check } from "lucide";
import { cn, Icon, type Styled, styled } from "../../lib/ui.ts";
import { Button, type ButtonOptions } from "./button.ts";

const QuestionnaireRoot = styled("form", "questionnaire", "flex w-full min-w-0 flex-col gap-4");
export const QuestionnaireProgress = styled("div", "questionnaire-progress", "min-h-[1lh] w-fit min-w-[14ch] text-xs font-medium text-muted-foreground tabular-nums");
export const QuestionnaireItem = styled("fieldset", "questionnaire-item", "flex min-w-0 flex-col gap-4 border-0 p-0 outline-none");
export const QuestionnaireTitle = styled("legend", "questionnaire-title", "cn-font-heading text-base leading-snug font-medium text-pretty [&:not(:has(~[data-slot=questionnaire-description]))]:mb-4");
export const QuestionnaireDescription = styled("p", "questionnaire-description", "text-sm text-pretty text-muted-foreground");
export const QuestionnaireChoices = styled("div", "questionnaire-choices", "group/questionnaire-choices grid min-w-0 gap-2");
export const QuestionnaireChoiceDescription = styled("span", "questionnaire-choice-description", "text-muted-foreground");
export const QuestionnaireError = styled("p", "questionnaire-error", "mt-2 text-sm text-destructive", { role: "alert" });
export const QuestionnaireActions = styled("div", "questionnaire-actions", "grid min-h-11 w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 sm:min-h-8");

/** The children go in the label. */
export const QuestionnaireChoice = <M>(
  h: Html.H<M>,
  options: Styled & {
    readonly type: "radio" | "checkbox";
    readonly name: string;
    readonly value: string;
    readonly checked: boolean;
    readonly invalid?: boolean;
    readonly shortcut?: string;
    readonly onToggle: M;
  },
) =>
  h.span.attr("data-slot", "questionnaire-choice-label").class("flex min-w-0 flex-1 flex-col gap-0.5 leading-snug").forward((label) =>
    h.label
      .attrs({
        "data-slot": "questionnaire-choice",
        "data-type": options.type,
        "data-checked": options.checked ? "" : undefined,
        "data-invalid": options.invalid ? "" : undefined,
        "data-shortcut": options.shortcut,
      })
      .class(cn("group/questionnaire-choice relative flex min-h-11 cursor-pointer items-start gap-2.5 rounded-lg border border-input bg-transparent px-3 py-2.5 text-start text-sm transition-colors outline-none select-none hover:bg-muted/50 has-[>input:focus-visible]:border-ring has-[>input:focus-visible]:ring-3 has-[>input:focus-visible]:ring-ring/50 data-invalid:border-destructive dark:bg-input/20 data-checked:border-primary/40 data-checked:bg-muted dark:data-checked:bg-muted", "data-disabled:pointer-events-none data-disabled:cursor-not-allowed data-disabled:opacity-50", options.class))
      .children(
        h.input
          .attrs({ type: options.type, name: options.name, "data-slot": "questionnaire-choice-input", "aria-keyshortcuts": options.shortcut })
          .attr("value", options.value)
          .checked(options.checked)
          .on("change", options.onToggle)
          .class("absolute inset-0 z-10 size-full cursor-pointer opacity-0"),
        h.span.attrs({ "aria-hidden": "true", "data-slot": "questionnaire-choice-indicator" }).class("pointer-events-none relative flex size-4 shrink-0 translate-y-[--spacing(0.45)] items-center justify-center rounded-[4px] border border-input group-has-data-[slot=questionnaire-choice-description]/questionnaire-choice:translate-y-0.5 group-data-[type=radio]/questionnaire-choice:rounded-full group-data-checked/questionnaire-choice:border-primary group-data-checked/questionnaire-choice:bg-primary group-data-checked/questionnaire-choice:text-primary-foreground dark:bg-input/30 dark:group-data-checked/questionnaire-choice:bg-primary").children(
          h.span.attr("data-slot", "questionnaire-choice-indicator-dot").class("hidden size-2 rounded-full bg-primary-foreground group-data-[type=checkbox]/questionnaire-choice:hidden group-data-checked/questionnaire-choice:block"),
          Icon(h, Check, { class: "hidden size-3.5 group-data-[type=radio]/questionnaire-choice:hidden group-data-checked/questionnaire-choice:block" }).attr("data-slot", "questionnaire-choice-indicator-check"),
        ),
        label,
        h.kbd.attrs({ "data-slot": "questionnaire-choice-shortcut", "aria-hidden": "true" }).class("pointer-events-none ms-auto hidden size-5 shrink-0 translate-y-[--spacing(0.45)] items-center justify-center rounded-md border border-input bg-background font-mono text-[0.625rem] leading-none font-medium text-muted-foreground group-has-data-[slot=questionnaire-choice-description]/questionnaire-choice:translate-y-0.5 group-data-[shortcut]/questionnaire-choice:inline-flex").children(options.shortcut ?? ""),
      ),
  );

export const QuestionnaireInput = <M>(
  h: Html.H<M>,
  options: Styled & {
    readonly label: string;
    readonly value: string;
    readonly placeholder?: string | undefined;
    readonly invalid?: boolean;
    readonly onUpdate: (value: string) => M;
  },
) =>
  h.div.attr("data-slot", "questionnaire-input-wrapper").class("group/questionnaire-input relative w-full min-w-0").children(
    h.input
      .attrs({
        "data-slot": "questionnaire-input",
        "aria-label": options.label,
        "aria-invalid": options.invalid ? "true" : undefined,
        placeholder: options.placeholder,
      })
      .value(options.value)
      .on("input", ({ value }) => options.onUpdate(value))
      .class(cn("h-8 min-h-11 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-[color,box-shadow,background-color] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 sm:min-h-0 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40", "selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground", options.class)),
  );

const action = (slot: string, variant: ButtonOptions<never>["variant"], base: string, type: "button" | "submit") =>
  <M>(h: Html.H<M>, options: ButtonOptions<M> = {}) =>
    Button(h, { slot, variant, type, ...options, class: cn(base, options.class) });

export const QuestionnairePrevious = action("questionnaire-previous", "outline", "col-start-1 row-start-1 min-h-11 justify-self-start sm:min-h-0", "button");
export const QuestionnaireSkip = action("questionnaire-skip", "outline", "col-start-2 row-start-1 min-h-11 justify-self-end sm:min-h-0", "button");
export const QuestionnaireNext = action("questionnaire-next", "default", "col-start-3 row-start-1 min-h-11 justify-self-end sm:min-h-0", "submit");
export const QuestionnaireSubmit = action("questionnaire-submit", "default", "col-start-3 row-start-1 min-h-11 justify-self-end sm:min-h-0", "submit");

export const Question = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  description: Schema.optional(Schema.String),
  type: Schema.Literals(["single", "multiple"]),
  choices: Schema.Array(
    Schema.Struct({
      value: Schema.String,
      label: Schema.String,
      description: Schema.optional(Schema.String),
    }),
  ),
  /** Adds a text field for an answer of the reader's own. */
  custom: Schema.optional(Schema.String),
  required: Schema.optional(Schema.Boolean),
});
export type Question = typeof Question.Type;

const Answer = Schema.Struct({ values: Schema.Array(Schema.String), custom: Schema.String });
export const Answers = Schema.Record(Schema.String, Answer);

const none: typeof Answer.Type = { values: [], custom: "" };

export const QuestionnaireEvents = UiSchema.TaggedEnum({ Submitted: { answers: Answers } });

const QuestionnaireMessage = UiSchema.TaggedEnum({
  ToggledChoice: { value: Schema.String },
  PressedKey: { key: Schema.String },
  UpdatedCustom: { value: Schema.String },
  ClickedPrevious: {},
  ClickedSkip: {},
  SubmittedStep: {},
});

/** One question at a time, with its answers kept while the reader moves back and forth. */
export const Questionnaire = Html.component({
  name: "Questionnaire",
  props: Schema.Struct({ questions: Schema.Array(Question), disabled: Schema.optional(Schema.Boolean) }),
  model: Schema.Struct({ step: Schema.Number, answers: Answers, invalid: Schema.Boolean }),
  message: QuestionnaireMessage,
  events: QuestionnaireEvents,
}).make({
  init: () => ({ step: 0, answers: {}, invalid: false }),
  update: ($, message) => {
    const { answers, step } = $.model;
    const question = $.props.questions[step];
    if (question === undefined) return $.model;
    const answer = answers[question.id] ?? none;
    const save = (next: typeof Answer.Type) =>
      $.evolve({ answers: { ...answers, [question.id]: next }, invalid: false });
    const toggle = (value: string) =>
      save(
        question.type === "single"
          ? { values: [value], custom: "" }
          : {
              ...answer,
              values: answer.values.includes(value)
                ? answer.values.filter((picked) => picked !== value)
                : [...answer.values, value],
            },
      );
    const advance = (saved: typeof answers) =>
      step === $.props.questions.length - 1
        ? $.evolve({ answers: saved, invalid: false }).emit(QuestionnaireEvents.Submitted({ answers: saved }))
        : $.evolve({ answers: saved, step: step + 1, invalid: false });
    return QuestionnaireMessage.match(message, {
      ToggledChoice: ({ value }) => toggle(value),
      PressedKey: ({ key }) => {
        const choice = question.choices[Number(key) - 1];
        return choice === undefined ? $.model : toggle(choice.value);
      },
      UpdatedCustom: ({ value }) =>
        save({ values: question.type === "single" && value !== "" ? [] : answer.values, custom: value }),
      ClickedPrevious: () => $.evolve({ step: Math.max(0, step - 1), invalid: false }),
      ClickedSkip: () => advance({ ...answers, [question.id]: none }),
      SubmittedStep: () =>
        question.required && answer.values.length === 0 && answer.custom.trim() === ""
          ? $.evolve({ invalid: true })
          : advance(answers),
    });
  },
  view: (h, { answers, invalid, step }) => {
    const { questions } = h.props;
    const question = questions[step];
    if (question === undefined) return QuestionnaireRoot(h);
    const answer = answers[question.id] ?? none;
    const last = step === questions.length - 1;
    return QuestionnaireRoot(h)
      .on("submit", QuestionnaireMessage.SubmittedStep())
      .children(
        questions.length > 1 &&
          QuestionnaireProgress(h).attr("aria-live", "polite").children(`Question ${step + 1} of ${questions.length}`),
        QuestionnaireItem(h)
          .key(question.id)
          .disabled(h.props.disabled ?? false)
          .children(
            QuestionnaireTitle(h).children(question.title),
            question.description !== undefined && QuestionnaireDescription(h).children(question.description),
            QuestionnaireChoices(h)
              .attrs({ role: question.type === "single" ? "radiogroup" : "group", "aria-label": question.title })
              .on("keydown", ({ key }) => (/^[1-9]$/.test(key) ? QuestionnaireMessage.PressedKey({ key }) : undefined))
              .children(
                question.choices.map((choice, index) =>
                  QuestionnaireChoice(h, {
                    type: question.type === "single" ? "radio" : "checkbox",
                    name: question.id,
                    value: choice.value,
                    checked: answer.values.includes(choice.value),
                    invalid,
                    shortcut: String(index + 1),
                    onToggle: QuestionnaireMessage.ToggledChoice({ value: choice.value }),
                  }).children(
                    choice.label,
                    choice.description !== undefined && QuestionnaireChoiceDescription(h).children(choice.description),
                  ),
                ),
              ),
            question.custom !== undefined &&
              h.div.class("mt-2").children(
                QuestionnaireInput(h, {
                  label: question.custom,
                  placeholder: question.custom,
                  value: answer.custom,
                  invalid,
                  onUpdate: (value) => QuestionnaireMessage.UpdatedCustom({ value }),
                }),
              ),
            invalid && QuestionnaireError(h).children("Answer this question to go on."),
          ),
        QuestionnaireActions(h).children(
          step > 0 && QuestionnairePrevious(h, { onPress: QuestionnaireMessage.ClickedPrevious() }).children("Previous"),
          !question.required && QuestionnaireSkip(h, { onPress: QuestionnaireMessage.ClickedSkip() }).children("Skip"),
          last ? QuestionnaireSubmit(h).children("Submit") : QuestionnaireNext(h).children("Next"),
        ),
      );
  },
});
