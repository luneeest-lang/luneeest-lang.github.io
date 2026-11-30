# Site Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle every moatool page to mockup D (A's white + blue palette, C's search-first home and input/result cards) without changing URLs, copy, logic or structured data.

**Architecture:** HTML templates stay in `scripts/lib/render.js`; a new `scripts/lib/icons.js` holds inline Tabler SVGs; `assets/style.css` is rewritten on the same class names; a new `assets/home.js` filters home cards.

**Tech Stack:** Node 24 static build, plain CSS/JS, Pretendard (jsDelivr dynamic subset), Tabler Icons (MIT, inlined).

**Spec:** `docs/superpowers/specs/2026-11-30-site-redesign-design.md`

## Global Constraints

- No change to URLs, titles, descriptions, body copy, JSON-LD, calculator logic.
- CRLF in repo files; tests first; `npm test` green before push.
- Text contrast 4.5:1 body; no horizontal scroll at 375px; light and dark mode.
- Privacy policy font sentence names jsDelivr instead of Google Fonts.

## Review Focus

- Home with JavaScript off: every card must still be visible (filter only hides with JS).
- Search with no match: show an empty message, not a blank page.
- Calculator inputs with long default widths must not overflow at 375px (grid `minmax(0,1fr)`).
- Share-link restore and example-value behaviour must survive the new form wrapper (`formFields()` queries inside `#tool-form`).
- Text tools (char-count etc.) with copy buttons and textarea must still lay out.

---

### Task 1: Icons
**Files:** Create `scripts/lib/icons.js`; Test `tests/build.test.js`
- [ ] Download the ~28 Tabler outline SVGs from `cdn.jsdelivr.net/npm/@tabler/icons@3.19.0/icons/outline/`, generate `ICONS = { name: '<path…>' }` and `icon(name)` returning `<svg class="icon" aria-hidden="true" …>`; `TOOL_ICONS` maps every slug to a name.
- [ ] Test: every slug in `SLUGS` has a `TOOL_ICONS` entry that exists in `ICONS`.

### Task 2: Home
**Files:** Modify `scripts/lib/render.js` (`renderHome`, `toolCard`, `head`), `scripts/lib/forms.js` (`HOME_GROUPS`, `POPULAR`), `content/ui/{ko,en}.json`; Create `assets/home.js`
- [ ] Tests: home has `id="tool-search"`, filter buttons `data-filter` for all/money/date/life/text, popular section with 8 cards, each tool card has `data-group` and an `<svg class="icon"`, 22 tools appear in groups, empty message `id="search-empty" hidden`, home loads `/assets/home.js`.
- [ ] Implement; JS filters by `data-search` text and `data-group`.

### Task 3: Calculator layout + font
**Files:** Modify `scripts/lib/render.js` (`renderToolPage`, `fontTags`), `content/{ko,en}/privacy.json`
- [ ] Tests: inputs wrapped in `<div class="input-card">`; results remain `.results` inside `#tool-form`; page loads Pretendard from cdn.jsdelivr.net and no Google Fonts; privacy mentions jsDelivr.
- [ ] Take-home pay: result card gets deduction bars (`assets/tools/take-home-pay.js`), test that the bars container exists.

### Task 4: Stylesheet
**Files:** Rewrite `assets/style.css`
- [ ] Tokens from the spec, dark mode block, mobile rules; keep `[data-category]` selectors (same blue).
- [ ] Browser check: home, 3 calculators, a text tool, a guide, about, 404 at 1280px and 375px, light and dark.

### Task 5: Ship
- [ ] `npm test`, build, commit, ff-merge, push, live check, IndexNow for changed pages, memo update.
