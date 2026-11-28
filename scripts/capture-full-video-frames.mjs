// Captures all 148 in-station WebGL frames (u_007..u_154) mapped from the full 13:18
// Mong Kok MTR Station walkthrough video (`ref.mp4`) onto Level 79's 3-level blueprint.
// Renders at 640x360 (1.5x sharper than the 426x240 reference video) with spatial cz batching.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FULL_VIDEO_ROUTE, IN_STATION_FRAMES } from './full-video-route.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const outDirectory = process.argv[2] || path.join(root, 'scratch/full_video_sim');
const PORT = Number(process.env.CAPTURE_PORT || 5191);
const START_FRAME = Number(process.env.START_FRAME || 7);
const END_FRAME = Number(process.env.END_FRAME || 154);
const RESUME = process.env.RESUME === '1';

function findTool(name) {
    const directories = [path.dirname(process.execPath), '/usr/bin', '/usr/local/bin'];
    const found = directories.map((directory) => path.join(directory, name)).find((candidate) => existsSync(candidate));
    if (!found) throw new Error(`${name} not found`);
    return found;
}

const captureExports = `
globalThis.__mongkokFullCapture = {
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
        camera.fov = fov || 66;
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
    await writeFile(path.join(outDirectory, 'full_route.json'), JSON.stringify(FULL_VIDEO_ROUTE, undefined, 2));

    let targets = IN_STATION_FRAMES.filter((f) => f.index >= START_FRAME && f.index <= END_FRAME);
    if (RESUME) {
        targets = targets.filter((f) => !existsSync(path.join(outDirectory, `sim_${f.id}.png`)));
    }
    if (targets.length === 0) {
        console.warn('All requested frames already captured.');
        return;
    }

    // Group spatially by (cz, cx) so SwiftShader reuses loaded 3D station chunks across consecutive frames
    const ordered = targets.toSorted((a, b) => (a.cz - b.cz) || (a.cx - b.cx) || (a.index - b.index));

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
            const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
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
            await page.waitForTimeout(300);

            let count = 0;
            for (const frame of ordered) {
                const result = await page.evaluate((pose) => globalThis.__mongkokFullCapture.poseAndCapture(pose), frame);
                const buffer = Buffer.from(result.dataUrl.split(',')[1], 'base64');
                await writeFile(path.join(outDirectory, `sim_${frame.id}.png`), buffer);
                count += 1;
                if (count % 10 === 0 || count === ordered.length) {
                    console.warn(`Captured ${count}/${ordered.length} (last: sim_${frame.id} ${frame.timestamp} ${frame.level} cz=${frame.cz})`);
                }
            }
            if (errors.length > 0) {
                console.error('Console/page errors during full-video capture:', errors);
            }
        } finally {
            await browser.close();
        }
    } finally {
        server.kill('SIGKILL');
        server.unref();
    }
}

await main();
