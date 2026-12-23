import { Parser } from "htmlparser2";
import { isSameOrigin, normalizeUrl } from "@/server/lib/audit/url-utils";
import type { PageMark, PageMarkKind } from "@/types/schemas/pageSource";

/** Enough for any real page; a crawler trap can hold tens of thousands. */
const MAX_MARKS = 3_000;
const MAX_LABEL_CHARS = 500;
const HEADING = /^h[1-6]$/;

type OpenMark = Omit<PageMark, "end" | "label"> & {
  element: string;
  contentStart: number;
  text: string[];
};

const clean = (text: string) =>
  text.replace(/\s+/g, " ").trim().slice(0, MAX_LABEL_CHARS);

/** The `@type`s a JSON-LD block declares at its top level or in its `@graph`. */
function schemaTypes(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(schemaTypes);
  if (typeof value !== "object" || value === null) return [];
  const own = "@type" in value ? [value["@type"]].flat() : [];
  return [
    ...own.filter((type) => typeof type === "string"),
    ...("@graph" in value ? schemaTypes(value["@graph"]) : []),
  ];
}

function describeSchema(raw: string): Pick<PageMark, "label" | "tag"> {
  try {
    const types = [...new Set(schemaTypes(JSON.parse(raw)))];
    return { label: types.join(", ") || "No @type", tag: null };
  } catch {
    return { label: "This block isn't valid JSON", tag: "Invalid" };
  }
}

/**
 * Finds the elements search engines read and where each sits in `html`, in
 * source order. It reads tokens rather than a corrected DOM, so the offsets
 * are those of the page as it was sent.
 */
export function findPageMarks(html: string, pageUrl: string) {
  const marks: PageMark[] = [];
  const open: OpenMark[] = [];
  let svgDepth = 0;
  // Script and style text is code, not part of a heading's or link's label.
  let codeDepth = 0;

  const openMark = (
    element: string,
    kind: PageMarkKind,
    extra?: Partial<Pick<PageMark, "tag" | "url">>,
  ) =>
    open.push({
      element,
      kind,
      start: parser.startIndex,
      contentStart: parser.endIndex + 1,
      tag: null,
      url: null,
      text: [],
      ...extra,
    });

  const closeMark = (element: string, end: number) => {
    const index = open.map((mark) => mark.element).lastIndexOf(element);
    if (index === -1) return;
    const [mark] = open.splice(index, 1);
    if (!mark) return;
    const { kind, start, contentStart, tag, url, text } = mark;
    marks.push({
      kind,
      start,
      end: Math.max(end, contentStart),
      url,
      ...(kind === "schema"
        ? describeSchema(text.join(""))
        : { label: clean(text.join("")), tag }),
    });
  };

  const addTag = (kind: PageMarkKind, label: string, url?: string | null) =>
    marks.push({
      kind,
      start: parser.startIndex,
      end: parser.endIndex + 1,
      label: clean(label),
      tag: null,
      url: url ?? null,
    });

  const openLink = (attribs: Record<string, string>) => {
    // Browsers close an open link when another starts.
    closeMark("a", parser.startIndex);
    const url = attribs.href ? normalizeUrl(attribs.href, pageUrl) : null;
    if (!url) return;
    const rel = attribs.rel?.toLowerCase().split(/\s+/) ?? [];
    openMark("a", "link", {
      url,
      tag: [
        isSameOrigin(url, pageUrl) ? "Internal" : "External",
        ...["nofollow", "sponsored", "ugc"].filter((v) => rel.includes(v)),
      ].join(", "),
    });
  };

  const parser: Parser = new Parser({
    onopentag(name, attribs) {
      if (name === "svg") svgDepth += 1;
      if (name === "title" && svgDepth === 0) openMark(name, "title");
      else if (HEADING.test(name))
        openMark(name, "heading", { tag: name.toUpperCase() });
      else if (name === "a") openLink(attribs);
      else if (name === "img" && attribs.alt)
        for (const mark of open) mark.text.push(attribs.alt);
      else if (name === "meta") {
        const metaName = attribs.name?.toLowerCase();
        if (metaName === "description" || metaName === "robots")
          addTag(metaName, attribs.content ?? "");
      } else if (
        name === "link" &&
        attribs.rel?.toLowerCase().split(/\s+/).includes("canonical")
      )
        addTag(
          "canonical",
          attribs.href ?? "",
          attribs.href ? normalizeUrl(attribs.href, pageUrl) : null,
        );
      else if (name === "script" || name === "style") {
        codeDepth += 1;
        if (attribs.type?.toLowerCase() === "application/ld+json")
          openMark(name, "schema");
      }
    },
    ontext(text) {
      for (const mark of open)
        if ((mark.kind === "schema") === codeDepth > 0) mark.text.push(text);
    },
    onclosetag(name, isImplied) {
      if (name === "svg") svgDepth -= 1;
      if (name === "script" || name === "style") codeDepth -= 1;
      // A tag the page never closed ends where the next one starts.
      closeMark(name, isImplied ? parser.startIndex : parser.endIndex + 1);
    },
  });
  parser.write(html);
  parser.end();

  marks.sort((a, b) => a.start - b.start || b.end - a.end);
  return {
    marks: marks.slice(0, MAX_MARKS),
    marksTruncated: marks.length > MAX_MARKS,
  };
}
