// Generates all Level 79 (Mong Kok Station) PBR materials + SVG-rasterized MTR signage (.webp)
// and atmospheric audio (.mp3). Run with `node scripts/generate-mongkok-assets.mjs`.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { dirname, join } = path;
const root = fileURLToPath(new URL('..', import.meta.url));
const graphicsDirectory = join(root, 'public/graphics/mongkok');
const svgDirectory = join(root, 'scripts/svg');
const soundsDirectory = join(root, 'public/sounds/mongkok');

// Standalone pure-vector Hong Kong MTR SVGs rasterized cleanly at native high-DPI onto 3D surfaces
const SVG_DECALS = [
    { name: 'sign-mongkok', width: 1024, height: 512 },
    { name: 'wayfinding-atlas', width: 2048, height: 2048 },
    { name: 'wayfinding-south', width: 2048, height: 1024 },
    { name: 'wayfinding-transfer', width: 1024, height: 512 },
    { name: 'psd-header-red', width: 2048, height: 320 },
    { name: 'psd-header-green', width: 2048, height: 320 },
    { name: 'psd-header-p1', width: 2048, height: 320 },
    { name: 'psd-header-p3', width: 2048, height: 320 },
    { name: 'pillar-panels', width: 2048, height: 2048 },
    { name: 'pillar-panels-l2', width: 2048, height: 2048 },
    { name: 'pillar-routes-north', width: 1024, height: 1536 },
    { name: 'pid-screen', width: 2048, height: 1024 },
    { name: 'ticket-kiosk', width: 512, height: 1024 },
    { name: 'ticket-canopy', width: 1024, height: 128 },
    { name: 'station-layout-map', width: 1024, height: 1024 },
    { name: 'phone-plate', width: 1024, height: 1024 },
    { name: 'track-ads', width: 2048, height: 1024 },
    { name: 'concourse-fascia', width: 2048, height: 2048 },
    { name: 'platform-microsigns', width: 2048, height: 1024 },
    { name: 'exit-signs-atlas', width: 2048, height: 1024 },
    { name: 'lift-priority-panel', width: 1536, height: 1200 },
    { name: 'concourse-exit-mural', width: 2048, height: 768 },
    { name: 'concourse-signs-l1', width: 2048, height: 2048 },
    { name: 'concourse-floor-decals', width: 1024, height: 1024 },
    { name: 'platform-signs-extra', width: 2048, height: 2048 },
    { name: 'platform-signs-hd', width: 2048, height: 2048 },
    { name: 'mongkok-street-map', width: 1536, height: 1024 },
];

// Optional `--only=name1,name2` filter to regenerate specific textures without touching unrelated assets
const onlyArgument = process.argv.find((argument) => argument.startsWith('--only='));
const onlySet = onlyArgument ? new Set(onlyArgument.slice('--only='.length).split(',').filter(Boolean)) : undefined;

// Clean up legacy Round 1/2 raster files replaced by pure SVG decals & 3D Blender sculpted relief
const OBSOLETE_FILES = ['concourse-artwork.webp', 'sign-mongkok-red.webp', 'sign-mongkok-grey.webp'];

function findTool(name) {
    const directories = [dirname(process.execPath), '/usr/bin', '/usr/local/bin'];
    const found = directories.map((directory) => join(directory, name)).find((candidate) => existsSync(candidate));
    if (!found) throw new Error(`${name} not found`);
    return found;
}

async function buildTextures() {
    await mkdir(graphicsDirectory, { recursive: true });
    if (!onlySet) {
        for (const stale of OBSOLETE_FILES) {
            await rm(join(graphicsDirectory, stale), { force: true });
        }
    }

    const boardingMatSvg = await readFile(join(svgDirectory, 'boarding-mat.svg'), 'utf8');
    const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
    try {
        const page = await browser.newPage();
        await page.goto(new URL('mongkok-textures.html', import.meta.url).href);
        await page.evaluate(() => globalThis.document.fonts.ready);

        // 1. Procedural continuous PBR surface textures (21mm mosaic, 600mm terrazzo, enamel, coping, soffit, stairs, lift)
        const svgNames = new Set(SVG_DECALS.map((d) => d.name));
        const needsPbr = !onlySet || [...onlySet].some((name) => !svgNames.has(name));
        if (needsPbr) {
            const surfaces = await page.evaluate((svg) => globalThis.renderMongKokPbrSurfaces(svg), boardingMatSvg);
            for (const [name, dataUrl] of Object.entries(surfaces)) {
                if (onlySet && !onlySet.has(name)) continue;
                const buffer = Buffer.from(dataUrl.split(',')[1], 'base64');
                await writeFile(join(graphicsDirectory, `${name}.webp`), buffer);
                console.warn(`pbr ${name}.webp (${(buffer.length / 1024).toFixed(1)} KB)`);
            }
        }

        // 2. Pure vector SVG stickers rasterized natively by Chromium for razor-sharp 1:1 HK MTR signage on 3D geometry
        for (const decal of SVG_DECALS) {
            if (onlySet && !onlySet.has(decal.name)) continue;
            const svgText = await readFile(join(svgDirectory, `${decal.name}.svg`), 'utf8');
            const dataUrl = await page.evaluate(
                ({ text, width, height }) => globalThis.rasterizeSvgToWebp(text, width, height, 0.93),
                { text: svgText, width: decal.width, height: decal.height },
            );
            const buffer = Buffer.from(dataUrl.split(',')[1], 'base64');
            await writeFile(join(graphicsDirectory, `${decal.name}.webp`), buffer);
            console.warn(`svg ${decal.name}.webp (${(buffer.length / 1024).toFixed(1)} KB)`);
        }
    } finally {
        await browser.close();
    }
}

async function buildAudio() {
    await mkdir(soundsDirectory, { recursive: true });
    const ffmpeg = findTool('ffmpeg');
    const chimeExpr = [
        '0.032*sin(2*PI*523.25*t)*exp(-4.5*max(0,mod(t,16)-4.0))*between(mod(t,16),4.0,5.2)',
        '0.028*sin(2*PI*392.00*t)*exp(-4.0*max(0,mod(t,16)-4.55))*between(mod(t,16),4.55,5.8)',
        '0.024*sin(2*PI*329.63*t)*exp(-3.0*max(0,mod(t,16)-5.15))*between(mod(t,16),5.15,6.8)',
    ].join('+');
    const filter = [
        'anoisesrc=d=48:c=pink:r=44100:a=0.14[n1]',
        '[n1]bandpass=f=135:w=110,lowpass=f=420,volume=0.55[vent]',
        'sine=f=50:d=48:r=44100,volume=0.05[h50]',
        'sine=f=100:d=48:r=44100,volume=0.022[h100]',
        `aevalsrc='${chimeExpr}':d=48:s=44100[chime]`,
        '[vent][h50][h100][chime]amix=inputs=4:normalize=0,aecho=0.8:0.75:140|290:0.35|0.22,afade=t=in:d=1.5,afade=t=out:st=46.5:d=1.5[out]',
    ].join(';');

    const outPath = join(soundsDirectory, 'station-ambience.mp3');
    execFileSync(ffmpeg, [
        '-y', '-loglevel', 'error',
        '-filter_complex', filter,
        '-map', '[out]', '-ac', '1', '-ar', '44100', '-b:a', '72k', outPath,
    ], { stdio: 'inherit' });
    console.warn('sound station-ambience.mp3');
}

await buildTextures();
if (!onlySet) {
    await buildAudio();
}
