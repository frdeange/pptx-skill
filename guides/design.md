# Design Guidance

Pick a direction *for this deck*. Do not default to generic blue + Calibri + 2×2 grid.

---

## 1. Pick a palette

Choose 3–4 colors total. One dominates (60–70% visual weight), one supports, one is the sharp accent, one is the page/background neutral.

### Curated palettes

| Theme | Primary | Secondary | Accent | Neutral | Best for |
|-------|---------|-----------|--------|---------|----------|
| Midnight Executive | `1E2761` | `CADCFC` | `FFFFFF` | `0B1220` | Finance, board |
| Forest & Moss | `2C5F2D` | `97BC62` | `F5F5F5` | `FFFFFF` | Sustainability, agri |
| Coral Energy | `F96167` | `F9E795` | `2F3C7E` | `FFFFFF` | Lifestyle, retail |
| Warm Terracotta | `B85042` | `E7E8D1` | `A7BEAE` | `FFFFFF` | Hospitality, design |
| Ocean Gradient | `065A82` | `1C7293` | `21295C` | `F8FAFC` | Tech, ops |
| Charcoal Minimal | `36454F` | `F2F2F2` | `212121` | `FFFFFF` | Editorial, premium |
| Teal Trust | `028090` | `00A896` | `02C39A` | `F8FFFE` | Health, B2B SaaS |
| Berry & Cream | `6D2E46` | `A26769` | `ECE2D0` | `FFFFFF` | Lifestyle, services |
| Sage Calm | `84B59F` | `69A297` | `50808E` | `F4F7F5` | Wellness, education |
| Cherry Bold | `990011` | `FCF6F5` | `2F3C7E` | `FFFFFF` | Brand, launch |
| Neon Night | `0F172A` | `22D3EE` | `A78BFA` | `F8FAFC` | Tech keynote |
| IR Cream | `F8F9F5` | `0A2240` | `B08D57` | `FFFFFF` | Investor reports |

**Rule of thumb:** if you can drop this palette into an unrelated deck and it still "works," it's too generic for *this* topic. Make a more specific choice.

### Color do/don't

- ✅ Use real hex strings without `#` in PptxGenJS: `color: "FF0000"`
- ❌ Never use `#FF0000` — corrupts the file
- ❌ Never encode opacity in hex (`"00000020"`) — use `opacity: 0.12` instead
- ✅ Use `transparency: 50` (0–100) on `fill` for soft layered shapes

---

## 2. Pick a font pair

One header font with personality, one clean body font. Don't default to Arial+Arial.

| Header Font | Body Font | Mood |
|-------------|-----------|------|
| Georgia | Calibri | Editorial, serious |
| Arial Black | Arial | Bold, sporty |
| Calibri | Calibri Light | Modern minimal |
| Cambria | Calibri | Classic corporate |
| Trebuchet MS | Calibri | Friendly tech |
| Impact | Arial | Punchy, marketing |
| Palatino | Garamond | Premium, traditional |
| Consolas | Calibri | Engineering, data |
| Segoe UI Semibold | Segoe UI | Microsoft-native default |
| Yu Gothic Bold | Yu Gothic | Japanese corporate (IR) |

### Size hierarchy

| Element | Size (pt) | Weight |
|---------|-----------|--------|
| Slide title | 36–44 | Bold |
| Section header | 20–24 | Bold |
| Big stat | 60–96 | Bold |
| Body text | 14–16 | Regular |
| Captions / footnotes | 10–12 | Muted color |

---

## 3. Pick a motif

A motif is a small visual signature you repeat across the deck (with variation).

| Motif | Description | Profile fit |
|-------|-------------|-------------|
| `clean-divider` | Subtle full-width band as section separator | conservative |
| `kpi-band` | Thin top band with KPI markers | conservative |
| `side-label` | Vertical label on left edge ("01 / Strategy") | conservative |
| `icon-circles` | Icons inside small colored circles next to headers | balanced |
| `soft-cards` | Light cards with 1pt border + soft shadow | balanced |
| `section-stripe` | Full-bleed colored stripe for section dividers | balanced |
| `gradient-orb` | Soft gradient blob behind content | creative |
| `cutout-photo` | Photo with subject cut out and over text | creative |
| `bold-callout` | Oversized quote/number on a contrasting half | creative |

Pick **one** and commit. Don't use four motifs in one deck.

### Icon system

Rich layouts support an `icon` field on cards, KPIs, agenda items, process steps, and stat callouts. Use a Lucide name like `"rocket"`, an Azure service shortcut like `"azure:cosmos-db"`, or an object such as `{ "src": "lucide", "name": "shield" }`; set `icon: null` to opt out.

When `icon` is omitted, layouts infer a sensible Lucide icon from the title or label (for example, revenue uses a dollar sign, users uses a people icon, and security/audit content uses shield or eye motifs). Theme colors drive the icon tint, so keep labels descriptive and add explicit hints only where brand or product meaning matters.

---

## 4. Pick layouts

Vary layouts intentionally. Keep a mental rhythm: never more than 2 of the same layout in a row (balanced), never more than 3 (conservative), never more than 1 (creative).

| Layout id | When to use |
|-----------|-------------|
| `title-message` | Opening slide, section opener, closing slide |
| `agenda` | After title, before content |
| `two-column` | Compare/contrast, text + visual |
| `three-cards` | 3 supporting points, services, pillars |
| `kpi-row` | 3–5 key metrics |
| `timeline` | Roadmap, history, sequence |
| `comparison` | Before/after, options, vs. table |
| `image-quote` | Testimonial, customer story, mood |
| `chart-focus` | One chart dominates, minimal text |
| `process-flow` | Numbered steps, arrows, pipeline |
| `stat-callout` | One huge number + short explanation |
| `split-hero` | Half image, half text (creative only) |
| `summary` | Recap, next steps, CTA |

---

## 5. Spacing & polish

- Minimum slide margin: **0.5 inch** on all sides.
- Between content blocks: **0.3–0.5 inch**, used consistently across slides.
- Text-box internal padding: set `margin: 0` when aligning text with shapes or icons at the same x-position.
- Leave breathing room. Filling every inch is an AI tell.

---

## 6. Common pitfalls (PptxGenJS)

1. **Use hex strings without `#`** — `color: "FF0000"` not `"#FF0000"`
2. **Use `opacity` for transparency** — never 8-char hex
3. **`bullet: true`** — never Unicode "•"
4. **`breakLine: true`** between rich-text runs
5. **Each presentation needs a fresh `pptxgen()` instance** — don't reuse
6. **Never reuse option objects across calls** — PptxGenJS mutates them in place; clone or use a factory function
7. **`ROUNDED_RECTANGLE` doesn't pair with rectangular accent overlays** — overlays won't cover the rounded corners; use `RECTANGLE` for both
8. **`charSpacing`, not `letterSpacing`** (silently ignored)

---

## 7. Self-check before declaring done

- Does the palette feel chosen for the topic?
- Do I have one motif used consistently with variation?
- Is the layout rhythm varied (not the same layout 4 times in a row)?
- Are titles bold, big, and aligned?
- Is body text left-aligned (not centered)?
- Does every slide have a non-text visual?
- Is contrast strong (body text and icons readable on background)?
- Did I remove every placeholder string?

If any answer is "no", iterate. See [anti-monotony.md](anti-monotony.md) for deeper variation rules.
