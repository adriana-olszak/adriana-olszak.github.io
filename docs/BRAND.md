# Brand guide: M1 "Board + Serif"

Approved visual direction for everything made for Adriana's content: site pages, post covers and share images,
diagrams, newsletter emails, slides and CV restyling.
Tokens live in `src/styles/brand.json` (source of truth), exposed as CSS custom properties and in `src/lib/brand.ts`.
Agents follow this guide for any visual work.

## 1. Principles
- **Whiteboard ground, plum ink.** A grey, board-like background; warm plum-black text. Calm, not decorative.
- **Ink does all structure.** Borders, diagrams, headings and layout use ink and muted. Colour is reserved for meaning.
- **One colour, one meaning.** Plum, clay, sage and marigold each carry exactly one job (section 2). Never reuse one for decoration.
- **Fraunces means a human voice.** The serif appears only where a person is speaking: titles, pull quotes, the margin aside.
- **Hand-drawn only inside images.** Kalam and rough strokes live in diagrams and covers, never in page chrome.
- **Real over generated.** Real runs, real boards, real diagrams. Nothing invented.
- **Light and dark are both first-class.** Neither is a fallback; every component is checked in both.
- **Voice is not fixed yet.** It will be tuned after several posts are written. This guide styles; it does not dictate tone.

## 2. Colour roles
Use token names, never hex literals, in components. Values come from `src/styles/brand.json` for both modes.

| Token | Role | Never use for |
|---|---|---|
| `bg` | Page ground (whiteboard grey / dark board) | Card surfaces, fills for emphasis |
| `card` | Raised surfaces: cards, code blocks, inputs | Page background |
| `ink` | Text, borders on emphasis, all diagram structure | Status meaning |
| `muted` | Metadata, captions, TOC, secondary text | Body copy, anything needing strong contrast |
| `rule` | Hairlines, dividers, card borders | Text |
| `link` | Plum: links, focus rings, the primary button only | Emphasis, status, decorative accents |
| `on-link` | Text on a `link` fill (button label) | Anything not on plum |
| `event` | Clay: events, failing states, the ONE marked path in an image | Links, decoration, "positive" highlights |
| `ack` | Sage: passing, acknowledged, chosen | Links, decoration, events |
| `on-ack` | Text on an `ack` fill | Anything not on sage |
| `event-bg` | Tint behind failing/removed lines (diff `✗`) | Text colour |
| `ack-bg` | Tint behind passing/added lines (diff `✓`) | Text colour |
| `highlight` | Marigold: text highlight, margin-aside rule, at most one fill per image | Links, status, more than one fill per image |
| `on-highlight` | Text on a `highlight` fill (the `<mark>`) | Anything not on marigold |

Rule: colour never carries meaning alone (see section 9).

## 3. Type
| Face | Use |
|---|---|
| **Fraunces** | Titles (h1-h3), pull quotes, the italic margin aside |
| **Instrument Sans** | Body, UI, buttons |
| **DM Mono** | Metadata (dates, read time, series label), code, figure captions' labels |
| **Kalam** | Hand lettering inside diagrams and covers only |

- Fallbacks: Fraunces then Georgia/serif; Instrument Sans then system-ui; DM Mono then ui-monospace.
- Titles balance their wrap (`text-wrap: balance`); keep titles to two or three lines.
- Series eyebrow and metadata: DM Mono, small, uppercase with letter-spacing, in `muted`. Never clay: clay is reserved for events and failing states.
- Self-host the fonts; do not load from Google at runtime on the site.

## 4. Layout
- **Measure:** body text about 64-72ch. Never full-width paragraphs.
- **Post page, wide screens:** a right rail beside the text holds the table of contents ("On this page", current section marked with a plum rule) and the margin aside. Under about 900px the rail collapses: TOC hidden, the aside flows inline.
- **Post header:** series eyebrow, title, then a meta row: author pill (small round avatar + name), read time, **Copy page** button.
- **Copy page** copies the post as Markdown for pasting into an AI chat. Secondary button style (outlined), not plum.
- **Author pill:** the real portrait (cropped round) once available; initials in an ink circle until then.
- Generous vertical rhythm; sections separated by `rule` hairlines, not boxes.
- Respect safe-area insets; 16px minimum side gutter on phones; no horizontal page scroll.

## 5. Components
- **Post card:** `card` surface, `rule` border, series/category + read time in DM Mono, Fraunces title, one-line summary, and a **Read →** text link in `link`. No status lane, no carousel.
- **List footer:** count line in DM Mono ("Latest three, newest first") and an **All writing →** link. Listings never scroll sideways.
- **Code diff:** removed lines on `event-bg` with a leading `✗`, added lines on `ack-bg` with a leading `✓`; context lines indented. The glyph is always present.
- **Options table:** columns for option, what it takes, what it costs, verdict. Only the **rejected** option's name is struck through; the rest of its row stays readable. Verdict words ("Chosen", "Given up", "Fallback") are text, with sage for chosen.
- **Pull quote:** Fraunces italic, larger, with a 3px `highlight` (marigold) left rule, the same voice marker as the margin aside, and an optional small DM Mono attribution in `muted`. One per post is plenty.
- **Margin aside:** Fraunces italic, ink, a thin `highlight` (marigold) left rule. No box, no rotation, no background.
- **Callout:** `card` surface with `rule` border; a text label ("Note", "Warning") so meaning is never colour-only.
- **Inline highlight:** `<mark>` uses `highlight` with `on-highlight`.
- **Subscribe box:** "Follow along", one line of copy, email field, plum **Subscribe** button; mention RSS as the alternative.
- **Buttons:** primary is plum (`link`/`on-link`), pill-shaped, once per view. Secondary is outlined `ink`/`rule`.
- **Focus:** a visible 2px `link` outline with offset on every interactive element.

## 6. Images
Five kinds, each with one job.

1. **Generated cover (every post).** Hand-drawn, rough.js / Excalidraw style, built at build time from the post's series, title and 3-4 frontmatter keywords, seeded so it is identical on every build. It is also the share image (1200x630 at `/og/blog/<id>.png`). Boxes hold the post's own nouns; the clay ring or arrow marks the path the post is really about. A cover must not make a claim the post doesn't. The bottom-right corner shows the main tag and read time as a small DM Mono pill (e.g. `#agentic-sdlc · 8 min`); no decorative dots.
2. **Receipt.** A terminal card cut from a real run, typically red then green. Dark in both themes (it is a screen). One marigold mark on the line that matters.
3. **Workshop board.** The author works remotely, so this is a screenshot of the real board from the session (Miro, FigJam, Mural or an Excalidraw room). Crop tight on the cluster the paragraph is about. Blur names, cursors and avatars unless people agreed to be shown. At most one clay circle or arrow. Real boards from real sessions only, never mock-ups. A video-call screenshot is fine only with everyone's consent.
4. **Diagram as code.** Mermaid with `look: handDrawn`, or Excalidraw sketches exported to SVG from Obsidian. Clay on one node and one path at most. Lanes are allowed here (they explain a system).
5. **Portrait.** One real portrait, reused everywhere. No filter, duotone or retouching on the face.

Style: hand-drawn for covers and diagrams; clean ink for code and receipts. Clay marks one path, marigold one fill; nothing else is saturated.

Mermaid snippet:

````md
```mermaid
---
config:
  look: handDrawn
  theme: neutral
---
flowchart LR
  S[service] -- same transaction --> O[(outbox table)]
  O -- relay --> T{{topic}}
  T --> C[consumer]
  C -. cannot parse .-> D[(DLQ)]
  style O stroke:#A3492F,stroke-width:2px
  linkStyle 3 stroke:#A3492F,stroke-width:2px
```
````
(The hex above is the clay token's light value, because Mermaid cannot read CSS variables. Take it from `brand.json`; do not guess.)

Do:
- Caption every figure ("Fig. 1 · what it shows") and write real alt text.
- Use only nouns and numbers that appear in the post.
- Export SVG for diagrams so they stay crisp and themeable.

Don't:
- AI-generated people or "photos", or stock imagery.
- Retyped or invented terminal output, or screenshots retyped by hand.
- Numbers in an image that are not in the post.
- More than one clay path or one marigold fill in an image.
- Tilted sticky-note gimmicks on pages (the author finds them cheesy).
- A post-lifecycle/status lane (drafted, reviewed...) on reader-facing pages. Lanes belong inside diagrams only.
- Carousels. Listings use "Read →" and "All writing →".

## 7. Dark mode
- Both modes are designed, not inverted. Tokens carry a light and a dark value; `prefers-color-scheme` applies by default, and `data-theme="light|dark"` (theme toggle) overrides.
- Same roles, same meanings in both modes. Plum, clay and sage lighten in dark mode to keep AA contrast.
- Covers and diagrams must be drawn from tokens so they work in both modes (or be rendered per mode). Receipts stay dark in both.
- Share images and email are light-only.
- Check every visual change in both modes before calling it done.

## 8. Newsletter notes (React Email, later)
- **Light only.** Email clients handle dark mode and web fonts unevenly; do not rely on either.
- **System-font fallbacks:** Georgia for titles, system-ui/Helvetica/Arial for body, monospace for metadata.
- Takes only the plum accent from M1: plum primary button ("Read on the site"), plum links, ink text on a plain light ground.
- Header: "Adriana Olszak · Issue NN" and the series label; title; summary; button; footer with why they receive it and an unsubscribe link.
- No status lane, no carousel, no invented numbers.
- Always ship a **plain-text version** with the same content and the full URL.
- Inline styles, table-safe layout, 600px max width, alt text on every image.

## 9. Accessibility
- WCAG AA contrast in both modes. `tests/unit/brand.test.ts` enforces token pairs; run `npm test` after any token change.
- Never colour alone: `✗`/`✓` always accompany red/green; labels accompany callouts and verdicts.
- Visible focus on all interactive elements.
- Alt text on every image (covers: describe the drawing's subject and the marked path; receipts: transcribe the real output's key line).
- Respect `prefers-reduced-motion`; no animation is required to understand anything.

## 10. Checklist before publishing anything visual
- [ ] Only tokens used; no hex literals in components (diagram tools excepted, values copied from `brand.json`).
- [ ] Each colour used for its one meaning only; at most one clay path and one marigold fill per image.
- [ ] Checked in light and dark.
- [ ] `npm test` passes (contrast tests).
- [ ] Alt text on every image; ✗/✓ present wherever red/green appear.
- [ ] Every number and noun in an image is in the post; receipts come from real runs.
- [ ] No stock, no AI-generated people, no sticky-note tilt, no lifecycle lane, no carousel.
- [ ] Fraunces only for a human voice; Kalam only inside images.
- [ ] For posts: `npm run check-post` clean; drafts still `draft: true`.
- [ ] Content rules in AGENTS.md respected (no invented facts or numbers).
