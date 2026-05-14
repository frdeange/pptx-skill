# PowerPoint COM Reference

Technical reference for `scripts\office\powerpoint.py` and the COM-based rendering pipeline. Most users won't need this — `run_qa.py` and the higher-level guides drive the renderer for you. Read this when something fails and you need to understand the layer below.

---

## Why COM instead of LibreOffice

| Aspect | LibreOffice (`soffice`) | PowerPoint COM (`pywin32`) |
|--------|-------------------------|---------------------------|
| Install footprint | ~600 MB of LibreOffice | None if PowerPoint already installed |
| Visual fidelity | Re-renders with LO's engine; fonts and effects may shift | Renders with PowerPoint itself; matches what users see |
| Speed | Headless, decent | Slightly slower (launches PowerPoint) |
| Platforms | Linux/Mac/Windows | Windows only |
| Maintenance | Two engines to reason about | One engine (the real one) |

This skill targets Windows machines with PowerPoint already installed, so COM wins on fidelity and footprint.

---

## What the renderer does

`scripts\office\powerpoint.py` provides two subcommands:

### `check-env`

Validates:
- OS is Windows.
- `pywin32` (`pythoncom`, `win32com.client`) can be imported.
- PowerPoint COM can be reached (either an already-running instance, or one we launch).
- Optionally, the output directory is writable.

Returns a JSON report:

```json
{
  "schema_version": "1.0",
  "ok": true,
  "checks": [
    { "name": "os_windows",          "ok": true,  "detail": "Windows-11-..." },
    { "name": "pywin32",             "ok": true,  "detail": "installed" },
    { "name": "powerpoint_com",      "ok": true,  "detail": "PowerPoint COM available (version=16.0)" },
    { "name": "output_dir_writable", "ok": true,  "detail": "Writable: C:\\..." }
  ]
}
```

Exit codes:
- `0` — all good.
- `2` — something failed.

### `render`

Opens a `.pptx`, exports a PDF and/or per-slide PNGs, then closes PowerPoint.

```powershell
python scripts\office\powerpoint.py render `
  --input deck.pptx `
  --out-dir out `
  --pdf --png `
  --dpi 150 `
  --include-hidden false `
  --slides 1,3,5-7 `
  --timeout 180 `
  --json
```

Flags:

| Flag | Default | Meaning |
|------|---------|---------|
| `--input` | — | Path to the source `.pptx` |
| `--out-dir` | — | Where to write outputs |
| `--pdf` | off | Export the deck as a PDF |
| `--png` | off | Export each slide as PNG into `out-dir\slides\` |
| `--dpi` | 150 | PNG resolution (slide width in inches × dpi → pixel width) |
| `--include-hidden` | false | Whether to include hidden slides (`true` / `false`) |
| `--slides` | (all) | Comma list with ranges: `1,3,5-7` |
| `--timeout` | 180 | Total seconds budget before aborting |
| `--json` | off | Print machine-readable JSON to stdout |

Per-slide output includes `slide-{NN}-{name}.png` where `name` is sanitized from `Slide.Name` if available.

The JSON output records every slide's status (exported, hidden, error if any), so partial failures don't silently disappear.

---

## COM lifecycle (what to know if things break)

The renderer uses **`DispatchEx`** to launch a dedicated PowerPoint instance (not the user's running one), so it doesn't steal focus or fight a real editing session.

Lifecycle:

1. `pythoncom.CoInitializeEx(COINIT_APARTMENTTHREADED)`.
2. `win32com.client.DispatchEx("PowerPoint.Application")` — fresh instance.
3. `app.Visible = 1`, `DisplayAlerts = 1`. PowerPoint requires `Visible = True` for some `Export` paths to work.
4. `app.Presentations.Open(path, ReadOnly=True, Untitled=False, WithWindow=False)`.
5. If `--pdf`: `presentation.SaveAs(pdf_path, 32)`  where `32 == ppSaveAsPDF`.
6. If `--png`: iterate slides, call `slide.Export(path, "PNG", width_px, height_px)`.
7. `try/finally` always closes the presentation and quits the app.
8. `pythoncom.CoUninitialize()`.
9. If we exceeded the timeout, we force-kill the app PID via `Stop-Process -Id <pid> -Force`.

### Failure modes

| Symptom | Cause | Mitigation |
|---------|-------|------------|
| Hang on `Open()` | PowerPoint shows a security/repair dialog | Open the file manually in PowerPoint, accept dialogs, save, retry. We can't suppress modal dialogs across all PowerPoint versions reliably. |
| `RPC_E_DISCONNECTED` | Another COM client released the app mid-call | Close all PowerPoint windows, retry. We auto-retry once. |
| Wrong DPI / blurry PNGs | DPI flag misused | Width in pixels = `(SlideWidth_pt / 72) * dpi`. Default 150 → 1500 px wide for a 10-inch slide. |
| Slides missing in output | They were hidden | Pass `--include-hidden true` |
| Slow on big decks | PowerPoint loads each slide layout | Increase `--timeout`. Render only the slides you need with `--slides`. |
| "Permission denied" | Output PDF/PNG already open elsewhere | Close the file, retry |

---

## Concurrency

**Don't run two renders against the same PowerPoint app at the same time.** COM is single-threaded apartment (STA) and `DispatchEx` opens a separate process per call, but Office sometimes serializes operations behind one shared installer-managed lock.

If you script bulk rendering of many decks, run them sequentially. Or, if you must parallelize, run each Python worker in its own user session.

---

## Security

- The renderer opens files **read-only** (`ReadOnly=True`).
- No macros are executed (we don't change `AutomationSecurity`; PowerPoint defaults to high security).
- Output files are written to whatever directory the caller specifies; verify it's not a network share with restrictive permissions before running.

---

## Calling from Python directly

If you want to embed the renderer in a larger script:

```python
from pathlib import Path
from scripts.office.powerpoint import render_with_powerpoint, check_environment

env = check_environment(Path("out"))
assert env["ok"], env

result = render_with_powerpoint(
    input_pptx=Path("deck.pptx"),
    out_dir=Path("out"),
    export_pdf=True,
    export_png=True,
    dpi=150,
    include_hidden=False,
    selected_slides=None,
    timeout_seconds=180,
)
print(result["ok"], result["exported_paths"])
```

---

## Versioning

All JSON outputs include `"schema_version": "1.0"`. Treat this as a stable contract:
- Adding new fields → minor version bump (1.x).
- Renaming/removing fields → major bump (2.x).

When parsing outputs in downstream tools, key on `schema_version` to stay forward-compatible.
