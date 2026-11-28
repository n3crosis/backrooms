"""Compare all 148 in-station frames (u_007..u_154) from the full 13:18 Mong Kok MTR walkthrough video
against matched 3D Level 79 renders, compute multi-metric visual similarity (Color, Layout Correlation,
Structural SSIM, Luminance) per frame and per architectural zone, generate 4 high-res paired audit contact
sheets, and build a self-contained interactive 3-Level Blueprint Map + Full-Video Frame Inspector HTML.
"""
import base64
import io
import json
import math
import sys
from collections import defaultdict
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont


def load_font(size):
    for p in [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]:
        if Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def compute_metrics(ref_img, game_img):
    a = np.asarray(ref_img.resize((256, 144), Image.Resampling.LANCZOS), dtype=np.float32) / 255.0
    b = np.asarray(game_img.resize((256, 144), Image.Resampling.LANCZOS), dtype=np.float32) / 255.0

    hist_a = np.concatenate([np.histogram(a[:, :, c], bins=24, range=(0, 1))[0] for c in range(3)]).astype(np.float64)
    hist_b = np.concatenate([np.histogram(b[:, :, c], bins=24, range=(0, 1))[0] for c in range(3)]).astype(np.float64)
    color_sim = float(np.dot(hist_a, hist_b) / (np.linalg.norm(hist_a) * np.linalg.norm(hist_b) + 1e-9))

    lum_a = float(np.mean(0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2]))
    lum_b = float(np.mean(0.299 * b[:, :, 0] + 0.587 * b[:, :, 1] + 0.114 * b[:, :, 2]))

    ga_s = np.asarray(ref_img.convert("L").resize((64, 36), Image.Resampling.LANCZOS), dtype=np.float64) / 255.0
    gb_s = np.asarray(game_img.convert("L").resize((64, 36), Image.Resampling.LANCZOS), dtype=np.float64) / 255.0
    mu_a, mu_b = float(ga_s.mean()), float(gb_s.mean())
    var_a, var_b = float(ga_s.var()), float(gb_s.var())
    cov_ab = float(np.mean((ga_s - mu_a) * (gb_s - mu_b)))
    c1, c2 = 0.01 ** 2, 0.03 ** 2
    ssim = ((2 * mu_a * mu_b + c1) * (2 * cov_ab + c2)) / ((mu_a ** 2 + mu_b ** 2 + c1) * (var_a + var_b + c2))

    ga = 0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2]
    gb = 0.299 * b[:, :, 0] + 0.587 * b[:, :, 1] + 0.114 * b[:, :, 2]
    sa = ga.reshape(9, 16, 16, 16).mean(axis=(1, 3)).flatten()
    sb = gb.reshape(9, 16, 16, 16).mean(axis=(1, 3)).flatten()
    sa_n = sa - sa.mean()
    sb_n = sb - sb.mean()
    layout_corr = float(np.dot(sa_n, sb_n) / (np.linalg.norm(sa_n) * np.linalg.norm(sb_n) + 1e-9))

    return {
        "color": round(color_sim * 100.0, 1),
        "layout": round(max(0.0, layout_corr) * 100.0, 1),
        "ssim": round(max(0.0, ssim) * 100.0, 1),
        "ref_lum": round(lum_a, 3),
        "sim_lum": round(lum_b, 3),
        "lum_delta": round(abs(lum_a - lum_b), 3),
    }


def to_jpeg_b64(img, max_w=426, quality=72):
    im = img.convert("RGB")
    if im.width > max_w:
        h = max(1, int(im.height * (max_w / im.width)))
        im = im.resize((max_w, h), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, format="JPEG", quality=quality, optimize=True)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def build_contact_sheets(records, ref_dir, sim_dir, out_dir):
    # 4 sheets of ~37 paired tiles (4 pairs per row x 10 rows = 40 pairs/sheet)
    pw, ph = 240, 135
    header_h = 24
    tile_w = pw * 2 + 8
    tile_h = ph + header_h + 6
    cols = 4
    per_sheet = 40
    font_b = load_font(12)
    font_s = load_font(11)
    sheet_paths = []

    for s_idx in range(0, len(records), per_sheet):
        chunk = records[s_idx : s_idx + per_sheet]
        rows = math.ceil(len(chunk) / cols)
        sheet = Image.new("RGB", (cols * tile_w + 16, rows * tile_h + 44), (12, 13, 16))
        draw = ImageDraw.Draw(sheet)
        sheet_num = s_idx // per_sheet + 1
        t0, t1 = chunk[0]["timestamp"], chunk[-1]["timestamp"]
        draw.text(
            (14, 12),
            f"MONG KOK FULL-VIDEO AUDIT SHEET {sheet_num}  |  Frames u_{chunk[0]['id']} ({t0}) - u_{chunk[-1]['id']} ({t1})  |  Left: Real Video  •  Right: 3D Level 79",
            fill=(242, 244, 248),
            font=font_b,
        )
        for idx, rec in enumerate(chunk):
            r = idx // cols
            c = idx % cols
            x0 = 8 + c * tile_w
            y0 = 40 + r * tile_h
            draw.rectangle([x0, y0, x0 + tile_w - 4, y0 + header_h], fill=(24, 26, 32))
            m = rec["metrics"]
            col_color = (90, 220, 145) if m["color"] >= 80 else ((242, 195, 72) if m["color"] >= 65 else (240, 108, 96))
            draw.text(
                (x0 + 6, y0 + 5),
                f"#{rec['id']} {rec['timestamp']} [{rec['level']} cz={rec['cz']:+d}]",
                fill=(235, 238, 245),
                font=font_s,
            )
            draw.text(
                (x0 + tile_w - 205, y0 + 5),
                f"C:{m['color']:4.1f}% L:{m['layout']:4.1f}% Δ:{m['lum_delta']:.2f}",
                fill=col_color,
                font=font_s,
            )
            ref_im = Image.open(ref_dir / rec["refFile"]).convert("RGB").resize((pw, ph), Image.Resampling.LANCZOS)
            sim_im = Image.open(sim_dir / f"sim_{rec['id']}.png").convert("RGB").resize((pw, ph), Image.Resampling.LANCZOS)
            sheet.paste(ref_im, (x0, y0 + header_h))
            sheet.paste(sim_im, (x0 + pw + 4, y0 + header_h))
        out_path = out_dir / f"full_audit_sheet_{sheet_num}.jpg"
        sheet.save(out_path, "JPEG", quality=88, optimize=True)
        sheet_paths.append(str(out_path))
    return sheet_paths


def build_html(records, zone_summary, overall, out_html):
    payload_json = json.dumps(records, separators=(",", ":"))
    zones_json = json.dumps(zone_summary, separators=(",", ":"))
    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Level 79: Mong Kok Station — Full-Video 148-Frame Map & Audit Inspector</title>
  <script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>
  <style>
    .stage-box {{ position: relative; width: 100%; aspect-ratio: 16/9; overflow: hidden; user-select: none; touch-action: none; }}
    .stage-box img {{ position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; pointer-events: none; }}
    .wipe-line {{ position: absolute; top: 0; bottom: 0; left: 50%; width: 2px; background: rgba(255,255,255,0.95); box-shadow: 0 0 10px rgba(0,0,0,0.9); pointer-events: none; }}
    .wipe-knob {{ position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%); pointer-events: none; }}
    .mode-btn[data-active="true"], .flt-btn[data-active="true"] {{ background: var(--primary); color: var(--primary-foreground); border-color: transparent; }}
    .mode-btn[data-active="false"], .flt-btn[data-active="false"] {{ background: transparent; color: var(--muted-foreground); }}
    .bar-col {{ cursor: pointer; transition: opacity 0.15s; }}
    .bar-col:hover {{ opacity: 1 !important; }}
  </style>
</head>
<body class="bg-[var(--background)] text-[var(--foreground)] antialiased p-3 sm:p-5">
  <div class="max-w-7xl mx-auto space-y-4 min-w-0">

    <!-- Header -->
    <header class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
      <div class="min-w-0 space-y-1">
        <div class="flex flex-wrap items-center gap-2.5">
          <span class="px-2 py-0.5 rounded text-xs font-bold text-white" style="background:#c4261f">旺角站</span>
          <h1 class="text-base sm:text-lg font-bold tracking-tight">Full-Video 148-Frame Blueprint Mapping &amp; 1:1 Audit</h1>
        </div>
        <p class="text-xs text-[var(--muted-foreground)]">
          Full 13:18 Walkthrough (<span class="font-mono">u_007 → u_154</span>, 148 in-station frames every 5 s) mapped onto 3-Level Level 79 Blueprint ·
          Avg Color <strong class="text-[var(--foreground)] font-mono">{overall['avg_color']}%</strong> ·
          Avg Layout <strong class="text-[var(--foreground)] font-mono">{overall['avg_layout']}%</strong> ·
          Avg SSIM <strong class="text-[var(--foreground)] font-mono">{overall['avg_ssim']}%</strong> ·
          Mean |ΔLum| <strong class="text-[var(--foreground)] font-mono">{overall['avg_lum_delta']:.3f}</strong>
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <div class="inline-flex p-1 rounded-lg bg-[var(--content)] border border-[var(--border)]">
          <button id="btn-sbs" data-active="true" class="mode-btn px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer">Side-by-Side</button>
          <button id="btn-wipe" data-active="false" class="mode-btn px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer">Wipe</button>
          <button id="btn-onion" data-active="false" class="mode-btn px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer">Blend</button>
        </div>
        <div class="inline-flex items-center gap-1">
          <button id="btn-play" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--content)] hover:bg-[var(--card)] cursor-pointer">▶ Play</button>
          <button id="btn-prev" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--content)] hover:bg-[var(--card)] cursor-pointer">←</button>
          <span id="counter" class="px-2 text-xs font-mono tabular-nums text-[var(--muted-foreground)]">1 / 148</span>
          <button id="btn-next" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--content)] hover:bg-[var(--card)] cursor-pointer">→</button>
        </div>
      </div>
    </header>

    <!-- Main Grid: Stage (Left 8 cols) + Live 3-Level Station Blueprint Map (Right 4 cols) -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">

      <!-- Comparison Stage -->
      <section class="lg:col-span-8 bg-[var(--card)] border border-[var(--border)] rounded-xl overflow-hidden">
        <div class="px-4 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span id="f-id" class="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[var(--content)] border border-[var(--border)]"></span>
              <span id="f-level" class="font-mono text-xs font-bold px-2 py-0.5 rounded text-white" style="background:#c4261f"></span>
              <span id="f-zone" class="text-xs font-semibold text-[var(--muted-foreground)] uppercase tracking-wider"></span>
            </div>
            <h2 id="f-label" class="text-sm font-bold mt-1 leading-snug"></h2>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 text-xs font-mono tabular-nums">
            <span id="b-color" class="px-2 py-0.5 rounded font-bold text-white"></span>
            <span id="b-layout" class="px-2 py-0.5 rounded bg-[var(--content)] border border-[var(--border)]"></span>
            <span id="b-lum" class="px-2 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] text-[var(--muted-foreground)]"></span>
          </div>
        </div>

        <!-- Side by Side -->
        <div id="panel-sbs" class="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-[var(--content)]">
          <div class="relative rounded-lg overflow-hidden border border-[var(--border)]">
            <img id="sbs-ref" alt="Real Mong Kok Video" class="w-full aspect-video object-cover block" />
            <span id="sbs-ref-tag" class="absolute top-2 left-2 px-2 py-0.5 rounded text-xs font-semibold text-white" style="background:rgba(10,12,16,0.8)"></span>
          </div>
          <div class="relative rounded-lg overflow-hidden border border-[var(--border)]">
            <img id="sbs-sim" alt="3D Level 79 Recreation" class="w-full aspect-video object-cover block" />
            <span class="absolute top-2 left-2 px-2 py-0.5 rounded text-xs font-semibold text-white" style="background:rgba(196,38,31,0.9)">LEVEL 79 · 3D MAP MATCH</span>
          </div>
        </div>

        <!-- Wipe -->
        <div id="panel-wipe" class="hidden p-3 bg-[var(--content)]">
          <div id="wipe-box" class="stage-box rounded-lg border border-[var(--border)] cursor-ew-resize">
            <img id="wipe-sim" alt="3D" />
            <img id="wipe-ref" alt="Real" />
            <div id="wipe-line" class="wipe-line"></div>
            <div id="wipe-knob" class="wipe-knob w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white border-2 border-white shadow-lg" style="background:#c4261f">↔</div>
            <span id="wipe-tag" class="absolute top-2 left-2 px-2 py-0.5 rounded text-xs font-semibold text-white" style="background:rgba(10,12,16,0.78)"></span>
            <span class="absolute top-2 right-2 px-2 py-0.5 rounded text-xs font-semibold text-white" style="background:rgba(196,38,31,0.88)">3D LEVEL 79</span>
          </div>
        </div>

        <!-- Blend -->
        <div id="panel-onion" class="hidden p-3 bg-[var(--content)] space-y-2">
          <div class="flex items-center gap-3 text-xs px-1">
            <span class="text-[var(--muted-foreground)]">Video 0%</span>
            <input id="onion-range" type="range" min="0" max="100" value="50" class="flex-1 accent-[var(--primary)]" />
            <span id="onion-val" class="font-mono font-bold w-10 text-right">50%</span>
            <span class="text-[var(--muted-foreground)]">3D 100%</span>
          </div>
          <div class="stage-box rounded-lg border border-[var(--border)]">
            <img id="onion-ref" alt="Video" />
            <img id="onion-sim" alt="3D" style="opacity:0.5" />
          </div>
        </div>

        <!-- Scrubber & Filters -->
        <div class="px-4 py-3 border-t border-[var(--border)] space-y-2.5">
          <div class="flex items-center gap-3">
            <span id="scrub-t0" class="text-xs font-mono text-[var(--muted-foreground)]">00:30</span>
            <input id="frame-slider" type="range" min="0" max="147" value="0" class="flex-1 accent-[var(--primary)] cursor-pointer" />
            <span id="scrub-t1" class="text-xs font-mono text-[var(--muted-foreground)]">12:45</span>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap gap-1">
              <button data-flt="all" data-active="true" class="flt-btn px-2 py-1 rounded text-xs font-semibold border border-[var(--border)] cursor-pointer">All 148</button>
              <button data-flt="anchors" data-active="false" class="flt-btn px-2 py-1 rounded text-xs font-semibold border border-[var(--border)] cursor-pointer">Key Landmarks</button>
              <button data-flt="L1" data-active="false" class="flt-btn px-2 py-1 rounded text-xs font-semibold border border-[var(--border)] cursor-pointer">L1 &amp; Exit D</button>
              <button data-flt="L2" data-active="false" class="flt-btn px-2 py-1 rounded text-xs font-semibold border border-[var(--border)] cursor-pointer">L2 (P1/P3)</button>
              <button data-flt="stairs" data-active="false" class="flt-btn px-2 py-1 rounded text-xs font-semibold border border-[var(--border)] cursor-pointer">Stairs/Esc</button>
              <button data-flt="L3" data-active="false" class="flt-btn px-2 py-1 rounded text-xs font-semibold border border-[var(--border)] cursor-pointer">L3 (P2/P4)</button>
            </div>
            <span id="cam-info" class="text-xs font-mono text-[var(--muted-foreground)]"></span>
          </div>
        </div>
      </section>

      <!-- Live 3-Level Station Blueprint Minimap -->
      <aside class="lg:col-span-4 bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 space-y-3">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-xs font-bold uppercase tracking-wider">3-Level Station Blueprint Map</h3>
            <p class="text-xs text-[var(--muted-foreground)]">Click any route point to jump to that video frame</p>
          </div>
          <span id="map-deck-badge" class="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[var(--content)] border border-[var(--border)]"></span>
        </div>
        <div class="rounded-lg border border-[var(--border)] bg-[#0f1318] p-2">
          <svg id="station-map" viewBox="-40 -116 88 232" class="w-full h-[380px] block">
            <!-- Grid & chunk lines -->
            <g stroke="#1e2733" stroke-width="0.4">
              <line x1="-38" y1="-96" x2="46" y2="-96"/><line x1="-38" y1="-72" x2="46" y2="-72"/>
              <line x1="-38" y1="-48" x2="46" y2="-48"/><line x1="-38" y1="-24" x2="46" y2="-24"/>
              <line x1="-38" y1="0" x2="46" y2="0"/><line x1="-38" y1="24" x2="46" y2="24"/>
              <line x1="-38" y1="48" x2="46" y2="48"/><line x1="-38" y1="72" x2="46" y2="72"/>
              <line x1="-38" y1="96" x2="46" y2="96"/>
            </g>
            <!-- Station Spine Box -->
            <rect id="map-deck-box" x="-10.8" y="-106.5" width="21.6" height="213" rx="1" fill="#1b222c" stroke="#c4261f" stroke-width="0.9"/>
            <!-- L1 Exit Subways A-E (visible on L1) -->
            <g id="map-exits" fill="#2d1719" stroke="#e03a30" stroke-width="0.6">
              <rect x="-35" y="-98.2" width="24.2" height="4.4"/><text x="-33" y="-95" fill="#f4cb29" font-size="3.4" font-family="monospace">Exit A</text>
              <rect x="10.8" y="-98.2" width="24.2" height="4.4"/><text x="20" y="-95" fill="#f4cb29" font-size="3.4" font-family="monospace">Exit B</text>
              <rect x="-35" y="45.8" width="24.2" height="4.4"/><text x="-33" y="49" fill="#f4cb29" font-size="3.4" font-family="monospace">Exit C</text>
              <rect x="10.8" y="45.8" width="24.2" height="4.4"/><text x="20" y="49" fill="#f4cb29" font-size="3.4" font-family="monospace">Exit D</text>
              <rect x="10.8" y="93.8" width="24.2" height="4.4"/><text x="20" y="97" fill="#f4cb29" font-size="3.4" font-family="monospace">Exit E</text>
            </g>
            <!-- Platform Lines (visible on L2/L3) -->
            <g id="map-platforms">
              <line x1="-6.75" y1="-106" x2="-6.75" y2="106" stroke="#e2231a" stroke-width="1.2"/>
              <line x1="6.75" y1="-106" x2="6.75" y2="106" stroke="#00a651" stroke-width="1.2"/>
              <rect x="-2.7" y="-29.8" width="5.4" height="11.6" fill="#475569" stroke="#94a3b8" stroke-width="0.4"/>
              <text id="map-west-lbl" x="-14" y="-4" fill="#fca5a5" font-size="3.5" font-family="monospace" text-anchor="end">P2</text>
              <text id="map-east-lbl" x="14" y="-4" fill="#86efac" font-size="3.5" font-family="monospace">P4</text>
            </g>
            <!-- Vertical Links markers -->
            <g fill="#f4cb29" fill-opacity="0.32" stroke="#f4cb29" stroke-width="0.4">
              <rect x="-1.24" y="-102" width="2.48" height="8"/>
              <rect x="-1.55" y="-75" width="3.1" height="8"/>
              <rect x="-1.55" y="-52" width="3.1" height="8"/>
              <rect x="-1.55" y="-9.5" width="3.1" height="8"/>
              <rect x="-1.55" y="14.5" width="3.1" height="8"/>
              <rect x="-1.24" y="27" width="2.48" height="8"/>
              <rect x="-1.95" y="44" width="3.9" height="8"/>
              <rect x="-1.55" y="67.5" width="3.1" height="8"/>
            </g>
            <!-- Route Path & Interactive Nodes -->
            <polyline id="map-route" fill="none" stroke="#38bdf8" stroke-width="0.7" stroke-opacity="0.75"/>
            <g id="map-dots"></g>
            <!-- Live Camera Cone & Dot -->
            <polygon id="map-cone" fill="#facc15" fill-opacity="0.35"/>
            <circle id="map-cam" r="2.1" fill="#facc15" stroke="#0f1318" stroke-width="0.6"/>
            <text x="-38" y="-109" fill="#94a3b8" font-size="3.4" font-family="monospace">NORTH (cz=-4 · Fife St)</text>
            <text x="-38" y="113" fill="#94a3b8" font-size="3.4" font-family="monospace">SOUTH (cz=+4 · Nelson St)</text>
          </svg>
        </div>
        <!-- Zone Summary Table -->
        <div class="space-y-1 max-h-48 overflow-y-auto pr-1 text-xs" id="zone-table"></div>
      </aside>
    </div>

    <!-- Full 148-Frame Timeline Bar Chart -->
    <section class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span class="font-bold uppercase tracking-wider">All 148 In-Station Frames — Color Match Timeline (Click Any Bar)</span>
        <span class="text-[var(--muted-foreground)]">Green ≥ 80% · Amber 65–79% · Coral &lt; 65% (crowd/motion-blur frames)</span>
      </div>
      <div id="timeline-bars" class="flex items-end gap-[1px] h-16 w-full bg-[var(--content)] rounded-lg p-1.5 border border-[var(--border)]"></div>
    </section>

  </div>

<script>
const ALL_FRAMES = {payload_json};
const ZONES = {zones_json};
let visible = [...ALL_FRAMES];
let pos = 0;
let wipePct = 50;
let playTimer = null;

const el = (id) => document.getElementById(id);
const panels = {{ sbs: el('panel-sbs'), wipe: el('panel-wipe'), onion: el('panel-onion') }};
const modeBtns = {{ sbs: el('btn-sbs'), wipe: el('btn-wipe'), onion: el('btn-onion') }};

function scoreColor(v) {{
  if (v >= 80) return '#16a34a';
  if (v >= 65) return '#d97706';
  return '#dc2626';
}}

function setMode(m) {{
  for (const k of Object.keys(panels)) {{
    panels[k].classList.toggle('hidden', k !== m);
    modeBtns[k].dataset.active = String(k === m);
  }}
}}

function setWipe(pct) {{
  wipePct = Math.max(2, Math.min(98, pct));
  el('wipe-ref').style.clipPath = `inset(0 ${{100 - wipePct}}% 0 0)`;
  el('wipe-line').style.left = wipePct + '%';
  el('wipe-knob').style.left = wipePct + '%';
}}

function updateMap(f) {{
  const deck = f.level.startsWith('L1') ? 'L1' : (f.level.startsWith('L2') ? 'L2' : 'L3');
  el('map-deck-badge').textContent = deck;
  el('map-exits').style.display = deck === 'L1' ? 'inline' : 'none';
  el('map-platforms').style.display = deck === 'L1' ? 'none' : 'inline';
  const box = el('map-deck-box');
  box.setAttribute('x', deck === 'L1' ? '-10.8' : '-6.75');
  box.setAttribute('width', deck === 'L1' ? '21.6' : '13.5');
  if (deck === 'L2') {{ el('map-west-lbl').textContent = 'P1'; el('map-east-lbl').textContent = 'P3'; }}
  if (deck === 'L3') {{ el('map-west-lbl').textContent = 'P2'; el('map-east-lbl').textContent = 'P4'; }}

  const deckFrames = ALL_FRAMES.filter((item) => item.level.startsWith(deck));
  el('map-route').setAttribute('points', deckFrames.map((d) => `${{d.x}},${{d.z}}`).join(' '));

  const dotsG = el('map-dots');
  dotsG.innerHTML = '';
  for (const d of deckFrames) {{
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', d.x);
    c.setAttribute('cy', d.z);
    c.setAttribute('r', d.id === f.id ? '1.8' : '0.95');
    c.setAttribute('fill', scoreColor(d.metrics.color));
    c.setAttribute('fill-opacity', d.id === f.id ? '1' : '0.82');
    c.style.cursor = 'pointer';
    c.onclick = () => jumpToFrameId(d.id);
    dotsG.appendChild(c);
  }}

  // Camera cone (Three.js: yaw=0 -> -Z; yaw=+PI/2 -> -X => dirX = -sin(yaw), dirZ = -cos(yaw))
  const dx = -Math.sin(f.yaw);
  const dz = -Math.cos(f.yaw);
  const spread = 0.52;
  const len = 11;
  const x1 = f.x + (-Math.sin(f.yaw - spread)) * len;
  const z1 = f.z + (-Math.cos(f.yaw - spread)) * len;
  const x2 = f.x + (-Math.sin(f.yaw + spread)) * len;
  const z2 = f.z + (-Math.cos(f.yaw + spread)) * len;
  el('map-cone').setAttribute('points', `${{f.x}},${{f.z}} ${{x1.toFixed(1)}},${{z1.toFixed(1)}} ${{x2.toFixed(1)}},${{z2.toFixed(1)}}`);
  el('map-cam').setAttribute('cx', f.x);
  el('map-cam').setAttribute('cy', f.z);
}}

function renderPos(i) {{
  if (visible.length === 0) return;
  pos = (i + visible.length) % visible.length;
  const f = visible[pos];
  const m = f.metrics;
  el('f-id').textContent = `u_${{f.id}} · ${{f.timestamp}}`;
  el('f-level').textContent = `${{f.level}} (cx=${{f.cx}}, cz=${{f.cz}})`;
  el('f-zone').textContent = f.zone;
  el('f-label').textContent = f.label;
  el('counter').textContent = `${{pos + 1}} / ${{visible.length}}`;
  el('frame-slider').max = String(Math.max(0, visible.length - 1));
  el('frame-slider').value = String(pos);
  el('scrub-t0').textContent = visible[0].timestamp;
  el('scrub-t1').textContent = visible[visible.length - 1].timestamp;

  el('b-color').textContent = `Color ${{m.color}}%`;
  el('b-color').style.background = scoreColor(m.color);
  el('b-layout').textContent = `Layout ${{m.layout}}% · SSIM ${{m.ssim}}%`;
  el('b-lum').textContent = `Lum ${{m.ref_lum.toFixed(2)}} vs ${{m.sim_lum.toFixed(2)}}`;
  el('cam-info').textContent = `(${{f.x}}, ${{f.y}}, ${{f.z}}) yaw=${{f.yaw}} FOV=${{f.fov}}°`;

  el('sbs-ref').src = f.refUri;
  el('sbs-sim').src = f.simUri;
  el('sbs-ref-tag').textContent = `REAL VIDEO · ${{f.timestamp}} (u_${{f.id}})`;
  el('wipe-ref').src = f.refUri;
  el('wipe-sim').src = f.simUri;
  el('wipe-tag').textContent = `REAL · ${{f.timestamp}}`;
  el('onion-ref').src = f.refUri;
  el('onion-sim').src = f.simUri;

  updateMap(f);
  document.querySelectorAll('.bar-col').forEach((b) => {{
    const active = b.dataset.id === f.id;
    b.style.opacity = active ? '1' : '0.68';
    b.style.outline = active ? '1px solid #ffffff' : 'none';
  }});
}}

function jumpToFrameId(id) {{
  const idx = visible.findIndex((x) => x.id === id);
  if (idx >= 0) {{ renderPos(idx); return; }}
  applyFilter('all');
  const fullIdx = visible.findIndex((x) => x.id === id);
  if (fullIdx >= 0) renderPos(fullIdx);
}}

function applyFilter(flt) {{
  document.querySelectorAll('.flt-btn').forEach((b) => {{ b.dataset.active = String(b.dataset.flt === flt); }});
  if (flt === 'all') visible = [...ALL_FRAMES];
  else if (flt === 'anchors') visible = ALL_FRAMES.filter((f) => f.isAnchor);
  else if (flt === 'L1') visible = ALL_FRAMES.filter((f) => f.level === 'L1');
  else if (flt === 'L2') visible = ALL_FRAMES.filter((f) => f.level === 'L2');
  else if (flt === 'stairs') visible = ALL_FRAMES.filter((f) => f.level.includes('->'));
  else if (flt === 'L3') visible = ALL_FRAMES.filter((f) => f.level === 'L3');
  renderPos(0);
}}

// Build timeline bars
const bars = el('timeline-bars');
for (const f of ALL_FRAMES) {{
  const d = document.createElement('div');
  d.className = 'bar-col flex-1 rounded-t-sm';
  d.dataset.id = f.id;
  d.style.height = `${{Math.max(12, Math.round(f.metrics.color))}}%`;
  d.style.background = scoreColor(f.metrics.color);
  d.title = `u_${{f.id}} (${{f.timestamp}}) ${{f.zone}} — Color ${{f.metrics.color}}%, Layout ${{f.metrics.layout}}%, SSIM ${{f.metrics.ssim}}%`;
  d.onclick = () => jumpToFrameId(f.id);
  bars.appendChild(d);
}}

// Build zone summary table
const zTable = el('zone-table');
for (const z of ZONES) {{
  const row = document.createElement('button');
  row.className = 'w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded bg-[var(--content)] hover:bg-[var(--border)] transition-colors text-left cursor-pointer';
  row.innerHTML = `<span class="truncate font-medium">${{z.zone}} <span class="text-[var(--muted-foreground)] font-mono">(${{z.count}})</span></span><span class="font-mono font-bold shrink-0" style="color:${{scoreColor(z.avg_color)}}">${{z.avg_color}}%</span>`;
  row.onclick = () => jumpToFrameId(z.first_id);
  zTable.appendChild(row);
}}

// Events
el('btn-sbs').onclick = () => setMode('sbs');
el('btn-wipe').onclick = () => setMode('wipe');
el('btn-onion').onclick = () => setMode('onion');
el('btn-prev').onclick = () => renderPos(pos - 1);
el('btn-next').onclick = () => renderPos(pos + 1);
el('frame-slider').addEventListener('input', (e) => renderPos(Number(e.target.value)));
el('onion-range').addEventListener('input', (e) => {{
  const v = Number(e.target.value);
  el('onion-sim').style.opacity = String(v / 100);
  el('onion-val').textContent = `${{v}}%`;
}});
el('btn-play').onclick = () => {{
  if (playTimer) {{ clearInterval(playTimer); playTimer = null; el('btn-play').textContent = '▶ Play'; return; }}
  el('btn-play').textContent = '⏸ Pause';
  playTimer = setInterval(() => renderPos(pos + 1), 650);
}};
document.querySelectorAll('.flt-btn').forEach((b) => {{ b.onclick = () => applyFilter(b.dataset.flt); }});

let dragging = false;
const wipeBox = el('wipe-box');
const onMove = (ev) => {{ const r = wipeBox.getBoundingClientRect(); setWipe(((ev.clientX - r.left) / r.width) * 100); }};
wipeBox.addEventListener('pointerdown', (e) => {{ dragging = true; wipeBox.setPointerCapture(e.pointerId); onMove(e); }});
wipeBox.addEventListener('pointermove', (e) => {{ if (dragging) onMove(e); }});
wipeBox.addEventListener('pointerup', () => {{ dragging = false; }});
window.addEventListener('keydown', (e) => {{
  if (e.key === 'ArrowLeft') renderPos(pos - 1);
  if (e.key === 'ArrowRight') renderPos(pos + 1);
}});

setMode('sbs');
setWipe(50);
renderPos(0);
</script>
</body>
</html>
"""
    out_html.write_text(html, encoding="utf-8")


def main():
    ref_dir = Path(sys.argv[1]).resolve()
    sim_dir = Path(sys.argv[2]).resolve()
    out_dir = Path(sys.argv[3]).resolve()
    out_html = Path(sys.argv[4]).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    route = json.loads((sim_dir / "full_route.json").read_text())
    in_station = [r for r in route if r.get("inStation")]
    records = []
    zone_buckets = defaultdict(list)

    for entry in in_station:
        ref_path = ref_dir / entry["refFile"]
        sim_path = sim_dir / f"sim_{entry['id']}.png"
        if not ref_path.exists() or not sim_path.exists():
            continue
        ref_im = Image.open(ref_path).convert("RGB")
        sim_im = Image.open(sim_path).convert("RGB")
        metrics = compute_metrics(ref_im, sim_im)
        rec = {
            **entry,
            "metrics": metrics,
            "refUri": to_jpeg_b64(ref_im, max_w=426, quality=70),
            "simUri": to_jpeg_b64(sim_im, max_w=426, quality=74),
        }
        records.append(rec)
        zone_buckets[entry["zone"]].append(rec)

    avg_color = round(sum(r["metrics"]["color"] for r in records) / max(1, len(records)), 1)
    avg_layout = round(sum(r["metrics"]["layout"] for r in records) / max(1, len(records)), 1)
    avg_ssim = round(sum(r["metrics"]["ssim"] for r in records) / max(1, len(records)), 1)
    avg_lum_delta = round(sum(r["metrics"]["lum_delta"] for r in records) / max(1, len(records)), 3)

    zone_summary = []
    seen_zones = []
    for r in records:
        if r["zone"] not in seen_zones:
            seen_zones.append(r["zone"])
    for z in seen_zones:
        bucket = zone_buckets[z]
        zone_summary.append({
            "zone": z,
            "count": len(bucket),
            "first_id": bucket[0]["id"],
            "time_span": f"{bucket[0]['timestamp']}-{bucket[-1]['timestamp']}",
            "avg_color": round(sum(x["metrics"]["color"] for x in bucket) / len(bucket), 1),
            "avg_layout": round(sum(x["metrics"]["layout"] for x in bucket) / len(bucket), 1),
            "avg_ssim": round(sum(x["metrics"]["ssim"] for x in bucket) / len(bucket), 1),
            "avg_lum_delta": round(sum(x["metrics"]["lum_delta"] for x in bucket) / len(bucket), 3),
        })

    overall = {
        "total_video_frames": len(route),
        "in_station_frames": len(records),
        "avg_color": avg_color,
        "avg_layout": avg_layout,
        "avg_ssim": avg_ssim,
        "avg_lum_delta": avg_lum_delta,
        "ge_80_color": sum(1 for r in records if r["metrics"]["color"] >= 80),
        "ge_70_color": sum(1 for r in records if r["metrics"]["color"] >= 70),
        "lowest_10": [
            {"id": r["id"], "timestamp": r["timestamp"], "zone": r["zone"], **r["metrics"]}
            for r in sorted(records, key=lambda x: x["metrics"]["color"])[:10]
        ],
        "zones": zone_summary,
    }

    sheet_paths = build_contact_sheets(records, ref_dir, sim_dir, out_dir)
    build_html(records, zone_summary, overall, out_html)

    metrics_out = out_dir / "full_video_metrics.json"
    metrics_out.write_text(json.dumps({
        "overall": overall,
        "sheets": sheet_paths,
        "frames": [{k: v for k, v in r.items() if k not in ("refUri", "simUri")} for r in records],
    }, indent=2))
    print(json.dumps({"overall": overall, "sheets": sheet_paths, "html_kb": round(out_html.stat().st_size / 1024, 1)}, indent=2))


if __name__ == "__main__":
    main()
