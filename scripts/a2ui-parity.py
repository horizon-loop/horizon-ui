#!/usr/bin/env python3
"""A2UI cross-runtime parity: every fixture drawn by every HorizonUI renderer, scored, side by side.

    npm run a2ui:parity [-- --runtimes web,gpui,macos,ios,android,compose-desktop,ios-compose] [--no-render]
                        [--simulator "iPhone 17 Pro"]
                        [--swift-scratch DIR] [--derived-data DIR]
    npm run openui:parity [-- --runtimes macos,ios,android,compose-desktop,ios-compose,gpui,zgx] [--no-render] [...]

Fixtures: a2ui/fixtures/*.json plus a2ui/parity/fixtures/*.json (fixtures only the comparison draws:
basic-catalog-all, whose source is horizon-native's ios/Tests/HorizonA2UITests/Fixtures; the copies here and in
horizon-gpui's kitchensink are refreshed from it first; and contact-form, the A2UI specification's contact form stream
without its closing deleteSurface, drawn by the web, GPUI and Compose Desktop only, in a 560px column with 16px padding
as horizon-gpui's kitchensink story frames it). Expects horizon-native and horizon-gpui next to this repo
(--native, --gpui). Needs Pillow, Node, cargo, Swift/Xcode with an iOS simulator, and a JDK for Gradle.

Runtimes, each through its own screenshot test, light and dark, 2x:
  web      npm run a2ui:fixtures (Chromium): the reference. The page's 760px column (24px padding) is cropped out.
           Its locale is pinned to de-DE (`--lang`), so DateTimeInput reads 24.12.2026 on any machine.
  gpui     kitchensink shot A2UI/<Fixture> at 760px wide (horizon-gpui; CARGO_TARGET_DIR is honoured), with
           HORIZON_LOCALE=de-DE, the web's pinned locale.
  macos    swift test HorizonA2UITests/testRenderFixtures on macOS (HorizonDesktop, 760pt frame, 24pt padding).
  ios      the same test on an iOS simulator (HorizonMobile, 390pt phone width).
  android  :horizon-a2ui:testAndroidHostTest HorizonA2uiTest (horizon-compose-a2ui, Robolectric, Horizon Mobile,
           390dp at 2x).
  compose-desktop  :horizon-a2ui:desktopTest DesktopShotsTest (horizon-compose-a2ui, Horizon Desktop, 760dp wide,
           24dp padding, 2x), with HORIZON_LOCALE=de-DE.
  ios-compose      :horizon-a2ui:iosSimulatorArm64Test (horizon-compose-a2ui's phone views on Compose for iOS,
           Horizon Mobile, 390pt at 2x) on the same simulator as `ios`, with HORIZON_LOCALE=de-DE.

Scoring (the measure of horizon-native/tools/compare.py and horizon-gpui/fidelity/compare.py): the share of pixels
whose largest channel difference exceeds 24/255. Desktop runtimes are scored against the web at the same width,
SwiftUI iOS and Compose iOS against Compose Android (the phone kit differs from the web by design). Shots are not
resized: each is trimmed to its content plus the 24px bottom padding and both are padded to the taller one with their
own canvas colour, so a height difference counts as differing rows instead of stretching the whole image. Guide, as in
compare.py: under ~5% is anti-aliasing and text metrics, above ~12% a real layout or colour difference. Always open
the sheet.

Writes (images, logs and results.json are gitignored): a2ui/parity/shots/<runtime>/<fixture>-<theme>.png,
a2ui/parity/sheets/<fixture>-<theme>.<ref>-vs-<runtime>.png (reference | runtime | differing pixels) and
<fixture>-<theme>.phone-vs-web.png (web | SwiftUI iOS | Compose iOS | Compose Android, not scored),
a2ui/parity/logs/<runtime>.log, and the generated part of a2ui/parity/REPORT.md (between the a2ui-parity markers; the
rest of the file is kept).

--format openui (npm run openui:parity): each native runtime's OpenUI fixture shots (horizon-native's
HorizonOpenUITests/testRenderFixtures with the OpenUI trait for SwiftUI, :horizon-openui's HorizonOpenUiTest,
DesktopOpenUiTest and iosSimulatorArm64Test with HORIZON_LOCALE=de-DE for Compose, into ios/build/openui-shots/<ios|macos>
and android/build/openui-shots[-desktop|-ios]; for GPUI, kitchensink shot OpenUI/<Fixture> beside A2UI/<Fixture> in the
same frame, into a2ui/parity/openui/shots/gpui-render/<openui|a2ui>; for zgx, horizon-zgx's harness shots of the gallery
stories openui-<fixture> and a2ui-<fixture>, into a2ui/parity/openui/shots/zgx-render/<openui|a2ui>) scored with the same measure against the same
runtime's A2UI shot of the fixture (the build dirs the A2UI runs write: render those first; GPUI renders both) and, for
SwiftUI macOS, Compose Desktop, GPUI and zgx, against the web shot in a2ui/parity/shots/web. The same fixture renders the
same views through both languages, so anything above ~1% is a renderer difference. Writes
a2ui/parity/openui/shots/<runtime>-<openui|a2ui>/,
a2ui/parity/openui/sheets/<fixture>-<theme>.<a2ui|web>-vs-openui-<runtime>.png, logs/<runtime>.log and results.json,
and prints the table; REPORT.md is left alone.
"""
import argparse
import datetime
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PARITY = ROOT / "a2ui/parity"
REPORT = PARITY / "REPORT.md"
RESULTS = PARITY / "results.json"
SCALE = 2
DESKTOP_WIDTH = 760  # packages/a2ui/preview/main.tsx: maxWidth 760, padding 24
PHONE_WIDTH = 390
PADDING = 24
THRESHOLD = 24  # largest channel difference that still counts as equal (of 255)
CANVAS_TOLERANCE = 6  # rows within this of the canvas colour are empty when trimming
THEMES = ("light", "dark")
RUNTIMES = ("web", "gpui", "macos", "ios", "android", "compose-desktop", "ios-compose")
LABELS = {"web": "Web (React)", "gpui": "GPUI (Rust, macOS)", "zgx": "zgx (Luau, macOS)", "macos": "SwiftUI macOS", "ios": "SwiftUI iOS",
          "android": "Compose Android", "compose-desktop": "Compose Desktop", "ios-compose": "Compose iOS"}
PAIRS = (("web", "gpui", "desktop"), ("web", "macos", "desktop"), ("web", "compose-desktop", "desktop"),
         ("ios", "android", "phone"), ("android", "ios-compose", "phone"))
# Runtimes that shoot a fixed-height window, trimmed afterwards: a shot that fills it is "clipped".
FIXED_HEIGHT = ("gpui", "compose-desktop")
GPUI_HEIGHT = 2400  # CSS px; tall enough for every fixture, trimmed afterwards (a shot that fills it is "clipped")
BEGIN = "<!-- a2ui-parity:generated:begin (scripts/a2ui-parity.py rewrites this part) -->"
END = "<!-- a2ui-parity:generated:end -->"
# Fixtures framed in another column width (CSS px; the web's frame: scripts/a2ui-fixtures.mjs `FRAMES`, GPUI's: the
# kitchensink story) and fixtures only some runtimes draw.
WIDTHS = {"contact-form": 560}
# The locale dates show in: scripts/a2ui-fixtures.mjs pins Chromium to it (`LOCALE`), HORIZON_LOCALE horizon-a2ui.
LOCALE = "de-DE"
ONLY = {"contact-form": ("web", "gpui", "compose-desktop")}


def drawn_by(name, runtime):
    return runtime in ONLY.get(name, RUNTIMES)


# ---------------------------------------------------------------------------------------------------- fixtures


def fixture_names():
    names = {p.stem for p in (ROOT / "a2ui/fixtures").glob("*.json")}
    names |= {p.stem for p in (PARITY / "fixtures").glob("*.json")}
    return sorted(names)


def sync_native_fixtures(native, gpui):
    """Copies the fixtures whose source is horizon-native (a2ui/parity/fixtures) from it to here and to GPUI."""
    notes = []
    source_dir = native / "ios/Tests/HorizonA2UITests/Fixtures"
    for copy in sorted((PARITY / "fixtures").glob("*.json")):
        if not drawn_by(copy.stem, "ios"):
            continue
        source = source_dir / copy.name
        if not source.exists():
            notes.append(f"{copy.name}: not in {source_dir.name}; using the copy here")
            continue
        data = source.read_bytes()
        for target in (copy, gpui / "crates/kitchensink/src/stories/a2ui" / copy.name):
            if not target.exists() or target.read_bytes() != data:
                target.write_bytes(data)
                notes.append(f"refreshed {target} from horizon-native")
    return notes


def components_used(name):
    path = ROOT / "a2ui/fixtures" / f"{name}.json"
    if not path.exists():
        path = PARITY / "fixtures" / f"{name}.json"
    used = set()
    for message in json.loads(path.read_text()):
        for component in (message.get("updateComponents") or {}).get("components", []):
            used.add(component["component"])
    return sorted(used)


def story_name(fixture):
    return "".join(part.capitalize() for part in fixture.split("-"))


# ---------------------------------------------------------------------------------------------------- rendering


def run(cmd, cwd, log, env=None):
    with log.open("a") as out:
        out.write(f"\n$ (cd {cwd} && {' '.join(cmd)})\n")
        out.flush()
        code = subprocess.run(cmd, cwd=cwd, stdout=out, stderr=subprocess.STDOUT, env=env).returncode
        out.write(f"[exit {code}]\n")
    return code


def clear(paths):
    for path in paths:
        path.unlink(missing_ok=True)


def collect(source_dir, runtime, fixtures, crop=False):
    target = PARITY / "shots" / runtime
    target.mkdir(parents=True, exist_ok=True)
    for name in fixtures:
        for theme in THEMES:
            dst = target / f"{name}-{theme}.png"
            dst.unlink(missing_ok=True)
            src = source_dir / f"{name}-{theme}.png"
            if not src.exists():
                continue
            image = Image.open(src).convert("RGB")
            crop_width = WIDTHS.get(name, DESKTOP_WIDTH) * SCALE
            if crop and image.width > crop_width:
                image = image.crop((0, 0, crop_width, image.height))
            image.save(dst)


def render_web(fixtures, log, args):
    shots = ROOT / "screenshots/a2ui"
    clear(shots / f"{n}-{t}.png" for n in fixtures for t in THEMES)
    code = run(["npm", "run", "css"], ROOT, log) or run(["npm", "run", "a2ui:fixtures"], ROOT, log)
    collect(shots, "web", fixtures, crop=True)
    return code


def render_gpui(fixtures, log, args):
    gpui = args.gpui
    features = ["--no-default-features", "--features", "a2ui,shot"]
    code = run(["cargo", "build", "-p", "kitchensink", *features], gpui, log)
    target_dir = Path(os.environ.get("CARGO_TARGET_DIR") or gpui / "target")
    binary = (target_dir if target_dir.is_absolute() else gpui / target_dir) / "debug/kitchensink"
    out_dir = PARITY / "shots/gpui"
    out_dir.mkdir(parents=True, exist_ok=True)
    clear(out_dir / f"{n}-{t}.png" for n in fixtures for t in THEMES)
    if code:
        return code
    for name in (n for n in fixtures if drawn_by(n, "gpui")):
        for theme in THEMES:
            width = WIDTHS.get(name, DESKTOP_WIDTH)
            shot = [str(binary), "shot", f"A2UI/{story_name(name)}", str(out_dir / f"{name}-{theme}.png"),
                    "--theme", theme, "--width", str(width), "--height", str(GPUI_HEIGHT)]
            code |= run(shot, gpui, log, env={**os.environ, "HORIZON_LOCALE": LOCALE})
    return code


def render_swift_macos(fixtures, log, args):
    shots = args.native / "ios/build/a2ui-shots/macos"
    clear(shots / f"{n}-{t}.png" for n in fixtures for t in THEMES)
    cmd = ["swift", "test", "--filter", "HorizonA2UITests.HorizonA2UITests/testRenderFixtures"]
    if args.swift_scratch:
        cmd += ["--scratch-path", str(args.swift_scratch)]
    code = run(cmd, args.native, log)
    collect(shots, "macos", fixtures)
    return code


def simulator_udid(name=None):
    """The udid of the iPhone simulator named `name`, else the first iPhone of the newest installed iOS runtime
    (xcodebuild's default OS is the newest)."""
    devices = json.loads(subprocess.run(["xcrun", "simctl", "list", "devices", "available", "-j"],
                                        capture_output=True, text=True, check=True).stdout)["devices"]
    runtimes = sorted((r for r in devices if ".iOS-" in r),
                      key=lambda r: [int(x) for x in r.rsplit(".iOS-", 1)[1].split("-")])
    for runtime in reversed(runtimes):
        for device in devices[runtime]:
            if device["name"] == name if name else device["name"].startswith("iPhone"):
                return device["udid"]
    raise RuntimeError(f"no {name or 'iPhone'} simulator installed")


def render_swift_ios(fixtures, log, args):
    shots = args.native / "ios/build/a2ui-shots/ios"
    clear(shots / f"{n}-{t}.png" for n in fixtures for t in THEMES)
    destination = f"platform=iOS Simulator,id={simulator_udid(args.simulator)}"
    cmd = ["xcodebuild", "test", "-scheme", "HorizonA2UI", "-destination", destination,
           "-only-testing:HorizonA2UITests/HorizonA2UITests/testRenderFixtures", "-skipPackagePluginValidation", "-quiet"]
    if args.derived_data:
        cmd += ["-derivedDataPath", str(args.derived_data)]
    code = run(cmd, args.native, log)
    collect(shots, "ios", fixtures)
    return code


def render_android(fixtures, log, args):
    android = args.native / "android"
    shots = android / "build/a2ui-shots"
    clear(shots / f"{n}-{t}.png" for n in fixtures for t in THEMES)
    cmd = ["./gradlew", "--console=plain", ":horizon-a2ui:testAndroidHostTest", "--tests",
           "com.horizonloop.a2ui.HorizonA2uiTest", "--rerun"]
    code = run(cmd, android, log, env={**os.environ, "HORIZON_LOCALE": LOCALE})
    collect(shots, "android", fixtures)
    return code


def render_compose_desktop(fixtures, log, args):
    android = args.native / "android"
    shots = android / "build/a2ui-shots-desktop"
    clear(shots / f"{n}-{t}.png" for n in fixtures for t in THEMES)
    cmd = ["./gradlew", "--console=plain", ":horizon-a2ui:desktopTest", "--tests",
           "com.horizonloop.a2ui.DesktopShotsTest", "--rerun"]
    code = run(cmd, android, log, env={**os.environ, "HORIZON_LOCALE": LOCALE})
    collect(shots, "compose-desktop", fixtures)
    return code


def render_ios_compose(fixtures, log, args):
    android = args.native / "android"
    shots = android / "build/a2ui-shots-ios"
    clear(shots / f"{n}-{t}.png" for n in fixtures for t in THEMES)
    cmd = ["./gradlew", "--console=plain", ":horizon-a2ui:iosSimulatorArm64Test",
           f"-Phz.iosSimulator={simulator_udid(args.simulator)}", "--rerun"]
    code = run(cmd, android, log, env={**os.environ, "HORIZON_LOCALE": LOCALE})
    collect(shots, "ios-compose", fixtures)
    return code


RENDER = {"web": render_web, "gpui": render_gpui, "macos": render_swift_macos, "ios": render_swift_ios,
          "android": render_android, "compose-desktop": render_compose_desktop, "ios-compose": render_ios_compose}


# ---------------------------------------------------------------------------------------------------- scoring


def max_channel(diff):
    r, g, b = diff.split()
    return ImageChops.lighter(ImageChops.lighter(r, g), b)


def content(image):
    """(canvas colour, content height in px incl. the bottom padding, clipped?) of a shot."""
    bg = image.getpixel((2, image.height // 2))  # the left padding: corners can hold renderer bands
    mask = max_channel(ImageChops.difference(image, Image.new("RGB", image.size, bg)))
    box = mask.point(lambda v: 255 if v > CANVAS_TOLERANCE else 0).getbbox()
    bottom = box[3] if box else 0
    return bg, min(image.height, bottom + PADDING * SCALE), bottom >= image.height - 2


def padded(image, bg, height, size):
    out = Image.new("RGB", size, bg)
    out.paste(image.crop((0, 0, image.width, height)), (0, 0))
    return out


def trimmed(path):
    image = Image.open(path).convert("RGB")
    return image.crop((0, 0, image.width, content(image)[1]))


def font(size):
    try:
        return ImageFont.load_default(size=size)
    except TypeError:  # Pillow < 10.1
        return ImageFont.load_default()


def labelled(panels, title, gap=20):
    """Panels [(label, image)] side by side under a title strip."""
    header = 72
    width = sum(p.width for _, p in panels) + gap * (len(panels) - 1)
    height = max(p.height for _, p in panels) + header
    sheet = Image.new("RGB", (width, height), (128, 128, 128))
    draw = ImageDraw.Draw(sheet)
    draw.text((12, 6), title, fill=(255, 255, 255), font=font(26))
    x = 0
    for label, panel in panels:
        draw.text((x + 12, 40), label, fill=(255, 255, 255), font=font(22))
        sheet.paste(panel, (x, header))
        x += panel.width + gap
    return sheet


def score_pair(ref_path, rt_path):
    ref, rt = Image.open(ref_path).convert("RGB"), Image.open(rt_path).convert("RGB")
    ref_bg, ref_h, ref_clip = content(ref)
    rt_bg, rt_h, rt_clip = content(rt)
    size = (max(ref.width, rt.width), max(ref_h, rt_h))
    a, b = padded(ref, ref_bg, ref_h, size), padded(rt, rt_bg, rt_h, size)
    mask = max_channel(ImageChops.difference(a, b)).point(lambda v: 255 if v > THRESHOLD else 0)
    hits = mask.histogram()[255]
    red = Image.merge("RGB", (mask, mask.point(lambda v: 0), mask.point(lambda v: 0)))
    info = {"score": hits / (size[0] * size[1]), "ref_size": ref.size, "size": rt.size, "ref_height": ref_h,
            "height": rt_h, "ref_clipped": ref_clip, "clipped": rt_clip}
    return info, a, b, red


def verdict(score):
    return "close" if score <= 0.05 else "drift" if score <= 0.12 else "differs"


# ---------------------------------------------------------------------------------------------------- gap lists


def literal_block(text, decl):
    """The bracketed literal assigned in `decl` (`= [...]` or `= mapOf(...)`), string-aware."""
    start = text.find(decl)
    if start < 0:
        return ""
    i = text.index("=", start + len(decl))  # past the type annotation ([String: String], Map<..>)
    while text[i] not in "[(":
        i += 1
    depth, j, in_str = 0, i, False
    while j < len(text):
        c = text[j]
        if in_str:
            if c == "\\":
                j += 1
            elif c == '"':
                in_str = False
        elif c == '"':
            in_str = True
        elif c in "[(":
            depth += 1
        elif c in "])":
            depth -= 1
            if depth == 0:
                return text[i:j + 1]
        j += 1
    return ""


ENTRY = re.compile(r'"(\w+)"\s*(?::|to)\s*((?:"(?:[^"\\]|\\.)*"\s*\+?\s*)+)')
STRING = re.compile(r'"((?:[^"\\]|\\.)*)"')


def substitutes(path, *decls):
    text = path.read_text()
    found = {}
    for decl in decls:
        for name, value in ENTRY.findall(literal_block(text, decl)):
            found[name] = "".join(STRING.findall(value)).replace('\\"', '"')
    return found


def markdown_sections(path, titles):
    text = path.read_text()
    out = []
    for title in titles:
        m = re.search(rf"^## {re.escape(title)}\n(.*?)(?=^## |\Z)", text, re.S | re.M)
        if m:
            out.append((title, m.group(1).strip()))
    return out


RUST_GAP = re.compile(r"(GPUI has no|has no (?:setters?|required mark|media player)|no setters? for|closest HorizonUI glyph"
                      r"|read when the widget is created|applied when the (?:tree|grid) is created|always stays put)")


def rust_gaps(gpui):
    """Sentences of horizon-a2ui's render comments that name what GPUI cannot do like the web."""
    gaps = []
    for path in sorted((gpui / "crates/horizon-a2ui/src/render").rglob("*.rs")):
        lines = path.read_text().splitlines()
        i = 0
        while i < len(lines):
            if not re.match(r"\s*//[!/]? ?", lines[i]):
                i += 1
                continue
            start, para = i, []
            while i < len(lines) and re.match(r"\s*//", lines[i]):
                para.append(re.sub(r"^\s*//[!/]?\s?", "", lines[i]))
                i += 1
            text = " ".join(para)
            for sentence in re.split(r"(?<=\.)\s+", text):
                if RUST_GAP.search(sentence):
                    rel = path.relative_to(gpui)
                    gaps.append((f"{rel}:{start + 1}", sentence.strip()))
    return gaps


def gap_lists(native, gpui):
    ios_dir = native / "ios/Sources/HorizonGenUIViews"  # the views HorizonA2UI and HorizonOpenUI share
    kt = native / "android/horizon-a2ui/src"
    desktop = kt / "desktopMain/kotlin/com/horizonloop/a2ui/desktop"
    return {
        "macos": substitutes(ios_dir / "Desktop/DesktopBasicViews.swift", "static let basicSubstitutes")
        | substitutes(ios_dir / "Desktop/DesktopHorizonViews.swift", "static let horizonSubstitutes"),
        "ios": substitutes(ios_dir / "Mobile/MobileBasicViews.swift", "static let basicSubstitutes")
        | substitutes(ios_dir / "Mobile/MobileHorizonViews.swift", "static let horizonSubstitutes"),
        "android": substitutes(kt / "mobileMain/kotlin/com/horizonloop/a2ui/MobileRenderers.kt", "val basicSubstitutes")
        | substitutes(kt / "mobileMain/kotlin/com/horizonloop/a2ui/horizon/HorizonViews.kt", "val horizonSubstitutes"),
        "compose-desktop": substitutes(desktop / "DesktopBasic.kt", "val substitutes")
        | substitutes(desktop / "DesktopInputs.kt", "val substitutes")
        | substitutes(desktop / "DesktopData.kt", "val substitutes")
        | substitutes(desktop / "agent/DesktopAgent.kt", "val substitutes"),
        "compose": markdown_sections(native / "android/horizon-a2ui/README.md", ["Gaps"]),
        "rust": rust_gaps(gpui),
    }


# ---------------------------------------------------------------------------------------------------- report


def cell(text):
    return text.replace("|", "\\|").replace("\n", " ")


def generate(results, fixtures, gaps, sync_notes):
    status, scores = results["runtimes"], results["scores"]
    out = [BEGIN, "", f"Generated {results['generated']} by `npm run a2ui:parity` (scripts/a2ui-parity.py).", ""]
    if sync_notes:
        out += ["Fixture copies: " + "; ".join(sync_notes) + ".", ""]
    out += ["## Runs", "", "| Runtime | Status | Shots | Run at | Log |", "|---|---|---|---|---|"]
    for rt in RUNTIMES:
        s = status.get(rt, {})
        drawn = [n for n in fixtures if drawn_by(n, rt)]
        shots = sum((PARITY / "shots" / rt / f"{n}-{t}.png").exists() for n in drawn for t in THEMES)
        out.append(f"| {LABELS[rt]} | {s.get('status', 'not run')} | {shots}/{len(drawn) * 2} | "
                   f"{s.get('at', '')} | `logs/{rt}.log` |")
    out += ["", "Score: share of pixels whose largest channel differs by more than 24/255 after trimming both shots to "
            "their content and padding to the taller one (see the script's header). close <= 5% (anti-aliasing, "
            "text metrics), drift <= 12%, differs > 12%. Heights are CSS px of content incl. the 24px bottom padding.",
            ""]
    flags = []
    for name in fixtures:
        out += [f"## {name}", "", "Components: " + ", ".join(f"`{c}`" for c in components_used(name)), "",
                "| Runtime | vs | Theme | Score | Verdict | Height ref → runtime | Sheet |", "|---|---|---|---|---|---|---|"]
        for ref, rt, _kind in PAIRS:
            if not (drawn_by(name, ref) and drawn_by(name, rt)):
                continue
            for theme in THEMES:
                key = f"{name}-{theme}.{ref}-vs-{rt}"
                r = scores.get(key)
                if r is None:
                    missing = [x for x in (ref, rt) if not (PARITY / "shots" / x / f"{name}-{theme}.png").exists()]
                    out.append(f"| {LABELS[rt]} | {LABELS[ref]} | {theme} | – | no shot ({', '.join(missing)}) | | |")
                    flags.extend(f"{name} ({theme}): no {LABELS[x]} shot (did not render)" for x in missing)
                    continue
                h_ref, h = r["ref_height"] // SCALE, r["height"] // SCALE
                out.append(f"| {LABELS[rt]} | {LABELS[ref]} | {theme} | {r['score'] * 100:.1f}% | {verdict(r['score'])} | "
                           f"{h_ref} → {h} | [sheet](sheets/{key}.png) |")
                ratio = h / max(h_ref, 1)
                if r["clipped"] and rt in FIXED_HEIGHT:  # fixed-height windows; the others size to content
                    flags.append(f"{name} ({theme}): {LABELS[rt]} shot is clipped at its window height")
                if ratio < 0.8:
                    flags.append(f"{name} ({theme}): {LABELS[rt]} is {ratio:.0%} of {LABELS[ref]}'s height "
                                 "(content may be missing; check the sheet)")
                elif ratio > 1.25:  # light surfaces on the light canvas differ by < 24/255, so the score can miss it
                    flags.append(f"{name} ({theme}): {LABELS[rt]} is {ratio:.0%} of {LABELS[ref]}'s height "
                                 "(a layout collapse or overflow; check the sheet)")
        phone = f"sheets/{name}-light.phone-vs-web.png"
        if (PARITY / phone).exists():
            out += ["", f"Phone against the web (not scored): [light]({phone}), "
                        f"[dark](sheets/{name}-dark.phone-vs-web.png)."]
        out.append("")
    for rt in RUNTIMES:
        if status.get(rt, {}).get("status", "").startswith("failed"):
            flags.append(f"{LABELS[rt]}: the run failed ({status[rt]['status']}); see logs/{rt}.log")
    out += ["## Flags (automatic)", ""]
    out += [f"- {f}" for f in dict.fromkeys(flags)] or ["- None: every runtime drew every fixture, no shot clipped, "
                                                         "every content height within 80–125% of its reference."]
    out += ["", "## Substitutes and gaps each renderer lists", "",
            "From the renderers' own lists (`DesktopViews`/`MobileViews` `basicSubstitutes` + `horizonSubstitutes` in "
            "HorizonGenUIViews, `HorizonA2ui.substitutes` per platform in horizon-compose-a2ui, horizon-a2ui's render "
            "comments), so this section follows the code.", "",
            "| Component | SwiftUI macOS | SwiftUI iOS | Compose (Android, iOS) | Compose Desktop |",
            "|---|---|---|---|---|"]
    kits = ("macos", "ios", "android", "compose-desktop")
    for name in sorted(set().union(*(gaps[k] for k in kits))):
        row = [cell(gaps[k].get(name, "")) for k in kits]
        out.append(f"| `{name}` | " + " | ".join(row) + " |")
    out += ["", "### GPUI (horizon-a2ui)", ""]
    out += [f"- {cell(text)} (`{where}`)" for where, text in gaps["rust"]]
    out += ["", "### Compose: horizon-compose-a2ui (android/horizon-a2ui/README.md)", ""]
    for title, body in gaps["compose"]:
        out += [body, ""]
    out.append(END)
    return "\n".join(out)


def write_report(generated):
    if REPORT.exists() and BEGIN in REPORT.read_text():
        text = REPORT.read_text()
        head, rest = text.split(BEGIN, 1)
        tail = rest.split(END, 1)[1] if END in rest else ""
        REPORT.write_text(head + generated + tail)
    else:
        REPORT.write_text("# A2UI parity\n\n" + generated + "\n")


# ---------------------------------------------------------------------------------------------------- main


def main_a2ui(args, selected):
    sync_notes = sync_native_fixtures(args.native, args.gpui)
    fixtures = fixture_names()
    results = json.loads(RESULTS.read_text()) if RESULTS.exists() else {"runtimes": {}}
    (PARITY / "logs").mkdir(parents=True, exist_ok=True)
    if not args.no_render:
        for rt in selected:
            log = PARITY / "logs" / f"{rt}.log"
            log.write_text("")
            print(f"… {LABELS[rt]}", flush=True)
            code = RENDER[rt](fixtures, log, args)
            status = "ok" if code == 0 else f"failed (exit {code})"
            results["runtimes"][rt] = {"status": status, "at": datetime.datetime.now().isoformat(timespec="minutes")}
            print(f"{'✓' if code == 0 else '✗'} {LABELS[rt]}: {status}", flush=True)

    sheets = PARITY / "sheets"
    shutil.rmtree(sheets, ignore_errors=True)
    sheets.mkdir(parents=True)
    results["scores"] = {}
    for name in fixtures:
        for theme in THEMES:
            shot = {rt: PARITY / "shots" / rt / f"{name}-{theme}.png" for rt in RUNTIMES}
            for ref, rt, _kind in PAIRS:
                if not (shot[ref].exists() and shot[rt].exists()):
                    continue
                info, a, b, red = score_pair(shot[ref], shot[rt])
                key = f"{name}-{theme}.{ref}-vs-{rt}"
                results["scores"][key] = info
                title = f"{name} {theme}: {LABELS[ref]} | {LABELS[rt]} | differing pixels  {info['score'] * 100:.1f}%"
                labelled([(LABELS[ref], a), (LABELS[rt], b), ("diff > 24/255", red)], title).save(sheets / f"{key}.png")
                print(f"{info['score'] * 100:6.2f}% {verdict(info['score']):7s} {key}")
            phones = [(LABELS[rt], trimmed(shot[rt])) for rt in ("web", "ios", "ios-compose", "android")
                      if shot[rt].exists()]
            if len(phones) >= 3 and shot["web"].exists() and shot["android"].exists():
                labelled(phones, f"{name} {theme}: phone kits against the web (not scored)").save(
                    sheets / f"{name}-{theme}.phone-vs-web.png")
    results["generated"] = datetime.datetime.now().isoformat(timespec="minutes")
    RESULTS.write_text(json.dumps(results, indent=1))
    write_report(generate(results, fixtures, gap_lists(args.native, args.gpui), sync_notes))
    print(f"→ {REPORT.relative_to(ROOT)}")
    failed = [rt for rt in selected if not args.no_render and results["runtimes"][rt]["status"] != "ok"]
    return 1 if failed else 0


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--format", choices=("a2ui", "openui"), default="a2ui",
                        help="a2ui: every renderer against the web (default); openui: OpenUI shots against A2UI's")
    parser.add_argument("--runtimes", help="comma-separated subset to render (default: every runtime of the format)")
    parser.add_argument("--no-render", action="store_true", help="score the shots already rendered")
    parser.add_argument("--native", type=Path, default=ROOT.parent / "horizon-native")
    parser.add_argument("--gpui", type=Path, default=ROOT.parent / "horizon-gpui")
    parser.add_argument("--zgx", type=Path, default=ROOT.parent / "horizon-zgx")
    parser.add_argument("--simulator", help="iOS simulator name (default: the first iPhone of the newest iOS runtime)")
    parser.add_argument("--swift-scratch", type=Path, help="swift test --scratch-path (default: the package's .build)")
    parser.add_argument("--derived-data", type=Path, help="xcodebuild -derivedDataPath")
    args = parser.parse_args()
    args.native, args.gpui, args.zgx = args.native.resolve(), args.gpui.resolve(), args.zgx.resolve()
    known = OPENUI_RUNTIMES if args.format == "openui" else RUNTIMES
    selected = [r.strip() for r in (args.runtimes or ",".join(known)).split(",") if r.strip()]
    unknown = set(selected) - set(known)
    if unknown:
        sys.exit(f"unknown runtime(s): {', '.join(sorted(unknown))} (known: {', '.join(known)})")
    return main_openui(args, selected) if args.format == "openui" else main_a2ui(args, selected)


# ---------------------------------------------------------------------------------------------------- openui


def render_openui_swift_macos(log, args):
    cmd = ["swift", "test", "--traits", "OpenUI", "--filter", "HorizonOpenUITests.HorizonOpenUITests/testRenderFixtures"]
    if args.swift_scratch:
        cmd += ["--scratch-path", str(args.swift_scratch)]
    return run(cmd, args.native, log)


def render_openui_swift_ios(log, args):
    # xcodebuild has no trait switch: ios/OpenUI.xcworkspace enables the OpenUI trait for the HorizonOpenUI scheme.
    destination = f"platform=iOS Simulator,id={simulator_udid(args.simulator)}"
    cmd = ["xcodebuild", "test", "-workspace", "ios/OpenUI.xcworkspace", "-scheme", "HorizonOpenUI",
           "-destination", destination, "-only-testing:HorizonOpenUITests/HorizonOpenUITests/testRenderFixtures",
           "-skipMacroValidation", "-skipPackagePluginValidation", "-quiet"]
    if args.derived_data:
        cmd += ["-derivedDataPath", str(args.derived_data)]
    return run(cmd, args.native, log)


def render_openui_gradle(task, test=None):
    def render(log, args):
        cmd = ["./gradlew", "--console=plain", task, *(["--tests", test] if test else []), "--rerun"]
        if task.endswith("iosSimulatorArm64Test"):
            cmd.insert(-1, f"-Phz.iosSimulator={simulator_udid(args.simulator)}")
        return run(cmd, args.native / "android", log, env={**os.environ, "HORIZON_LOCALE": LOCALE})
    return render


GPUI_OPENUI_SHOTS = PARITY / "openui/shots/gpui-render"  # gitignored with the other shots


def render_openui_gpui(log, args):
    """kitchensink shot OpenUI/<Fixture> and A2UI/<Fixture> (horizon-openui and horizon-a2ui draw with the same
    renderers) in the fixture frame, with HORIZON_LOCALE=de-DE, as render_gpui shoots the A2UI ones."""
    gpui = args.gpui
    code = run(["cargo", "build", "-p", "kitchensink", "--no-default-features", "--features", "openui,shot"], gpui, log)
    target_dir = Path(os.environ.get("CARGO_TARGET_DIR") or gpui / "target")
    binary = (target_dir if target_dir.is_absolute() else gpui / target_dir) / "debug/kitchensink"
    if code:
        return code
    for kind, story in (("openui", "OpenUI"), ("a2ui", "A2UI")):
        out_dir = GPUI_OPENUI_SHOTS / kind
        out_dir.mkdir(parents=True, exist_ok=True)
        for name in (n for n in fixture_names() if drawn_by(n, "gpui")):
            for theme in THEMES:
                shot = [str(binary), "shot", f"{story}/{story_name(name)}", str(out_dir / f"{name}-{theme}.png"),
                        "--theme", theme, "--width", str(WIDTHS.get(name, DESKTOP_WIDTH)), "--height", str(GPUI_HEIGHT)]
                code |= run(shot, gpui, log, env={**os.environ, "HORIZON_LOCALE": LOCALE})
    return code


ZGX_OPENUI_SHOTS = PARITY / "openui/shots/zgx-render"  # gitignored with the other shots


def render_openui_zgx(log, args):
    """horizon-zgx's harness shots of its gallery stories openui-<fixture> and a2ui-<fixture> (horizon.openui and
    horizon.a2ui draw with the same renderers; de-DE, the fixture frames), renamed <fixture>-<theme>.png."""
    zgx = args.zgx
    code = 0
    for kind in ("openui", "a2ui"):
        out_dir = ZGX_OPENUI_SHOTS / kind
        raw = out_dir / "raw"
        raw.mkdir(parents=True, exist_ok=True)
        env = {**os.environ, "HZ_SHOTS_FILTER": f"{kind}-", "HZ_SHOTS_OUT": str(raw)}
        code |= run(["cargo", "test", "--manifest-path", "harness/Cargo.toml", "--test", "shots"], zgx, log, env=env)
        for name in fixture_names():
            for theme in THEMES:
                src = raw / f"{kind}-{name}-{theme}.png"
                if src.exists():
                    shutil.copyfile(src, out_dir / f"{name}-{theme}.png")
    return code


# runtime: (render, OpenUI shots, the same runtime's A2UI shots, both relative to horizon-native unless absolute)
OPENUI = {
    "macos": (render_openui_swift_macos, "ios/build/openui-shots/macos", "ios/build/a2ui-shots/macos"),
    "ios": (render_openui_swift_ios, "ios/build/openui-shots/ios", "ios/build/a2ui-shots/ios"),
    "android": (render_openui_gradle(":horizon-openui:testAndroidHostTest", "com.horizonloop.openui.HorizonOpenUiTest"),
                "android/build/openui-shots", "android/build/a2ui-shots"),
    "compose-desktop": (render_openui_gradle(":horizon-openui:desktopTest", "com.horizonloop.openui.DesktopOpenUiTest"),
                        "android/build/openui-shots-desktop", "android/build/a2ui-shots-desktop"),
    "ios-compose": (render_openui_gradle(":horizon-openui:iosSimulatorArm64Test"),
                    "android/build/openui-shots-ios", "android/build/a2ui-shots-ios"),
    "gpui": (render_openui_gpui, GPUI_OPENUI_SHOTS / "openui", GPUI_OPENUI_SHOTS / "a2ui"),
    "zgx": (render_openui_zgx, ZGX_OPENUI_SHOTS / "openui", ZGX_OPENUI_SHOTS / "a2ui"),
}
OPENUI_RUNTIMES = tuple(OPENUI)
OPENUI_DIR = PARITY / "openui"


def main_openui(args, selected):
    """OpenUI shots scored against the same runtime's A2UI shot and, for the desktop runtimes, the web's."""
    fixtures = fixture_names()
    results_path = OPENUI_DIR / "results.json"
    results = json.loads(results_path.read_text()) if results_path.exists() else {"runtimes": {}}
    (OPENUI_DIR / "logs").mkdir(parents=True, exist_ok=True)
    for rt in selected:
        render, openui_dir, a2ui_dir = OPENUI[rt]
        openui_dir, a2ui_dir = args.native / openui_dir, args.native / a2ui_dir
        if not args.no_render:
            log = OPENUI_DIR / "logs" / f"{rt}.log"
            log.write_text("")
            print(f"… OpenUI {LABELS[rt]}", flush=True)
            clear(openui_dir / f"{n}-{t}.png" for n in fixtures for t in THEMES)
            code = render(log, args)
            status = "ok" if code == 0 else f"failed (exit {code})"
            results["runtimes"][rt] = {"status": status, "at": datetime.datetime.now().isoformat(timespec="minutes")}
            print(f"{'✓' if code == 0 else '✗'} OpenUI {LABELS[rt]}: {status}", flush=True)
        for kind, source in (("openui", openui_dir), ("a2ui", a2ui_dir)):
            target = OPENUI_DIR / "shots" / f"{rt}-{kind}"
            target.mkdir(parents=True, exist_ok=True)
            for name in fixtures:
                for theme in THEMES:
                    dst, src = target / f"{name}-{theme}.png", source / f"{name}-{theme}.png"
                    dst.unlink(missing_ok=True)
                    if src.exists():
                        shutil.copyfile(src, dst)

    sheets = OPENUI_DIR / "sheets"
    shutil.rmtree(sheets, ignore_errors=True)
    sheets.mkdir(parents=True)
    refs = {rt: [("a2ui", f"{LABELS[rt]} A2UI", OPENUI_DIR / "shots" / f"{rt}-a2ui")]
            + ([("web", LABELS["web"], PARITY / "shots/web")] if rt == "zgx" or any(p == ("web", rt, "desktop") for p in PAIRS) else [])
            for rt in selected}
    results["scores"] = {}
    rows = []
    for rt in selected:
        for name in fixtures:
            for theme in THEMES:
                shot = OPENUI_DIR / "shots" / f"{rt}-openui" / f"{name}-{theme}.png"
                row = [LABELS[rt], f"{name}-{theme}"]
                for ref, label, ref_dir in refs[rt]:
                    ref_shot = ref_dir / f"{name}-{theme}.png"
                    if not (shot.exists() and ref_shot.exists()):
                        row.append("no OpenUI shot" if not shot.exists() else f"no {ref} shot")
                        continue
                    info, a, b, red = score_pair(ref_shot, shot)
                    key = f"{name}-{theme}.{ref}-vs-openui-{rt}"
                    results["scores"][key] = info
                    title = f"{name} {theme}: {label} | OpenUI {LABELS[rt]} | differing pixels  {info['score'] * 100:.2f}%"
                    labelled([(label, a), (f"OpenUI {LABELS[rt]}", b), ("diff > 24/255", red)], title).save(
                        sheets / f"{key}.png")
                    row.append(f"{info['score'] * 100:.2f}% {verdict(info['score'])}")
                rows.append(row + [""] * (3 - len(row) + 1))
    results["generated"] = datetime.datetime.now().isoformat(timespec="minutes")
    results_path.write_text(json.dumps(results, indent=1))
    header = ["Runtime", "Fixture", "vs A2UI", "vs web"]
    widths = [max(len(r[i]) for r in [header, *rows]) for i in range(4)]
    for r in [header, ["-" * w for w in widths], *rows]:
        print("  ".join(c.ljust(w) for c, w in zip(r, widths)).rstrip())
    print(f"→ {results_path.relative_to(ROOT)}, {sheets.relative_to(ROOT)}/")
    failed = [rt for rt in selected if not args.no_render and results["runtimes"][rt]["status"] != "ok"]
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
