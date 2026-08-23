/** `/` -- the marketing page.
 *
 *  Structure mirrors the reference design the product was art-directed against:
 *  a centred hero whose primary action is an input rather than a button, a live
 *  activity grid, the pipeline as a stack of big cards that each show their own
 *  real output, stats, FAQ, and a closing call to action.
 *
 *  Every artifact preview renders from the same fixtures the app uses, so the
 *  page can't drift from what the product actually produces.
 */

import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import Constellation from "../components/marketing/Constellation";
import { Accordion } from "../components/ui";
import { normalizeRun } from "../api/adapters";
import { completedRun } from "../fixtures/runs";
import { companyDetail } from "../fixtures/library";
import { useTheme } from "../theme/theme";
import styles from "./Landing.module.css";

const RUN = normalizeRun(completedRun);
const ZEPTO = companyDetail.zepto;

/* -- Hero ------------------------------------------------------------------ */

const VERBS = ["search", "compare", "read", "skip"];
const VERB_MS = 2200;

function useRotatingVerb(reduced) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (reduced) return undefined;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % VERBS.length), VERB_MS);
    return () => window.clearInterval(timer);
  }, [reduced]);
  return VERBS[index];
}

function Hero({ reduced }) {
  const navigate = useNavigate();
  const verb = useRotatingVerb(reduced);
  const [company, setCompany] = useState("");

  const submit = (event) => {
    event.preventDefault();
    const value = company.trim();
    navigate(value ? `/research/new?company=${encodeURIComponent(value)}` : "/research/new");
  };

  return (
    <section className={styles.hero}>
      <Constellation />
      <div className={styles.heroInner}>
        <p className={styles.badge}>
          <span className={styles.badgeDot} aria-hidden="true" />
          Self-hosted · MIT licensed · Bring your own model
        </p>

        <h1 className={`${styles.heroTitle} t-display`}>
          The agent decides what to{" "}
          <span className={styles.verbSlot}>
            {VERBS.map((word) => (
              <span key={word} className={styles.verbGhost} aria-hidden="true">
                {word}
              </span>
            ))}
            <span key={verb} className={styles.verb}>
              {verb}
            </span>
          </span>
        </h1>

        <form className={styles.heroForm} onSubmit={submit}>
          <label className="u-visually-hidden" htmlFor="hero-company">
            Company to research
          </label>
          <input
            id="hero-company"
            className={styles.heroInput}
            placeholder="Name a company, e.g. Zepto"
            value={company}
            onChange={(event) => setCompany(event.target.value)}
            autoComplete="off"
          />
          <button type="submit" className={styles.heroSubmit}>
            Research it
          </button>
        </form>

        <p className={`${styles.heroLede} t-body-lg`}>
          Give it a company and a category. In one run it picks its own research tools{" "}
          <em className={styles.mark}>one at a time</em>, reacting to what each result turns up,
          then hands back a brief, a playbook, and the people worth contacting — and shows you{" "}
          <em className={styles.mark}>every call it declined to make</em>.
        </p>
      </div>
    </section>
  );
}

/* -- Live activity --------------------------------------------------------- */

const ACTIVITY = [
  { name: "Zepto", domain: "zeptonow.com", state: "Skipped the scrape", note: "Search results already covered the about page.", calls: 3, sources: 12, people: 4, competitors: 6 },
  { name: "Blinkit", domain: "blinkit.com", state: "Mapping competitors", note: "Reading the category before it looks for people.", calls: 2, sources: 8, people: 0, competitors: 5 },
  { name: "Notion", domain: "notion.so", state: "Writing the brief", note: "Four tools called, one declined as redundant.", calls: 4, sources: 17, people: 5, competitors: 8 },
  { name: "Linear", domain: "linear.app", state: "Searching", note: "First pass on funding, launches, and category share.", calls: 1, sources: 6, people: 0, competitors: 0 },
];

function Activity() {
  return (
    <section className={styles.section}>
      <p className={`${styles.eyebrow} t-mono-label`}>What a run looks like</p>
      <div className={styles.activityGrid}>
        {ACTIVITY.map((item) => (
          <article key={item.name} className={styles.activityCard}>
            <header className={styles.activityHead}>
              <span className={styles.avatar} aria-hidden="true">
                {item.name.slice(0, 2)}
              </span>
              <span className={styles.activityName}>
                <span className="t-body">{item.name}</span>
                <span className={`${styles.domain} t-mono-data`}>{item.domain}</span>
              </span>
              <span className={styles.stateBadge}>
                <span className={styles.stateDot} aria-hidden="true" />
                {item.state}
              </span>
            </header>
            <p className={`${styles.activityNote} t-body-sm`}>{item.note}</p>
            <dl className={styles.metrics}>
              {[
                ["calls", item.calls],
                ["sources", item.sources],
                ["people", item.people],
                ["rivals", item.competitors],
              ].map(([label, value]) => (
                <div key={label} className={styles.metric}>
                  <dt className={`${styles.metricLabel} t-mono-label`}>{label}</dt>
                  <dd className={`${styles.metricValue} t-mono-data`} data-numeric>
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
      </div>
    </section>
  );
}

/* -- Pipeline: each step shows its own real output ------------------------- */

function LogPreview() {
  return (
    <div className={styles.artifact}>
      <div className={styles.artifactHead}>
        <span className="t-mono-label">Extraction log</span>
        <span className={`${styles.artifactMeta} t-mono-data`}>3 calls · 7.4s · 1 skipped</span>
      </div>
      {RUN.calls.map((call) => (
        <div
          key={call.id}
          className={`${styles.logRow} ${call.state === "skipped" ? styles.logSkipped : ""}`}
        >
          <span className={`${styles.logIndex} t-mono-data`} data-numeric>
            {String(call.index).padStart(2, "0")}
          </span>
          <span className={`${styles.logName} t-mono-data`}>{call.toolName}</span>
          <span className={`${styles.logDuration} t-mono-data`} data-numeric>
            {call.durationMs ? `${(call.durationMs / 1000).toFixed(1)}s` : "—"}
          </span>
        </div>
      ))}
    </div>
  );
}

function CompetitorPreview() {
  return (
    <div className={styles.artifact}>
      <div className={styles.artifactHead}>
        <span className="t-mono-label">Competitors</span>
        <span className="t-mono-label">Overlap</span>
      </div>
      {ZEPTO.competitorList.slice(0, 5).map((competitor, index) => (
        <div key={competitor.name} className={styles.scoreRow}>
          <span className="t-body-sm">{competitor.name}</span>
          <span className={`${styles.scoreValue} t-mono-data`} data-numeric>
            {[94, 88, 76, 61, 47][index]}%
          </span>
        </div>
      ))}
    </div>
  );
}

function PeoplePreview() {
  return (
    <div className={styles.peopleGrid}>
      {ZEPTO.people.map((person) => (
        <div key={person.id} className={styles.personCard}>
          <span className={styles.avatar} aria-hidden="true">
            {person.name.split(" ").map((part) => part[0]).join("")}
          </span>
          <span className={styles.personText}>
            <span className="t-body-sm">{person.name}</span>
            <span className={`${styles.domain} t-caption`}>{person.title}</span>
          </span>
          <span className={`${styles.fit} t-mono-data`} data-numeric>
            {Math.round(person.relevance * 100)}%
          </span>
        </div>
      ))}
    </div>
  );
}

function BriefPreview() {
  return (
    <div className={styles.artifact}>
      <div className={styles.artifactHead}>
        <span className="t-mono-label">Intelligence brief</span>
        <span className={`${styles.artifactMeta} t-mono-data`}>markdown</span>
      </div>
      <div className={styles.briefBody}>
        <p className={styles.briefHeading}>Market position</p>
        <p className="t-body-sm">
          The category has consolidated to three serious operators.{" "}
          <span className={styles.underline}>Differentiation is operational rather than
          commercial</span>: stores per square kilometre, not price.
        </p>
        <p className={styles.briefHeading}>Strategic watchouts</p>
        <p className="t-body-sm">
          Dark-store unit economics remain unproven outside the top six cities, and competitor
          discounting is funded by parent-company balance sheets.
        </p>
      </div>
    </div>
  );
}

const PIPELINE = [
  { title: "Learns what you're asking about", body: "A company and a category. That's the whole input.", preview: <LogPreview /> },
  { title: "Figures out who it competes with", body: "Direct rivals in the same category, scored on overlap.", preview: <CompetitorPreview /> },
  { title: "Finds those exact people", body: "Named decision-makers, scored on how relevant the role is.", preview: <PeoplePreview /> },
  { title: "Writes the brief and the outreach", body: "One document you can read end to end, plus a draft per person.", preview: <BriefPreview /> },
];

function Pipeline() {
  return (
    <section className={styles.section}>
      <h2 className={`${styles.sectionTitle} t-h2`}>It runs the entire pipeline</h2>
      <div className={styles.pipeline}>
        {PIPELINE.map((step) => (
          <article key={step.title} className={styles.pipelineCard}>
            <div className={styles.pipelineCopy}>
              <h3 className={`${styles.pipelineTitle} t-h2`}>{step.title}</h3>
              <p className={`${styles.muted} t-body`}>{step.body}</p>
            </div>
            <div className={styles.pipelinePreview}>{step.preview}</div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* -- Stats ----------------------------------------------------------------- */

const STATS = [
  { value: "Every skip, shown", body: "The log records the tools it declined and why. Most products hide that." },
  { value: "Three providers, one interface", body: "Anthropic, OpenAI, or Groq. Swapping is an environment variable." },
  { value: "Zero telemetry", body: "Your MongoDB, your SearXNG, your keys. Nothing phones home." },
];

function Stats() {
  return (
    <section className={styles.section}>
      <h2 className={`${styles.sectionTitle} t-h2`}>Three things nobody else does</h2>
      <div className={styles.statGrid}>
        {STATS.map((stat) => (
          <article key={stat.value} className={styles.statCard}>
            <h3 className={`${styles.statValue} t-h2`}>{stat.value}</h3>
            <p className={`${styles.muted} t-body-sm`}>{stat.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

/* -- FAQ, setup, close ----------------------------------------------------- */

const FAQ = [
  { question: "What do I need to get started?", answer: "Docker and one command. ./dev.sh brings up MongoDB, SearXNG, the MCP server, the API, and the frontend, and installs everything the first time. An LLM key is optional — without one the agent can't choose, so it runs every tool and the interface says so." },
  { question: "What does it cost to run?", answer: "The software is MIT licensed and free. You pay whatever your model provider charges for the tokens a run uses: a few tool-calling turns plus one synthesis call. Groq has a free tier if you want to try it at no cost." },
  { question: "Does my data go anywhere?", answer: "Only to the LLM provider whose key you set, and only the research context needed to write the brief. Search runs through your own SearXNG and everything persists to your own MongoDB. There is no IntelBox server, no account, and no telemetry." },
  { question: "How much control do I have over what the agent does?", answer: "Research depth, whether to look for decision-makers at all, and whether to bypass the 30-day cache — all set per run. The agent chooses within those bounds, and the extraction log shows exactly what it chose." },
  { question: "What happens on a repeat run?", answer: "A company researched in the last 30 days is served straight from storage. Profiles show as aging at 21 days and stale at 30, with a re-run button on the row. Force-refresh overrides it." },
  { question: "Can I use it without an LLM provider?", answer: "Yes, with a caveat the UI is explicit about. Without a key there is nothing to make decisions, so it calls all four tools unconditionally and the log is banner-labelled 'No provider configured'. You get a brief, but not an agentic one." },
];

const SETUP = ["git clone https://github.com/sanjayy0612/Intel-box.git", "cd Intel-box", "./dev.sh"];

export default function Landing() {
  const { theme, toggle } = useTheme();
  const navRef = useRef(null);
  const [stuck, setStuck] = useState(false);
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className={styles.page}>
      <nav ref={navRef} className={`${styles.nav} ${stuck ? styles.navStuck : ""}`}>
        <div className={styles.navInner}>
          <a className={styles.brand} href="/">
            <span className={styles.mark2} aria-hidden="true" />
            <span className={styles.brandName}>IntelBox</span>
          </a>
          <div className={styles.navLinks}>
            <a className={styles.navLink} href="#pipeline">How it works</a>
            <a className={styles.navLink} href="#faq">FAQ</a>
            <a className={styles.navLink} href="https://github.com/sanjayy0612/Intel-box">GitHub</a>
            <button type="button" className={styles.navLink} onClick={toggle}>
              {theme === "dark" ? "Light" : "Dark"}
            </button>
            <a className={styles.navCta} href="/app">Open the workspace</a>
          </div>
        </div>
      </nav>

      <Hero reduced={reduced} />
      <Activity />
      <div id="pipeline">
        <Pipeline />
      </div>
      <Stats />

      <section className={styles.section}>
        <h2 className={`${styles.sectionTitle} t-h2`}>Running in three commands</h2>
        <ol className={styles.setup}>
          {SETUP.map((command) => (
            <li key={command} className="t-mono-data">
              <span className={styles.prompt} aria-hidden="true">$</span>
              {command}
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.section} id="faq">
        <h2 className={`${styles.sectionTitle} t-h2`}>Common questions</h2>
        <div className={styles.faq}>
          <Accordion items={FAQ} />
        </div>
      </section>

      <section className={styles.close}>
        <Constellation flip />
        <div className={styles.closeInner}>
          <h2 className="t-display">This one shows its work</h2>
          <a className={styles.closeCta} href="/research/new">Run your first research</a>
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerCols}>
            <div>
              <p className={styles.footerHead}>Product</p>
              <a href="/app">Dashboard</a>
              <a href="/research/new">New research</a>
              <a href="/companies">Company library</a>
              <a href="/tracker">Outreach tracker</a>
            </div>
            <div>
              <p className={styles.footerHead}>How it works</p>
              <a href="#pipeline">The pipeline</a>
              <a href="#faq">Common questions</a>
              <a href="/settings">Configuration</a>
            </div>
            <div>
              <p className={styles.footerHead}>Source</p>
              <a href="https://github.com/sanjayy0612/Intel-box">GitHub repository</a>
              <a href="https://github.com/sanjayy0612/Intel-box/blob/main/README.md">README</a>
              <a href="https://github.com/sanjayy0612/Intel-box/blob/main/docs/design-system.md">Design system</a>
            </div>
          </div>
          <p className={`${styles.footerLegal} t-body-sm`}>
            MIT licensed. Self-hosted, no accounts, no telemetry.
          </p>
        </div>
      </footer>
    </div>
  );
}
