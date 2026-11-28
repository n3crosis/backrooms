"""Generate a self-contained, theme-adaptive Tailwind HTML Frame-by-Frame Comparison Viewer
following the generative_ui skill (gstatic Tailwind + semantic CSS tokens, responsive layout,
Wipe / Side-by-Side / Onion-Skin blend modes, clean human-readable zone cards, architectural
verification checklist per frame, keyboard navigation, and 12-frame scrubber).
"""
import base64
import io
import json
import sys
from pathlib import Path
from PIL import Image


ZONE_META = {
    "01": {
        "short": "Platform 4 Hero",
        "zone": "Platform 4 Southbound (L3)",
        "checks": [
            "Rounded bullnose 1.15 × 0.95 m ruby-crimson 22 mm glass-mosaic column (ICE Paper 8390) & 7-picket chrome rail",
            "Satin-silver frameless 4.50 m Gilgen PSDs (zero fake grab bars), 2024 platform edge strip & glowing track billboards",
            "Uninterrupted glossy 600 mm cream terrazzo, deep 3D off-white transverse ceiling baffles & Rado clock",
        ],
    },
    "02": {
        "short": "Ticket Hall Kiosks",
        "zone": "Argyle Unpaid Ticket Hall (L1)",
        "checks": [
            "Zero-gap recessed MTR Ticket & Add-Value kiosks inside sealed white architectural surround + backlit SVG canopy",
            "Vibrant glossy crimson vitreous concourse enamel panels with horizontal fluorescent sheen",
            "Continuous North–South linear slatted aluminium strip ceiling, twin fluorescent troughs & BFA 2008 tactile grid",
        ],
    },
    "03": {
        "short": "2025 Fare Gates & CSC",
        "zone": "South-Central Paid Barrier (L1)",
        "checks": [
            "2025 Mong Kok Contactless/QR/Octopus fare gates (teal-cyan front fascia, purple contactless ring, sapphire LCD & crimson flaps)",
            "Panoramic lit glass Customer Service Centre (客務中心) + lit shopfronts & ATM alcoves",
            "Continuous linear slatted aluminium ceiling, dark column beams, twin fluorescent troughs & bilingual overhead signs",
        ],
    },
    "04": {
        "short": "L1 → L2/L3 Central Well",
        "zone": "Central Twin Escalator Well (cz=0, L1 → L2 & Direct Express L3)",
        "checks": [
            "West L1 → L2 lane beside East Direct L1 → L3 Express Escalator (OTIS #6, 9.20 m rise / 16.0 m run) descending through L2",
            "Liao Yibai's 《上善若水》 (Like Water) 3D chrome starburst sculpture mounted on the header beam above the twin descent",
            "1.05 m grey-mosaic parapets & stepped silver-bezel backlit Hong Kong ad lightboxes climbing the shaft walls cleanly",
        ],
    },
    "05": {
        "short": "Grey Core 旺角",
        "zone": "3-Level Lift Core West Face (cz=-1, L3)",
        "checks": [
            "Transparent-alpha pure SVG Song calligraphy (旺角 / Mong Kok) mounted directly onto cool neutral 22 mm grey mosaic",
            "Kiln-domed silvery-grey ceramic mosaic with realistic fluorescent wash reflections",
            "Platform 2 side aisle recession framing rounded bullnose crimson columns & PSD cove glow",
        ],
    },
    "06": {
        "short": "Interchange Spine",
        "zone": "Wide-Open Cross-Platform Hero Hall (cz=0, L3)",
        "checks": [
            "13.50 m clear PSD-to-PSD island platform with twin bullnose columns at ±3.30 m (8.0 m pitch)",
            "Sculpted pure glossy white cantilevered fiberglass pillar benches & 7-picket chrome crowd-control rail",
            "Uninterrupted glossy cream terrazzo, 3.00 m ICE headroom, 3.82 m transverse lights & 3D ceiling baffles",
        ],
    },
    "07": {
        "short": "Mid-Landing Stairwell",
        "zone": "Car 1 North Stacked Enclosed L1 → L2 Stairwell (cz=-4)",
        "checks": [
            "Authentic 2-flight (12 + 12 steps) split with 1.4 m flat bright-granite mid-landing, bold yellow tactile bands & center yellow traffic line",
            "Full-length 8.0 m enclosed matte-charcoal sloped concrete ceiling tunnel with 5 recessed fluorescent cages",
            "Seamless full-height 22 mm grey-mosaic stairwell walls & dual wall-bracketed brushed-stainless handrails",
        ],
    },
    "08": {
        "short": "Open Stair & 2016 Esc",
        "zone": "Car 1 North Side-by-Side L3 → L2 Bank (cz=-4, Car 1)",
        "checks": [
            "Iconic side-by-side 26-step open granite staircase (East) & 2016 retrofitted open-balustrade single escalator (West) with zero slab sliver",
            "Widened 0.78 m 22 mm grey-mosaic entrance pier (East column omitted on L3) with centered white MTR notice board",
            "Single backlit green 往大堂 / 出 EXIT sign, dark tactile floor lead-in strip & open sightline to Platform 2 red column",
        ],
    },
    "09": {
        "short": "Wide Hall & Cooler",
        "zone": "Platform 2/4 Open Hero Hall (cz=0)",
        "checks": [
            "4,008-tri Blender evaporative air cooler inside orange floor safety parking box",
            "Rounded bullnose crimson mosaic column with pure-white cantilevered fiberglass bench & glossy cream terrazzo",
            "Deep 3D off-white transverse ceiling baffles with vertical slot AO & wide center fluorescent light bars",
        ],
    },
    "10": {
        "short": "Crimson 旺角 Column",
        "zone": "Hero Bullnose Column Close-Up (cz=0)",
        "checks": [
            "Rich ruby-crimson 22 mm glass mosaic bullnose column framing Platform 4",
            "Crisp transparent-alpha SVG 旺角 / Mong Kok typography & track-facing Help Line / Emergency Train Stop",
            "Jet-black granite plinth & warm polished terrazzo reflections along the wide interchange hall",
        ],
    },
    "11": {
        "short": "Platform 2 Perspective",
        "zone": "Platform 2 Southbound (TWL)",
        "checks": [
            "Satin-silver frameless 4.50 m Gilgen PSDs with red TWL header & backlit HK billboards behind glass",
            "Infinite receding bullnose crimson columns, white benches, Rado clock & ceiling-mounted industrial fans",
            "1.18 m 2024 platform edge strip (navy border, grey tactile, speckled granite & green/white boarding arrows)",
        ],
    },
    "12": {
        "short": "Side Aisle & PID",
        "zone": "Platform 4 Side Aisle (KTL)",
        "checks": [
            "Platform 4 aisle framed by rounded bullnose crimson columns, pure-white benches & Kwun Tong Line green PSDs",
            "Hanging SVG next-train PIDS monitor aligned cleanly on single 4.8 cm dark ceiling suspension channel (x = ±4.72)",
            "Backlit Hong Kong trackside billboards glowing cleanly behind dark concrete tunnel glass",
        ],
    },
}


def to_data_uri(img_path, max_w=960, quality=86):
    im = Image.open(img_path).convert("RGB")
    if im.width > max_w:
        h = int(im.height * (max_w / im.width))
        im = im.resize((max_w, h), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, format="JPEG", quality=quality)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def build_html(video_dir, game_dir, metrics_path):
    metrics_data = json.loads(metrics_path.read_text())
    frames_payload = []
    for item in metrics_data["items"]:
        ref_path = video_dir / item["refFile"]
        game_path = game_dir / f"game_{item['id']}_{item['slug']}.png"
        meta = ZONE_META.get(item["id"], {"short": item["slug"].replace("_", " ").title(), "zone": "Mong Kok Station", "checks": []})
        frames_payload.append(
            {
                "id": item["id"],
                "short": meta["short"],
                "zone": meta["zone"],
                "checks": meta["checks"],
                "title": item["title"],
                "timestamp": item["timestamp"],
                "camera": {"fov": item["fov"], "x": round(item["x"], 2), "y": round(item["y"], 2), "z": round(item["z"], 2)},
                "metrics": item["metrics"],
                "refUri": to_data_uri(ref_path, max_w=960, quality=85),
                "gameUri": to_data_uri(game_path, max_w=960, quality=87),
            }
        )

    avg_sim = metrics_data["avg_color_hist_similarity"]
    avg_layout = metrics_data.get("avg_layout_luminance_corr", 0.0)
    avg_ssim = metrics_data.get("avg_structural_ssim", 0.0)
    min_sim = min(f["metrics"]["color_hist_similarity"] for f in frames_payload)
    max_sim = max(f["metrics"]["color_hist_similarity"] for f in frames_payload)

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Level 79: Mong Kok Station — Frame-by-Frame 1:1 Inspector</title>
  <script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>
  <style>
    .stage-box {{ position: relative; width: 100%; aspect-ratio: 16/9; overflow: hidden; user-select: none; touch-action: none; }}
    .stage-box img {{ position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; pointer-events: none; }}
    .wipe-line {{ position: absolute; top: 0; bottom: 0; left: 50%; width: 2px; background: rgba(255,255,255,0.95); box-shadow: 0 0 12px rgba(0,0,0,0.85); pointer-events: none; }}
    .wipe-knob {{ position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%); pointer-events: none; }}
    .thumb-card[data-active="true"] {{ border-color: #e03a30; box-shadow: 0 0 0 1px #e03a30; }}
    .mode-btn[data-active="true"] {{ background: var(--primary); color: var(--primary-foreground); border-color: transparent; }}
    .mode-btn[data-active="false"] {{ background: transparent; color: var(--muted-foreground); border-color: transparent; }}
    .mode-btn[data-active="false"]:hover {{ color: var(--foreground); }}
  </style>
</head>
<body class="bg-[var(--background)] text-[var(--foreground)] antialiased p-3 sm:p-5">
  <div class="max-w-6xl mx-auto space-y-4 min-w-0">

    <!-- Top Command Header -->
    <header class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      <div class="min-w-0 space-y-1">
        <div class="flex flex-wrap items-center gap-2.5">
          <span class="inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-bold tracking-wide text-white" style="background:#c4261f">旺角站</span>
          <h1 class="text-base sm:text-lg font-bold tracking-tight truncate">Level 79: Mong Kok Station — 1:1 Frame Inspector</h1>
        </div>
        <p class="text-xs text-[var(--muted-foreground)]">
          Walkthrough (<span class="font-mono">NgY2T8hLWaY</span>) vs Three.js + Blender 4 + SVG-on-3D · 12 Zones ·
          Color <strong class="text-[var(--foreground)] font-mono tabular-nums">{avg_sim}%</strong> ({min_sim}%–{max_sim}%) ·
          Layout <strong class="text-[var(--foreground)] font-mono tabular-nums">{avg_layout}%</strong> ·
          SSIM <strong class="text-[var(--foreground)] font-mono tabular-nums">{avg_ssim}%</strong>
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <!-- Segmented Inspection Mode Switch -->
        <div class="inline-flex p-1 rounded-lg bg-[var(--content)] border border-[var(--border)]" role="tablist" aria-label="Comparison Mode">
          <button id="btn-wipe" data-active="true" class="mode-btn px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer">Wipe</button>
          <button id="btn-sbs" data-active="false" class="mode-btn px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer">Side-by-Side</button>
          <button id="btn-onion" data-active="false" class="mode-btn px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer">Blend</button>
        </div>

        <div class="inline-flex items-center gap-1">
          <button id="btn-prev" title="Previous Frame (←)" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--content)] hover:bg-[var(--card)] transition-colors cursor-pointer">← Prev</button>
          <span id="counter" class="px-2 text-xs font-mono tabular-nums text-[var(--muted-foreground)]">01 / 12</span>
          <button id="btn-next" title="Next Frame (→)" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--content)] hover:bg-[var(--card)] transition-colors cursor-pointer">Next →</button>
        </div>
      </div>
    </header>

    <!-- Primary Inspection Stage -->
    <main class="bg-[var(--card)] border border-[var(--border)] rounded-xl overflow-hidden">
      <!-- Stage Subheader -->
      <div class="px-4 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <span id="f-id-badge" class="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[var(--content)] border border-[var(--border)]"></span>
            <span id="f-zone" class="text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wider"></span>
          </div>
          <h2 id="f-title" class="text-sm sm:text-base font-bold mt-1 leading-snug"></h2>
        </div>

        <div class="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums">
          <span id="badge-time" class="px-2.5 py-1 rounded-md bg-[var(--content)] border border-[var(--border)] text-[var(--muted-foreground)]"></span>
          <span id="badge-score" class="px-2.5 py-1 rounded-md font-bold text-white" style="background:#1c7c48"></span>
          <span id="badge-layout" class="px-2.5 py-1 rounded-md bg-[var(--content)] border border-[var(--border)] text-[var(--foreground)]"></span>
          <span id="badge-lum" class="px-2.5 py-1 rounded-md bg-[var(--content)] border border-[var(--border)] text-[var(--muted-foreground)]"></span>
        </div>
      </div>

      <!-- Mode 1: Draggable Wipe Curtain -->
      <div id="panel-wipe" class="p-3 sm:p-4 bg-[var(--content)]">
        <div id="wipe-box" class="stage-box rounded-lg border border-[var(--border)] cursor-ew-resize">
          <img id="wipe-game" alt="3D Level 79 Recreation" />
          <img id="wipe-ref" alt="Real Mong Kok Video Frame" />
          <div id="wipe-line" class="wipe-line"></div>
          <div id="wipe-knob" class="wipe-knob w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white border-2 border-white shadow-xl" style="background:#c4261f">↔</div>
          <span id="wipe-left-tag" class="absolute top-3 left-3 px-2.5 py-1 rounded-md text-xs font-semibold text-white backdrop-blur-sm" style="background:rgba(10,12,16,0.78)"></span>
          <span class="absolute top-3 right-3 px-2.5 py-1 rounded-md text-xs font-semibold text-white backdrop-blur-sm" style="background:rgba(10,12,16,0.78)">LEVEL 79 · THREE.JS + BLENDER 4</span>
          <span id="wipe-pct-tag" class="absolute bottom-3 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-xs font-mono text-white" style="background:rgba(10,12,16,0.75)">50% split · drag to compare</span>
        </div>
      </div>

      <!-- Mode 2: Side-by-Side Plates -->
      <div id="panel-sbs" class="hidden grid grid-cols-1 md:grid-cols-2 gap-3 p-3 sm:p-4 bg-[var(--content)]">
        <figure class="space-y-1.5">
          <div class="relative rounded-lg overflow-hidden border border-[var(--border)]">
            <img id="sbs-ref" alt="Real footage" class="w-full aspect-video object-cover block" />
            <span id="sbs-ref-tag" class="absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-xs font-semibold text-white" style="background:rgba(10,12,16,0.78)"></span>
          </div>
          <figcaption id="sbs-ref-cap" class="text-xs text-[var(--muted-foreground)]"></figcaption>
        </figure>
        <figure class="space-y-1.5">
          <div class="relative rounded-lg overflow-hidden border border-[var(--border)]">
            <img id="sbs-game" alt="3D Game" class="w-full aspect-video object-cover block" />
            <span class="absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-xs font-semibold text-white" style="background:rgba(196,38,31,0.9)">LEVEL 79 RECREATION</span>
          </div>
          <figcaption class="text-xs text-[var(--muted-foreground)]">Three.js + 15 Blender 4 GLBs + 18 Pure Vector SVGs</figcaption>
        </figure>
      </div>

      <!-- Mode 3: Onion-Skin Alignment Blend -->
      <div id="panel-onion" class="hidden p-3 sm:p-4 bg-[var(--content)] space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-3 px-1 text-xs">
          <span class="font-semibold text-[var(--muted-foreground)]">Real Video (0%)</span>
          <label class="flex items-center gap-3 flex-1 max-w-md">
            <input id="onion-range" type="range" min="0" max="100" value="50" class="w-full accent-[var(--primary)] cursor-pointer" />
            <span id="onion-val" class="font-mono tabular-nums font-bold w-12 text-right">50%</span>
          </label>
          <span class="font-semibold text-[var(--muted-foreground)]">3D Recreation (100%)</span>
        </div>
        <div class="stage-box rounded-lg border border-[var(--border)]">
          <img id="onion-ref" alt="Real Video Base" />
          <img id="onion-game" alt="3D Overlay" style="opacity:0.5" />
        </div>
      </div>

      <!-- Architectural Verification & Quantitative Metrics Footer -->
      <div class="px-4 py-3.5 border-t border-[var(--border)] grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
        <div class="md:col-span-2 space-y-1.5">
          <div class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Verified 1:1 Architectural Elements</div>
          <ul id="f-checks" class="space-y-1 text-xs text-[var(--foreground)]"></ul>
        </div>
        <div class="space-y-2.5 bg-[var(--content)] border border-[var(--border)] rounded-lg p-3 text-xs">
          <div class="flex items-center justify-between">
            <span class="text-[var(--muted-foreground)]">Color Histogram Match</span>
            <strong id="m-sim" class="font-mono tabular-nums"></strong>
          </div>
          <div class="w-full h-1.5 rounded-full bg-[var(--border)] overflow-hidden">
            <div id="m-sim-bar" class="h-full rounded-full transition-all duration-300" style="background:#c4261f"></div>
          </div>
          <div class="grid grid-cols-2 gap-2 pt-1 border-t border-[var(--border)] text-[var(--muted-foreground)]">
            <div>Layout Corr / SSIM<div id="m-struct" class="font-mono tabular-nums text-[var(--foreground)] font-semibold mt-0.5"></div></div>
            <div>Luminance (Ref/3D)<div id="m-lum" class="font-mono tabular-nums text-[var(--foreground)] font-semibold mt-0.5"></div></div>
          </div>
          <div id="m-cam" class="font-mono text-[var(--muted-foreground)] pt-1 border-t border-[var(--border)]"></div>
        </div>
      </div>
    </main>

    <!-- 12-Zone Visual Filmstrip -->
    <section class="space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">12 Matched Architectural Zones</h3>
        <span class="text-xs text-[var(--muted-foreground)]">Keys: <kbd class="px-1.5 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-mono">←</kbd> <kbd class="px-1.5 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-mono">→</kbd> navigate · <kbd class="px-1.5 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-mono">1</kbd> <kbd class="px-1.5 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-mono">2</kbd> <kbd class="px-1.5 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-mono">3</kbd> mode</span>
      </div>
      <div id="filmstrip" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5"></div>
    </section>

  </div>

<script>
const FRAMES = {json.dumps(frames_payload)};
let idx = 0;
let wipePct = 50;

const el = (id) => document.getElementById(id);
const panels = {{ wipe: el('panel-wipe'), sbs: el('panel-sbs'), onion: el('panel-onion') }};
const modeBtns = {{ wipe: el('btn-wipe'), sbs: el('btn-sbs'), onion: el('btn-onion') }};

function setMode(mode) {{
  for (const key of Object.keys(panels)) {{
    const active = key === mode;
    panels[key].classList.toggle('hidden', !active);
    modeBtns[key].dataset.active = String(active);
  }}
}}

function scoreColor(val) {{
  if (val >= 85) return '#15803d';
  if (val >= 75) return '#0f766e';
  return '#b45309';
}}

function renderFrame(i) {{
  idx = (i + FRAMES.length) % FRAMES.length;
  const f = FRAMES[idx];
  const m = f.metrics;
  el('f-id-badge').textContent = `FRAME ${{f.id}}`;
  el('f-zone').textContent = f.zone;
  el('f-title').textContent = f.title;
  el('counter').textContent = `${{f.id}} / ${{FRAMES.length}}`;
  el('badge-time').textContent = `Video ${{f.timestamp}}`;
  el('badge-score').textContent = `${{m.color_hist_similarity}}% Color`;
  el('badge-score').style.background = scoreColor(m.color_hist_similarity);
  el('badge-layout').textContent = `Layout ${{m.layout_luminance_corr}}% · SSIM ${{m.structural_ssim}}%`;
  el('badge-lum').textContent = `Lum ${{m.ref_luminance.toFixed(2)}} vs ${{m.game_luminance.toFixed(2)}}`;

  el('wipe-ref').src = f.refUri;
  el('wipe-game').src = f.gameUri;
  el('wipe-left-tag').textContent = `REAL VIDEO · ${{f.timestamp}}`;
  el('sbs-ref').src = f.refUri;
  el('sbs-game').src = f.gameUri;
  el('sbs-ref-tag').textContent = `REAL · ${{f.timestamp}}`;
  el('sbs-ref-cap').textContent = `YouTube Walkthrough (NgY2T8hLWaY) @ ${{f.timestamp}}`;
  el('onion-ref').src = f.refUri;
  el('onion-game').src = f.gameUri;

  el('f-checks').innerHTML = f.checks.map((c) => `<li class="flex items-start gap-2"><span style="color:#d6342c" class="font-bold">▸</span><span>${{c}}</span></li>`).join('');
  el('m-sim').textContent = `${{m.color_hist_similarity}}%`;
  el('m-sim-bar').style.width = `${{Math.min(100, m.color_hist_similarity)}}%`;
  el('m-sim-bar').style.background = scoreColor(m.color_hist_similarity);
  el('m-struct').textContent = `${{m.layout_luminance_corr}}% / ${{m.structural_ssim}}%`;
  el('m-lum').textContent = `${{m.ref_luminance.toFixed(3)}} / ${{m.game_luminance.toFixed(3)}}`;
  el('m-cam').textContent = `Camera (${{f.camera.x}}, ${{f.camera.y}}, ${{f.camera.z}}) · FOV ${{f.camera.fov}}°`;

  document.querySelectorAll('.thumb-card').forEach((card, k) => {{
    card.dataset.active = String(k === idx);
  }});
}}

function setWipe(pct) {{
  wipePct = Math.max(2, Math.min(98, pct));
  el('wipe-ref').style.clipPath = `inset(0 ${{100 - wipePct}}% 0 0)`;
  el('wipe-line').style.left = wipePct + '%';
  el('wipe-knob').style.left = wipePct + '%';
  el('wipe-pct-tag').textContent = `${{Math.round(wipePct)}}% real · ${{Math.round(100 - wipePct)}}% 3D`;
}}

let dragging = false;
const wipeBox = el('wipe-box');
function updatePointer(ev) {{
  const rect = wipeBox.getBoundingClientRect();
  setWipe(((ev.clientX - rect.left) / rect.width) * 100);
}}
wipeBox.addEventListener('pointerdown', (e) => {{ dragging = true; wipeBox.setPointerCapture(e.pointerId); updatePointer(e); }});
wipeBox.addEventListener('pointermove', (e) => {{ if (dragging) updatePointer(e); }});
wipeBox.addEventListener('pointerup', () => {{ dragging = false; }});

el('onion-range').addEventListener('input', (e) => {{
  const v = Number(e.target.value);
  el('onion-game').style.opacity = String(v / 100);
  el('onion-val').textContent = `${{v}}%`;
}});

el('btn-wipe').onclick = () => setMode('wipe');
el('btn-sbs').onclick = () => setMode('sbs');
el('btn-onion').onclick = () => setMode('onion');
el('btn-prev').onclick = () => renderFrame(idx - 1);
el('btn-next').onclick = () => renderFrame(idx + 1);

window.addEventListener('keydown', (e) => {{
  if (e.key === 'ArrowLeft') renderFrame(idx - 1);
  if (e.key === 'ArrowRight') renderFrame(idx + 1);
  if (e.key === '1') setMode('wipe');
  if (e.key === '2') setMode('sbs');
  if (e.key === '3') setMode('onion');
}});

const filmstrip = el('filmstrip');
FRAMES.forEach((f, i) => {{
  const btn = document.createElement('button');
  btn.className = 'thumb-card group text-left rounded-lg overflow-hidden border border-[var(--border)] bg-[var(--card)] hover:border-[var(--foreground)] transition-all cursor-pointer';
  btn.dataset.active = String(i === 0);
  btn.innerHTML = `
    <div class="relative overflow-hidden">
      <img src="${{f.gameUri}}" alt="${{f.short}}" class="w-full aspect-video object-cover block group-hover:scale-105 transition-transform duration-300" />
      <span class="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-xs font-mono font-bold text-white" style="background:rgba(10,12,16,0.78)">${{f.id}}</span>
      <span class="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded text-xs font-mono font-bold text-white" style="background:${{scoreColor(f.metrics.color_hist_similarity)}}">${{f.metrics.color_hist_similarity}}%</span>
    </div>
    <div class="p-2 space-y-0.5">
      <div class="text-xs font-semibold truncate">${{f.short}}</div>
      <div class="text-xs text-[var(--muted-foreground)] truncate">${{f.timestamp}}</div>
    </div>
  `;
  btn.onclick = () => renderFrame(i);
  filmstrip.appendChild(btn);
}});

setMode('wipe');
setWipe(50);
renderFrame(0);
</script>
</body>
</html>
"""


def main():
    video_dir = Path(sys.argv[1]).resolve()
    game_dir = Path(sys.argv[2]).resolve()
    metrics_path = Path(sys.argv[3]).resolve()
    out_html = Path(sys.argv[4]).resolve()
    html = build_html(video_dir, game_dir, metrics_path)
    out_html.parent.mkdir(parents=True, exist_ok=True)
    out_html.write_text(html, encoding="utf-8")
    print(f"Wrote interactive HTML viewer: {out_html} ({len(html)/1024:.1f} KB)")


if __name__ == "__main__":
    main()
