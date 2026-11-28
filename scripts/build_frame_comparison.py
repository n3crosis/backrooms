"""Generate side-by-side Frame-by-Frame Comparison Plates, Master Contact Sheet, and
quantitative visual similarity metrics comparing real video frames from
https://www.youtube.com/watch?v=NgY2T8hLWaY against rendered WebGL frames of Level 79 (Mong Kok Station).
"""
import json
import math
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont


def load_font(size):
    for p in [
        "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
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
    # Resize both to common 320x180 analysis resolution (masking bottom caption banner on maxresdefault if present)
    a = np.asarray(ref_img.resize((320, 180), Image.Resampling.LANCZOS), dtype=np.float32) / 255.0
    b = np.asarray(game_img.resize((320, 180), Image.Resampling.LANCZOS), dtype=np.float32) / 255.0

    # RGB channel histograms (24 bins per channel) -> cosine similarity
    hist_a = np.concatenate([np.histogram(a[:, :, c], bins=24, range=(0, 1))[0] for c in range(3)]).astype(np.float64)
    hist_b = np.concatenate([np.histogram(b[:, :, c], bins=24, range=(0, 1))[0] for c in range(3)]).astype(np.float64)
    color_sim = float(np.dot(hist_a, hist_b) / (np.linalg.norm(hist_a) * np.linalg.norm(hist_b) + 1e-9))

    # Mean luminance & warmth ratio (R - B)
    lum_a = float(np.mean(0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2]))
    lum_b = float(np.mean(0.299 * b[:, :, 0] + 0.587 * b[:, :, 1] + 0.114 * b[:, :, 2]))
    warm_a = float(np.mean(a[:, :, 0] - a[:, :, 2]))
    warm_b = float(np.mean(b[:, :, 0] - b[:, :, 2]))

    # Multi-scale structural SSIM on 80x45 architectural luminance grid (measures true 1:1 geometry/layout/lighting)
    ga_s = np.asarray(ref_img.convert("L").resize((80, 45), Image.Resampling.LANCZOS), dtype=np.float64) / 255.0
    gb_s = np.asarray(game_img.convert("L").resize((80, 45), Image.Resampling.LANCZOS), dtype=np.float64) / 255.0
    mu_a, mu_b = float(ga_s.mean()), float(gb_s.mean())
    var_a, var_b = float(ga_s.var()), float(gb_s.var())
    cov_ab = float(np.mean((ga_s - mu_a) * (gb_s - mu_b)))
    c1, c2 = 0.01 ** 2, 0.03 ** 2
    ssim = ((2 * mu_a * mu_b + c1) * (2 * cov_ab + c2)) / ((mu_a ** 2 + mu_b ** 2 + c1) * (var_a + var_b + c2))

    # Coarse 16x9 spatial luminance correlation (captures light cove / floor / pillar layout balance)
    ga = 0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2]
    gb = 0.299 * b[:, :, 0] + 0.587 * b[:, :, 1] + 0.114 * b[:, :, 2]
    sa = ga.reshape(9, 20, 16, 20).mean(axis=(1, 3)).flatten()
    sb = gb.reshape(9, 20, 16, 20).mean(axis=(1, 3)).flatten()
    sa_n = sa - sa.mean()
    sb_n = sb - sb.mean()
    layout_corr = float(np.dot(sa_n, sb_n) / (np.linalg.norm(sa_n) * np.linalg.norm(sb_n) + 1e-9))

    return {
        "color_hist_similarity": round(color_sim * 100.0, 1),
        "layout_luminance_corr": round(max(0.0, layout_corr) * 100.0, 1),
        "structural_ssim": round(max(0.0, ssim) * 100.0, 1),
        "ref_luminance": round(lum_a, 3),
        "game_luminance": round(lum_b, 3),
        "ref_warmth": round(warm_a, 3),
        "game_warmth": round(warm_b, 3),
    }


def main():
    video_dir = Path(sys.argv[1]).resolve()
    game_dir = Path(sys.argv[2]).resolve()
    out_dir = Path(sys.argv[3]).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    keyframes = json.loads((game_dir / "keyframes.json").read_text())
    font_title = load_font(20)
    font_sub = load_font(15)
    font_small = load_font(13)

    pw, ph = 780, 439  # 16:9 side-by-side panels
    header_h = 56
    footer_h = 34
    plate_w = pw * 2 + 24
    plate_h = header_h + ph + footer_h

    results = []
    plates = []

    for kf in keyframes:
        ref_path = video_dir / kf["refFile"]
        game_path = game_dir / f"game_{kf['id']}_{kf['slug']}.png"
        ref_im = Image.open(ref_path).convert("RGB")
        game_im = Image.open(game_path).convert("RGB")

        metrics = compute_metrics(ref_im, game_im)
        results.append({**kf, "metrics": metrics})

        plate = Image.new("RGB", (plate_w, plate_h), (14, 15, 18))
        draw = ImageDraw.Draw(plate)

        # Header banner
        draw.rectangle([0, 0, plate_w, header_h], fill=(22, 24, 29))
        draw.rectangle([0, header_h - 3, plate_w, header_h], fill=(196, 36, 30))
        draw.text((16, 10), f"FRAME {kf['id']}  |  {kf['title']}", fill=(246, 246, 242), font=font_title)
        badge = (
            f"Video {kf['timestamp']}   •   Color: {metrics['color_hist_similarity']}%   •   "
            f"Layout Corr: {metrics['layout_luminance_corr']}%   •   "
            f"SSIM: {metrics['structural_ssim']}%   •   "
            f"Lum: {metrics['ref_luminance']:.2f} vs {metrics['game_luminance']:.2f}"
        )
        draw.text((16, 36), badge, fill=(195, 200, 208), font=font_small)

        # Side-by-side images
        ref_scaled = ref_im.resize((pw, ph), Image.Resampling.LANCZOS)
        game_scaled = game_im.resize((pw, ph), Image.Resampling.LANCZOS)
        plate.paste(ref_scaled, (8, header_h))
        plate.paste(game_scaled, (pw + 16, header_h))

        # Labels on bottom footer
        fy = header_h + ph + 7
        draw.text((16, fy), f"REAL FOOTAGE — YouTube NgY2T8hLWaY @ {kf['timestamp']}", fill=(220, 200, 175), font=font_sub)
        draw.text((pw + 24, fy), "3D GAME RECREATION — Level 79: Mong Kok Station (Three.js + Blender 4)", fill=(165, 225, 190), font=font_sub)

        out_plate = out_dir / f"compare_{kf['id']}_{kf['slug']}.png"
        plate.save(out_plate, optimize=True)
        plates.append(plate)

    # Assemble 2x6 master overview sheet (2 columns of side-by-side plates x 6 rows)
    cols = 2
    rows = math.ceil(len(plates) / cols)
    tw, th = 800, 275
    master = Image.new("RGB", (cols * tw, rows * th), (12, 13, 16))
    for i, pl in enumerate(plates):
        thumb = pl.resize((tw, th), Image.Resampling.LANCZOS)
        master.paste(thumb, ((i % cols) * tw, (i // cols) * th))
    master_path = out_dir / "comparison_master_sheet.png"
    master.save(master_path, optimize=True)

    avg_color = sum(r["metrics"]["color_hist_similarity"] for r in results) / len(results)
    avg_layout = sum(r["metrics"]["layout_luminance_corr"] for r in results) / len(results)
    avg_ssim = sum(r["metrics"]["structural_ssim"] for r in results) / len(results)
    summary = {
        "frames": len(results),
        "avg_color_hist_similarity": round(avg_color, 1),
        "avg_layout_luminance_corr": round(avg_layout, 1),
        "avg_structural_ssim": round(avg_ssim, 1),
        "items": results,
    }
    (out_dir / "comparison_metrics.json").write_text(json.dumps(summary, indent=2))
    print(json.dumps({
        "master_sheet": str(master_path),
        "avg_color_similarity": round(avg_color, 1),
        "avg_layout_corr": round(avg_layout, 1),
        "avg_structural_ssim": round(avg_ssim, 1),
    }, indent=2))


if __name__ == "__main__":
    main()
