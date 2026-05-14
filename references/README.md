# references/

This folder is for **source `.pptx` files** you want to derive new themes from.

Everything in this folder (except this README) is listed in `.gitignore` because:

1. **Copyright** — corporate or licensed decks usually can't be redistributed.
2. **Size** — some event decks are 100s of MB and exceed GitHub's file-size limit.

So no source decks ship with this repository.

## Deriving a new theme from your own deck

1. Drop your `.pptx` file in this folder.
2. Unpack it:

   ```powershell
   python ..\scripts\office\unpack.py --input "your-deck.pptx" --out unpacked\
   ```

3. Inspect:
   - `unpacked\ppt\theme\theme1.xml` — color scheme, fonts.
   - `unpacked\ppt\slideMasters\slideMaster1.xml` — master layout, type sizes.

4. Copy the closest existing theme from `..\themes\` (e.g. `microsoft-azure.json`) and override the tokens you want to change (colors, fonts, type scale, motif).

5. Save as `..\themes\<your-theme-id>.json`.

See `..\themes\README.md` for the full theme schema.

## Acknowledgement

The theme JSONs shipped in `themes/microsoft-*.json` were derived from publicly accessible Microsoft event decks following the process above. Only **design tokens** (colors, fonts, spacing) were extracted — no proprietary imagery, slide content, or layout XML was copied or redistributed.
