# Azure solution family

Builds an 8-slide Microsoft Learn-style solution architecture deck centered on an Azure architecture diagram.

## Usage

```powershell
node recipes/families/azure-solution/build.js --theme microsoft-architecture --out azure-solution.pptx
node recipes/families/azure-solution/build.js --theme microsoft-architecture --out azure-solution.pptx --data path\to\data.json
```

Arguments:

- `--theme`: theme id from `themes/` (default: `microsoft-architecture`)
- `--out`: output `.pptx` path (default: `azure-solution.pptx`)
- `--data`: optional JSON data file; defaults to this folder's `data.json`

## Customizing

Edit `data.json` to change slide copy, Azure services, diagram groups, node coordinates, and edges. Architecture nodes use service IDs or aliases from `assets/azure-icons/manifest.json`; for example `cosmos-db`, `app-service`, `openai`, or `k8s`.
