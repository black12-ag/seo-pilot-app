import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { DocShell } from "../skills/SkillDocs";
import type { PublicPage } from "./publicPages";

export function PublicPageView({
  page,
  signedIn,
}: {
  page: PublicPage;
  signedIn: boolean;
}) {
  return (
    <DocShell signedIn={signedIn}>
      <p className="eyebrow">
        <span className="dot" aria-hidden="true" />
        <a href="/welcome">SEO Pilot</a> / {page.section}
      </p>
      <h1 className="page-title">{page.h1}</h1>
      <p className="lead">{page.lead}</p>
      <article className="skill-body">
        <Markdown remarkPlugins={[remarkGfm]}>{page.body}</Markdown>
      </article>
    </DocShell>
  );
}
