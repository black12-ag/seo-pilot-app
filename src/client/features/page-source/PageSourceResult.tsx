import { useMemo, useState, type ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { cn } from "cn";
import { CopyButton } from "@/client/components/CopyButton";
import { SafeExternalLink } from "@/client/components/SafeExternalLink";
import { Alert, AlertDescription } from "@/client/components/ui/alert";
import { Badge } from "@/client/components/ui/badge";
import { Card, CardContent } from "@/client/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/client/components/ui/tabs";
import { HttpStatusBadge } from "@/client/features/audit/shared";
import type {
  PageMark,
  PageMarkKind,
  PageSource,
} from "@/types/schemas/pageSource";
import { toSourceLines } from "./sourceLines";

const KINDS: Record<PageMarkKind, { label: string; color: string }> = {
  title: { label: "Title", color: "bg-primary/20" },
  description: { label: "Description", color: "bg-warning/25" },
  canonical: { label: "Canonical", color: "bg-foreground/15" },
  robots: { label: "Robots", color: "bg-foreground/15" },
  heading: { label: "Headings", color: "bg-success/20" },
  link: { label: "Links", color: "bg-info/15" },
  schema: { label: "Schema", color: "bg-chart-5/20" },
};
const LISTS = [
  ["heading", "Headings", "No headings in this page's code."],
  ["link", "Links", "No links in this page's code."],
  ["schema", "Schema", "No JSON-LD schema in this page's code."],
] as const;

const markId = (index: number) => `source-mark-${index}`;

export function PageSourceResult({ page }: { page: PageSource }) {
  const [tab, setTab] = useState("code");
  const [target, setTarget] = useState<number | null>(null);
  const marks = page.marks.map((mark, index) => ({ mark, index }));
  const first = (kind: PageMarkKind) =>
    marks.find(({ mark }) => mark.kind === kind) ?? null;
  const show = (index: number) => {
    setTab("code");
    setTarget(index);
    // After the code tab has rendered.
    requestAnimationFrame(() =>
      document.getElementById(markId(index))?.scrollIntoView({
        block: "center",
      }),
    );
  };

  return (
    <div className="space-y-4">
      {page.javascriptShell ? (
        <Notice>
          This page sends almost no content until JavaScript runs. Search
          engines may index it late, and most AI crawlers won&apos;t see it.
        </Notice>
      ) : null}
      {page.truncated || page.marksTruncated ? (
        <Notice>
          This page is very large, so only the first part is shown.
        </Notice>
      ) : null}

      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <HttpStatusBadge code={page.httpStatus} />
            <SafeExternalLink
              url={page.url}
              label={page.url}
              className="inline-flex min-w-0 items-center gap-1 font-medium break-all hover:underline"
            />
            <span className="text-muted-foreground">
              {page.responseTimeMs.toLocaleString()} ms ·{" "}
              {page.wordCount.toLocaleString()} words
            </span>
          </div>
          {page.redirects.length > 0 ? (
            <p className="text-sm break-all text-muted-foreground">
              Redirected from {page.redirects.join(", then ")}
            </p>
          ) : null}
          <dl className="divide-y divide-border text-sm">
            {(["title", "description", "canonical", "robots"] as const).map(
              (kind) => (
                <SummaryRow
                  key={kind}
                  kind={kind}
                  found={first(kind)}
                  onShow={show}
                />
              ),
            )}
            {page.robotsHeader ? (
              <div className="grid gap-1 py-2 sm:grid-cols-[8rem_1fr]">
                <dt className="text-muted-foreground">Robots header</dt>
                <dd className="break-words">{page.robotsHeader}</dd>
              </div>
            ) : null}
          </dl>
        </CardContent>
      </Card>

      <Tabs value={tab} onValueChange={(value) => setTab(String(value))}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList>
            <TabsTrigger value="code">Code</TabsTrigger>
            {LISTS.map(([kind, label]) => (
              <TabsTrigger key={kind} value={kind}>
                {label} ({marks.filter(({ mark }) => mark.kind === kind).length}
                )
              </TabsTrigger>
            ))}
          </TabsList>
          <CopyButton
            value={page.html}
            label="Copy code"
            successMessage="Code copied"
          />
        </div>
        <TabsContent value="code">
          <SourceCode page={page} target={target} />
        </TabsContent>
        {LISTS.map(([kind, , empty]) => (
          <TabsContent key={kind} value={kind}>
            <MarkList
              items={marks.filter(({ mark }) => mark.kind === kind)}
              empty={empty}
              onShow={show}
            />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <Alert variant="warning">
      <TriangleAlert />
      <AlertDescription className="text-foreground">
        {children}
      </AlertDescription>
    </Alert>
  );
}

type IndexedMark = { mark: PageMark; index: number };

function SummaryRow({
  kind,
  found,
  onShow,
}: {
  kind: PageMarkKind;
  found: IndexedMark | null;
  onShow: (index: number) => void;
}) {
  const label = found?.mark.label;
  return (
    <div className="grid gap-1 py-2 sm:grid-cols-[8rem_1fr]">
      <dt className="text-muted-foreground">{KINDS[kind].label}</dt>
      <dd className="min-w-0 break-words">
        {found ? (
          <button
            type="button"
            className="cursor-pointer text-left hover:underline"
            title="Show in code"
            onClick={() => onShow(found.index)}
          >
            {label || "Empty"}
          </button>
        ) : (
          <span className="text-muted-foreground">Not set</span>
        )}
        {label && (kind === "title" || kind === "description") ? (
          <span className="block text-xs text-muted-foreground">
            {label.length} characters
          </span>
        ) : null}
      </dd>
    </div>
  );
}

function MarkList({
  items,
  empty,
  onShow,
}: {
  items: IndexedMark[];
  empty: string;
  onShow: (index: number) => void;
}) {
  if (items.length === 0)
    return <p className="py-6 text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="divide-y divide-border rounded-xl border border-border bg-card text-sm">
      {items.map(({ mark, index }) => (
        <li key={index}>
          <button
            type="button"
            className="flex w-full cursor-pointer items-start gap-3 px-4 py-2.5 text-left hover:bg-muted/50"
            title="Show in code"
            onClick={() => onShow(index)}
          >
            {mark.tag ? (
              <Badge
                variant={mark.tag === "Invalid" ? "destructive" : "outline"}
              >
                {mark.tag}
              </Badge>
            ) : null}
            <span className="min-w-0 flex-1">
              <span className="block break-words">
                {mark.label || "No text"}
              </span>
              {mark.url ? (
                <span className="block text-xs break-all text-muted-foreground">
                  {mark.url}
                </span>
              ) : null}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function SourceCode({
  page,
  target,
}: {
  page: PageSource;
  target: number | null;
}) {
  const lines = useMemo(
    () => toSourceLines(page.html, page.marks),
    [page.html, page.marks],
  );
  return (
    <div className="space-y-2">
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {(
          [
            "title",
            "description",
            "canonical",
            "robots",
            "heading",
            "link",
            "schema",
          ] as const
        ).map((kind) => (
          <li key={kind} className="flex items-center gap-1.5">
            <span
              className={cn("size-3 rounded-sm", KINDS[kind].color)}
              aria-hidden
            />
            {KINDS[kind].label}
          </li>
        ))}
      </ul>
      <div
        role="region"
        aria-label="Page source"
        // Keyboard users scroll the code with the arrow keys.
        tabIndex={0}
        className="max-h-[70vh] overflow-auto rounded-xl border border-border bg-card py-3 font-mono text-xs leading-5"
      >
        {lines.map((line, number) => (
          <div
            key={number}
            // Off-screen lines are laid out only when they scroll into view.
            className="flex [contain-intrinsic-size:auto_1.25rem] [content-visibility:auto]"
          >
            <span
              className="w-14 shrink-0 pr-4 text-right text-muted-foreground select-none"
              aria-hidden
            >
              {number + 1}
            </span>
            <code className="min-w-0 flex-1 pr-4 break-all whitespace-pre-wrap">
              {line.map((segment, index) => (
                <span
                  key={index}
                  id={
                    segment.startsMark === null
                      ? undefined
                      : markId(segment.startsMark)
                  }
                  className={cn(
                    segment.kind && KINDS[segment.kind].color,
                    segment.startsMark !== null &&
                      segment.startsMark === target &&
                      "outline-2 outline-primary",
                  )}
                >
                  {segment.text}
                </span>
              ))}
            </code>
          </div>
        ))}
      </div>
    </div>
  );
}
