import { AccountLink } from "../AccountLink";
import { ProductPreview } from "./ProductPreview";
import { REPO_URL } from "./landingLinks";
import {
  features,
  installOptions,
  marqueeWords,
  navLinks,
  principles,
  roles,
  stats,
} from "./landingContent";
import { Eyebrow, FeatureVisual, Liquid } from "./LandingParts";
import { AgentsSection, FaqSection } from "./AnswerSections";
import { ConnectSection } from "./ConnectSection";
import { FooterBar } from "./FooterBar";

export { INSTALL_COMMAND, REPO_URL } from "./landingLinks";

export function LandingPage({ signedIn }: { signedIn: boolean }) {
  return (
    <>
      <svg className="liquid-defs" aria-hidden="true" focusable="false">
        <filter id="liquid">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.009"
            numOctaves={2}
            result="noise"
          />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale={1} />
        </filter>
      </svg>

      <div className="preloader" aria-hidden="true">
        <p className="preloader-brand">SEO Pilot</p>
        <p className="preloader-count">
          <span data-count>0</span>
          <span className="accent">%</span>
        </p>
      </div>

      <header className="site-nav">
        <nav aria-label="Main navigation">
          <a className="logo" href="#top" aria-label="SEO Pilot home">
            <img className="logo-mark" src="/seo-pilot-mark.svg" alt="" />
            <span className="logo-name">SEO Pilot</span>
          </a>
          <ul className="nav-links">
            {navLinks.map(([label, href]) => (
              <li key={href}>
                <a href={href}>{label}</a>
              </li>
            ))}
            <li>
              <a href="/docs/skills">Skills</a>
            </li>
            <li>
              <a href={REPO_URL}>GitHub</a>
            </li>
          </ul>
          <div className="nav-end">
            <AccountLink className="pill-button" signedIn={signedIn} />
            <button
              className="burger"
              type="button"
              aria-label="Open menu"
              aria-expanded="false"
              aria-controls="mobile-menu"
              data-burger
            >
              <i />
              <i />
              <i />
            </button>
          </div>
        </nav>
        <div className="mobile-menu" id="mobile-menu" data-menu hidden>
          <ul>
            {navLinks.map(([label, href]) => (
              <li key={href}>
                <a href={href}>{label}</a>
              </li>
            ))}
            <li>
              <a href={REPO_URL}>GitHub</a>
            </li>
            <li>
              <AccountLink signedIn={signedIn} />
            </li>
          </ul>
        </div>
      </header>

      <main id="top">
        <section className="hero" aria-labelledby="hero-name">
          <div className="hero-top">
            <p className="hero-roles">
              {roles.map((role) => (
                <span className="line" key={role}>
                  <span className="line-inner" data-hero-role>
                    {role}
                  </span>
                </span>
              ))}
            </p>
            <div className="hero-desc" data-hero-desc>
              <p>
                The free, open-source SEO tool you host yourself. Audits, real
                Google rankings, keyword ideas, backlinks and AI visibility, on
                your server.
              </p>
              <a className="text-link" href="#install">
                Install in one command <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          <div className="hero-product" data-hero-product>
            <Liquid label="Rank Tracking in SEO Pilot, with example data">
              <ProductPreview />
            </Liquid>
          </div>
          <div className="hero-fade" aria-hidden="true" />

          <h1 className="hero-name" id="hero-name" aria-label="SEO Pilot">
            <span className="name-line" data-letters aria-hidden="true">
              SEO
            </span>
            <span className="name-line" data-letters aria-hidden="true">
              Pilot
            </span>
          </h1>

          <p className="scroll-cue" data-hero-cue>
            <span aria-hidden="true" />
            Scroll to enter
          </p>
        </section>

        <section className="marquee" aria-label="What SEO Pilot stands for">
          <div className="marquee-track">
            {[0, 1].map((copy) => (
              <div className="marquee-set" key={copy} aria-hidden={copy === 1}>
                {marqueeWords.map((word) => (
                  <span className="marquee-item" key={word}>
                    {word}
                    <i aria-hidden="true" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </section>

        <section id="idea" className="section idea">
          <div className="idea-left">
            <Eyebrow>Your search data belongs to you</Eyebrow>
            <h2 className="heading heading-wide" data-lines>
              A free, open-source SEO tool you host yourself
            </h2>
            <p className="lead" data-reveal>
              SEO tools charge every month to show you numbers about your own
              website. Most of those numbers already live in your Google
              account. SEO Pilot brings them together on your own server, adds
              its own crawler and your own AI, and costs nothing to run.
            </p>
          </div>
          <ol className="principles">
            {principles.map((item, index) => (
              <li key={item.title} data-reveal data-delay={index * 90}>
                <span className="principle-index">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="features" className="section">
          <div className="section-head">
            <div>
              <Eyebrow>The work you check every week</Eyebrow>
              <h2 className="heading heading-wide" data-lines>
                Site audit, rank tracking, AI visibility and backlinks
              </h2>
            </div>
            <p className="head-note">04 / Free features</p>
          </div>
          <ul className="features">
            {features.map((item, index) => (
              <li
                key={item.name}
                className={index % 2 === 1 ? "offset" : undefined}
                data-reveal
                data-delay={index % 2 === 1 ? 120 : 0}
              >
                <article className="feature">
                  <Liquid
                    label={`${item.name}, illustration with example data`}
                  >
                    <FeatureVisual kind={item.visual} />
                  </Liquid>
                  <div className="feature-row">
                    <div>
                      <h3>
                        <a href={item.href}>{item.name}</a>
                      </h3>
                      <p>{item.blurb}</p>
                    </div>
                    <p className="feature-meta">
                      <span>{item.category}</span>
                      <b>{item.tag}</b>
                    </p>
                  </div>
                </article>
              </li>
            ))}
          </ul>
          <p className="footnote">
            Illustrations use example data, not a real site.
          </p>
        </section>

        <section id="free" className="section">
          <div className="section-head">
            <div>
              <Eyebrow>Free, measured</Eyebrow>
              <h2 className="heading heading-wide" data-lines>
                What is free, and what is optional
              </h2>
            </div>
          </div>
          <dl className="stats">
            {stats.map(([value, label], index) => (
              <div key={label} data-reveal data-delay={index * 110}>
                <dd>{value}</dd>
                <dt>{label}</dt>
              </div>
            ))}
          </dl>
          <div className="optional" data-reveal>
            <p>
              <b>Works with no paid data key:</b> audits, Search Console
              rankings and keyword ideas, Common Crawl backlinks and AI
              visibility on your own AI login.
            </p>
            <p>
              <b>Optional, pay-as-you-go:</b> search volume, competitor keywords
              and traffic, live rank checks for other sites and local map
              rankings come from a DataForSEO key, only if you want them.
            </p>
            <a className="text-link" href="/pricing">
              See what is free and what is optional{" "}
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </section>

        <section id="install" className="section">
          <div className="section-head">
            <div>
              <Eyebrow>Pick how you run it</Eyebrow>
              <h2 className="heading heading-wide" data-lines>
                Install with Docker in one command
              </h2>
            </div>
            <a className="text-link" href="/docs/self-hosting">
              Read the install guide <span aria-hidden="true">↗</span>
            </a>
          </div>
          <div className="install" data-install>
            <ul className="install-list">
              {installOptions.map((option, index) => (
                <li key={option.name}>
                  <button
                    type="button"
                    className={index === 0 ? "active" : undefined}
                    aria-pressed={index === 0}
                    data-install-option={index}
                  >
                    <span className="install-index">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="install-name">
                      {option.name}
                      <small>{option.detail}</small>
                    </span>
                    <span className="install-rule" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="install-panels">
              {installOptions.map((option, index) => (
                <div
                  className="install-panel"
                  key={option.name}
                  data-install-panel={index}
                  hidden={index !== 0}
                >
                  <p className="install-text" data-words>
                    {option.text}
                  </p>
                  <pre className="terminal">
                    <code>
                      <span className="prompt" aria-hidden="true">
                        ${" "}
                      </span>
                      {option.command}
                    </code>
                  </pre>
                </div>
              ))}
            </div>
          </div>
        </section>

        <AgentsSection />

        <ConnectSection />

        <FaqSection />

        <footer id="contact" className="contact">
          <Eyebrow>Run It Yourself</Eyebrow>
          <h2 className="heading heading-xl" data-lines>
            Have a site the world should find?
          </h2>
          <p className="lead" data-reveal>
            Install SEO Pilot today. You need Docker and about 2 GB of memory.
          </p>
          <a className="big-link" href={REPO_URL} data-reveal>
            github.com/black12-ag/seo-pilot-app
            <span className="accent" aria-hidden="true">
              ↗
            </span>
          </a>

          <FooterBar />
        </footer>
      </main>
    </>
  );
}
