import * as THREE from 'three';
import { loadGltfScene, loadTexture } from '../../models.js';
import { applyStationSurfaceShading, createPsdGlassMaterial } from './shading.js';

/**
 * Level 79 (Mong Kok Station) materials, 28 PBR/SVG texture sets, and 24 custom Blender 4 GLB models.
 * Textures live in public/graphics/mongkok/ and models in public/models/mongkok/.
 */

export const WAYFINDING_COLS = 2;
export const WAYFINDING_ROWS = 4;

let resources = null;
let loading = null;
let currentEnvMap = null;
let gltfTexLoader = null;
const gltfTexCache = new Map();
const darkenableMaterials = [];
const pbrMaterials = new Set();

function registerPbrMaterial(material) {
    if (!material || !material.isMeshStandardMaterial) return material;
    pbrMaterials.add(material);
    if (currentEnvMap) {
        material.envMap = currentEnvMap;
        material.needsUpdate = true;
    }
    return material;
}

export function applyStationEnvMap(envMap) {
    currentEnvMap = envMap;
    for (const material of pbrMaterials) {
        material.envMap = envMap;
        if (material.isMeshPhysicalMaterial) {
            material.userData.baseClearcoat ??= material.clearcoat;
            material.clearcoat = envMap ? material.userData.baseClearcoat : 0;
        }
        material.needsUpdate = true;
    }
}

function loadPbrTex(file, { srgb = true, repeat = true } = {}) {
    const tex = loadTexture(`/graphics/mongkok/${file}`, { srgb, repeat });
    tex.anisotropy = 8;
    return tex;
}

// Loads a dedicated flipY=false sRGB texture instance for glTF UV mapping without mutating loadTexture's cache.
function loadGltfTex(file) {
    const url = `/graphics/mongkok/${file}`;
    if (!gltfTexCache.has(url)) {
        gltfTexLoader ??= new THREE.TextureLoader();
        const tex = gltfTexLoader.load(url, undefined, undefined, (error) =>
            console.warn(`Failed to load texture ${url}:`, error),
        );
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.flipY = false;
        tex.anisotropy = 8;
        gltfTexCache.set(url, tex);
    }
    return gltfTexCache.get(url);
}

// Procedural 128x128 soft rounded-box radial Contact AO Shadow texture fading smoothly from rgba(8,6,5,0.54) to 0.
function createContactShadowTexture() {
    if (typeof document === 'undefined') {
        const tex = new THREE.DataTexture(new Uint8Array([8, 6, 5, 0]), 1, 1);
        tex.needsUpdate = true;
        return tex;
    }
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(size, size);
    const data = image.data;
    const boxHalf = 0.22;
    const falloff = 0.5 - boxHalf;

    for (let y = 0; y < size; y++) {
        const v = (y + 0.5) / size - 0.5;
        const dy = Math.max(Math.abs(v) - boxHalf, 0);
        for (let x = 0; x < size; x++) {
            const u = (x + 0.5) / size - 0.5;
            const dx = Math.max(Math.abs(u) - boxHalf, 0);
            const dist = Math.min(1, Math.hypot(dx, dy) / falloff);
            const t = 1 - dist;
            const smooth = t * t * (3 - 2 * t);
            const idx = (y * size + x) * 4;
            data[idx] = 8;
            data[idx + 1] = 6;
            data[idx + 2] = 5;
            data[idx + 3] = Math.round(smooth * 0.54 * 255);
        }
    }
    ctx.putImageData(image, 0, 0);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.needsUpdate = true;
    return tex;
}

function createMaterials() {
    pbrMaterials.clear();

    // 1. Vibrant glossy cherry-crimson 1979 Hong Kong MTR 22mm micro glass mosaic tiles (0.85 m x 0.85 m UV tile)
    const redMosaic = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshPhysicalMaterial({
                map: loadPbrTex('red-mosaic-albedo.webp'),
                normalMap: loadPbrTex('red-mosaic-normal.webp', { srgb: false }),
                normalScale: new THREE.Vector2(0.95, 0.95),
                roughnessMap: loadPbrTex('red-mosaic-rough.webp', { srgb: false }),
                roughness: 1,
                metalness: 0.02,
                clearcoat: 1,
                clearcoatRoughness: 0.08,
                envMapIntensity: 0.72,
            }),
            { warmBounce: true, glossyMosaic: true },
        ),
    );

    // 2. High-gloss olive-pewter grey 1979 Hong Kong MTR 22mm micro ceramic mosaic tiles (cores, lift lobbies, stairwells)
    const greyMosaic = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshPhysicalMaterial({
                map: loadPbrTex('grey-mosaic-albedo.webp'),
                normalMap: loadPbrTex('grey-mosaic-normal.webp', { srgb: false }),
                normalScale: new THREE.Vector2(0.95, 0.95),
                roughnessMap: loadPbrTex('grey-mosaic-rough.webp', { srgb: false }),
                roughness: 1,
                metalness: 0.02,
                clearcoat: 0.96,
                clearcoatRoughness: 0.055,
                envMapIntensity: 0.8,
            }),
            { warmBounce: true, glossyMosaic: true },
        ),
    );

    // 2B. Concourse high-gloss vibrant crimson vitreous enamel panels (glossyEnamel shader adds crisp tube streaks)
    const concourseEnamel = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0xffffff,
                map: loadPbrTex('concourse-enamel.webp'),
                normalMap: loadPbrTex('concourse-enamel-normal.webp', { srgb: false }),
                normalScale: new THREE.Vector2(0.35, 0.35),
                roughnessMap: loadPbrTex('concourse-enamel-rough.webp', { srgb: false }),
                roughness: 1,
                metalness: 0.1,
                envMapIntensity: 0.92,
            }),
            { warmBounce: true, glossyEnamel: true },
        ),
    );

    // 2C. Smooth warm sage-grey enamel escalator shaft walls
    const escalatorWall = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0xa2a69e,
                roughness: 0.3,
                metalness: 0.12,
                envMapIntensity: 0.42,
            }),
            { warmBounce: true },
        ),
    );

    // 3. Signature Mong Kok bright polished cream-champagne terrazzo floor catching crisp overhead light reflections
    const terrazzo = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshPhysicalMaterial({
                map: loadPbrTex('terrazzo-albedo.webp'),
                normalMap: loadPbrTex('terrazzo-normal.webp', { srgb: false }),
                normalScale: new THREE.Vector2(0.24, 0.24),
                roughnessMap: loadPbrTex('terrazzo-rough.webp', { srgb: false }),
                roughness: 0.92,
                metalness: 0.04,
                clearcoat: 0.68,
                clearcoatRoughness: 0.16,
                envMapIntensity: 0.72,
            }),
            { glossyFloor: true },
        ),
    );

    // 3B. Authentic Mong Kok dark-charcoal terrazzo architectural floor border bands (platforms)
    const terrazzoBorder = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0x3a3d42,
                map: loadPbrTex('terrazzo-albedo.webp'),
                normalMap: loadPbrTex('terrazzo-normal.webp', { srgb: false }),
                normalScale: new THREE.Vector2(0.18, 0.18),
                roughness: 0.24,
                metalness: 0.06,
                envMapIntensity: 0.62,
                polygonOffset: true,
                polygonOffsetFactor: -1,
            }),
            { glossyFloor: true },
        ),
    );

    // 3C. Warm Mong Kok rose-terracotta inlaid terrazzo border bands framing L1 Concourse aisles (c24–c60)
    const terrazzoRoseBorder = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0xb3725a,
                map: loadPbrTex('terrazzo-albedo.webp'),
                normalMap: loadPbrTex('terrazzo-normal.webp', { srgb: false }),
                normalScale: new THREE.Vector2(0.18, 0.18),
                roughness: 0.24,
                metalness: 0.06,
                envMapIntensity: 0.64,
                polygonOffset: true,
                polygonOffsetFactor: -1,
            }),
            { glossyFloor: true },
        ),
    );

    // 3D. Satin silver-grey architectural service-core panels (NE unpaid corridor c22–c26) & brushed pewter ceiling beams
    const silverEnamel = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0xc2c7cc,
                roughness: 0.26,
                metalness: 0.34,
                envMapIntensity: 0.68,
            }),
            { warmBounce: true },
        ),
    );
    const pewterBeam = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0xa4a9ae,
                roughness: 0.28,
                metalness: 0.42,
                envMapIntensity: 0.68,
            }),
            { soffitLift: true },
        ),
    );
    const blackPrivacyGlass = registerPbrMaterial(
        new THREE.MeshPhysicalMaterial({
            color: 0x16191e,
            roughness: 0.05,
            metalness: 0.12,
            transparent: true,
            opacity: 0.68,
            clearcoat: 1,
            clearcoatRoughness: 0.04,
            envMapIntensity: 1.1,
            depthWrite: false,
            side: THREE.DoubleSide,
        }),
    );
    const perforatedSteel = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0x9aa2ac,
                roughness: 0.34,
                metalness: 0.72,
                envMapIntensity: 0.85,
                side: THREE.DoubleSide,
            }),
        ),
    );

    // 4. Platform edge strip (1.18m: speckled granite coping + SVG boarding mat + dark-charcoal BFA 2008 tactile + deep navy border)
    const platformEdge = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                map: loadPbrTex('platform-edge.webp'),
                normalMap: loadPbrTex('platform-edge-normal.webp', { srgb: false }),
                normalScale: new THREE.Vector2(0.85, 0.85),
                roughnessMap: loadPbrTex('platform-edge-rough.webp', { srgb: false }),
                roughness: 1,
                metalness: 0.12,
                envMapIntensity: 0.44,
            }),
            { glossyFloor: true },
        ),
    );

    // 4B. Light silver-grey stainless-pewter BFA 2008 tactile guide strip (platforms) & dark charcoal BFA 2008 tactile (L1 Concourse)
    const tactileStrip = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                map: loadPbrTex('tactile-strip.webp'),
                normalMap: loadPbrTex('tactile-strip-normal.webp', { srgb: false }),
                normalScale: new THREE.Vector2(0.95, 0.95),
                roughnessMap: loadPbrTex('tactile-strip-rough.webp', { srgb: false }),
                color: 0xffffff,
                roughness: 1,
                metalness: 0.24,
                envMapIntensity: 0.48,
                polygonOffset: true,
                polygonOffsetFactor: -1,
            }),
            { glossyFloor: true },
        ),
    );
    const tactileCharcoal = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                map: loadPbrTex('tactile-charcoal.webp'),
                normalMap: loadPbrTex('tactile-charcoal-normal.webp', { srgb: false }),
                normalScale: new THREE.Vector2(0.95, 0.95),
                roughnessMap: loadPbrTex('tactile-charcoal-rough.webp', { srgb: false }),
                color: 0xffffff,
                roughness: 1,
                metalness: 0.16,
                envMapIntensity: 0.36,
                polygonOffset: true,
                polygonOffsetFactor: -1,
            }),
            { glossyFloor: true },
        ),
    );
    const queueOrange = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0xde6930,
                roughness: 0.44,
                metalness: 0.02,
                envMapIntensity: 0.25,
                polygonOffset: true,
                polygonOffsetFactor: -2,
            }),
        ),
    );

    // 5. Architectural trim, dark acoustic plenum, crisp off-white extruded ceiling baffles & pearl-silver soffits
    const plinth = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0x16181c,
                roughness: 0.34,
                metalness: 0.12,
                envMapIntensity: 0.22,
            }),
        ),
    );
    const ceilingGroove = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0x1a1c20,
                roughness: 0.62,
                metalness: 0.18,
                envMapIntensity: 0.16,
            }),
        ),
    );
    const mtrNavy = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0x16243a,
                roughness: 0.28,
                metalness: 0.24,
                envMapIntensity: 0.42,
            }),
        ),
    );
    const baffle = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0xe2e1dc,
                roughness: 0.34,
                metalness: 0.18,
                envMapIntensity: 0.42,
            }),
            { soffitLift: true },
        ),
    );
    const baffleLit = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0xefeee9,
                roughness: 0.32,
                metalness: 0.16,
                envMapIntensity: 0.46,
                vertexColors: true,
            }),
            { soffitLift: true },
        ),
    );
    const baffleDark = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0x22252a,
                roughness: 0.52,
                metalness: 0.22,
                envMapIntensity: 0.2,
            }),
        ),
    );
    const soffit = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0xdeddd8,
                map: loadPbrTex('soffit-panel.webp'),
                roughness: 0.34,
                metalness: 0.22,
                envMapIntensity: 0.42,
            }),
            { soffitLift: true },
        ),
    );
    const soffitPlain = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0xdcdbd6,
                roughness: 0.34,
                metalness: 0.2,
                envMapIntensity: 0.4,
            }),
            { soffitLift: true },
        ),
    );
    const concourseCeiling = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0xd0cec8,
                map: loadPbrTex('soffit-panel.webp'),
                roughness: 0.32,
                metalness: 0.28,
                envMapIntensity: 0.48,
            }),
            { soffitLift: true },
        ),
    );
    const plenum = new THREE.MeshBasicMaterial({ color: 0x161413 });
    const steel = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0xd0d6de,
                roughness: 0.14,
                metalness: 0.94,
                envMapIntensity: 1.15,
            }),
        ),
    );
    const concourseGlass = registerPbrMaterial(
        new THREE.MeshPhysicalMaterial({
            color: 0xd8ecef,
            roughness: 0.05,
            metalness: 0.04,
            transparent: true,
            opacity: 0.24,
            clearcoat: 1,
            clearcoatRoughness: 0.04,
            envMapIntensity: 0.95,
            depthWrite: false,
            side: THREE.DoubleSide,
        }),
    );
    const liftDoors = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                map: loadPbrTex('lift-doors.webp', { repeat: false }),
                roughness: 0.24,
                metalness: 0.82,
                envMapIntensity: 0.78,
            }),
        ),
    );
    // Brightened speckled architectural Hong Kong granite stair treads & risers + brushed silver-grey nosing lip
    const stairTread = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0xf8f7f2,
                map: loadPbrTex('stair-tread.webp'),
                roughness: 0.5,
                metalness: 0.04,
                envMapIntensity: 0.3,
            }),
        ),
    );
    const stairGranite = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0xd8d6ce,
                roughness: 0.5,
                metalness: 0.04,
                envMapIntensity: 0.28,
            }),
        ),
    );
    const stairNosingDark = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0x8a8e94,
                roughness: 0.36,
                metalness: 0.42,
                envMapIntensity: 0.46,
            }),
        ),
    );
    const whiteEnamel = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0xf0efeb,
                roughness: 0.24,
                metalness: 0.04,
                envMapIntensity: 0.48,
            }),
        ),
    );
    const stairYellow = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0xe4bc22,
                roughness: 0.42,
                metalness: 0.04,
                envMapIntensity: 0.3,
            }),
        ),
    );
    // Matte warm-charcoal concrete stairwell tunnel soffit with soft indirect fluorescent bounce (u_091 / u_092)
    const stairCeiling = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0x5c6062,
                roughness: 0.52,
                metalness: 0.08,
                envMapIntensity: 0.32,
                emissive: 0x1e2120,
                emissiveIntensity: 0.36,
            }),
        ),
    );
    const escalatorStep = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0x9aa0a8,
                roughness: 0.28,
                metalness: 0.72,
                envMapIntensity: 0.78,
            }),
        ),
    );
    const handrailBlack = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0x0b0c0e,
                roughness: 0.14,
                metalness: 0.08,
                envMapIntensity: 0.64,
            }),
        ),
    );
    const escalatorGreenLed = new THREE.MeshBasicMaterial({ color: 0x16e865, fog: false });
    const escalatorAmberLed = new THREE.MeshBasicMaterial({ color: 0xffa824, fog: false });
    const escalatorRedLed = new THREE.MeshBasicMaterial({ color: 0xff2824, fog: false });
    // Authentic Mong Kok L1 3-level lift frosted pale-mint left glass flank (ref_mongkok_lift.jpg)
    const liftFrostedMint = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                color: 0xc2d8cd,
                roughness: 0.22,
                metalness: 0.06,
                envMapIntensity: 0.62,
            }),
        ),
    );
    // Lit architectural concrete track tunnel visible cleanly behind crystal-clear reflective Gilgen PSD glass
    const tunnelConcrete = registerPbrMaterial(
        new THREE.MeshStandardMaterial({
            color: 0x6c727a,
            roughness: 0.78,
            metalness: 0.06,
            envMapIntensity: 0.36,
            emissive: 0x30363e,
            emissiveIntensity: 0.55,
        }),
    );
    const railSteel = registerPbrMaterial(
        new THREE.MeshStandardMaterial({
            color: 0xaab2bc,
            roughness: 0.22,
            metalness: 0.88,
            envMapIntensity: 0.9,
        }),
    );

    // 6. Emissive luminaires, soft contact AO shadows & pure SVG-rasterized HK MTR signage decals
    const lightPanel = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    const psdGlass = registerPbrMaterial(
        createPsdGlassMaterial({
            color: 0x2a3440,
            opacity: 0.14,
            roughness: 0.03,
            clearcoat: 1,
            envMapIntensity: 1.75,
        }),
    );
    const contactShadow = new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
    });

    const signMongKok = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                map: loadPbrTex('sign-mongkok.webp', { repeat: false }),
                transparent: true,
                alphaTest: 0.04,
                roughness: 0.24,
                metalness: 0.05,
                envMapIntensity: 0.4,
                polygonOffset: true,
                polygonOffsetFactor: -2,
            }),
        ),
    );
    const pillarPanels = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                map: loadPbrTex('pillar-panels.webp', { repeat: false }),
                roughness: 0.3,
                metalness: 0.06,
                envMapIntensity: 0.4,
            }),
        ),
    );
    const pillarPanelsL2 = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                map: loadPbrTex('pillar-panels-l2.webp', { repeat: false }),
                roughness: 0.3,
                metalness: 0.06,
                envMapIntensity: 0.4,
            }),
        ),
    );
    const stationLayoutMapTex = loadPbrTex('station-layout-map.webp', { repeat: false });
    const stationLayoutMap = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                map: stationLayoutMapTex,
                emissive: 0xffffff,
                emissiveMap: stationLayoutMapTex,
                emissiveIntensity: 0.45,
                roughness: 0.2,
                metalness: 0.04,
                envMapIntensity: 0.48,
            }),
        ),
    );
    const liftPriorityTex = loadPbrTex('lift-priority-panel.webp', { repeat: false });
    const liftPriorityPanel = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                map: liftPriorityTex,
                emissive: 0xffffff,
                emissiveMap: liftPriorityTex,
                emissiveIntensity: 0.26,
                roughness: 0.24,
                metalness: 0.04,
                envMapIntensity: 0.44,
            }),
        ),
    );
    const concourseExitMuralTex = loadPbrTex('concourse-exit-mural.webp', { repeat: false });
    const concourseExitMural = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                map: concourseExitMuralTex,
                emissive: 0xffffff,
                emissiveMap: concourseExitMuralTex,
                emissiveIntensity: 0.32,
                roughness: 0.22,
                metalness: 0.04,
                envMapIntensity: 0.46,
            }),
        ),
    );
    const ticketCanopyTex = loadPbrTex('ticket-canopy.webp', { repeat: false });
    const ticketCanopySign = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                map: ticketCanopyTex,
                emissive: 0xffffff,
                emissiveMap: ticketCanopyTex,
                emissiveIntensity: 0.72,
                roughness: 0.18,
                metalness: 0.04,
                envMapIntensity: 0.46,
            }),
        ),
    );
    // Vivid backlit trackside & concourse advertising billboards glowing cleanly behind crystal-clear PSD glass
    const trackAdsTex = loadPbrTex('track-ads.webp', { repeat: false });
    const trackAds = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                map: trackAdsTex,
                emissive: 0xffffff,
                emissiveMap: trackAdsTex,
                emissiveIntensity: 1.05,
                roughness: 0.14,
                metalness: 0.04,
                envMapIntensity: 0.58,
            }),
        ),
    );
    const concourseFasciaTex = loadPbrTex('concourse-fascia.webp', { repeat: false });
    const concourseFascia = new THREE.MeshBasicMaterial({
        map: concourseFasciaTex,
        color: 0xf6f8fc,
    });
    const platformMicrosignsTex = loadPbrTex('platform-microsigns.webp', { repeat: false });
    const platformMicrosigns = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                map: platformMicrosignsTex,
                roughness: 0.24,
                metalness: 0.04,
                envMapIntensity: 0.45,
                emissive: 0xffffff,
                emissiveMap: platformMicrosignsTex,
                emissiveIntensity: 0.28,
            }),
        ),
    );
    const platformExtraSignsTex = loadPbrTex('platform-signs-extra.webp', { repeat: false });
    const platformExtraSigns = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                map: platformExtraSignsTex,
                roughness: 0.26,
                metalness: 0.04,
                envMapIntensity: 0.44,
                emissive: 0xffffff,
                emissiveMap: platformExtraSignsTex,
                emissiveIntensity: 0.22,
            }),
        ),
    );
    const platformHdSignsTex = loadPbrTex('platform-signs-hd.webp', { repeat: false });
    const platformHdSigns = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                map: platformHdSignsTex,
                roughness: 0.24,
                metalness: 0.04,
                envMapIntensity: 0.44,
                emissive: 0xffffff,
                emissiveMap: platformHdSignsTex,
                emissiveIntensity: 0.24,
            }),
        ),
    );
    // Luminous backlit escalator shaft poster lightbox glass (emissiveIntensity: 0.45)
    const escalatorPosters = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                map: platformMicrosignsTex,
                roughness: 0.14,
                metalness: 0.04,
                envMapIntensity: 0.62,
                emissive: 0xffffff,
                emissiveMap: platformMicrosignsTex,
                emissiveIntensity: 0.45,
            }),
        ),
    );
    const exitSignsTex = loadPbrTex('exit-signs-atlas.webp', { repeat: false });
    const toiletFascia = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                map: exitSignsTex,
                emissive: 0xffffff,
                emissiveMap: exitSignsTex,
                emissiveIntensity: 0.68,
                roughness: 0.18,
                metalness: 0.04,
                envMapIntensity: 0.46,
            }),
        ),
    );
    const concourseSignsL1Tex = loadPbrTex('concourse-signs-l1.webp', { repeat: false });
    const concourseSignsL1 = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                map: concourseSignsL1Tex,
                emissive: 0xffffff,
                emissiveMap: concourseSignsL1Tex,
                emissiveIntensity: 0.34,
                roughness: 0.22,
                metalness: 0.04,
                envMapIntensity: 0.45,
            }),
        ),
    );
    const concourseFloorDecalsTex = loadPbrTex('concourse-floor-decals.webp', { repeat: false });
    const concourseFloorDecals = registerPbrMaterial(
        applyStationSurfaceShading(
            new THREE.MeshStandardMaterial({
                map: concourseFloorDecalsTex,
                transparent: true,
                alphaTest: 0.03,
                roughness: 0.34,
                metalness: 0.04,
                envMapIntensity: 0.42,
                polygonOffset: true,
                polygonOffsetFactor: -2,
            }),
            { glossyFloor: true },
        ),
    );
    const wayfindingTex = loadGltfTex('wayfinding-atlas.webp');
    const wayfindingSouthTex = loadGltfTex('wayfinding-south.webp');
    const exitSignsGltfTex = loadGltfTex('exit-signs-atlas.webp');
    const concourseSignsL1GltfTex = loadGltfTex('concourse-signs-l1.webp');
    const psdHeaderRedTex = loadGltfTex('psd-header-red.webp');
    const psdHeaderGreenTex = loadGltfTex('psd-header-green.webp');
    const psdHeaderP1Tex = loadGltfTex('psd-header-p1.webp');
    const psdHeaderP3Tex = loadGltfTex('psd-header-p3.webp');
    const pidScreenTex = loadGltfTex('pid-screen.webp');
    const ticketKioskTex = loadGltfTex('ticket-kiosk.webp');
    const phonePlateTex = loadGltfTex('phone-plate.webp');
    const concourseFasciaGltfTex = loadGltfTex('concourse-fascia.webp');
    const platformMicrosignsGltfTex = loadGltfTex('platform-microsigns.webp');
    const platformExtraSignsGltfTex = loadGltfTex('platform-signs-extra.webp');
    const platformHdSignsGltfTex = loadGltfTex('platform-signs-hd.webp');
    const pillarPanelsGltfTex = loadGltfTex('pillar-panels.webp');
    const stationLayoutMapGltfTex = loadGltfTex('station-layout-map.webp');

    darkenableMaterials.length = 0;
    darkenableMaterials.push(
        redMosaic,
        greyMosaic,
        concourseEnamel,
        escalatorWall,
        terrazzo,
        terrazzoBorder,
        terrazzoRoseBorder,
        silverEnamel,
        pewterBeam,
        blackPrivacyGlass,
        perforatedSteel,
        platformEdge,
        tactileStrip,
        tactileCharcoal,
        queueOrange,
        plinth,
        ceilingGroove,
        mtrNavy,
        baffle,
        baffleLit,
        baffleDark,
        soffit,
        soffitPlain,
        concourseCeiling,
        steel,
        concourseGlass,
        liftDoors,
        liftFrostedMint,
        liftPriorityPanel,
        concourseExitMural,
        stairTread,
        stairGranite,
        stairNosingDark,
        whiteEnamel,
        stairYellow,
        stairCeiling,
        escalatorStep,
        handrailBlack,
        psdGlass,
        signMongKok,
        pillarPanels,
        pillarPanelsL2,
        stationLayoutMap,
        ticketCanopySign,
        toiletFascia,
        concourseSignsL1,
        concourseFloorDecals,
        platformMicrosigns,
        platformExtraSigns,
        platformHdSigns,
        escalatorPosters,
        trackAds,
    );

    return {
        redMosaic,
        greyMosaic,
        concourseEnamel,
        escalatorWall,
        terrazzo,
        terrazzoBorder,
        terrazzoRoseBorder,
        silverEnamel,
        pewterBeam,
        blackPrivacyGlass,
        perforatedSteel,
        platformEdge,
        tactileStrip,
        tactileCharcoal,
        queueOrange,
        plinth,
        ceilingGroove,
        mtrNavy,
        baffle,
        baffleLit,
        baffleDark,
        soffit,
        soffitPlain,
        concourseCeiling,
        plenum,
        steel,
        stainlessRail: steel,
        brushedSteel: steel,
        concourseGlass,
        liftDoors,
        liftFrostedMint,
        liftPriorityPanel,
        concourseExitMural,
        stairTread,
        stairGranite,
        stairNosingDark,
        whiteEnamel,
        stairYellow,
        stairCeiling,
        escalatorStep,
        handrailBlack,
        escalatorGreenLed,
        escalatorAmberLed,
        escalatorRedLed,
        tunnelConcrete,
        railSteel,
        lightPanel,
        psdGlass,
        contactShadow,
        signMongKok,
        pillarPanels,
        pillarPanelsL2,
        stationLayoutMap,
        ticketCanopySign,
        toiletFascia,
        concourseSignsL1,
        concourseFloorDecals,
        trackAds,
        adGlow: trackAds,
        concourseFascia,
        platformMicrosigns,
        platformExtraSigns,
        platformHdSigns,
        escalatorPosters,
        textures: {
            wayfindingTex,
            wayfindingSouthTex,
            exitSignsTex,
            exitSignsGltfTex,
            concourseSignsL1Tex,
            concourseSignsL1GltfTex,
            psdHeaderRedTex,
            psdHeaderGreenTex,
            psdHeaderP1Tex,
            psdHeaderP3Tex,
            pidScreenTex,
            ticketKioskTex,
            phonePlateTex,
            concourseFasciaTex,
            concourseFasciaGltfTex,
            platformMicrosignsTex,
            platformMicrosignsGltfTex,
            platformExtraSignsTex,
            platformExtraSignsGltfTex,
            platformHdSignsTex,
            platformHdSignsGltfTex,
            pillarPanelsGltfTex,
            stationLayoutMapGltfTex,
        },
    };
}

const MIRROR_CHROME_SPEC = {
    color: 0xd4dae2,
    metalness: 0.94,
    roughness: 0.1,
    envMapIntensity: 1.08,
};

const POLISHED_CHROME_RAIL_SPEC = {
    color: 0x9ea6b0,
    metalness: 0.96,
    roughness: 0.14,
    envMapIntensity: 1.05,
};

const BRUSHED_STAINLESS_SPEC = {
    color: 0xd8dde4,
    metalness: 0.64,
    roughness: 0.26,
    envMapIntensity: 1.02,
};

const PATINATED_BRONZE_SPEC = {
    color: 0x26201d,
    metalness: 0.62,
    roughness: 0.34,
    envMapIntensity: 0.72,
};

const CLEAR_GLASS_SPEC = {
    metalness: 0.06,
    roughness: 0.05,
    opacity: 0.24,
    transparent: true,
    depthWrite: false,
    envMapIntensity: 0.98,
};

const GLB_MATERIAL_TUNING = {
    MTR_StarburstChrome: MIRROR_CHROME_SPEC,
    MTR_Chrome: MIRROR_CHROME_SPEC,
    MTR_ChromeRail: POLISHED_CHROME_RAIL_SPEC,
    MTR_StainlessRail: POLISHED_CHROME_RAIL_SPEC,
    MTR_SilverSculpt: { color: 0xdce2ea, metalness: 0.96, roughness: 0.08, envMapIntensity: 1.18 },
    MTR_BrushedSteel: BRUSHED_STAINLESS_SPEC,
    MTR_Stainless: BRUSHED_STAINLESS_SPEC,
    MTR_PSDFrame: { color: 0xc4cad2, metalness: 0.72, roughness: 0.24, envMapIntensity: 1.04 },
    MTR_PSDAluminium: { color: 0xdce1e7, metalness: 0.68, roughness: 0.22, envMapIntensity: 1.06 },
    MTR_GateSteel: BRUSHED_STAINLESS_SPEC,
    MTR_Steel: BRUSHED_STAINLESS_SPEC,
    MTR_EscalatorStep: { color: 0x8e9399, metalness: 0.74, roughness: 0.3, envMapIntensity: 0.75 },
    MTR_DarkAlum: { color: 0x3b3f46, metalness: 0.72, roughness: 0.34, envMapIntensity: 0.68 },
    MTR_HandrailBlack: { color: 0x0b0c0e, metalness: 0.08, roughness: 0.14, envMapIntensity: 0.64 },
    MTR_SteelDark: { metalness: 0.88, roughness: 0.24, envMapIntensity: 0.78 },
    MTR_AnodizedBlack: { color: 0x15171b, metalness: 0.48, roughness: 0.34, envMapIntensity: 0.45 },
    MTR_BenchWhite: { color: 0xf4f3ef, metalness: 0.03, roughness: 0.16, envMapIntensity: 0.52 },
    MTR_Crimson: { color: 0xc41a23, metalness: 0.04, roughness: 0.18, envMapIntensity: 0.5 },
    MTR_FasciaWhite: { color: 0xeae8e2, metalness: 0.04, roughness: 0.24, envMapIntensity: 0.42 },
    MTR_Glass: CLEAR_GLASS_SPEC,
    MTR_BoothGlass: CLEAR_GLASS_SPEC,
    MTR_BalustradeGlass: CLEAR_GLASS_SPEC,
    MTR_CSCGlass: {
        color: 0xdff0f4,
        metalness: 0.06,
        roughness: 0.04,
        opacity: 0.26,
        transparent: true,
        depthWrite: false,
        envMapIntensity: 1.05,
    },
    MTR_WhiteSilver: { color: 0xe6e8ec, metalness: 0.28, roughness: 0.24, envMapIntensity: 0.72 },
    MTR_ChampagneSilver: { color: 0xd4cfc5, metalness: 0.56, roughness: 0.28, envMapIntensity: 0.82 },
    MTR_CSCYellow: {
        color: 0xf4be00,
        metalness: 0.06,
        roughness: 0.22,
        envMapIntensity: 0.52,
        emissive: 0x5c4400,
        emissiveIntensity: 0.22,
    },
    MTR_DarkWood: { color: 0x3b281c, metalness: 0.05, roughness: 0.42, envMapIntensity: 0.32 },
    MTR_WarmOak: { color: 0xb68b5c, metalness: 0.04, roughness: 0.44, envMapIntensity: 0.32 },
    MTR_KioskTerracotta: { color: 0x9b5a44, metalness: 0.14, roughness: 0.34, envMapIntensity: 0.46 },
    MTR_KioskNavy: { color: 0x16243a, metalness: 0.22, roughness: 0.28, envMapIntensity: 0.42 },
    MTR_InteriorGlow: {
        color: 0xfff4df,
        metalness: 0,
        roughness: 0.4,
        envMapIntensity: 0.2,
        emissive: 0xffe8c2,
        emissiveIntensity: 0.88,
    },
    MTR_EmeraldScreen: {
        color: 0x0e7c4b,
        metalness: 0.06,
        roughness: 0.18,
        envMapIntensity: 0.45,
        emissive: 0x10965a,
        emissiveIntensity: 0.55,
    },
    MTR_BakeryGold: { color: 0xd9a14a, metalness: 0.05, roughness: 0.48, envMapIntensity: 0.32 },
    MTR_AEDGreen: { color: 0x009e49, metalness: 0.06, roughness: 0.26, envMapIntensity: 0.42 },
    MTR_OctopusYellow: { color: 0xf4be00, metalness: 0.06, roughness: 0.24, envMapIntensity: 0.46 },
    MTR_OctopusBlue: { color: 0x1464b4, metalness: 0.08, roughness: 0.24, envMapIntensity: 0.48 },
    MTR_NavyCrown: { color: 0x182538, metalness: 0.24, roughness: 0.28, envMapIntensity: 0.45 },
    MTR_Granite: { color: 0x26292e, metalness: 0.12, roughness: 0.34, envMapIntensity: 0.42 },
    MTR_CCTVDome: { metalness: 0.18, roughness: 0.06, envMapIntensity: 0.82 },
    MTR_CoolerGrey: { metalness: 0.16, roughness: 0.38, envMapIntensity: 0.45 },
    MTR_StarburstBacking: PATINATED_BRONZE_SPEC,
    MTR_BronzeBacking: PATINATED_BRONZE_SPEC,
    MTR_BronzeDark: PATINATED_BRONZE_SPEC,
    MTR_BronzeSlab: PATINATED_BRONZE_SPEC,
    MTR_DarkFrame: PATINATED_BRONZE_SPEC,
    MTR_RubberBlack: { envMapIntensity: 0.14 },
    MTR_GateFlapRed: { roughness: 0.18, envMapIntensity: 0.5 },
    MTR_OctopusOrange: { roughness: 0.28, envMapIntensity: 0.48 },
    // 2024-2026 Mong Kok C3025 contactless fare gate (sky-cyan NFC panel, purple QR hood), CSC gold halo & air cooler casters
    MTR_GateTeal: {
        color: 0x0ea4b5,
        metalness: 0.12,
        roughness: 0.24,
        envMapIntensity: 0.55,
        emissive: 0x064852,
        emissiveIntensity: 0.18,
    },
    MTR_GateSkyCyan: {
        color: 0x1eb4eb,
        metalness: 0.08,
        roughness: 0.22,
        envMapIntensity: 0.58,
        emissive: 0x0b5878,
        emissiveIntensity: 0.24,
    },
    MTR_GatePurple: {
        color: 0x8a38cc,
        metalness: 0.1,
        roughness: 0.2,
        envMapIntensity: 0.6,
        emissive: 0x621ea4,
        emissiveIntensity: 0.42,
    },
    MTR_CasterGreen: {
        color: 0x2d7d46,
        metalness: 0.04,
        roughness: 0.42,
        envMapIntensity: 0.28,
    },
    MTR_CSCGold: {
        color: 0xf5a600,
        metalness: 0.08,
        roughness: 0.22,
        envMapIntensity: 0.55,
        emissive: 0xf59e00,
        emissiveIntensity: 0.52,
    },
    MTR_ShopInterior: {
        color: 0xf7ead4,
        metalness: 0.04,
        roughness: 0.42,
        envMapIntensity: 0.35,
        emissive: 0xffe9c8,
        emissiveIntensity: 0.42,
    },
    // 22.50 m Hong Kong MTR Metro-Cammell M-Train rolling stock materials
    MTR_TrainBody: { color: 0xd0d5dc, metalness: 0.86, roughness: 0.24, envMapIntensity: 0.82 },
    MTR_TrainSteel: BRUSHED_STAINLESS_SPEC,
    MTR_TrainStripe: { color: 0xb01a16, metalness: 0.14, roughness: 0.26, envMapIntensity: 0.5 },
    MTR_TrainWindow: {
        color: 0x161d24,
        metalness: 0.08,
        roughness: 0.06,
        opacity: 0.32,
        transparent: true,
        depthWrite: false,
        envMapIntensity: 0.85,
    },
    MTR_TrainDark: { color: 0x1c1f24, metalness: 0.35, roughness: 0.52, envMapIntensity: 0.35 },
};

const SCALAR_SPEC_KEYS = ['metalness', 'roughness', 'opacity', 'transparent', 'depthWrite', 'emissiveIntensity'];

function applyTuningSpec(material, spec) {
    if (spec.color !== undefined) material.color.setHex(spec.color);
    if (spec.emissive !== undefined) material.emissive.setHex(spec.emissive);
    for (const key of SCALAR_SPEC_KEYS) {
        if (spec[key] !== undefined) material[key] = spec[key];
    }
    material.envMapIntensity = spec.envMapIntensity;
}

function enhanceGlbMaterial(material) {
    if (!material || !material.isMeshStandardMaterial) return;
    const spec = GLB_MATERIAL_TUNING[material.name];
    if (spec) {
        applyTuningSpec(material, spec);
    } else if (material.metalness > 0.5) {
        material.envMapIntensity = Math.min(material.envMapIntensity ?? 0.85, 0.85);
    } else {
        material.envMapIntensity = Math.min(material.envMapIntensity ?? 0.5, 0.5);
    }
    registerPbrMaterial(material);
}

function enhanceGlbMaterials(root) {
    if (!root) return root;
    root.traverse((child) => {
        if (!child.isMesh) return;
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const mat of mats) enhanceGlbMaterial(mat);
    });
    return root;
}

function remapUvRect(mesh, [u0, v0, u1, v1]) {
    const geom = mesh.geometry.clone();
    const uv = geom.attributes.uv;
    if (uv) {
        const du = u1 - u0;
        const dv = v1 - v0;
        for (let i = 0; i < uv.count; i++) {
            uv.setXY(i, u0 + uv.getX(i) * du, v0 + uv.getY(i) * dv);
        }
        uv.needsUpdate = true;
    }
    mesh.geometry = geom;
}

function createBacklitAtlasMat(map, color = 0xf6f8fc, emissiveIntensity = null) {
    if (emissiveIntensity !== null) {
        return registerPbrMaterial(
            new THREE.MeshStandardMaterial({
                map,
                color,
                roughness: 0.16,
                metalness: 0.05,
                envMapIntensity: 0.55,
                emissive: 0xffffff,
                emissiveMap: map,
                emissiveIntensity,
            }),
        );
    }
    return new THREE.MeshBasicMaterial({ map, color });
}

function computeTopScreenBounds(pos, norm) {
    let xMin = Infinity;
    let xMax = -Infinity;
    let yMin = Infinity;
    let yMax = -Infinity;
    for (let i = 0; i < pos.count; i++) {
        if (norm && norm.getY(i) < 0.6) continue;
        xMin = Math.min(xMin, pos.getX(i));
        xMax = Math.max(xMax, pos.getX(i));
        yMin = Math.min(yMin, pos.getY(i));
        yMax = Math.max(yMax, pos.getY(i));
    }
    return { xMin, xMax, yMin, yMax };
}

function remapGateScreenUvs(mesh, [u0, v0, u1, v1]) {
    const geom = mesh.geometry.clone();
    const pos = geom.attributes.position;
    const norm = geom.attributes.normal;
    if (!pos) {
        mesh.geometry = geom;
        return;
    }

    const { xMin, xMax, yMin, yMax } = computeTopScreenBounds(pos, norm);
    const dx = Math.max(0.001, xMax - xMin);
    const dy = Math.max(0.001, yMax - yMin);
    const du = u1 - u0;
    const dv = v1 - v0;
    const uvArr = new Float32Array(pos.count * 2);

    for (let i = 0; i < pos.count; i++) {
        if (norm && norm.getY(i) < 0.6) {
            uvArr[i * 2] = u0 + 0.01 * du;
            uvArr[i * 2 + 1] = v0 + 0.01 * dv;
            continue;
        }
        const px = pos.getX(i);
        const py = pos.getY(i);
        const uLocal = pos.getZ(i) >= 0 ? (px - xMin) / dx : (xMax - px) / dx;
        const vLocal = (yMax - py) / dy;
        uvArr[i * 2] = u0 + Math.max(0, Math.min(1, uLocal)) * du;
        uvArr[i * 2 + 1] = v0 + Math.max(0, Math.min(1, vLocal)) * dv;
    }
    geom.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    mesh.geometry = geom;
}

const EXIT_SIGN_UV_RECTS = {
    A: [0, 0, 0.5, 0.25],
    B: [0.5, 0, 1, 0.25],
    C: [0, 0.25, 0.5, 0.5],
    D: [0.5, 0.25, 1, 0.5],
    E: [0, 0.5, 0.5, 0.75],
    toilets: [0.5, 0.5, 1, 0.75],
    platforms: [0, 0.75, 0.5, 1],
};

const CONCOURSE_SIGN_L1_UV_RECTS = {
    gateEntry: [0, 0, 0.5, 0.125],
    gateWide: [0.5, 0, 1, 0.125],
    escDownL2: [0, 0.125, 0.5, 0.25],
    escDownL3: [0.5, 0.125, 1, 0.25],
    cscDir: [0, 0.25, 0.5, 0.375],
    liftTrain: [0.5, 0.25, 1, 0.375],
    closedX: [0, 0.375, 0.5, 0.5],
    exitLift: [0.5, 0.375, 1, 0.5],
};

function prepareMappedSignVariants(source, gltfTex, uvRectMap) {
    if (!source) return {};
    const signMat = createBacklitAtlasMat(gltfTex, 0xf6f8fa);
    const variants = {};
    for (const [key, uvRect] of Object.entries(uvRectMap)) {
        const clone = source.clone();
        clone.traverse((child) => {
            if (!child.isMesh) return;
            if (child.material?.name === 'MTR_SignFace') {
                remapUvRect(child, uvRect);
                child.material = signMat;
            }
        });
        enhanceGlbMaterials(clone);
        variants[key] = stampPropLighting(clone, 1.04);
    }
    return variants;
}

function prepareConcourseInfoLcd(source, concourseSignsL1GltfTex) {
    if (!source) return null;
    const clone = source.clone();
    const screenMat = new THREE.MeshBasicMaterial({ map: concourseSignsL1GltfTex, color: 0xf6f9fc });
    clone.traverse((child) => {
        if (child.isMesh && child.material?.name === 'MTR_ScreenSlot') {
            remapUvRect(child, [0, 0.5, 0.5, 0.75]);
            child.material = screenMat;
        }
    });
    enhanceGlbMaterials(clone);
    return stampPropLighting(clone, 1.04);
}

function prepareAvmMachine(source, ticketKioskTex) {
    if (!source) return null;
    const clone = source.clone();
    const screenMat = new THREE.MeshBasicMaterial({ map: ticketKioskTex, color: 0xf4f8fc, side: THREE.DoubleSide });
    const ledGreenMat = new THREE.MeshBasicMaterial({ color: 0x16e865, fog: false });
    clone.traverse((child) => {
        if (!child.isMesh) return;
        if (child.material?.name === 'MTR_AVMScreen') {
            remapUvRect(child, [0.08, 0.45, 0.92, 0.84]);
            child.material = screenMat;
        } else if (child.material?.name === 'MTR_LEDGreen') {
            child.material = ledGreenMat;
        }
    });
    enhanceGlbMaterials(clone);
    return stampPropLighting(clone, 1.06);
}

function prepareFareGate(source, exitSignsGltfTex) {
    if (!source) return null;
    const gate = source.clone();
    const screenMat = createBacklitAtlasMat(exitSignsGltfTex, 0x262c34, 0.92);
    gate.traverse((child) => {
        if (!child.isMesh) return;
        switch (child.material?.name || '') {
            case 'MTR_GateScreen': {
                remapGateScreenUvs(child, [0.5, 0.75, 1, 1]);
                child.material = screenMat;
                break;
            }
            case 'MTR_LEDGreen': {
                child.material = new THREE.MeshBasicMaterial({ color: 0x16e865, fog: false });
                break;
            }
            case 'MTR_LEDRed': {
                child.material = new THREE.MeshBasicMaterial({ color: 0xff2b20, fog: false });
                break;
            }
            case 'MTR_WhiteLED': {
                child.material = new THREE.MeshBasicMaterial({ color: 0xf4f9ff, fog: false });
                break;
            }
            case 'MTR_CoveLight': {
                child.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 1.12, 1.06), fog: false });
                break;
            }
            default: {
                break;
            }
        }
    });
    enhanceGlbMaterials(gate);
    return stampPropLighting(gate, 1.08);
}

function createLitPlateMat(map, emissiveIntensity = 0.26, metalness = 0.05) {
    return registerPbrMaterial(
        new THREE.MeshStandardMaterial({
            map,
            roughness: 0.26,
            metalness,
            envMapIntensity: metalness > 0.2 ? 0.72 : 0.42,
            emissive: 0xffffff,
            emissiveMap: map,
            emissiveIntensity,
        }),
    );
}

const DEFAULT_ATLAS_EMISSIVES = {
    MTR_CoveLight: () => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 1.12, 1.06), fog: false }),
    MTR_LEDGreen: () => new THREE.MeshBasicMaterial({ color: 0x16e865, fog: false }),
    MTR_GreenLED: () => new THREE.MeshBasicMaterial({ color: 0x16e865, fog: false }),
    MTR_BlueLED: () => new THREE.MeshBasicMaterial({ color: 0x2aa8ff, fog: false }),
    MTR_WhiteLED: () => new THREE.MeshBasicMaterial({ color: 0xf4f9ff, fog: false }),
    MTR_GateScreen: () => new THREE.MeshBasicMaterial({ color: 0xdff2ff, fog: false }),
};

function prepareAtlasProp(source, bindings, irradiance = 1.24) {
    if (!source) return null;
    const clone = source.clone();
    clone.traverse((child) => {
        if (!child.isMesh) return;
        const name = child.material?.name;
        const binding = bindings[name];
        if (binding) {
            if (binding.uvRect) remapUvRect(child, binding.uvRect);
            if (binding.material) child.material = binding.material;
            return;
        }
        const emissiveFactory = DEFAULT_ATLAS_EMISSIVES[name];
        if (emissiveFactory) child.material = emissiveFactory();
    });
    enhanceGlbMaterials(clone);
    return stampPropLighting(clone, irradiance);
}

function preparePsdVariant(source, headerTex, psdGlass, microsignsGltfTex) {
    if (!source) return null;
    const variant = source.clone();
    const headerMat = registerPbrMaterial(
        new THREE.MeshStandardMaterial({
            map: headerTex,
            roughness: 0.26,
            metalness: 0.04,
            envMapIntensity: 0.4,
            emissive: 0xffffff,
            emissiveMap: headerTex,
            emissiveIntensity: 0.28,
        }),
    );
    const decalMat = registerPbrMaterial(
        new THREE.MeshStandardMaterial({
            map: microsignsGltfTex,
            transparent: true,
            alphaTest: 0.05,
            roughness: 0.28,
            metalness: 0.04,
            envMapIntensity: 0.38,
            emissive: 0xffffff,
            emissiveMap: microsignsGltfTex,
            emissiveIntensity: 0.22,
        }),
    );
    const coveMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 1.12, 1.06), fog: false });
    const doorLedMat = new THREE.MeshBasicMaterial({ color: 0xff6818, fog: false });
    variant.traverse((child) => {
        if (!child.isMesh) return;
        switch (child.material?.name) {
            case 'MTR_PSDGlass': {
                child.material = psdGlass;
                child.renderOrder = 2;
                break;
            }
            case 'MTR_HeaderStrip': {
                child.material = headerMat;
                break;
            }
            case 'MTR_PSDDecal': {
                remapUvRect(child, [0.75, 0, 1, 0.5]);
                child.material = decalMat;
                child.renderOrder = 3;
                break;
            }
            case 'MTR_CoveLight': {
                child.material = coveMat;
                break;
            }
            case 'MTR_DoorCloseLED': {
                child.material = doorLedMat;
                break;
            }
            default: {
                break;
            }
        }
    });
    return enhanceGlbMaterials(variant);
}

const PLATFORM_SOUTH_BACK_UVS = [
    [0.5, 0, 1, 0.5], // Slot 0 back (P2 Central): arrow RIGHT when facing South
    [0, 0, 0.5, 0.5], // Slot 1 back (P4 Whampoa): arrow LEFT when facing South
    [0.5, 0.5, 1, 1], // Slot 2 back (P1 Tsuen Wan): arrow RIGHT when facing South
    [0, 0.5, 0.5, 1], // Slot 3 back (P3 Tiu Keng Leng): arrow LEFT when facing South
];

function remapDualSidedSignFace(mesh, frontRect, backRect, frontMat, backMat) {
    const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    const pos = src.attributes.position;
    const norm = src.attributes.normal;
    const uv = src.attributes.uv;
    if (!pos || !uv) {
        remapUvRect(mesh, frontRect);
        mesh.material = frontMat;
        return;
    }

    const frontIdx = [];
    const backIdx = [];
    for (let i = 0; i < pos.count; i += 3) {
        const avgZ = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
        const target = avgZ >= 0 ? frontIdx : backIdx;
        target.push(i, i + 1, i + 2);
    }

    const ordered = [...frontIdx, ...backIdx];
    const newPos = new Float32Array(ordered.length * 3);
    const newNorm = norm ? new Float32Array(ordered.length * 3) : null;
    const newUv = new Float32Array(ordered.length * 2);
    for (let out = 0; out < ordered.length; out++) {
        const srcI = ordered[out];
        const [u0, v0, u1, v1] = out < frontIdx.length ? frontRect : backRect;
        newPos[out * 3] = pos.getX(srcI);
        newPos[out * 3 + 1] = pos.getY(srcI);
        newPos[out * 3 + 2] = pos.getZ(srcI);
        if (newNorm) {
            newNorm[out * 3] = norm.getX(srcI);
            newNorm[out * 3 + 1] = norm.getY(srcI);
            newNorm[out * 3 + 2] = norm.getZ(srcI);
        }
        newUv[out * 2] = u0 + uv.getX(srcI) * (u1 - u0);
        newUv[out * 2 + 1] = v0 + uv.getY(srcI) * (v1 - v0);
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(newPos, 3));
    if (newNorm) geom.setAttribute('normal', new THREE.BufferAttribute(newNorm, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(newUv, 2));
    geom.addGroup(0, frontIdx.length, 0);
    geom.addGroup(frontIdx.length, backIdx.length, 1);
    mesh.geometry = geom;
    mesh.material = [frontMat, backMat];
}

function prepareHangingSignVariants(source, wayfindingTex, cols = WAYFINDING_COLS, rows = WAYFINDING_ROWS, southTex = null) {
    if (!source) return [];
    const frontMat = new THREE.MeshBasicMaterial({ map: wayfindingTex, color: 0xf6f8fa });
    const sharedBackMat = southTex ? new THREE.MeshBasicMaterial({ map: southTex, color: 0xf6f8fa }) : null;
    const variants = [];
    for (let slot = 0; slot < cols * rows; slot++) {
        const col = slot % cols;
        const row = Math.floor(slot / cols);
        const uvRect = [
            col / cols,
            row / rows,
            (col + 1) / cols,
            (row + 1) / rows,
        ];

        const backMat = sharedBackMat && slot < PLATFORM_SOUTH_BACK_UVS.length ? sharedBackMat : null;
        const clone = source.clone();
        clone.traverse((child) => {
            if (!child.isMesh || child.material?.name !== 'MTR_SignFace') return;
            if (backMat) {
                remapDualSidedSignFace(child, uvRect, PLATFORM_SOUTH_BACK_UVS[slot], frontMat, backMat);
            } else {
                remapUvRect(child, uvRect);
                child.material = frontMat;
            }
        });
        variants.push(enhanceGlbMaterials(clone));
    }
    return variants;
}

const PID_PLATFORM_UVS = {
    p1: [0, 0, 0.5, 0.5],
    p2: [0.5, 0, 1, 0.5],
    p3: [0, 0.5, 0.5, 1],
    p4: [0.5, 0.5, 1, 1],
};

function preparePidVariants(source, pidScreenTex) {
    if (!source) return {};
    const screenMat = new THREE.MeshBasicMaterial({ map: pidScreenTex, color: 0xf6f9fc });
    const variants = {};
    for (const [key, uvRect] of Object.entries(PID_PLATFORM_UVS)) {
        const clone = source.clone();
        clone.traverse((child) => {
            if (child.isMesh && child.material?.name === 'MTR_ScreenSlot') {
                remapUvRect(child, uvRect);
                child.material = screenMat;
            }
        });
        enhanceGlbMaterials(clone);
        variants[key] = stampPropLighting(clone, 1.04);
    }
    return variants;
}

function prepareClock(source, platformHdSignsGltfTex) {
    if (!source) return null;
    const clone = source.clone();
    const headerMat = new THREE.MeshBasicMaterial({ map: platformHdSignsGltfTex, color: 0xffffff });
    const handMat = new THREE.MeshBasicMaterial({ color: 0xf6f6f2 });
    clone.traverse((child) => {
        if (!child.isMesh) return;
        if (child.material?.name === 'MTR_ClockHeader') {
            remapUvRect(child, [0.375, 0.25, 0.5, 0.28125]);
            child.material = headerMat;
        } else if (child.material?.name === 'MTR_ClockHand') {
            child.material = handMat;
        }
    });
    enhanceGlbMaterials(clone);
    return stampPropLighting(clone, 1.04);
}

function prepareEmergencyPhone(source, phonePlateTex) {
    if (!source) return null;
    const clone = source.clone();
    const plateMat = registerPbrMaterial(
        new THREE.MeshStandardMaterial({
            map: phonePlateTex,
            roughness: 0.28,
            metalness: 0.06,
            envMapIntensity: 0.45,
            emissive: 0xffffff,
            emissiveMap: phonePlateTex,
            emissiveIntensity: 0.25,
        }),
    );
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xff2b20, fog: false });
    clone.traverse((child) => {
        if (!child.isMesh) return;
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material?.name === 'MTR_PhonePlate') child.material = plateMat;
        if (child.material?.name === 'MTR_LEDRed') child.material = ledMat;
    });
    return enhanceGlbMaterials(clone);
}

function prepareTicketMachine(source, ticketKioskTex) {
    if (!source) return null;
    const clone = source.clone();
    const faceMat = new THREE.MeshBasicMaterial({ map: ticketKioskTex, color: 0xf4f8fc, side: THREE.DoubleSide });
    clone.traverse((child) => {
        if (child.isMesh && (child.material?.name === 'MTR_TicketFace' || child.material?.name === 'MTR_ScreenSlot')) {
            child.material = faceMat;
        }
    });
    return enhanceGlbMaterials(clone);
}

// Prepares the 22.50 m Hong Kong MTR Metro-Cammell M-Train car visible behind PSDs.
function prepareTrainCar(source) {
    if (!source) return null;
    const clone = source.clone();
    const lightMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.22, 1.21, 1.18), fog: false });
    const interiorMat = new THREE.MeshBasicMaterial({ color: 0xedeae0 });
    clone.traverse((child) => {
        if (!child.isMesh) return;
        switch (child.material?.name || '') {
            case 'MTR_TrainLight': {
                child.material = lightMat;
                break;
            }
            case 'MTR_TrainInterior': {
                child.material = interiorMat;
                break;
            }
            case 'MTR_TrainWindow': {
                child.renderOrder = 1;
                break;
            }
            default: {
                break;
            }
        }
    });
    enhanceGlbMaterials(clone);
    return stampPropLighting(clone, 1.25);
}

function stampPropLighting(root, irradianceValue = 1.6) {
    if (!root) return root;
    root.traverse((child) => {
        if (!child.isMesh) return;
        child.frustumCulled = true;
        child.castShadow = false;
        child.geometry.computeBoundingSphere();
        const material = child.material;
        if (!material || (!material.isMeshStandardMaterial && !material.isMeshLambertMaterial)) return;
        const count = child.geometry.attributes.position.count;
        const attr = new THREE.BufferAttribute(new Float32Array(count).fill(irradianceValue), 1);
        child.geometry.setAttribute('fixtureIrradiance', attr);
        child.userData.ownsFixtureLighting = true;
    });
    return root;
}

function prepareSimpleModel(source, irradiance = 1.18) {
    if (!source) return null;
    const clone = source.clone();
    clone.traverse((child) => {
        if (!child.isMesh) return;
        switch (child.material?.name || '') {
            case 'MTR_LEDGreen': {
                child.material = new THREE.MeshBasicMaterial({ color: 0x16e865, fog: false });
                break;
            }
            case 'MTR_GateScreen': {
                child.material = new THREE.MeshBasicMaterial({ color: 0xdff2ff, fog: false });
                break;
            }
            case 'MTR_CoveLight': {
                child.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 1.12, 1.06), fog: false });
                break;
            }
            case 'MTR_SilverSculpt': {
                // Liao Yibai's "Like Water" liquid mirror-chrome stainless steel sculpture
                child.material = registerPbrMaterial(
                    new THREE.MeshStandardMaterial({
                        name: 'MTR_SilverSculpt',
                        ...MIRROR_CHROME_SPEC,
                    }),
                );
                break;
            }
            case 'MTR_ClockHand': {
                child.material = new THREE.MeshBasicMaterial({ color: 0xf6f6f2 });
                break;
            }
            case 'MTR_WhiteLED': {
                child.material = new THREE.MeshBasicMaterial({ color: 0xf4f9ff, fog: false });
                break;
            }
            default: {
                break;
            }
        }
    });
    enhanceGlbMaterials(clone);
    return stampPropLighting(clone, irradiance);
}

// Shallow 0.028 m flush champagne-aluminium linear ceiling plank unit (width: 1, height: 0.028, depth: 0.25)
function createVolumetricBaffleGeometry() {
    const hx = 0.5;
    const hy = 0.014; // shallow 0.028 m total depth
    const hz = 0.125; // wide 0.25 m flush plank strip
    const iy = hy - 0.004;
    const iz = hz - 0.005;

    // 8-point chamfered octagonal profile in (y, z) around the X extrusion axis
    const profile = [
        [-hy, -iz], // 0: bottom -Z
        [-hy, iz], // 1: bottom +Z
        [-iy, hz], // 2: lower +Z flank
        [iy, hz], // 3: upper +Z flank
        [hy, iz], // 4: top +Z
        [hy, -iz], // 5: top -Z
        [iy, -hz], // 6: upper -Z flank
        [-iy, -hz], // 7: lower -Z flank
    ];

    // Per-strip vertex hex colors [startEdge, endEdge] along the 8 faces
    const stripColors = [
        [0xe6dfd2, 0xe6dfd2], // bottom underside catching fluorescent light
        [0xe0d9cb, 0xcac2b3], // +Z lower 45° chamfer catchlight
        [0xc4bcb0, 0x948c7f], // +Z vertical flank (soft #b8b0a0 mid-tone with subtle plenum AO)
        [0x565047, 0x38342e], // +Z upper chamfer into recess
        [0x38342e, 0x38342e], // recessed top face
        [0x38342e, 0x565047], // -Z upper chamfer
        [0x948c7f, 0xc4bcb0], // -Z vertical flank
        [0xcac2b3, 0xe0d9cb], // -Z lower 45° chamfer catchlight
    ];

    const positions = [];
    const normals = [];
    const colors = [];
    const cA = new THREE.Color();
    const cB = new THREE.Color();
    const cCenter = new THREE.Color(0x989184);

    function pushVertex(x, y, z, nx, ny, nz, col) {
        positions.push(x, y, z);
        normals.push(nx, ny, nz);
        colors.push(col.r, col.g, col.b);
    }

    for (let i = 0; i < profile.length; i++) {
        const [y0, z0] = profile[i];
        const [y1, z1] = profile[(i + 1) % profile.length];
        const dy = y1 - y0;
        const dz = z1 - z0;
        const len = Math.hypot(dy, dz) || 1;
        // Outward normal for e1=(+1,0,0), e2=(0,dy,dz): e1 x e2 = (0, -dz, dy)
        const ny = -dz / len;
        const nz = dy / len;
        cA.setHex(stripColors[i][0]);
        cB.setHex(stripColors[i][1]);

        pushVertex(-hx, y0, z0, 0, ny, nz, cA);
        pushVertex(hx, y0, z0, 0, ny, nz, cA);
        pushVertex(hx, y1, z1, 0, ny, nz, cB);

        pushVertex(-hx, y0, z0, 0, ny, nz, cA);
        pushVertex(hx, y1, z1, 0, ny, nz, cB);
        pushVertex(-hx, y1, z1, 0, ny, nz, cB);
    }

    // Solid end caps at x = -0.5 and x = +0.5 so runner breaks stay cleanly closed
    for (const side of [-1, 1]) {
        const x = side * hx;
        for (let i = 0; i < profile.length; i++) {
            const [y0, z0] = profile[i];
            const [y1, z1] = profile[(i + 1) % profile.length];
            cA.setHex(y0 < 0 ? 0xa8a194 : 0x625c53);
            cB.setHex(y1 < 0 ? 0xa8a194 : 0x625c53);
            pushVertex(x, 0, 0, side, 0, 0, cCenter);
            if (side > 0) {
                pushVertex(x, y1, z1, side, 0, 0, cB);
                pushVertex(x, y0, z0, side, 0, 0, cA);
            } else {
                pushVertex(x, y0, z0, side, 0, 0, cA);
                pushVertex(x, y1, z1, side, 0, 0, cB);
            }
        }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return geom;
}

function loadOptionalGltf(file) {
    return Promise.resolve(loadGltfScene(`/models/mongkok/${file}`)).catch(() => null);
}

function prepareConcourseModels(raw, textures) {
    const { concourseFasciaGltfTex, concourseSignsL1GltfTex, ticketKioskTex } = textures;
    const fasciaBacklit = createLitPlateMat(concourseFasciaGltfTex, 0.48);
    const fasciaLit = createLitPlateMat(concourseFasciaGltfTex, 0.28);
    const hydrantPlateMat = createLitPlateMat(concourseSignsL1GltfTex, 0.14, 0.35);
    const totemFaceMat = createLitPlateMat(concourseSignsL1GltfTex, 0.36);

    return {
        avmMachine: prepareAvmMachine(raw.avmRaw, ticketKioskTex),
        customerService: prepareAtlasProp(
            raw.customerServiceRaw,
            { MTR_CSCFascia: { uvRect: [0, 0, 1, 0.125], material: fasciaBacklit } },
            1.08,
        ),
        exitPortal: prepareAtlasProp(
            raw.exitPortalRaw,
            { MTR_ExitHeader: { uvRect: [0, 0.125, 1, 0.25], material: fasciaBacklit } },
            1.06,
        ),
        shop711: prepareAtlasProp(
            raw.shop711Raw,
            {
                MTR_ShopFascia: { uvRect: [0, 0.25, 1, 0.375], material: fasciaBacklit },
                MTR_ShopBlade: { uvRect: [0.28, 0.25, 0.72, 0.375], material: fasciaBacklit },
            },
            1.08,
        ),
        shopMaxims: prepareAtlasProp(
            raw.shopMaximsRaw,
            {
                MTR_ShopFascia: { uvRect: [0, 0.375, 1, 0.5], material: fasciaBacklit },
                MTR_ShopBlade: { uvRect: [0.2, 0.38, 0.32, 0.49], material: fasciaBacklit },
            },
            1.08,
        ),
        bankHangSeng: prepareAtlasProp(
            raw.bankHangSengRaw,
            { MTR_ShopFascia: { uvRect: [0, 0.5, 1, 0.625], material: fasciaBacklit } },
            1.08,
        ),
        shopHungFookTong: prepareAtlasProp(
            raw.shopHerbalRaw,
            {
                MTR_ShopFascia: { uvRect: [0, 0.625, 1, 0.75], material: fasciaBacklit },
                MTR_ShopBlade: { uvRect: [0.11, 0.635, 0.21, 0.74], material: fasciaBacklit },
            },
            1.08,
        ),
        shopTongRenTang: prepareAtlasProp(
            raw.shopHerbalRaw,
            {
                MTR_ShopFascia: { uvRect: [0, 0.75, 0.5, 0.875], material: fasciaBacklit },
                MTR_ShopBlade: { uvRect: [0.015, 0.76, 0.1, 0.865], material: fasciaBacklit },
            },
            1.08,
        ),
        shopPopPop: prepareAtlasProp(
            raw.shopHerbalRaw,
            {
                MTR_ShopFascia: { uvRect: [0, 0.875, 0.5, 1], material: fasciaBacklit },
                MTR_ShopBlade: { uvRect: [0.015, 0.885, 0.1, 0.99], material: fasciaBacklit },
            },
            1.08,
        ),
        atmBoc: prepareAtlasProp(
            raw.atmBocRaw,
            { MTR_BOCGraphic: { uvRect: [0.5, 0.75, 1, 1], material: fasciaLit } },
            1.08,
        ),
        hydrantCurved: prepareAtlasProp(
            raw.hydrantCurvedRaw,
            { MTR_HydrantPlate: { uvRect: [0.65625, 0.75, 0.828125, 1], material: hydrantPlateMat } },
            1.08,
        ),
        infoTotem: prepareAtlasProp(
            raw.infoTotemRaw,
            { MTR_TotemFace: { uvRect: [0.5, 0.75, 0.65625, 1], material: totemFaceMat } },
            1.08,
        ),
        shopfrontBank: prepareAtlasProp(
            raw.shopfrontBankRaw,
            {
                MTR_ShopFascia: { uvRect: [0, 0.25, 1, 0.375], material: fasciaBacklit },
                MTR_ATMFascia: { uvRect: [0, 0.5, 1, 0.625], material: fasciaBacklit },
            },
            1.06,
        ),
    };
}

async function loadAllAssets() {
    const materials = createMaterials();
    const modelFiles = [
        'psd-bay.glb',
        'pillar-bench.glb',
        'mtr-escalator.glb',
        'mtr-fare-gate.glb',
        'mtr-hanging-sign.glb',
        'mtr-pid-monitor.glb',
        'mtr-clock.glb',
        'mtr-air-cooler.glb',
        'mtr-emergency-phone.glb',
        'mtr-ticket-machine.glb',
        'mtr-railing-unit.glb',
        'mtr-cctv-dome.glb',
        'mtr-trash-bin.glb',
        'mtr-starburst-relief.glb',
        'mtr-ceiling-monitor.glb',
        'mtr-train-car.glb',
        'mtr-customer-service.glb',
        'mtr-shopfront-bank.glb',
        'mtr-octopus-enquiry.glb',
        'mtr-exit-portal.glb',
        'mtr-platform-fan.glb',
        'mtr-fire-cabinet.glb',
        'mtr-station-kiosk.glb',
        'mtr-lift-panel.glb',
        'mtr-driver-cctv.glb',
        'mtr-recycling-bin.glb',
        'mtr-avm-machine.glb',
        'mtr-shop-711.glb',
        'mtr-shop-maxims.glb',
        'mtr-shop-herbal.glb',
        'mtr-bank-hangseng.glb',
        'mtr-atm-boc.glb',
        'mtr-hydrant-curved.glb',
        'mtr-info-totem.glb',
    ];
    const [
        psdRaw,
        benchRaw,
        escalatorRaw,
        fareGateRaw,
        hangingSignRaw,
        pidRaw,
        clockRaw,
        airCoolerRaw,
        phoneRaw,
        ticketRaw,
        railingRaw,
        cctvRaw,
        trashBinRaw,
        starburstRaw,
        monitorRaw,
        trainCarRaw,
        customerServiceRaw,
        shopfrontBankRaw,
        octopusEnquiryRaw,
        exitPortalRaw,
        platformFanRaw,
        fireCabinetRaw,
        stationKioskRaw,
        liftPanelRaw,
        driverCctvRaw,
        recyclingBinRaw,
        avmRaw,
        shop711Raw,
        shopMaximsRaw,
        shopHerbalRaw,
        bankHangSengRaw,
        atmBocRaw,
        hydrantCurvedRaw,
        infoTotemRaw,
    ] = await Promise.all(modelFiles.map((file) => loadOptionalGltf(file)));

    const {
        wayfindingTex,
        wayfindingSouthTex,
        exitSignsGltfTex,
        concourseSignsL1GltfTex,
        psdHeaderRedTex,
        psdHeaderGreenTex,
        psdHeaderP1Tex,
        psdHeaderP3Tex,
        pidScreenTex,
        ticketKioskTex,
        phonePlateTex,
        platformMicrosignsGltfTex,
        platformExtraSignsGltfTex,
        platformHdSignsGltfTex,
        stationLayoutMapGltfTex,
    } = materials.textures;

    const microsignsBacklit = createBacklitAtlasMat(platformMicrosignsGltfTex);
    const microsignsPlateMat = createLitPlateMat(platformMicrosignsGltfTex, 0.26);
    const guideScreenMat = createLitPlateMat(stationLayoutMapGltfTex, 0.45);
    const liftLedMat = new THREE.MeshBasicMaterial({ color: 0xffb830, fog: false });
    const extraHangingVariants = prepareHangingSignVariants(hangingSignRaw, platformExtraSignsGltfTex, 2, 4).map((s) =>
        stampPropLighting(s, 1.04),
    );
    const hdHangingVariants = prepareHangingSignVariants(hangingSignRaw, platformHdSignsGltfTex, 2, 4).map((s) =>
        stampPropLighting(s, 1.04),
    );
    const pidMonitors = preparePidVariants(pidRaw, pidScreenTex);
    const concourseModels = prepareConcourseModels(
        {
            avmRaw,
            customerServiceRaw,
            exitPortalRaw,
            shop711Raw,
            shopMaximsRaw,
            shopHerbalRaw,
            bankHangSengRaw,
            atmBocRaw,
            hydrantCurvedRaw,
            infoTotemRaw,
            shopfrontBankRaw,
        },
        materials.textures,
    );

    const models = {
        psdRed: stampPropLighting(
            preparePsdVariant(psdRaw, psdHeaderRedTex, materials.psdGlass, platformMicrosignsGltfTex),
            1.12,
        ),
        psdGreen: stampPropLighting(
            preparePsdVariant(psdRaw, psdHeaderGreenTex, materials.psdGlass, platformMicrosignsGltfTex),
            1.12,
        ),
        psdP1: stampPropLighting(
            preparePsdVariant(psdRaw, psdHeaderP1Tex, materials.psdGlass, platformMicrosignsGltfTex),
            1.12,
        ),
        psdP3: stampPropLighting(
            preparePsdVariant(psdRaw, psdHeaderP3Tex, materials.psdGlass, platformMicrosignsGltfTex),
            1.12,
        ),
        bench: prepareSimpleModel(benchRaw, 1.16),
        escalator: prepareSimpleModel(escalatorRaw, 1.06),
        fareGate: prepareFareGate(fareGateRaw, exitSignsGltfTex),
        hangingSigns: prepareHangingSignVariants(hangingSignRaw, wayfindingTex, WAYFINDING_COLS, WAYFINDING_ROWS, wayfindingSouthTex).map((s) =>
            stampPropLighting(s, 1.04),
        ),
        hangingSignsSouth: prepareHangingSignVariants(hangingSignRaw, wayfindingSouthTex, 2, 2).map((s) =>
            stampPropLighting(s, 1.04),
        ),
        hangingSignsExtra: {
            lift: extraHangingVariants[2] || null,
            liftNoArrow: hdHangingVariants[4] || null,
            liftUturn: hdHangingVariants[5] || null,
            upperPlatform: extraHangingVariants[4] || null,
            lowerPlatform: extraHangingVariants[5] || null,
            expressConcourse: extraHangingVariants[6] || null,
            expressConcourseMirrored: hdHangingVariants[6] || null,
            exitEscStair: extraHangingVariants[7] || null,
            lowerStairCompact: hdHangingVariants[7] || null,
        },
        exitSigns: prepareMappedSignVariants(hangingSignRaw, exitSignsGltfTex, EXIT_SIGN_UV_RECTS),
        concourseSignsL1: prepareMappedSignVariants(hangingSignRaw, concourseSignsL1GltfTex, CONCOURSE_SIGN_L1_UV_RECTS),
        concourseInfoLcd: prepareConcourseInfoLcd(pidRaw, concourseSignsL1GltfTex),
        pidMonitor: pidMonitors.p2 || null,
        pidMonitors,
        clock: prepareClock(clockRaw, platformHdSignsGltfTex),
        airCooler: prepareSimpleModel(airCoolerRaw, 1.05),
        phone: stampPropLighting(prepareEmergencyPhone(phoneRaw, phonePlateTex), 1.1),
        ticketMachine: stampPropLighting(prepareTicketMachine(ticketRaw, ticketKioskTex), 1.06),
        railing: prepareSimpleModel(railingRaw, 1.02),
        cctv: prepareSimpleModel(cctvRaw, 1.02),
        driverCctv: prepareSimpleModel(driverCctvRaw, 1.04),
        trashBin: prepareSimpleModel(trashBinRaw, 1.06),
        recyclingBin: prepareSimpleModel(recyclingBinRaw, 1.08),
        starburstRelief: prepareSimpleModel(starburstRaw, 1.04),
        ceilingMonitor: prepareSimpleModel(monitorRaw, 0.96),
        trainCar: prepareTrainCar(trainCarRaw),
        ...concourseModels,
        octopusEnquiry: prepareAtlasProp(
            octopusEnquiryRaw,
            { MTR_OctopusFace: { uvRect: [0.5, 0, 0.75, 0.5], material: microsignsBacklit } },
            1.06,
        ),
        fireCabinet: prepareAtlasProp(
            fireCabinetRaw,
            { MTR_FirePlate: { uvRect: [0, 0, 0.25, 0.5], material: microsignsPlateMat } },
            1.06,
        ),
        liftPanel: prepareAtlasProp(
            liftPanelRaw,
            {
                MTR_LiftSign: { uvRect: [0.25, 0, 0.5, 0.5], material: microsignsPlateMat },
                MTR_LiftLED: { material: liftLedMat },
            },
            1.06,
        ),
        stationKiosk: prepareAtlasProp(
            stationKioskRaw,
            { MTR_GuideScreen: { material: guideScreenMat } },
            1.06,
        ),
        platformFan: prepareSimpleModel(platformFanRaw, 1.04),
    };

    const geometry = {
        trough: new THREE.PlaneGeometry(1.12, 0.36).rotateX(Math.PI / 2),
        linearTrough: new THREE.PlaneGeometry(0.24, 2.6).rotateX(Math.PI / 2),
        transverseBar: new THREE.PlaneGeometry(2.2, 0.22).rotateX(Math.PI / 2),
        concourseTrough: new THREE.PlaneGeometry(1.45, 0.16).rotateX(Math.PI / 2),
        concourseTube: new THREE.PlaneGeometry(0.075, 2.4).rotateX(Math.PI / 2),
        concourseLuminaire: new THREE.PlaneGeometry(1.72, 0.32).rotateX(Math.PI / 2),
        downlightDisc: new THREE.CircleGeometry(0.078, 12).rotateX(Math.PI / 2),
        baffleUnit: createVolumetricBaffleGeometry(),
    };

    resources = { materials, models, geometry };
    return resources;
}

export function loadMongKokAssets() {
    loading ??= loadAllAssets();
    return loading;
}

export function getMongKokResources() {
    return resources;
}

export function getMongKokMaterials() {
    return darkenableMaterials;
}

