# Pitch deck (10 slides)

Classic startup / project pitch. Tells a story in 10 slides:

1. Cover
2. Problem
3. Solution
4. Market size (stat callout)
5. Product (three pillars)
6. Traction (KPI row)
7. Business model
8. Roadmap (timeline)
9. The ask
10. Why now (closing)

## Run

```sh
node recipes/families/pitch-deck/build.js \
  --theme microsoft-azure \
  --out my-pitch.pptx
```

## Override data

Pass `--data path/to/data.json`. Schema mirrors `data.json` in this folder.
