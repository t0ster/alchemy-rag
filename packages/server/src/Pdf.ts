import { RecursiveChunker } from "@chonkiejs/core";
import { fileURLToPath } from "node:url";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

type Page = { page: number; text: string };

export async function extractPages(bytes: Uint8Array) {
  const packageUrl = import.meta.resolve("pdfjs-dist/package.json");
  const standardFontDataUrl = fileURLToPath(new URL("./standard_fonts/", packageUrl));
  const task = getDocument({ data: bytes.slice(), standardFontDataUrl });

  try {
    const pdf = await task.promise;
    const pages: Page[] = [];

    for (let page = 1; page <= pdf.numPages; page++) {
      const sheet = await pdf.getPage(page);
      const { items } = await sheet.getTextContent();
      const text = items
        .map((item) => "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "")
        .join("")
        .trim();

      pages.push({ page, text });
      sheet.cleanup();
    }

    return pages;
  } finally {
    await task.destroy();
  }
}

export async function chunkPages(pages: readonly Page[]) {
  const chunker = await RecursiveChunker.create({ tokenizer: "character", chunkSize: 1500 });
  const chunks: Page[] = [];

  // Split pages independently so each chunk has one citation target.
  for (const { page, text } of pages) {
    if (!text) continue;

    for (const part of await chunker.chunk(text)) {
      if (part.text.trim()) chunks.push({ page, text: part.text });
    }
  }

  return chunks;
}
