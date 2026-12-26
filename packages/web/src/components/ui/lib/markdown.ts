import type { Html } from "effect/ui/html";
import { lexer, type Token, type Tokens } from "marked";
import remend from "remend";
import { type Child, cn, type Styled } from "./ui.ts";
import {
  CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader, CodeBlockLine, CodeBlockTitle, HighlightedCode,
} from "../code-block.ts";

const languages = ["ts", "tsx", "bash", "json", "css"] as const;
const headings = ["text-3xl", "text-2xl", "text-xl", "text-lg", "text-base", "text-sm"];

/** A model's text is not trusted: only links that open a page or a mail stay links. */
const safeHref = (href: string) => (/^(https?:|mailto:|\/|#)/i.test(href) ? href : undefined);

/**
 * Names the code blocks of one text, as their components need: the text's
 * `id`, then the block's place in it. Two texts in one view need two ids.
 */
interface Keys {
  readonly id: string;
  count: number;
}

const codeBlock = <M>(h: Html.H<M>, token: Tokens.Code, key: string) => {
  // The closing fence has not arrived yet.
  const incomplete = /^ {0,3}(`{3,}|~{3,})/.test(token.raw) && !/\n {0,3}(`{3,}|~{3,})\s*$/.test(token.raw);
  const language = token.lang?.split(/\s/)[0] ?? "";
  const known = languages.find((name) => name === language);
  return CodeBlock(h).children(
    CodeBlockHeader(h).children(
      CodeBlockTitle(h).children(language || "text"),
      CodeBlockActions(h).children(CodeBlockCopyButton(h, { key, props: { value: token.text, disabled: incomplete } })),
    ),
    CodeBlockContent(h, { lineNumbers: true }).children(
      incomplete || known === undefined
        ? token.text.split("\n").map((line) => CodeBlockLine(h).children(line || "\n"))
        : HighlightedCode(h, { key: `${key}/${token.text}`, props: { code: token.text, language: known } }),
    ),
  );
};

const render = <M>(h: Html.H<M>, tokens: ReadonlyArray<Token> | undefined, keys: Keys): ReadonlyArray<Child<M>> =>
  (tokens ?? []).map((token): any => {
    switch (token.type) {
      case "space":
      case "def":
        return null;
      case "heading": {
        const depth = (token as Tokens.Heading).depth;
        const element = [h.h1, h.h2, h.h3, h.h4, h.h5, h.h6][depth - 1]!;
        return element.class(cn("mt-6 mb-2 font-semibold", headings[depth - 1])).children(render(h, token.tokens, keys));
      }
      case "paragraph":
        return h.p.children(render(h, token.tokens, keys));
      case "list": {
        const { items, ordered, start } = token as Tokens.List;
        const list = ordered ? h.ol.attr("start", String(start || 1)) : h.ul;
        return list
          .class(cn("list-inside whitespace-normal [li_&]:ps-6", ordered ? "list-decimal" : "list-disc"))
          .children(items.map((item) => h.li.class("py-1 [&>p]:inline").children(render(h, item.tokens, keys))));
      }
      case "code":
        return codeBlock(h, token as Tokens.Code, `${keys.id}/${keys.count++}`);
      case "blockquote":
        return h.blockquote.class("my-4 border-s-4 border-muted-foreground/30 ps-4 text-muted-foreground italic").children(render(h, token.tokens, keys));
      case "hr":
        return h.hr.class("my-6 border-border");
      case "table": {
        const { header, rows } = token as Tokens.Table;
        return h.div.class("overflow-x-auto rounded-md border").children(
          h.table.class("w-full divide-y divide-border").children(
            h.thead.class("bg-muted/80").children(
              h.tr.children(header.map((cell) => h.th.class("px-4 py-2 text-start text-sm font-semibold whitespace-nowrap").children(render(h, cell.tokens, keys)))),
            ),
            h.tbody.class("divide-y divide-border").children(
              rows.map((row) => h.tr.children(row.map((cell) => h.td.class("px-4 py-2 text-sm").children(render(h, cell.tokens, keys))))),
            ),
          ),
        );
      }
      case "strong":
        return h.span.class("font-semibold").children(render(h, token.tokens, keys));
      case "em":
        return h.em.children(render(h, token.tokens, keys));
      case "del":
        return h.del.children(render(h, token.tokens, keys));
      case "codespan":
        return h.code.class("rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.9em]").children((token as Tokens.Codespan).text);
      case "br":
        return h.br;
      case "link": {
        const href = safeHref((token as Tokens.Link).href);
        const text = render(h, token.tokens, keys);
        return href === undefined
          ? h.span.children(text)
          : h.a.attrs({ href, target: "_blank", rel: "noreferrer" }).class("font-medium wrap-anywhere text-primary underline").children(text);
      }
      default:
        // Text, and HTML, which is shown and never run.
        return "tokens" in token && token.tokens !== undefined
          ? h.span.children(render(h, token.tokens, keys))
          : "text" in token ? String(token.text) : token.raw;
    }
  });

/** Markdown that may still be streaming: `remend` closes what the text has left open. */
export const Markdown = <M>(
  h: Html.H<M>,
  options: Styled & {
    readonly text: string;
    /** Tells this text's code blocks from another's in the same view, such as the message's id. */
    readonly id?: string;
  },
) =>
  h.div
    .attr("data-slot", "markdown")
    .class(cn("cn-markdown w-full min-w-0 space-y-4 overflow-hidden whitespace-normal [&>*:first-child]:mt-0 [&>*:last-child]:mb-0", options.class))
    .children(render(h, lexer(remend(options.text)), { id: options.id ?? "markdown", count: 0 }));
