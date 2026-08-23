/** `/` -- most visitors arrive from GitHub and decide in ten seconds whether to
 *  clone. The hero is a real extraction log replaying, showing the agent choose
 *  web_search, then decide it needs competitor_search, then skip the scrape.
 *  Show the claim working rather than describing it.
 */

import React, { useEffect, useState } from "react";

import ExtractionLog from "../components/ExtractionLog/ExtractionLog";
import { Accordion, Button } from "../components/ui";
import { normalizeRun } from "../api/adapters";
import { completedRun } from "../fixtures/runs";
import { useTheme } from "../theme/theme";
import styles from "./Landing.module.css";

const FULL_RUN = normalizeRun(completedRun);
const STEP_MS = 1400;
/** How long the finished log rests before the loop restarts. The last row is
 *  the skip -- the thing a visitor is here to notice -- so it holds longest. */
const HOLD_MS = 5000;

/** The verb that rotates in the headline. Each one is something the agent
 *  actually does, in the order a run does them. */
const VERBS = ["search", "compare", "read", "skip"];
const VERB_MS = 2000;

function useRotatingVerb(reducedMotion) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (reducedMotion) return undefined;
    const timer = window.setInterval(
      () => setIndex((i) => (i + 1) % VERBS.length),
      VERB_MS
    );
    return () => window.clearInterval(timer);
  }, [reducedMotion]);
  return VERBS[index];
}

/** Replays the real log one row at a time. Never renders an empty panel: the
 *  hero's whole job is showing the claim working, and a visitor who lands
 *  mid-reset would see nothing. With motion off, the finished log shows
 *  immediately -- the page must be legible without the animation. */
function useReplay(reducedMotion) {
  const [visible, setVisible] = useState(reducedMotion ? FULL_RUN.calls.length : 1);

  useEffect(() => {
    if (reducedMotion) {
      setVisible(FULL_RUN.calls.length);
      return undefined;
    }
    const complete = visible >= FULL_RUN.calls.length;
    const timer = window.setTimeout(
      () => setVisible(complete ? 1 : visible + 1),
      complete ? HOLD_MS : STEP_MS
    );
    return () => window.clearTimeout(timer);
  }, [reducedMotion, visible]);

  const calls = FULL_RUN.calls.slice(0, visible).map((call, index) => ({
    ...call,
    state: index === visible - 1 && call.state === "complete" ? "running" : call.state,
  }));

  return {
    ...FULL_RUN,
    calls,
    isRunning: visible < FULL_RUN.calls.length,
    totals: {
      ...FULL_RUN.totals,
      calls: calls.filter((c) => c.state !== "skipped").length,
      skipped: calls.filter((c) => c.state === "skipped").length,
      durationMs: calls.reduce((sum, c) => sum + (c.durationMs || 0), 0) || null,
    },
  };
}

const PIPELINE = [
  {
    title: "Reads what you're asking about",
    body: "A company and a category. That's the whole input — no field-by-field configuration of which providers to run.",
  },
  {
    title: "Searches for what's actually known",
    body: "Funding, launches, category share, how the market talks about them. Through your own SearXNG, so no third party sees the query.",
  },
  {
    title: "Maps the competitive set",
    body: "Direct competitors in the same category, with what each is doing right now — not a static list scraped once.",
  },
  {
    title: "Finds the people worth contacting",
    body: "Named decision-makers scored on how relevant the role actually is to what you're selling.",
  },
  {
    title: "Skips what it doesn't need, and says why",
    body: "If the search results already covered the about page, it won't scrape it — and the log records that decision in plain language.",
  },
  {
    title: "Writes the brief and the outreach",
    body: "One intelligence brief, a campaign playbook, and a drafted message per person. Everything persists, so a repeat run is a cache hit.",
  },
];

const DIFFERENTIATORS = [
  {
    label: "Legible",
    title: "You can see it decide",
    body: "Every tool call is a numbered, timed row — including the ones it declined and the reason. Most products hide the skips. Surfacing them is the proof the agent reasoned instead of running everything.",
  },
  {
    label: "Portable",
    title: "Bring your own model",
    body: "Anthropic, OpenAI, or Groq behind one provider-neutral interface. Swapping providers is an environment variable, not a rewrite. With no key at all it still runs — and says plainly that it's running everything.",
  },
  {
    label: "Private",
    title: "Nothing leaves your machine",
    body: "Self-hosted, MIT licensed, no accounts and no telemetry. Your MongoDB, your SearXNG, your keys. The fonts are even bundled so the app works air-gapped.",
  },
];

const FAQ = [
  {
    question: "What do I need to get started?",
    answer:
      "Docker and one command. ./dev.sh brings up MongoDB, SearXNG, the MCP server, the API, and the frontend, and installs everything the first time. An LLM key is optional — without one the agent can't choose, so it runs every tool and the interface tells you so.",
  },
  {
    question: "What does it cost to run?",
    answer:
      "The software is MIT licensed and free. You pay whatever your model provider charges for the tokens a run uses, which is typically a handful of tool-calling turns plus one synthesis call. Groq has a free tier if you want to try it at zero cost.",
  },
  {
    question: "Does my data go anywhere?",
    answer:
      "Only to the LLM provider whose key you set, and only the research context needed to synthesise the brief. Search runs through your own SearXNG instance and everything persists to your own MongoDB. There is no IntelBox server, no account, and no telemetry.",
  },
  {
    question: "How much control do I have over what the agent does?",
    answer:
      "Research depth, whether to look for decision-makers at all, and whether to bypass the 30-day cache — all set per run. The agent chooses within those bounds, and the extraction log shows exactly what it chose.",
  },
  {
    question: "What happens on a repeat run?",
    answer:
      "A company researched in the last 30 days is served straight from storage instead of being researched again. Profiles start showing as aging at 21 days and stale at 30, with a re-run button on the row. Force-refresh overrides it.",
  },
  {
    question: "Can I use it without an LLM provider?",
    answer:
      "Yes, with a caveat the UI is explicit about. Without a key there is nothing to make decisions, so the orchestrator falls back to calling all four tools unconditionally and the log is banner-labelled 'No provider configured'. You get a brief, but not an agentic one.",
  },
];

const SETUP = [
  "git clone https://github.com/sanjayy0612/Intel-box.git",
  "cd Intel-box",
  "./dev.sh",
];

export default function Landing() {
  const { theme, toggle } = useTheme();
  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const run = useReplay(reducedMotion);
  const verb = useRotatingVerb(reducedMotion);

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <span className={styles.brand}>
          <span className={styles.mark} aria-hidden="true" />
          <span className="t-h3">IntelBox</span>
        </span>
        <div className={styles.topBarActions}>
          <Button variant="ghost" onClick={toggle}>
            {theme === "dark" ? "Light" : "Dark"}
          </Button>
          <Button variant="secondary" href="https://github.com/sanjayy0612/Intel-box">
            GitHub
          </Button>
          <Button variant="primary" to="/app">
            Open the workspace
          </Button>
        </div>
      </header>

      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <p className={`${styles.eyebrow} t-mono-label`}>
            <span className={styles.dot} aria-hidden="true" />
            Self-hosted market intelligence
          </p>
          <h1 className="t-display">
            The agent decides
            <br />
            what to{" "}
            <span className={styles.verbSlot}>
              {/* Hidden copies hold the slot open at the width of the longest
                  word, so cycling never reflows the line. */}
              {VERBS.map((word) => (
                <span key={word} className={styles.verbGhost} aria-hidden="true">
                  {word}
                </span>
              ))}
              <span key={verb} className={styles.verb}>
                {verb}
              </span>
            </span>
            .
          </h1>
          <p className={`${styles.lede} t-body-lg`}>
            Give it a company and a category. It picks its own research tools one at a time,
            reacting to what each result turns up, and hands back a brief, a playbook, and the
            people worth contacting.
          </p>
          <div className={styles.heroActions}>
            <Button variant="primary" size="large" to="/research/new">
              Run research
            </Button>
            <Button variant="secondary" size="large" href="https://github.com/sanjayy0612/Intel-box">
              Read the source
            </Button>
          </div>
          <p className={`${styles.heroNote} t-body-sm`}>
            MIT licensed · No accounts · Bring your own model
          </p>
        </div>

        <div className={styles.heroLog}>
          <ExtractionLog run={run} />
          <p className={`${styles.caption} t-caption`}>
            A real run. Note step 04 — the agent declined to scrape, and said why.
          </p>
        </div>
      </section>

      <section className={styles.section} id="pipeline">
        <div className={styles.sectionHead}>
          <p className={`${styles.eyebrow} t-mono-label`}>The loop</p>
          <h2 className="t-h2">It runs the whole pipeline</h2>
          <p className={`${styles.sectionLede} t-body-lg`}>
            Six things happen between your two words of input and a finished brief. You can watch
            every one of them as it goes.
          </p>
        </div>

        <ol className={styles.pipeline}>
          {PIPELINE.map((step, index) => (
            <li key={step.title} className={styles.pipelineStep}>
              <span className={`${styles.stepIndex} t-mono-data`} data-numeric>
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className={styles.stepBody}>
                <h3 className="t-h3">{step.title}</h3>
                <p className={`${styles.muted} t-body-sm`}>{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <p className={`${styles.eyebrow} t-mono-label`}>Why this one</p>
          <h2 className="t-h2">Three things that make it different</h2>
        </div>
        <div className={styles.cards}>
          {DIFFERENTIATORS.map((item) => (
            <article key={item.title} className={styles.card}>
              <p className={`${styles.cardLabel} t-mono-label`}>{item.label}</p>
              <h3 className="t-h3">{item.title}</h3>
              <p className={`${styles.muted} t-body-sm`}>{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <p className={`${styles.eyebrow} t-mono-label`}>Setup</p>
          <h2 className="t-h2">Running in three commands</h2>
          <p className={`${styles.sectionLede} t-body-lg`}>
            One script starts MongoDB, SearXNG, the MCP server, the API, and the frontend, and
            installs the dependencies the first time.
          </p>
        </div>
        <ol className={styles.setup}>
          {SETUP.map((command) => (
            <li key={command} className="t-mono-data">
              <span className={styles.prompt} aria-hidden="true">
                $
              </span>
              {command}
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <p className={`${styles.eyebrow} t-mono-label`}>Questions</p>
          <h2 className="t-h2">Common questions</h2>
        </div>
        <Accordion items={FAQ} />
      </section>

      <section className={styles.cta}>
        <h2 className="t-h2">See it choose its own tools</h2>
        <p className={`${styles.muted} t-body-lg`}>
          Point it at a company you already know well and check its work.
        </p>
        <Button variant="primary" size="large" to="/research/new">
          Run research
        </Button>
      </section>

      <footer className={styles.footer}>
        <p className={`${styles.muted} t-body-sm`}>MIT licensed. No accounts, no telemetry.</p>
        <a
          className="t-body-sm"
          href="https://github.com/sanjayy0612/Intel-box"
        >
          github.com/sanjayy0612/Intel-box
        </a>
      </footer>
    </div>
  );
}
