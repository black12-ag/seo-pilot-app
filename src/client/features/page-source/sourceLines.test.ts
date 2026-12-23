import { describe, expect, it } from "vitest";
import type { PageMark, PageMarkKind } from "@/types/schemas/pageSource";
import { toSourceLines } from "./sourceLines";

const HTML = '<p>\n<h2>\n<a href="/">Go</a> now</h2>\n</p>';
const mark = (kind: PageMarkKind, text: string): PageMark => ({
  kind,
  start: HTML.indexOf(text),
  end: HTML.indexOf(text) + text.length,
  label: "",
  tag: null,
  url: null,
});

describe("toSourceLines", () => {
  it("colors nested marks across lines and keeps every character", () => {
    const lines = toSourceLines(HTML, [
      mark("heading", '<h2>\n<a href="/">Go</a> now</h2>'),
      mark("link", '<a href="/">Go</a>'),
    ]);
    expect(
      lines.map((line) => line.map((segment) => segment.text).join("")),
    ).toEqual(HTML.split("\n"));
    expect(
      lines
        .flat()
        .map(({ text, kind, startsMark }) => [text, kind, startsMark]),
    ).toEqual([
      ["<p>", null, null],
      ["<h2>", "heading", 0],
      ['<a href="/">Go</a>', "link", 1],
      [" now</h2>", "heading", null],
      ["</p>", null, null],
    ]);
  });
});
