import { textsIn } from "@lad2/texts/texts";
import { cva, type VariantProps } from "class-variance-authority";
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Check, Copy } from "lucide";
import { Language } from "#language/components/Language";
import { cn, Icon, type Styled, styled } from "./lib/ui.ts";
import { Button } from "./button.ts";

const codeBlockVariants = cva("group/code-block relative flex w-full min-w-0 flex-col overflow-hidden rounded-lg text-sm has-[>[data-slot=code-block-content]:focus-visible]:ring-3 has-[>[data-slot=code-block-content]:focus-visible]:ring-ring/50 data-[size=sm]:text-xs", {
  variants: { variant: { default: "border border-input text-foreground has-[>[data-slot=code-block-content]:focus-visible]:border-ring dark:bg-input/30", destructive: "border border-destructive/30 text-destructive dark:border-destructive/40" } },
  defaultVariants: { variant: "default" },
});

export const CodeBlock = <M>(
  h: Html.H<M>,
  options: Styled & VariantProps<typeof codeBlockVariants> & { readonly size?: "default" | "sm" } = {},
) =>
  h.div
    .attrs({
      "data-slot": "code-block",
      "data-variant": options.variant ?? "default",
      "data-size": options.size ?? "default",
    })
    .class(cn(codeBlockVariants({ variant: options.variant }), options.class));

export const CodeBlockHeader = styled("div", "code-block-header", "flex min-w-0 shrink-0 items-center gap-2 px-3 pt-3 text-muted-foreground group-data-[size=sm]/code-block:px-2.5 group-data-[size=sm]/code-block:pt-2.5 group-data-[variant=destructive]/code-block:text-destructive *:has-[>[data-slot=code-block-title]]:min-w-0");
export const CodeBlockTitle = styled("div", "code-block-title", "min-w-0 truncate font-sans text-sm font-medium text-foreground group-data-[size=sm]/code-block:text-xs group-data-[variant=destructive]/code-block:text-destructive [&_svg]:pointer-events-none [&_svg]:inline-block [&_svg]:align-middle [&_svg:not([class*='size-'])]:size-3.5 *:[svg]:me-1.5");
export const CodeBlockActions = styled("div", "code-block-actions", "-my-1 ms-auto -me-1.5 flex shrink-0 items-center gap-1 [[data-slot=code-block]>&]:absolute [[data-slot=code-block]>&]:end-2 [[data-slot=code-block]>&]:top-2 [[data-slot=code-block]>&]:z-10 [[data-slot=code-block]>&]:m-0 [[data-slot=code-block]>&]:opacity-0 [[data-slot=code-block]>&]:transition-opacity [[data-slot=code-block]>&]:group-focus-within/code-block:opacity-100 [[data-slot=code-block]>&]:group-hover/code-block:opacity-100 group-data-[size=sm]/code-block:[[data-slot=code-block]>&]:end-1.5 group-data-[size=sm]/code-block:[[data-slot=code-block]>&]:top-1.5 [[data-slot=code-block]>&]:pointer-coarse:opacity-100 [[data-slot=code-block]>&]:*:[button]:bg-background [[data-slot=code-block]>&]:*:[button]:ring-1 [[data-slot=code-block]>&]:*:[button]:ring-foreground/10");
export const CodeBlockFooter = styled("div", "code-block-footer", "flex min-w-0 shrink-0 items-center gap-2 px-3 pb-3 text-muted-foreground group-data-[size=sm]/code-block:px-2.5 group-data-[size=sm]/code-block:pb-2.5");

export const CodeBlockContent = <M>(
  h: Html.H<M>,
  options: Styled & { readonly wrap?: boolean; readonly lineNumbers?: boolean; readonly startLine?: number } = {},
) =>
  h.code
    .attr("data-slot", "code-block-code")
    .class("grid min-h-lh min-w-max content-start in-data-numbered:grid-cols-[auto_1fr] in-data-wrap:min-w-0")
    .forward((code) =>
      h.pre
        .attrs({
          "data-slot": "code-block-content",
          "data-wrap": options.wrap ? "" : undefined,
          "data-numbered": options.lineNumbers ? "" : undefined,
          dir: "ltr",
          tabindex: "0",
        })
        .style({ counterReset: `line ${(options.startLine ?? 1) - 1}` })
        .class(cn("min-h-0 min-w-0 scroll-fade-x scrollbar-thin overflow-auto px-3 py-3 text-start font-mono leading-relaxed outline-none group-has-data-[slot=code-block-footer]/code-block:pb-2 group-has-data-[slot=code-block-header]/code-block:pt-2 group-data-[size=sm]/code-block:px-2.5 group-data-[size=sm]/code-block:py-2.5 group-data-[size=sm]/code-block:group-has-data-[slot=code-block-header]/code-block:pt-1.5 data-wrap:scroll-fade-y data-wrap:wrap-break-word data-wrap:whitespace-pre-wrap", options.class))
        .children(code),
    );

const codeBlockLineVariants = cva("relative -mx-3 block min-h-lh px-3 group-data-[size=sm]/code-block:-mx-2.5 group-data-[size=sm]/code-block:px-2.5 before:min-w-6 before:text-end before:text-muted-foreground after:absolute after:start-1 after:top-0 after:text-muted-foreground after:select-none in-data-numbered:col-span-2 in-data-numbered:grid in-data-numbered:grid-cols-subgrid in-data-numbered:gap-x-3 in-data-numbered:[counter-increment:line] in-data-numbered:before:content-[counter(line)] in-data-numbered:before:select-none in-data-numbered:supports-[content:counter(line)_/_'']:before:content-[counter(line)_/_'']", {
  variants: { variant: { default: "", added: "bg-muted after:content-['+']", removed: "bg-destructive/10 after:text-destructive after:content-['−']", highlighted: "bg-muted" } },
  defaultVariants: { variant: "default" },
});

/** The children go in the line. Give an empty line a newline, so that copying keeps it. */
export const CodeBlockLine = <M>(h: Html.H<M>, options: Styled & VariantProps<typeof codeBlockLineVariants> = {}) =>
  h.span
    .attr("data-slot", "code-block-line-content")
    .class("min-w-0")
    .forward((content) =>
      h.span
        .attrs({ "data-slot": "code-block-line", "data-variant": options.variant ?? "default" })
        .class(cn(codeBlockLineVariants({ variant: options.variant }), options.class))
        .children(content),
    );

const CopyMessage = UiSchema.TaggedEnum({ ClickedCopy: {}, SettledCopy: { copied: Schema.Boolean }, ElapsedCopied: {} });

const CopyText = Command.make("CopyText", { args: { value: Schema.String } }, ({ value }) =>
  Effect.tryPromise(() => navigator.clipboard.writeText(value)).pipe(
    Effect.match({
      onSuccess: () => CopyMessage.SettledCopy({ copied: true }),
      onFailure: () => CopyMessage.SettledCopy({ copied: false }),
    }),
  ),
);

const ShowCopied = Command.make("ShowCopied", {}, () => Effect.as(Effect.sleep("2 seconds"), CopyMessage.ElapsedCopied()));

export const CodeBlockCopyButton = Html.component({
  name: "CodeBlockCopyButton",
  props: Schema.Struct({ value: Schema.String, disabled: Schema.optional(Schema.Boolean) }),
  model: Schema.Struct({ copied: Schema.Boolean }),
  message: CopyMessage,
  // The page's language, and English where nothing provides one, as in a test.
  reads: { language: { provider: Language, optional: true } },
}).make({
  init: () => ({ copied: false }),
  update: {
    ClickedCopy: ($) => $.run(CopyText.make({ value: $.props.value })),
    SettledCopy: ($, { copied }) => (copied ? $.evolve({ copied }).run(ShowCopied.make()) : $.model),
    ElapsedCopied: ($) => $.evolve({ copied: false }),
  },
  view: (h, { copied }) => {
    const t = textsIn(h.reads.language ?? "en");
    return h.span.class("contents").children(
      Button(h, {
        slot: "code-block-copy-button",
        variant: "ghost",
        size: "icon-xs",
        disabled: h.props.disabled ?? false,
        onPress: CopyMessage.ClickedCopy(),
      })
        .attrs({ "data-copied": copied ? "" : undefined, "aria-label": t(copied ? "ui.copied" : "ui.copy") })
        .children(Icon(h, copied ? Check : Copy)),
      h.span.attr("aria-live", "polite").class("sr-only").children(copied ? t("ui.copied") : ""),
    );
  },
});

const Token = Schema.Struct({ text: Schema.String, style: Schema.Record(Schema.String, Schema.String) });
const HighlightMessage = UiSchema.TaggedEnum({ Highlighted: { lines: Schema.Array(Schema.Array(Token)) }, FailedHighlight: {} });

/** Shiki loads with the first code block, not with the page. */
const Highlight = Command.make(
  "Highlight",
  { args: { code: Schema.String, language: Schema.Literals(["ts", "tsx", "bash", "json", "css"]) } },
  ({ code, language }) =>
    Effect.tryPromise(async () => {
      const [{ createHighlighterCore }, { createJavaScriptRegexEngine }, light, dark, grammar] = await Promise.all([
        import("shiki/core"),
        import("shiki/engine/javascript"),
        import("shiki/themes/github-light.mjs"),
        import("shiki/themes/github-dark.mjs"),
        {
          ts: () => import("shiki/langs/typescript.mjs"),
          tsx: () => import("shiki/langs/tsx.mjs"),
          bash: () => import("shiki/langs/bash.mjs"),
          json: () => import("shiki/langs/json.mjs"),
          css: () => import("shiki/langs/css.mjs"),
        }[language](),
      ]);
      const highlighter = await createHighlighterCore({
        themes: [light, dark],
        langs: [grammar],
        engine: createJavaScriptRegexEngine(),
      });
      const { tokens } = highlighter.codeToTokens(code, {
        lang: language,
        themes: { light: "github-light", dark: "github-dark" },
        defaultColor: false,
      });
      return tokens.map((line) =>
        line.map((token) => ({
          text: token.content,
          style: typeof token.htmlStyle === "object" ? token.htmlStyle : {},
        })),
      );
    }).pipe(
      Effect.match({
        onSuccess: (lines) => HighlightMessage.Highlighted({ lines }),
        onFailure: () => HighlightMessage.FailedHighlight(),
      }),
    ),
);

/** The `CodeBlockLine`s of `code`, plain until Shiki has coloured them. Draw it inside `CodeBlockContent`. */
export const HighlightedCode = Html.component({
  name: "HighlightedCode",
  props: Schema.Struct({
    code: Schema.String,
    language: Schema.Literals(["ts", "tsx", "bash", "json", "css"]),
    /** Line numbers, counted from 1, by variant. */
    added: Schema.optional(Schema.Array(Schema.Number)),
    removed: Schema.optional(Schema.Array(Schema.Number)),
    highlighted: Schema.optional(Schema.Array(Schema.Number)),
  }),
  model: Schema.Struct({ lines: Schema.Array(Schema.Array(Token)) }),
  message: HighlightMessage,
}).make({
  init: ($) =>
    $.set({ lines: $.props.code.split("\n").map((text) => [{ text, style: {} }]) }).run(
      Highlight.make({ code: $.props.code, language: $.props.language }),
    ),
  update: {
    Highlighted: ($, { lines }) => $.evolve({ lines }),
    FailedHighlight: ($) => $.model,
  },
  view: (h, { lines }) =>
    h.span.class("contents").children(
      lines.map((line, index) => {
        const at = index + 1;
        const { added, highlighted, removed } = h.props;
        const variant = added?.includes(at)
          ? "added"
          : removed?.includes(at)
            ? "removed"
            : highlighted?.includes(at)
              ? "highlighted"
              : "default";
        return CodeBlockLine(h, { variant }).children(
          line.every(({ text }) => text === "") ? "\n" : line.map(({ style, text }) => h.span.style(style).class("text-(--shiki-light) dark:text-(--shiki-dark)").children(text)),
        );
      }),
    ),
});
