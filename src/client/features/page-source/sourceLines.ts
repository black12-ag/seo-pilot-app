import { sort } from "remeda";
import type { PageMark, PageMarkKind } from "@/types/schemas/pageSource";

type SourceSegment = {
  text: string;
  kind: PageMarkKind | null;
  /** Index of the mark this segment begins, so a list can scroll to it. */
  startsMark: number | null;
};

/**
 * Splits the source into lines of plain and highlighted text. Marks can nest,
 * such as a link inside a heading; the innermost one colors its text.
 * `marks` must be in source order.
 */
export function toSourceLines(
  html: string,
  marks: PageMark[],
): SourceSegment[][] {
  const edges = new Set([0, html.length]);
  for (const mark of marks) edges.add(mark.start).add(mark.end);
  const points = sort([...edges], (a, b) => a - b);

  const lines: SourceSegment[][] = [[]];
  let open: number[] = [];
  let next = 0;
  points.forEach((start, index) => {
    open = open.filter((mark) => (marks[mark]?.end ?? 0) > start);
    let startsMark: number | null = null;
    while (marks[next]?.start === start) {
      startsMark ??= next;
      open.push(next);
      next += 1;
    }
    const kind = marks[open.at(-1) ?? -1]?.kind ?? null;
    html
      .slice(start, points[index + 1] ?? start)
      .split("\n")
      .forEach((text, part) => {
        if (part > 0) lines.push([]);
        if (text || startsMark !== null)
          lines.at(-1)?.push({ text, kind, startsMark });
        startsMark = null;
      });
  });
  return lines;
}
