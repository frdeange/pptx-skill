import argparse
import ctypes
import json
import os
import platform
import re
import subprocess
import sys
import tempfile
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Tuple


SCHEMA_VERSION = "1.0"
PP_SAVE_AS_PDF = 32


def _parse_slides_arg(value: Optional[str]) -> Optional[List[int]]:
    if not value:
        return None
    result: List[int] = []
    for part in value.split(","):
        part = part.strip()
        if not part:
            continue
        if "-" in part:
            a, b = part.split("-", 1)
            start = int(a)
            end = int(b)
            if end < start:
                raise ValueError(f"Invalid slide range: {part}")
            result.extend(list(range(start, end + 1)))
        else:
            result.append(int(part))
    unique_sorted = sorted(set(result))
    return unique_sorted


def _safe_name(name: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "-", name.strip())
    return cleaned.strip("-") or "slide"


def _to_bool_flag(raw: str) -> bool:
    v = raw.strip().lower()
    if v in {"1", "true", "yes", "y"}:
        return True
    if v in {"0", "false", "no", "n"}:
        return False
    raise ValueError(f"Invalid boolean value: {raw}")


def check_environment(write_test_dir: Optional[Path] = None) -> Dict:
    checks = []
    is_windows = platform.system() == "Windows"
    checks.append({"name": "os_windows", "ok": is_windows, "detail": platform.platform()})

    pywin32_ok = False
    pywin32_error = None
    if is_windows:
        try:
            import pythoncom  # type: ignore
            import win32com.client  # type: ignore
            pywin32_ok = True
            pythoncom.CoInitializeEx(pythoncom.COINIT_APARTMENTTHREADED)
            pythoncom.CoUninitialize()
        except Exception as ex:
            pywin32_error = str(ex)
    checks.append({"name": "pywin32", "ok": pywin32_ok, "detail": pywin32_error or "installed"})

    powerpoint_ok = False
    ppt_detail = "not checked"
    if is_windows and pywin32_ok:
        import pythoncom  # type: ignore
        import win32com.client  # type: ignore
        app = None
        created_new = False
        pythoncom.CoInitializeEx(pythoncom.COINIT_APARTMENTTHREADED)
        try:
            try:
                app = win32com.client.GetActiveObject("PowerPoint.Application")
            except Exception:
                app = win32com.client.DispatchEx("PowerPoint.Application")
                created_new = True
            version = getattr(app, "Version", "unknown")
            powerpoint_ok = True
            ppt_detail = f"PowerPoint COM available (version={version})"
        except Exception as ex:
            ppt_detail = str(ex)
        finally:
            if app is not None and created_new:
                try:
                    app.Quit()
                except Exception:
                    pass
            pythoncom.CoUninitialize()
    checks.append({"name": "powerpoint_com", "ok": powerpoint_ok, "detail": ppt_detail})

    write_ok = True
    write_detail = "not requested"
    if write_test_dir:
        try:
            write_test_dir.mkdir(parents=True, exist_ok=True)
            probe = write_test_dir / "write-probe.tmp"
            probe.write_text("ok", encoding="utf-8")
            probe.unlink(missing_ok=True)
            write_detail = f"Writable: {write_test_dir}"
        except Exception as ex:
            write_ok = False
            write_detail = str(ex)
    checks.append({"name": "output_dir_writable", "ok": write_ok, "detail": write_detail})

    overall_ok = all(item["ok"] for item in checks if item["name"] != "output_dir_writable") and write_ok
    return {"schema_version": SCHEMA_VERSION, "ok": overall_ok, "checks": checks}


@dataclass
class ExportResult:
    slide_number: int
    exported: bool
    hidden: bool
    path: Optional[str]
    error: Optional[str]


def _get_process_id_from_hwnd(hwnd: int) -> Optional[int]:
    if not hwnd:
        return None
    pid = ctypes.c_ulong()
    ctypes.windll.user32.GetWindowThreadProcessId(ctypes.c_void_p(hwnd), ctypes.byref(pid))
    return int(pid.value) if pid.value else None


def _force_kill_process(pid: int) -> None:
    subprocess.run(
        ["powershell", "-NoProfile", "-Command", f"Stop-Process -Id {pid} -Force"],
        check=False,
        capture_output=True,
        text=True,
    )


def render_with_powerpoint(
    input_pptx: Path,
    out_dir: Path,
    export_pdf: bool,
    export_png: bool,
    dpi: int,
    include_hidden: bool,
    selected_slides: Optional[List[int]],
    timeout_seconds: int,
) -> Dict:
    import pythoncom  # type: ignore
    import win32com.client  # type: ignore

    out_dir.mkdir(parents=True, exist_ok=True)
    started = time.time()
    app = None
    presentation = None
    app_pid = None
    per_slide: List[ExportResult] = []
    exported_paths: Dict[str, str] = {}

    pythoncom.CoInitializeEx(pythoncom.COINIT_APARTMENTTHREADED)
    try:
        for attempt in (1, 2):
            try:
                app = win32com.client.DispatchEx("PowerPoint.Application")
                app.Visible = 1
                try:
                    app.DisplayAlerts = 1
                except Exception:
                    pass
                try:
                    app_pid = _get_process_id_from_hwnd(int(app.HWND))
                except Exception:
                    app_pid = None
                presentation = app.Presentations.Open(str(input_pptx), True, False, False)
                break
            except Exception:
                if attempt == 2:
                    raise
                if app is not None:
                    try:
                        app.Quit()
                    except Exception:
                        pass
                app = None
                time.sleep(0.4)

        if presentation is None:
            raise RuntimeError("Could not open presentation in PowerPoint.")

        if export_pdf:
            pdf_path = out_dir / f"{input_pptx.stem}.pdf"
            presentation.SaveAs(str(pdf_path), PP_SAVE_AS_PDF)
            exported_paths["pdf"] = str(pdf_path)

        if export_png:
            slides_dir = out_dir / "slides"
            slides_dir.mkdir(parents=True, exist_ok=True)
            width_px = int((float(presentation.PageSetup.SlideWidth) / 72.0) * dpi)
            height_px = int((float(presentation.PageSetup.SlideHeight) / 72.0) * dpi)

            count = int(presentation.Slides.Count)
            for i in range(1, count + 1):
                if time.time() - started > timeout_seconds:
                    raise TimeoutError(f"Render timed out after {timeout_seconds}s.")
                slide = presentation.Slides(i)
                is_hidden = False
                try:
                    is_hidden = int(slide.SlideShowTransition.Hidden) != 0
                except Exception:
                    is_hidden = False
                should_export = True
                if selected_slides is not None and i not in selected_slides:
                    should_export = False
                if not include_hidden and is_hidden:
                    should_export = False

                if not should_export:
                    per_slide.append(
                        ExportResult(
                            slide_number=i,
                            exported=False,
                            hidden=is_hidden,
                            path=None,
                            error=None,
                        )
                    )
                    continue

                title = ""
                try:
                    title = str(slide.Name)
                except Exception:
                    title = f"slide-{i:02d}"
                filename = f"slide-{i:02d}-{_safe_name(title)}.png"
                slide_path = slides_dir / filename
                try:
                    slide.Export(str(slide_path), "PNG", width_px, height_px)
                    per_slide.append(
                        ExportResult(
                            slide_number=i,
                            exported=True,
                            hidden=is_hidden,
                            path=str(slide_path),
                            error=None,
                        )
                    )
                except Exception as ex:
                    per_slide.append(
                        ExportResult(
                            slide_number=i,
                            exported=False,
                            hidden=is_hidden,
                            path=None,
                            error=str(ex),
                        )
                    )
            exported_paths["slides_dir"] = str(slides_dir)

        failed = [s for s in per_slide if s.error]
        return {
            "schema_version": SCHEMA_VERSION,
            "ok": len(failed) == 0,
            "input": str(input_pptx),
            "out_dir": str(out_dir),
            "exported_paths": exported_paths,
            "timeout_seconds": timeout_seconds,
            "include_hidden": include_hidden,
            "selected_slides": selected_slides,
            "slides": [s.__dict__ for s in per_slide],
        }
    finally:
        if presentation is not None:
            try:
                presentation.Close()
            except Exception:
                pass
        if app is not None:
            try:
                app.Quit()
            except Exception:
                pass
        pythoncom.CoUninitialize()
        if app_pid and time.time() - started > timeout_seconds + 1:
            _force_kill_process(app_pid)


def main() -> int:
    parser = argparse.ArgumentParser(description="PowerPoint COM renderer for pptx-rich")
    sub = parser.add_subparsers(dest="command", required=True)

    cmd_check = sub.add_parser("check-env", help="Check local environment compatibility")
    cmd_check.add_argument("--write-test-dir", default=None)
    cmd_check.add_argument("--json", action="store_true")

    cmd_render = sub.add_parser("render", help="Render PPTX using PowerPoint COM")
    cmd_render.add_argument("--input", required=True)
    cmd_render.add_argument("--out-dir", required=True)
    cmd_render.add_argument("--pdf", action="store_true")
    cmd_render.add_argument("--png", action="store_true")
    cmd_render.add_argument("--dpi", type=int, default=150)
    cmd_render.add_argument("--include-hidden", default="false")
    cmd_render.add_argument("--slides", default=None, help="Slide list: 1,2,4-7")
    cmd_render.add_argument("--timeout", type=int, default=180)
    cmd_render.add_argument("--json", action="store_true")

    args = parser.parse_args()

    try:
        if args.command == "check-env":
            data = check_environment(Path(args.write_test_dir) if args.write_test_dir else None)
            if args.json:
                print(json.dumps(data, indent=2))
            else:
                print("Environment checks:")
                for item in data["checks"]:
                    prefix = "OK" if item["ok"] else "FAIL"
                    print(f"- {prefix}: {item['name']} -> {item['detail']}")
            return 0 if data["ok"] else 2

        if args.command == "render":
            input_path = Path(args.input).resolve()
            out_dir = Path(args.out_dir).resolve()
            if not input_path.exists():
                print(f"Input file not found: {input_path}")
                return 2
            if not args.pdf and not args.png:
                print("Nothing to export. Provide --pdf, --png, or both.")
                return 2
            include_hidden = _to_bool_flag(args.include_hidden)
            selected = _parse_slides_arg(args.slides)

            env = check_environment(out_dir)
            if not env["ok"]:
                if args.json:
                    print(json.dumps(env, indent=2))
                else:
                    print("Environment not ready. Run check-env for details.")
                return 2

            data = render_with_powerpoint(
                input_pptx=input_path,
                out_dir=out_dir,
                export_pdf=args.pdf,
                export_png=args.png,
                dpi=args.dpi,
                include_hidden=include_hidden,
                selected_slides=selected,
                timeout_seconds=args.timeout,
            )
            if args.json:
                print(json.dumps(data, indent=2))
            else:
                print(f"Rendered: {data['input']}")
                for k, v in data["exported_paths"].items():
                    print(f"- {k}: {v}")
                if data["slides"]:
                    errors = [s for s in data["slides"] if s["error"]]
                    print(f"Slides exported: {len(data['slides']) - len(errors)} / {len(data['slides'])}")
            return 0 if data["ok"] else 1
    except Exception as ex:
        error_payload = {
            "schema_version": SCHEMA_VERSION,
            "ok": False,
            "error": str(ex),
        }
        if getattr(args, "json", False):
            print(json.dumps(error_payload, indent=2))
        else:
            print(f"Error: {ex}")
        return 1

    return 1


if __name__ == "__main__":
    raise SystemExit(main())

