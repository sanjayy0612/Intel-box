# IntelBox design system

Reference this when implementing frontend work — e.g. "implement the run detail
screen per `docs/design-system.md`".

Every colour and type decision in the app derives from this document. If
something isn't specified here, it isn't in the system yet — add it here first,
then build it.

> **This is v3.** v1 was a light "specialty coffee lab" palette; v2 was dark with
> an amber accent. v3 is the current system: dark ground, one emerald signal,
> Geist, and headings set at weight 400. Section 12 records what changed.

---

## 1. Design thesis

IntelBox is a self-hosted market intelligence agent. Its one real
differentiator is that **the agent decides which research tools it needs**
instead of running a fixed pipeline. Everything in the design serves that claim.

The visual direction is an **instrument panel running at night**: near-black
ground, one emerald signal, generous space, and values set in mono wherever you
would compare them across rows. Dark is the default, not a theme option — this
is a tool people leave open while the agent works, and the interface should
recede until something needs them.

Headings sit at **weight 400**, not 600. That lightness is the defining move of
the whole system; setting them bold turns it into a different, much heavier
product. If a screen feels wrong and you can't say why, check the heading
weight first.

**The single job of the interface:** make the agent's reasoning legible, then
get out of the way of the report.

### Anti-defaults — do not build these

1. Purple/indigo gradient SaaS. No gradient fills anywhere.
2. Glassmorphism, frosted panels, or blur as a hierarchy device.
3. An icon per feature. The app has no icon language; the rail uses mono glyphs
   and nothing else does.

Also avoid: drop shadows for hierarchy on a dark ground (they're invisible —
use a lighter surface), animated counters, decorative numbered markers, and
more than one accented element per region.

---

## 2. Colour

### Ground

Near-black, faintly cool, so amber reads warm against it rather than muddy.

| Token | Dark | Light | Role |
|---|---|---|---|
| `--bg` | `#0A0A0A` | `#FFFFFF` | Page |
| `--surface` | `#111111` | `#FAFAFA` | Cards, panels, tables |
| `--surface-raised` | `#161616` | `#FFFFFF` | Hover, inputs, the layer above a card |
| `--surface-sunken` | `#0C0C0C` | `#F4F4F4` | Rail, table headers, footer |
| `--surface-inset` | `#0C0C0C` | `#0A0A0A` | Log and artifact panels. **Dark in both themes.** |

### Text

| Token | Dark | Light |
|---|---|---|
| `--text` | `#EDEDED` | `#0A0A0A` |
| `--text-secondary` | `#A1A1A1` | `#525252` |
| `--text-muted` | `#8F8F8F` | `#616161` |
| `--text-on-accent` | `#04150F` | `#FFFFFF` |

`--text-on-accent` is theme-dependent and the two values are opposites. In dark
mode the amber fill is light and takes a near-black label; in light mode the
amber darkens and takes white. **Never hardcode a label colour on an accent
surface.**

### Signal

Emerald is the product's one loud colour. It marks two things and nothing else:
**the agent is working**, and **this is the single next action on the screen**.

| Token | Dark | Light | Role |
|---|---|---|---|
| `--accent` | `#10B981` | `#036A4C` | Primary action, active nav, running state, highlights |
| `--accent-hover` | `#34D399` | `#02543D` | |
| `--accent-soft` | 8% emerald | 8% emerald | Tinted background behind an accent label |
| `--accent-line` | 35% emerald | 30% emerald | Border on an accented surface |
| `--success` | `#10B981` | `#036A4C` | Complete, fresh, strong fit |
| `--warn` | `#F5A524` | `#8A5A00` | Aging cache, follow-up coming due |
| `--danger` | `#F87171` | `#B3261E` | Failure, stale, destructive |

If you find the accent in a third context, that context is wrong. Within a
sanctioned one a list may legitimately show several — the company library marks
every aging entry, because marking one would make the column useless.

### The inset panel keeps its own tokens

The extraction log is dark in **both** themes. Anything drawn on it must use
tokens that do not follow the theme, or light mode puts a light-theme grey on a
near-black panel at 3.6:1:

```
--text-on-inset  --text-secondary-inset  --text-muted-inset
--accent-on-inset  --accent-on-inset-soft  --accent-on-inset-line  --hairline-inset
```

This trap has now been hit three times in a row, in three different palettes.
Before shipping anything drawn on an inset surface, check every text colour on
it against the *light* theme, not just the dark one.

### Status semantics

Every state indicator draws from this mapping. Do not invent a colour for a new
state.

| State | Colour | Form |
|---|---|---|
| Idle / queued | secondary text | Hairline pill, no fill |
| Running | Emerald | Tinted pill, accent label |
| Complete / fresh | Emerald | Tinted pill, or a 7px dot |
| Aging (21–30 days) | Warn | 7px dot with a soft halo |
| Stale (30+ days) | Danger | 7px dot + a visible "Re-run" |
| Failed | Danger | Tinted pill + reason text |
| Skipped | secondary text | Struck-through label, no pill |
| Role fit | Emerald / warn / grey | Labelled meter + percentage |

### Contrast

4.5:1 minimum for all text, in both themes, verified with axe-core across all
ten routes. No information is ever carried by colour alone — every status
colour pairs with a label, glyph, or shape.

---

## 3. Typography

Two faces. Geist carries everything; Geist Mono carries any value you would
compare across rows — durations, counts, IDs, tool names, log lines, eyebrows.

```css
--font-ui:   "Geist Variable", "Geist", system-ui, sans-serif;
--font-mono: "Geist Mono Variable", "Geist Mono", ui-monospace, monospace;
```

**Bundle the fonts, don't fetch them.** Installed as `@fontsource` packages and
imported in `src/main.jsx`. IntelBox is self-hosted with no telemetry and must
work air-gapped; a CDN request on every page load contradicts its own pitch.

### Scale

Utility classes in `src/styles/base.css`.

| Token | Size / line-height | Weight | Tracking |
|---|---|---|---|
| `t-display` | clamp(38–60) / 1.05 | **400** | -0.01em |
| `t-h1` | clamp(30–44) / 1.12 | **400** | -0.01em |
| `t-h2` | clamp(26–36) / 1.12 | **400** | -0.005em |
| `t-h3` | 20 / 1.4 | 500 | 0 |
| `t-body-lg` | 17 / 1.6 | 400 | 0 |
| `t-body` | 16 / 1.5 | 400 | 0 |
| `t-body-sm` | 14 / 1.5 | 400 | 0 |
| `t-caption` | 13 / 1.45 | 400 | 0 |
| `t-mono-label` | 11 / 1.4 | 500 | 0.08em, uppercase |
| `t-mono-data` | 13 / 1.45 | 400 | 0 |

Weights 400/500 only — 600 exists nowhere. **Sentence case everywhere** except `t-mono-label`,
whose uppercase treatment is what distinguishes an eyebrow from a heading.

`tabular-nums` is applied to both mono classes and anything with
`[data-numeric]`, so values don't jitter as they update during a live run.

---

## 4. Space, shape, motion

**Spacing** — 4px base: `4, 8, 12, 16, 24, 32, 48, 64, 96, 128`. Nothing
between steps. Card padding `24px`. Section rhythm `128px` on the landing page,
`32px` inside the app.

**Radius** — `--radius-sm: 6px`, `--radius: 8px`, `--radius-lg: 16px`,
`--radius-xl: 20px`, `--radius-pill: 999px`. Cards and panels take `16px`;
controls take `8px`. 16px is the dominant radius by a wide margin.

**Elevation** — on a dark ground a shadow is nearly invisible, so lift comes
from a lighter surface plus a hairline. `--shadow-float` exists only for layers
that float over the page (drawer, dialog).

**Layout** — persistent left rail, 232px expanded / 64px collapsed, collapsing
to a top bar under 900px and to glyphs under 560px. App content max 1200px,
landing max 1120px.

**Motion**

```css
--dur-fast: 120ms;  --dur-base: 200ms;  --dur-slow: 320ms;
--ease: cubic-bezier(0.2, 0, 0.13, 1);
```

Animate `transform` and `opacity` only. Four orchestrated moments, and no
others: a new log entry arriving during a live run, the rotating verb in the
landing hero, the drawer sliding in, and the slow pulse of the lit nodes in the
constellation backdrop. Every animation is wrapped in
`@media (prefers-reduced-motion: no-preference)`; with motion off the hero
shows the finished log rather than replaying it.

---

## 5. Components

`src/components/ui/`, exported from its `index.js`. A screen that needs a new
primitive needs an entry in this section first.

**Button** — 40px, radius 12, 14.5px/600. `primary` (amber fill, one per view),
`secondary`, `ghost`, `destructive`. Sizes `small` (32) and `large` (48).
Avoid disabled buttons; where one must be disabled it carries `disabledReason`,
surfaced on hover and focus. Never a spinner inside a button — run state belongs
in the extraction log.

**Fields** — `TextField` (44px, radius 12), `ChoiceField` (radio set, selected
option takes an amber tint), `ToggleField`. Every scope control carries a helper
line stating the consequence in plain language. Placeholders show a real valid
example — `Zepto`, `quick commerce` — never "e.g. …".

**Table** — hairline rows, no zebra, sticky mono header on `--surface-sunken`,
56px rows, right-aligned numerics. The whole row is the click target via a real
link with a stretched `::after`, so it keeps keyboard focus and an accessible
name. Below 700px rows become stacked blocks; empty cells drop out rather than
stacking as a bare label.

**StatusPill / FreshnessDot** — per the status table in §2. Never more than one
pill per row or card region.

**FitScore** — role relevance as a labelled meter: band name, percentage, and a
bar. Rendered in bands (strong / likely / weak) rather than two decimals,
because the underlying score is a model's estimate and decimals imply precision
it doesn't have. `role_relevance_score` has existed on every `DecisionMaker`
since the first version and nothing surfaced it until now.

**StatTile** — one number worth glancing at, label above, context below. At most
one accented tile per row.

**Tabs** — 2px amber underline on the active tab, count badges in mono. Roving
`tabindex` with arrow, Home, and End.

**Drawer** — right side, 520px, `--shadow-float`, ESC and overlay-click to
dismiss, focus trapped and restored to the trigger on close.

**Accordion** — built on `<details>`/`<summary>`, so keyboard operation, screen
reader semantics, and find-in-page expansion come from the platform.

**EmptyState** — an invitation, not an apology. An `h3` naming the space, one
line explaining it, one primary button. Never "No data available", never an
illustration.

---

## 6. The signature element: the extraction log

The one thing the app should be remembered by. It gets the boldness budget;
everything around it stays quiet.

A dark inset panel rendering the agent's tool-use loop as a timed, numbered
record. Live during a run, permanent afterward as part of the run's provenance.

Panel header: `t-mono-label` "Extraction log" left, running totals
("4 calls · 7.4s · 1 skipped") right. Then one row per tool call on a
`26px | 1fr | auto` grid: bare index, tool name in mono, duration right-aligned,
human-readable outcome beneath. Below 520px the duration drops to its own line.

**The running row** takes an amber tint and amber index, name, and duration. It
is the only amber in the panel. A 2px bar under the last row fills toward
completion.

**Numbering is load-bearing.** The calls are a genuine sequence — each was
chosen in reaction to the previous result. Don't copy numbered markers to
non-sequential lists. The index counts *calls*, not distinct tools.

**Show skipped steps.** When the agent declines a tool, render the row struck
through and state the reason. Most products hide this. Surfacing it is the
visible proof that the agent reasoned rather than fanned out. Never suppress a
skip. A tool that was never offered — `linkedin_search` on a run scoped without
people — is not a skip and is not shown.

**Fallback mode.** With no LLM provider the orchestrator calls all four tools
unconditionally. The run carries `fallback_mode: true` and the panel says so in
an amber banner: "No provider configured — running all tools." Never let the
fallback masquerade as agentic behaviour.

**Semantics.** An `<ol>` with `aria-live="polite"`. The bar is a
`role="progressbar"` with a real `aria-valuenow`. Only genuinely new rows
animate; a poll that re-renders the list must not re-animate it.

---

## 7. Information architecture

Ten routes. Detail lives in tabs and drawers, not in more pages.

**Public** — `/` landing, `/login` (stub for planned multi-user support).

**Workspace** — `/app` dashboard (stat row, in flight, follow-ups due, recent
briefs, aging soon), `/research/new`, `/runs/:id`, `/companies`,
`/companies/:slug`, `/outreach`, `/tracker`, `/settings`.

### The landing page

Most visitors arrive from GitHub and decide in ten seconds whether to clone.

1. **Hero** — centred, over a constellation backdrop. A pill badge, a headline
   with a rotating verb (search / compare / read / skip), then **an input as the
   primary action** rather than a button: name a company and it carries straight
   into `/research/new` via the query string. The verb slot holds hidden copies
   of every word so the line can't reflow mid-cycle.
2. **What a run looks like** — a 2×2 grid of activity cards: avatar, name,
   domain in mono, state badge, and a four-metric row.
3. **It runs the entire pipeline** — four large cards, each with a light heading
   on the left and **its own real artifact preview on the right**: the extraction
   log, competitor overlap scores, people with fit percentages, the brief. Every
   preview renders from the same fixtures the app uses, so the page cannot drift
   from what the product actually produces.
4. **Three things nobody else does** — tall stat cards.
5. **Setup** — three commands on an inset panel.
6. **FAQ** — an accordion.
7. **Closing call to action** over a flipped constellation, then a column footer.

Show the claim working rather than describing it.

### Deliberately not pages

Person detail (drawer), competitor comparison (tab), report export (an action).

---

## 8. Copy rules

- **Sentence case** everywhere except `t-mono-label` eyebrows.
- **Buttons name what happens**, verb first: `Run research`, `Mark sent`,
  `Re-run`. Never `Submit`, `OK`, `Go`.
- **An action keeps its name through the flow.** `Run research` produces
  "Researching", then "Research complete."
- **User's vocabulary, not the code's.** "Research depth", never "tool fan-out".
  "Last researched", never "cache TTL" outside settings.
- **Errors say what broke and what to do.** One sentence, no `Error:` prefix,
  no raw exception.
- **No "successfully", no "please", no "simply" or "just".**
- **Use contractions.** **"Your", not "my".**
- No exclamation marks. No emoji. Em dashes in rendered prose — `--` is a code
  comment convention and looks like a typo on screen.

---

## 9. Quality floor

Not negotiable, and not announced in the UI:

- Responsive to 360px. The rail collapses, tables stack below 700px, the
  extraction log stays legible at every width.
- Visible keyboard focus on every interactive element, offset so it survives an
  amber fill. Never `outline: none` without a replacement.
- Full keyboard operation: tab order follows visual order, drawers trap focus
  and restore it, ESC dismisses, a skip link is the first tab stop.
- `prefers-reduced-motion` respected everywhere.
- Semantic HTML. The extraction log is an ordered list; the FAQ is
  `<details>`; the fit score is a `role="meter"`.
- Every icon-only control has an `aria-label`; decorative glyphs are
  `aria-hidden`.
- Text contrast 4.5:1 minimum, verified in both themes.
- No information conveyed by colour alone.

---

## 10. Repo notes

- **`src/styles/tokens.css`** is the only place raw values live. Everything else
  is a CSS Module beside its component. No inline `style={}` objects — they
  can't express focus states, media queries, or `prefers-reduced-motion`.
- **`src/api/client.js`** is the only module that talks to the API.
  **`src/api/adapters.js`** owns every derivation from API shape to view shape.
  Anything the backend doesn't send is `null`, never approximated.
- **`VITE_USE_FIXTURES=1`** runs the whole UI off `src/fixtures/`, including a
  run that replays against the wall clock. Any new state needs a fixture, or it
  can't be reviewed.
- **`src/hooks/useAgentRun.js`** is the only hook wired to the backend, shared
  across screens through `app/RunContext.jsx`.

Backend contract the UI depends on: `AgentStep` carries `kind`, `tool_name`,
`duration_ms`, and a `skipped` status; `AgentRunRecord` carries `fallback_mode`.
Steps merge by `key` via `AgentRunRecord.apply_step`.

---

## 11. Reviewing your own work

1. Count the amber. More than one *context* in a region? Cut until one.
2. Count the primary buttons. More than one per view? Demote.
3. Any gradient that isn't the closing call to action? Any shadow on a
   non-floating element? Remove it.
4. Does anything animate beyond the three sanctioned moments? Remove it.
5. Read every string. Does it name what the user controls, or what the system
   does internally? Rewrite toward the user. Check for `--` in prose.
6. Grayscale the screen. Is every state still distinguishable?
7. Run the axe pass in both themes. Zero violations, or it isn't done.
8. Then remove one more thing.

---

## 12. Changelog

**v3 — emerald, Geist, light headings.** Rebuilt against the reference design
the product is art-directed toward, this time by reading its stylesheets and
screenshotting it rather than working from a description. Three things the
description had wrong: the accent is emerald `#10B981`, not amber; the face is
Geist, not DM Sans; and headings are **weight 400 at 60px/36px**, not 600. The
landing page was rebuilt from scratch around a centred hero whose call to action
is an input, and a pipeline section where each step renders its own real output.

What is deliberately *not* cloned: the reference's name, logo, testimonials,
customer names, and marketing copy. Those are its identity, not its design
language — reproducing them would be impersonation rather than art direction.


**v2 — dark, amber.** The light coffee-lab palette was replaced wholesale after
a design review against a reference product. Porcelain/Verdigris/Crema/Ash/Ember
are gone; Schibsted Grotesk, IBM Plex Mono, and Source Serif are replaced by DM
Sans and Geist Mono. Radii went from 6px to 12/16px. The report body no longer
uses a serif — two faces, not three. Dark is the default: someone who has never
touched the toggle gets the design as drawn rather than whatever their OS
prefers.

Three findings from that pass are worth keeping in mind, because each is a trap
the first system fell into too:

1. **A theme-flipping accent needs a theme-flipping label.** Light amber carries
   a dark label; dark amber carries white. A single `--text-on-accent` value
   fails one of the two at 3.6:1.
2. **A surface that ignores the theme needs tokens that ignore the theme.** The
   extraction log is dark in both modes, so light-theme greys on it measured
   3.6:1 until it got its own `-inset` token set.
3. **Rotating text must not resize its container.** The hero verb slot holds
   hidden copies of every word so the headline never reflows mid-cycle.

**Carried over from v1:** the extraction log as the signature element, skips
always visible with their reason, fixture mode as the review surface, bundled
fonts, and the 4.5:1 floor verified by axe in both themes.
