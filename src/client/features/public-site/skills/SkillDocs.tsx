import type { ReactNode } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AccountLink } from "../AccountLink";
import { REPO_URL } from "../landing/landingLinks";

type PublicSkill = {
  name: string;
  description: string;
  instructions: string;
};

export function skillTitle(name: string) {
  return name
    .split("-")
    .map((word) =>
      word === "seo" || word === "gsc" || word === "ai"
        ? word.toUpperCase()
        : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(" ");
}

function Header({ signedIn }: { signedIn: boolean }) {
  return (
    <header className="doc-nav">
      <a className="doc-logo" href="/welcome">
        <img className="logo-mark" src="/seo-pilot-mark.svg" alt="" />
        SEO Pilot
      </a>
      <nav aria-label="Main navigation">
        <a href="/open-source-seo-tool">Features</a>
        <a href="/pricing">Pricing</a>
        <a href="/docs/self-hosting">Install</a>
        <a href="/docs/skills">Skills</a>
        <a href={REPO_URL}>GitHub</a>
        <AccountLink className="pill" signedIn={signedIn} />
      </nav>
    </header>
  );
}

function Footer() {
  return (
    <footer className="doc-footer">
      <p>SEO Pilot is free software under the MIT license.</p>
      <p>
        <a href="/welcome">Home</a> · <a href="/pricing">Pricing</a> ·{" "}
        <a href="/docs/self-hosting">Install</a> ·{" "}
        <a href="/docs/mcp">MCP server</a> · <a href="/docs/skills">Skills</a> ·{" "}
        <a href={REPO_URL}>GitHub</a> · <a href="/privacy">Privacy</a> ·{" "}
        <a href="/terms">Terms</a>
      </p>
    </footer>
  );
}

/** The menu, page column and footer every public docs page shares. */
export function DocShell({
  signedIn,
  children,
}: {
  signedIn: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <Header signedIn={signedIn} />
      <main className="doc-main">{children}</main>
      <Footer />
    </>
  );
}

export function SkillIndexPage({
  skills,
  signedIn,
}: {
  skills: PublicSkill[];
  signedIn: boolean;
}) {
  return (
    <DocShell signedIn={signedIn}>
      <p className="eyebrow">
        <span className="dot" aria-hidden="true" />
        Skills
      </p>
      <h1 className="page-title">
        Free SEO skills for Claude Code, Codex and SEO Pilot
      </h1>
      <p className="lead">
        Workflows your AI can run. Each skill is a step-by-step workflow for SEO
        Pilot's assistant, SAM, or any agent connected to{" "}
        <a href="/docs/mcp">SEO Pilot's MCP server</a>: Claude Code, Codex and
        others. They work without paid keys and never guess numbers. Write your
        own on the Skills page inside SEO Pilot.
      </p>
      <ul className="skill-list">
        {skills.map((skill) => (
          <li key={skill.name}>
            <a href={`/docs/skills/${skill.name}`}>
              <h2>{skillTitle(skill.name)}</h2>
              <p>{skill.description}</p>
            </a>
          </li>
        ))}
      </ul>
    </DocShell>
  );
}

export function SkillPage({
  skill,
  signedIn,
}: {
  skill: PublicSkill;
  signedIn: boolean;
}) {
  return (
    <DocShell signedIn={signedIn}>
      <p className="eyebrow">
        <span className="dot" aria-hidden="true" />
        <a href="/docs/skills">Skills</a> / {skill.name}
      </p>
      <h1>{skillTitle(skill.name)}</h1>
      <p className="lead">{skill.description}</p>
      <div className="use-it">
        <p>
          <b>In SEO Pilot:</b> open SAM and ask it to run{" "}
          <code>{skill.name}</code>, or schedule it on the Skills page.
        </p>
        <p>
          <b>In Claude Code or Codex:</b>{" "}
          <a href="/docs/mcp">connect SEO Pilot's MCP server</a>, then download
          this skill:{" "}
          <a href={`/docs/skills/${skill.name}?format=md`}>SKILL.md</a>.
        </p>
      </div>
      <article className="skill-body">
        <Markdown
          remarkPlugins={[remarkGfm]}
          components={{
            // The page already has its h1; the skill's own headings step down.
            h1: ({ node: _node, ...props }) => <h2 {...props} />,
            h2: ({ node: _node, ...props }) => <h3 {...props} />,
          }}
        >
          {skill.instructions}
        </Markdown>
      </article>
    </DocShell>
  );
}
