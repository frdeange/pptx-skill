# Azure Icons — License & Attribution

The SVG files in this folder are a curated subset of the **official Microsoft Azure architecture icon set**, obtained from:

https://learn.microsoft.com/azure/architecture/icons/

## Microsoft icon terms

Microsoft permits use of these icons in **architectural diagrams, training materials, and documentation**. You may copy, distribute, and display the icons only for those permitted uses unless granted explicit permission by Microsoft. Microsoft reserves all other rights.

### Do

- Use the icon to illustrate how products can work together.
- Include the product name somewhere close to the icon.
- Use the icons as they appear within Azure.

### Don't

- Don't crop, flip, or rotate icons.
- Don't distort or change icon shape.
- Don't use Microsoft product icons to represent your own product or service.

## Version

`Azure_Public_Service_Icons_V21` (downloaded from `https://arch-center.azureedge.net/icons/`).

## How this skill uses them

The `recipes/layouts/azure-architecture.js` layout consumes these SVGs via `recipes/lib/icon_render.js`, which rasterizes them to PNG at the requested size and embeds them in the PPTX. **Icons are never modified** (no recolor, no shape distortion) — only resized, in compliance with the terms above.

## Updating to a newer version

Run:

```powershell
.\scripts\azure\download_icons.ps1
```

This re-downloads the latest official zip and re-curates the subset listed in `manifest.json`.
