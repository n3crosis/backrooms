import { buildMongKokChunk, createMongKokLightingContext } from './chunk.js';
import { Y_L2, groundHeightAt } from './layout.js';
import { applyStationEnvMap, getMongKokMaterials, getMongKokResources, loadMongKokAssets } from './resources.js';
import { createStationEnvMap, mongKokUniforms } from './shading.js';

/**
 * Level 79: Mong Kok Station (旺角站). A 3-level vertically stacked Hong Kong
 * MTR cross-platform interchange from 1979: L1 Concourse (9.2 m) with crimson
 * enamel walls, fare gates, and exit subways; L2 Platforms 1 & 3 (4.6 m); and
 * L3 Platforms 2 & 4 (0.0 m) connected by walkable escalators and stairwells.
 * Glossy crimson-red and medium-grey glass mosaic tiles, warm amber terrazzo,
 * 3D aluminum louver ceilings, full-height Platform Screen Doors hiding dark
 * track tunnels, and trains that never arrive.
 * See src/levels/README.md for the level contract.
 */

let envTarget = null;
let envRenderer = null;
let envAppliedResources = null;

function updateMongKok({ sanity, elapsed }) {
    mongKokUniforms.mkTime.value = elapsed;
    mongKokUniforms.mkUnease.value = sanity >= 50 ? 0 : 1 - sanity / 50;
}

function updateFloorPropVisibility(scene, camera) {
    if (!scene || !camera) return;
    const camY = camera.position.y;
    const visibility = {
        L1: camY >= Y_L2 + 1,
        L3: camY <= Y_L2 + 2.8,
        L2_OUTER: camY >= 1 && camY <= 10.2,
    };
    for (const rootChild of scene.children) {
        if (!rootChild.isGroup || rootChild.children.length === 0) continue;
        for (const item of rootChild.children) {
            const cf = item.userData?.cullFloor;
            if (cf && cf in visibility) item.visible = visibility[cf];
        }
    }
}

let envAppliedMode = null;

function renderMongKokPasses(renderer, scene, camera, qualitySettings) {
    updateFloorPropVisibility(scene, camera);
    const res = getMongKokResources();
    if (!res) return;
    if (qualitySettings?.bloom === false) {
        mongKokUniforms.mkReflections.value = 0;
        if (envAppliedResources !== res || envAppliedMode !== 'low') {
            applyStationEnvMap(null);
            envAppliedResources = res;
            envAppliedMode = 'low';
        }
        return;
    }
    mongKokUniforms.mkReflections.value = 1;
    if (envRenderer !== renderer || !envTarget) {
        envTarget?.dispose();
        envTarget = createStationEnvMap(renderer);
        envRenderer = renderer;
        envAppliedResources = null;
        envAppliedMode = null;
    }
    if (envAppliedResources !== res || envAppliedMode !== 'high') {
        applyStationEnvMap(envTarget.texture);
        envAppliedResources = res;
        envAppliedMode = 'high';
    }
}

export default {
    id: 'mongkok',
    // Wake facing north down the endless cross-platform spine between Platforms 2 & 4.
    spawnYaw: 0,
    // True 1:1 HK MTR human scale: natural 1.54 m adult eye level, grounded commuter pace, and realistic 68° architectural FOV.
    player: {
        eyeHeight: 1.54,
        walkSpeed: 2.0,
        sprintSpeed: 3.8,
        fov: 68,
        sprintFov: 73,
    },
    environment: {
        ambientColor: 0xffebd4,
        ambientIntensity: 0.145,
        background: 0x0c0a0b,
        exposure: 0.74,
        fixtureLight: { color: 0xfff0dc },
        fogColor: 0x0e0c0c,
        fogDensity: 0.0046,
        torchColor: 0xfff4df,
        torchIntensity: 18,
    },
    ground: {
        heightAt: groundHeightAt,
        waterLevel: -10,
        damp: 20,
    },
    audio: {
        ambientBell: true,
        ambientDoor: true,
        ambientSteps: true,
        humGain: 0.35,
        humRate: 0.96,
        lowSanityVoice: 'whispers',
        music: { url: '/sounds/mongkok/station-ambience.mp3', gain: 0.32 },
        reverb: { seconds: 2.1, gain: 0.26 },
        stepLowpass: 0,
        stride: { walk: 1.05, sprint: 1.45 },
    },
    copy: {
        archiveLabel: 'ARCHIVE 079 / LEVEL 79',
        readyEyebrow: 'RECORDING 079 / MONG KOK STATION (旺角)',
        readyCopy: 'Click Begin exploration to enter Mong Kok Station. Use WASD to move and your mouse to look. Follow the ringing to three Emergency Help Points and press E to reach the station control room.',
        arrival: 'The last train departed hours ago, yet the fluorescent coves still hum. Find three ringing Emergency Help Points across the platforms and concourses.',
        objective: 'Connect three Emergency Help Points',
        finalObjective: 'One Help Point left. The control room is listening.',
        transmissions: [
            '“Station Control. Platform 2 and Platform 4 are closed for the night. Keep walking to the next Help Point.”',
            '“Do not wait at the Platform Screen Doors. No train is scheduled for Mong Kok.”',
            '“Line traced. Head for the concourse escalators — we are opening Exit E.”',
        ],
        escapedTitle: 'Exit E unlocked.',
        escapedCopy: 'The shutter lifts onto Nathan Road. Neon rain and warm street air rush down the mosaic stairs.',
        lostTitle: 'Missed the last train.',
        lostCopy: 'The station chime echoes through empty red-tiled halls. Follow the ringing Help Points to keep your bearings.',
    },
    loadAssets: loadMongKokAssets,
    getDarkenableMaterials: getMongKokMaterials,
    buildChunk: buildMongKokChunk,
    createLightingContext: createMongKokLightingContext,
    update: updateMongKok,
    beforeRender: renderMongKokPasses,
};

