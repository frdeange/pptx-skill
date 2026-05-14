# Anti-Monotony: Patterns With Intention

The goal is not "no patterns." Patterns make decks readable and professional. The goal is to **stop emitting the same patterns every time**, which is what makes AI decks recognizable on sight.

This guide defines:
1. What the "AI smell" looks like.
2. The three profile modes and what they allow.
3. Concrete variation rules the planner enforces.
4. A pre-flight checklist before generating.

---

## 1. AI-Deck Smell (what to defend against)

You can spot an AI-generated deck in seconds because they share these tells:

| Tell | Why it screams "AI" |
|------|---------------------|
| Thin accent line under every title | Default polish that ships with most AI codepaths |
| 2×2 card grid on most content slides | Cheapest way to fill space without thinking |
| Identical title formatting on every slide | No hierarchy variation between section and content slides |
| Same icon-in-circle on every header | Motif used as filler, not as accent |
| Generic blue palette (`#2563EB`) | Default Tailwind/Anthropic-ish choice |
| Calibri + Calibri | Toolkit default, no design intent |
| Body text centered | Looks "balanced" but reads slow |
| Every slide ends with a CTA card | Marketing template overfitting |
| Bullet lists on 80% of slides | No layout variety |
| Same opening verb on every header ("Drive…", "Unlock…", "Empower…") | LLM tone leak |

**Rule:** if a stranger could correctly guess "AI made this" in under 3 seconds, you've failed the variation test.

---

## 2. Profile Modes

Choose **one profile per deck**. The profile decides how much variation to enforce.

### Conservative

For board decks, investor decks, regulated industries (finance, legal, healthcare), compliance reports.

| Property | Value |
|----------|-------|
| `max_repeat_layout` | 3 (same layout up to 3× in a row OK) |
| `pattern_weight` | 0.75 (high consistency) |
| Motifs allowed | `clean-divider`, `kpi-band`, `side-label` |
| Layout pool | Title, agenda, two-column, KPI row, comparison, chart-focus, summary |
| Palette feel | Restrained, low saturation, navy/charcoal/cream |

What to do:
- Repeat the same layout for similar content (KPI page after KPI page is fine).
- Keep typography consistent: same title size, same body size.
- One single motif applied subtly.

What to avoid:
- Heavy motifs (gradient orbs, cutout photos).
- More than 2 accent colors.

### Balanced

Default mode. Most internal and external decks.

| Property | Value |
|----------|-------|
| `max_repeat_layout` | 2 |
| `pattern_weight` | 0.55 |
| Motifs allowed | `icon-circles`, `soft-cards`, `section-stripe` |
| Layout pool | All except `split-hero` |
| Palette feel | Distinct, content-informed, 1 accent |

What to do:
- Vary layouts every 1–2 slides.
- Use one motif consistently but vary its scale (small in body slides, big on section dividers).
- Allow occasional asymmetry (left-heavy slide, then right-heavy).

What to avoid:
- Same layout 3× in a row.
- 4 different motifs in one deck.

### Creative

Marketing, launches, keynotes, brand decks.

| Property | Value |
|----------|-------|
| `max_repeat_layout` | 1 (no immediate repeats) |
| `pattern_weight` | 0.30 |
| Motifs allowed | `gradient-orb`, `cutout-photo`, `bold-callout` |
| Layout pool | All including `split-hero`, `stat-callout`, `image-quote` |
| Palette feel | Bold, high contrast, possibly dark dominant |

What to do:
- Switch layouts every slide.
- Use full-bleed images, oversized type, stat callouts.
- Dark-then-light "sandwich" structure (dark title + dark conclusion, light content).

What to avoid:
- Generic stock-photo look.
- Centered paragraphs (still wrong, even in creative).

---

## 3. Variation rules the planner enforces

Run via `python scripts\style\style_planner.py plan --profile <X> --slides N --seed S --out plan.json`.

The planner enforces:

1. **No layout repeats beyond profile limit.** It re-rolls until the constraint holds.
2. **Single motif per deck.** No mixing motifs from different style families.
3. **Single font pair per deck.** Header + body. No third font.
4. **Deterministic with seed.** Same seed → same plan. Lets you A/B test variations.
5. **Decision trace in output.** Every choice is logged in `style-plan.json` so you can debug.

You can re-roll the plan by changing the seed:
```powershell
python scripts\style\style_planner.py plan --profile balanced --slides 12 --seed 88 --out plan-v2.json
```

---

## 4. Soft anti-patterns to bake into prompts

When you ask an LLM to draft slide content, include these constraints in the prompt to avoid common tone leaks:

- "Do not start more than 2 slide titles with the same verb."
- "Do not use the words 'leverage', 'empower', 'unlock', 'streamline', or 'seamless' unless the source material uses them."
- "Vary sentence length. Mix short declarative sentences with one longer sentence per slide."
- "Avoid the structure 'verb + noun + outcome' on every header."

---

## 5. Pre-flight checklist (before generating)

Answer each question. If any is unclear, stop and clarify.

1. **Audience**: who is in the room? (CEO board / engineering team / external customers / press)
2. **Mode**: which profile fits? (conservative / balanced / creative)
3. **Tone**: cautious / direct / persuasive / inspirational?
4. **Topic-specific palette idea**: what colors does *this* topic suggest?
5. **One motif**: which single visual signature carries the deck?
6. **Pattern budget**: which 2–3 layouts will dominate? Which 1–2 layouts will I use sparingly for surprise?
7. **Hard constraints**: brand colors, fixed fonts, mandatory disclaimers?
8. **No-go list**: which AI tells am I going to actively avoid in this deck?

Write the answers down (even one line each) before you start producing slides. The planner output (`style-plan.json`) is meant to capture #4–#6 mechanically; #1–#3 and #7–#8 are your job.

---

## 6. Final variation pass (after generation)

After all slides are produced, do a quick variation audit:

- Open all slides side by side (use `python scripts\office\thumbnail.py deck.pptx`).
- Squint or zoom out. Do they all look the same shape?
- Count layouts. Is the rhythm reasonable for the profile?
- Read titles in sequence. Do they follow the same grammar pattern? Rewrite at least one.
- Find the dullest slide and add one visual element (icon, stat callout, image).
- Find the busiest slide and remove one element.

A 30-second variation pass at the end is what separates a "skill-generated deck" from a deck that just happens to have been generated.
