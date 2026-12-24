import { REPO_URL } from "./landingLinks";

const pageLinks = [
  ["Open-source SEO tool", "/open-source-seo-tool"],
  ["Pricing", "/pricing"],
  ["Install guide", "/docs/self-hosting"],
  ["MCP server", "/docs/mcp"],
  ["Skills", "/docs/skills"],
  ["Site audit", "/features/site-audit"],
  ["Rank tracking", "/features/rank-tracking"],
  ["Keyword research", "/features/keyword-research"],
  ["Backlinks", "/features/backlinks"],
  ["AI visibility", "/features/ai-visibility"],
  ["Ahrefs alternative", "/alternatives/ahrefs"],
  ["Semrush alternative", "/alternatives/semrush"],
  ["Privacy", "/privacy"],
  ["Terms", "/terms"],
] as const;

export function FooterBar() {
  return (
    <div className="footer-bar">
      <div className="footer-sign">
        <p className="signature">SEO Pilot</p>
        <p className="tagline">Free software under the MIT license.</p>
      </div>
      <nav aria-label="Links">
        <ul className="footer-links">
          <li>
            <a href={REPO_URL}>GitHub</a>
          </li>
          {pageLinks.map(([label, href]) => (
            <li key={href}>
              <a href={href}>{label}</a>
            </li>
          ))}
        </ul>
      </nav>
      <p className="copyright">© 2026 SEO Pilot contributors.</p>
    </div>
  );
}
