import { faq } from "./landingContent";
import { Eyebrow } from "./LandingParts";

export function AgentsSection() {
  return (
    <section id="agents" className="section">
      <div className="section-head">
        <div>
          <Eyebrow>Works with AI agents</Eyebrow>
          <h2 className="heading heading-wide" data-lines>
            MCP server and skills for Claude Code and Codex
          </h2>
        </div>
      </div>
      <p className="lead" data-reveal>
        SEO Pilot has an MCP server on your own install. Connect Claude Code,
        Codex or another MCP client and it can run a site audit, read your
        Search Console data, track rankings and follow the built-in skills.
        Every skill can also be downloaded as a SKILL.md file.
      </p>
      <p className="section-links" data-reveal>
        <a className="text-link" href="/docs/mcp">
          Set up the MCP server <span aria-hidden="true">↗</span>
        </a>
        <a className="text-link" href="/docs/skills">
          Browse the skills <span aria-hidden="true">↗</span>
        </a>
      </p>
    </section>
  );
}

export function FaqSection() {
  return (
    <section id="faq" className="section">
      <div className="section-head">
        <div>
          <Eyebrow>Questions</Eyebrow>
          <h2 className="heading heading-wide" data-lines>
            Frequently asked questions
          </h2>
        </div>
      </div>
      <ol className="connect">
        {faq.map(([question, answer], index) => (
          <li key={question} data-reveal>
            <span className="principle-index">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div>
              <h3>{question}</h3>
              <p>{answer}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
