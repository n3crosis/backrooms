// Captures 12 matched 1280x720 WebGL frames of Level 79 (Mong Kok Station) corresponding
// frame-by-frame to key architectural views in https://www.youtube.com/watch?v=NgY2T8hLWaY
// across the real 3-level stacked station: L3 (0.0 m), L2 (4.6 m), and L1 Concourse (9.2 m).
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const outDirectory = process.argv[2] || path.join(root, 'scratch/game_frames');
const PORT = 5179;
const Y_L1 = 9.2;

function findTool(name) {
    const directories = [path.dirname(process.execPath), '/usr/bin', '/usr/local/bin'];
    const found = directories.map((directory) => path.join(directory, name)).find((candidate) => existsSync(candidate));
    if (!found) throw new Error(`${name} not found`);
    return found;
}

// 12 camera poses carefully mapped to the real 3-level Mong Kok Station (cx = 0, cz ∈ [-4..+4]).
// Three.js camera convention: yaw = 0 faces -Z; yaw = +PI/2 faces -X; yaw = -PI/2 faces +X; yaw = PI faces +Z.
export const KEYFRAMES = [
    {
        id: '01',
        slug: 'hero_platform_4_pillar_psd',
        timestamp: '11:30 (Thumbnail)',
        refFile: 'maxresdefault.jpg',
        title: 'L3 Platform 4 Hero Angle — Red Mosaic Pillar, Rail, Terrazzo, PSDs & Clock',
        x: 4.18, y: 1.62, z: 3.65, yaw: -0.24, pitch: -0.02, fov: 66,
    },
    {
        id: '02',
        slug: 'concourse_ticket_machines',
        timestamp: '01:45 (f021)',
        refFile: 'frames/frame_021_t105s.png',
        title: 'L1 NE Unpaid Ticket Hall — Freestanding Ticket+AVM Island, Vermilion Enamel Wall & Transverse Ceiling',
        x: 7.45, y: Y_L1 + 1.54, z: -72 - 11.3, yaw: Math.PI + 0.62, pitch: 0.02, fov: 62,
    },
    {
        id: '03',
        slug: 'concourse_fare_gates',
        timestamp: '02:00 (f024)',
        refFile: 'frames/frame_024_t120s.png',
        title: 'L1 NE Entry Bank #1 — C3025 Prism Fare Gates, Perforated East Fence, Flush BOC ATM & Transverse Lights',
        x: 4.55, y: Y_L1 + 1.5, z: -72 - 5.15, yaw: Math.PI + 0.36, pitch: -0.04, fov: 68,
    },
    {
        id: '04',
        slug: 'escalator_starburst_artwork',
        timestamp: '03:10 (f038)',
        refFile: 'frames/frame_038_t190s.png',
        title: 'L1 -> L2/L3 Central Twin Escalator Well (cz=0) — Like Water Starburst, West L2 & East Express L3 Lanes',
        x: -0.82, y: Y_L1 + 1.56, z: -7.8, yaw: Math.PI - 0.08, pitch: -0.2, fov: 68,
    },
    {
        id: '05',
        slug: 'grey_core_mongkok_sign',
        timestamp: '04:05 (f049)',
        refFile: 'frames/frame_049_t245s.png',
        title: 'L3 Grey-Mosaic Core Wall — 旺角 Mong Kok SVG Calligraphy & Platform 2 Aisle',
        x: -4.25, y: 1.88, z: -24 - 1.7, yaw: -0.96, pitch: 0.04, fov: 56,
    },
    {
        id: '06',
        slug: 'cross_platform_red_pillars_benches',
        timestamp: '05:40 (f068)',
        refFile: 'frames/frame_068_t340s.png',
        title: 'L3 Cross-Platform Interchange — Bullnose Red Pillars, White Benches & Chrome Picket Rail',
        x: -4.2, y: 1.58, z: 4.5, yaw: -0.36, pitch: -0.02, fov: 68,
    },
    {
        id: '07',
        slug: 'grey_mosaic_stairwell_yellow_nosings',
        timestamp: '07:35 (f091)',
        refFile: 'frames/frame_091_t455s.png',
        title: 'L1 -> L2 North Stacked Enclosed Grey-Mosaic Stairwell (cz=-4) — Mid-Landing, Yellow Tactile Pads & Divider',
        x: 1.05, y: Y_L1 + 1.15, z: -96 + 6.9, yaw: 0, pitch: -0.32, fov: 60,
    },
    {
        id: '08',
        slug: 'lift_lobby_core_red_pillars',
        timestamp: '08:10 (f098)',
        refFile: 'frames/frame_098_t490s.png',
        title: 'L3 -> L2 Car 1 North Side-by-Side Open Granite Staircase & 2016 Escalator (cz=-4) — Grey Pier & Exit Sign',
        x: 0, y: 1.62, z: -101.8, yaw: Math.PI, pitch: 0.02, fov: 66,
    },
    {
        id: '09',
        slug: 'wide_hall_air_cooler_bench',
        timestamp: '09:00 (f108)',
        refFile: 'frames/frame_108_t540s.png',
        title: 'L3 Wide Platform Hall — Bullnose Crimson Pillar, White Bench, Charcoal Band & Air Cooler',
        x: 1.35, y: 1.58, z: -3.6, yaw: -0.24, pitch: -0.02, fov: 66,
    },
    {
        id: '10',
        slug: 'red_wall_mongkok_sign_closeup',
        timestamp: '09:25 (f113)',
        refFile: 'frames/frame_113_t565s.png',
        title: 'L3 Crimson Bullnose Column 旺角 Mong Kok Close-Up & Wide Platform Hall',
        x: 5.05, y: 1.72, z: 1.65, yaw: 0.72, pitch: 0.02, fov: 56,
    },
    {
        id: '11',
        slug: 'vanishing_point_platform_2',
        timestamp: '09:50 (f118)',
        refFile: 'frames/frame_118_t590s.png',
        title: 'L3 Platform 2 Vanishing Point — Bullnose Red Pillars, Charcoal Band, Silver Tactile & PSDs',
        x: -5.05, y: 1.6, z: 6.8, yaw: 0.04, pitch: -0.01, fov: 70,
    },
    {
        id: '12',
        slug: 'narrow_aisle_pid_tactile_ads',
        timestamp: '10:50 (f130)',
        refFile: 'frames/frame_130_t650s.png',
        title: 'L3 Platform 4 Side Aisle — Red Pillars Left, Silver Tactile, Yellow Sill & Crystal PSDs Right',
        x: 5.15, y: 1.6, z: 7.2, yaw: 0.03, pitch: -0.01, fov: 68,
    },
];

const captureExports = `
globalThis.__mongkokCapture = {
    poseAndCapture: ({ x, y, z, yaw, pitch, fov }) => {
        isStarted = false;
        if (wakeupPass) wakeupPass.enabled = false;
        if (fadePass) fadePass.enabled = false;
        if (flashlight) flashlight.intensity = 0;
        session.flashlight = false;
        hideHUD();
        showFieldHUD(false);
        if (crosshairElement) crosshairElement.style.display = 'none';
        if (bloomPass) bloomPass.enabled = true;
        if (postPass) postPass.enabled = true;
        qualitySettings = { ...qualitySettings, bloom: true, postEffects: true, renderDist: 2, preloadDist: 2, renderScale: 1 };
        applyRendererSize();
        groundOffset = Math.max(0, y - 1.7);
        camera.fov = fov || 70;
        camera.updateProjectionMatrix();
        camera.position.set(x, y, z);
        camera.rotation.order = 'YXZ';
        camera.rotation.set(pitch, yaw, 0);
        refreshChunks(true);
        activeLevel?.update?.({ sanity: 100, elapsed: 12, camera, waterDepth: 0, speed: 0 });
        activeLevel?.beforeRender?.(renderer, scene, camera, qualitySettings);
        composer.render();
        return {
            chunks: chunks.size,
            lights: lightPanels.length,
            dataUrl: renderer.domElement.toDataURL('image/png'),
        };
    }
};`;

async function waitForServer(url, timeoutMs = 20_000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
        try {
            const response = await fetch(url);
            if (response.ok) return;
        } catch {
            // retry
        }
        await new Promise((resolve) => setTimeout(resolve, 300));
    }
    throw new Error(`Timed out waiting for ${url}`);
}

async function main() {
    await mkdir(outDirectory, { recursive: true });
    const server = spawn(findTool('npx'), ['vite', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
        cwd: root,
        stdio: 'ignore',
    });

    try {
        await waitForServer(`http://127.0.0.1:${PORT}/`);
        const browser = await chromium.launch({
            args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--disable-dev-shm-usage'],
        });
        try {
            const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
            const errors = [];
            page.on('pageerror', (error) => errors.push(error.message));
            page.on('console', (message) => {
                if (message.type() === 'error') errors.push(message.text());
            });

            await page.route('**/src/runtime.js*', async (route) => {
                const response = await route.fetch();
                const source = await response.text();
                await route.fulfill({ response, body: `${source}\n${captureExports}` });
            });

            await page.goto(`http://127.0.0.1:${PORT}/?quality=low`);
            await page.locator('[data-level-id="mongkok"]').click();
            await page.locator('#launch-level').click();
            await page.locator('#resume-game').waitFor({ state: 'visible', timeout: 90_000 });
            await page.locator('#resume-game').click();
            await page.locator('#session-overlay').waitFor({ state: 'hidden', timeout: 15_000 });

            await page.waitForTimeout(400);

            // Capture spatially grouped by cz neighborhood (cz = 0 -> cz = -1 -> cz = +1 -> cz = +2 -> cz = -4)
            // so chunk streaming stays minimal across L3, L2, and L1.
            const fullOrder = ['01', '06', '09', '10', '11', '12', '05', '03', '04', '08', '02', '07'];
            const onlySet = process.env.ONLY_FRAMES ? new Set(process.env.ONLY_FRAMES.split(',').map((s) => s.trim())) : undefined;
            const order = onlySet ? fullOrder.filter((id) => onlySet.has(id)) : fullOrder;
            for (const id of order) {
                const kf = KEYFRAMES.find((item) => item.id === id);
                const result = await page.evaluate((pose) => globalThis.__mongkokCapture.poseAndCapture(pose), kf);
                const buffer = Buffer.from(result.dataUrl.split(',')[1], 'base64');
                const file = path.join(outDirectory, `game_${kf.id}_${kf.slug}.png`);
                await writeFile(file, buffer);
                console.warn(`Captured frame ${kf.id} (${kf.slug}): chunks=${result.chunks}, lights=${result.lights}`);
            }

            await writeFile(path.join(outDirectory, 'keyframes.json'), JSON.stringify(KEYFRAMES, undefined, 2));
            if (errors.length > 0) {
                console.error('Console/page errors during capture:', errors);
            }
        } finally {
            await browser.close();
        }
    } finally {
        server.kill('SIGKILL');
        server.unref();
    }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    await main();
}
