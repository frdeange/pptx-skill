# Editing or Building from a Template

Use this path when you have an existing `.pptx` (template, branded deck, prior version) and want to **reuse its layouts and visual identity** instead of building from scratch.

For from-scratch creation, see [creating.md](creating.md).

---

## Workflow at a glance

1. **Analyze** the template: thumbnails + text extract.
2. **Plan** which template slide each piece of content maps to.
3. **Unpack** the `.pptx` into a working folder.
4. **Reshape** the slide list (delete, duplicate, reorder).
5. **Edit content** in each slide's XML.
6. **Clean** orphaned files and rels.
7. **Pack** back into a valid `.pptx`.
8. **QA** with PowerPoint (PDF + PNG renders).

---

## 1. Analyze

```powershell
python scripts\office\thumbnail.py template.pptx
python -m markitdown template.pptx
```

- `thumbnail.py` writes `thumbnails.jpg` — see all layouts at a glance.
- `markitdown` dumps text, including placeholders, speaker notes, and bullet structure.

Look for:
- What layouts exist? (title, content, two-column, image-heavy, divider, ...)
- What placeholder text/images mark "edit me here"?
- What's the visual rhythm? (Where are the section dividers?)

---

## 2. Plan slide mapping

For each piece of source content, **pick one template slide**.

Use **varied layouts** — this is the #1 mistake when working from a template. If the template has 8 layouts but you use only "title + bullets" 12 times, you've thrown away the template's value.

Match content type to layout style:
- Key points → bullet slide or three-cards
- Team info → multi-column
- Testimonials → quote slide
- Metrics → KPI row or stat-callout
- Transitions → section divider

If your style plan (from `style_planner.py`) suggests a layout for slide N, prefer a template slide that matches.

---

## 3. Unpack

```powershell
python scripts\office\unpack.py template.pptx unpacked\
```

This:
- Extracts the `.pptx` zip into `unpacked\`.
- Pretty-prints every XML file for readability.
- Normalizes smart quotes to regular ASCII quotes (you'll re-encode on pack).

Folder structure inside `unpacked\`:

```
[Content_Types].xml
_rels\.rels
docProps\
ppt\
  presentation.xml         <-- slide order is here, inside <p:sldIdLst>
  slides\
    slide1.xml
    slide2.xml
    ...
  slideLayouts\
  slideMasters\
  media\
  _rels\
    presentation.xml.rels
```

---

## 4. Reshape (structural changes first!)

**Always finish structural changes before editing content.** Mixing them creates broken refs.

### Delete a slide

1. Open `ppt\presentation.xml`.
2. Find `<p:sldIdLst>`.
3. Remove the `<p:sldId>` entry for the slide you want gone.
4. Run `clean.py` later to drop the orphaned `slideN.xml` and its rels.

### Duplicate a slide

```powershell
python scripts\office\add_slide.py unpacked\ slide2.xml
```

This duplicates `slide2.xml` (with its rels, notes, and media refs), updates `[Content_Types].xml`, and prints the new `<p:sldId>` you need to insert into `<p:sldIdLst>` at the desired position.

### Create a new slide from a layout

```powershell
python scripts\office\add_slide.py unpacked\ slideLayout3.xml
```

### Reorder

Just rearrange the `<p:sldId>` elements inside `<p:sldIdLst>`.

---

## 5. Edit content (per slide)

Open each `ppt\slides\slideN.xml` and replace placeholder text. Use whatever text-editing tool you have. For sub-agents: each slide is a separate XML file, so they can be edited in parallel.

### Find what to replace

Look for runs of `<a:t>…</a:t>` containing placeholder text. Typical patterns:
- `Lorem ipsum`
- `Click to add title`
- `Subtitle here`
- `{{NAME}}`, `${PROJECT}`, `<placeholder>`

The QA runner (`run_qa.py`) flags these automatically.

### Formatting rules

- **Bold titles, section headers, and inline labels.** Use `b="1"` on `<a:rPr>`:
  ```xml
  <a:r><a:rPr lang="en-US" sz="2800" b="1"/><a:t>Section header</a:t></a:r>
  ```
- **Real bullets via `<a:buChar>` or `<a:buAutoNum>`.** Never paste `•` into `<a:t>`.
- **Inherit bullets from layout when possible** — only override with `<a:buChar>` or `<a:buNone>` if you need to.

### Smart quotes

`unpack.py` and `pack.py` round-trip smart quotes through ASCII so editing tools don't choke. If you **add** new text that needs curly quotes, write XML entities:

| Character | Unicode | XML entity |
|-----------|---------|-----------|
| `“` | U+201C | `&#x201C;` |
| `”` | U+201D | `&#x201D;` |
| `‘` | U+2018 | `&#x2018;` |
| `’` | U+2019 | `&#x2019;` |

Example:
```xml
<a:t>the &#x201C;Agreement&#x201D; defines...</a:t>
```

### Multi-paragraph content

If the source has multiple items (numbered list, multiple sections), create **separate `<a:p>` elements**. Never concatenate into one paragraph.

❌ Wrong:
```xml
<a:p><a:r><a:t>Step 1: Do this. Step 2: Then that.</a:t></a:r></a:p>
```

✅ Correct:
```xml
<a:p>
  <a:pPr algn="l"/>
  <a:r><a:rPr lang="en-US" sz="2400" b="1"/><a:t>Step 1</a:t></a:r>
</a:p>
<a:p>
  <a:pPr algn="l"/>
  <a:r><a:rPr lang="en-US" sz="2000"/><a:t>Do this.</a:t></a:r>
</a:p>
<a:p>
  <a:pPr algn="l"/>
  <a:r><a:rPr lang="en-US" sz="2400" b="1"/><a:t>Step 2</a:t></a:r>
</a:p>
```

Copy `<a:pPr>` from the original paragraph to preserve line spacing and alignment.

### Template slot ≠ source items

If the template has 4 cards for team members and you only have 3, **delete the 4th card entirely** (image + text boxes). Don't leave it with empty text — it leaves an orphan visual.

### Whitespace

Use `xml:space="preserve"` on `<a:t>` if the text starts/ends with whitespace:
```xml
<a:t xml:space="preserve"> indented text </a:t>
```

### XML libraries

Use `defusedxml.minidom`. The stdlib `xml.etree.ElementTree` strips namespaces and corrupts the file. Most of the time, you can edit with simple text find-and-replace if you're surgical.

---

## 6. Clean

```powershell
python scripts\office\clean.py unpacked\
```

Removes:
- Slide XML files not referenced in `<p:sldIdLst>`.
- Their slide-rels files.
- Media files no longer referenced by any slide/layout/master.
- Orphan entries in `[Content_Types].xml`.

---

## 7. Pack

```powershell
python scripts\office\pack.py unpacked\ output.pptx --original template.pptx
```

`--original` is recommended: the packer compares against the original to validate that no required parts are missing and that ContentTypes are coherent.

The packer:
- Re-encodes smart quotes from ASCII back to `&#x201C;` etc.
- Condenses pretty-printed XML (whitespace).
- Validates the zip structure.

---

## 8. QA

```powershell
python scripts\qa\run_qa.py --input output.pptx --out-dir qa-out --profile balanced --seed 42 --render
```

Then inspect:
- `qa-out\qa-report.json` — placeholder findings, layout repetition, content checks.
- `qa-out\render\output.pdf` — full deck PDF.
- `qa-out\render\slides\slide-*.png` — per-slide screenshots for visual review.

See [qa.md](qa.md) for the QA prompt and review checklist.

---

## Common pitfalls

| Pitfall | Fix |
|---------|-----|
| Manually copying slide XML files | Use `add_slide.py` — manual copy misses ContentTypes, rels, notes refs |
| Mixing structural and content changes | Do all delete/duplicate/reorder first, then content |
| Replacing long source text into a small template slot | Truncate or split; or pick a different slot |
| Leaving the 4th card with empty text | Delete the whole shape group, not just the text |
| Pasting Unicode bullets `•` into `<a:t>` | Use `<a:buChar char="•"/>` in `<a:pPr>` instead |
| Editing master/layout XML to "fix" one slide | Slide-level overrides should go in the slide XML, not the master |
| Skipping `clean.py` before packing | You end up with orphan files in the `.pptx`; bloated and sometimes invalid |
