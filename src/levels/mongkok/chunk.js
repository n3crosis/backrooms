import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createFixtureBakeContext } from '../../lighting.js';
import { isPhoneChunk } from '../../world-layout.js';
import { CHUNK_SIZE } from '../../constants.js';
import {
    addDebugHelpers,
    addMergedMesh,
    createFixtureRecord,
    createWallRecord,
    registerPhone,
} from '../../chunk-kit.js';
import {
    CEILING_HEIGHT,
    CONCOURSE_HALF_WIDTH,
    EXIT_HALF_Z,
    FLOOR_PITCH,
    HALF_CHUNK,
    L1_BARRIER_SEGMENTS,
    L1_CEILING_LIGHT_GRID,
    L1_CSC_BOOTHS,
    L1_FARE_GATE_BANKS,
    L1_LIFT_SHAFT,
    L1_PAID_TOILET_BOX,
    L1_SHOP_PLACEMENTS,
    L1_STREET_LIFT_ALCOVE,
    L1_TICKET_BANKS,
    PILLAR_SIZE_X,
    PILLAR_SIZE_Z,
    PILLAR_X,
    PILLAR_Z_POSITIONS,
    PLATFORM_HALF_WIDTH,
    SOFFIT_BOTTOM,
    STAIRWELL_LANDING_END,
    STAIRWELL_LOWER_RUN,
    STATION_MAX_CZ,
    STATION_MIN_CZ,
    TRACK_WALL_X,
    Y_L1,
    Y_L2,
    Y_L3,
    getChunkArchetype,
    getChunkFixtures,
    getChunkVerticalLinks,
    getCollisionBlocks,
    getExitOpenings,
    getFareGateSolidSegments,
    getFloorOpenings,
    getPhoneSpot,
    isChunkLit,
    isExpressLink,
    isPointNearAnyLinkOnFloor,
    isReplacedByStructuralPier,
} from './layout.js';
import { getMongKokResources, normalizeGeometryForMerge } from './resources.js';

export const MONGKOK_LIGHT = { range: 11.0, intensity: 6.4, drop: 0.25, upward: 0.45 };

const PSD_BAY_WIDTH = 4.5; // Exact 4.50 m Gilgen PSD pitch (5 bays = 22.50 m = 1 M-Train car)
const PSD_BAYS_PER_CHUNK = 5;
const PSD_END_PIER_LEN = (CHUNK_SIZE - PSD_BAY_WIDTH * PSD_BAYS_PER_CHUNK) / 2; // 0.75 m each end
const TRACK_CENTER_OFFSET = PLATFORM_HALF_WIDTH + 1.72; // 1.65 m CL-to-edge + 0.07 m PSD setback = 8.47 m
const TRACK_CEILING_HEIGHT = 3.4; // Leaves clean 0.11 m structural slab between L3 tunnel roof and L2 track bed
const MOSAIC_TILE = 0.88; // 40 tiles / 0.88 m = 22.0 mm authentic HK MTR micro glass mosaic pitch
const TERRAZZO_TILE = 1.2; // 2x2 slabs / 1.20 m = 600 mm exact Mong Kok terrazzo slabs
const ENAMEL_TILE = 2.4; // 2 panels / 2.40 m = 1.20 m wide glossy crimson concourse enamel sheets
const CONCOURSE_CEILING_OFFSET = SOFFIT_BOTTOM; // Exact 3.00 m FFL-to-ceiling clear headroom
const END_WALL_Z = 10.5;
const EXIT_RAMP_START_X = 4.0;
const EXIT_RAMP_RUN = 6.0;
const EXIT_RAMP_RISE = 2.0;
const EXIT_SHUTTER_X = 10.55;
const TRANSVERSE_BAR_PITCH = CHUNK_SIZE / 9; // 2.6667 m (exact 2.67 m Mong Kok rhythm)
const TRANSVERSE_BAR_Z = Array.from({ length: 9 }, (_, i) => -HALF_CHUNK + (i + 0.5) * TRANSVERSE_BAR_PITCH);
const EXIT_ARCHETYPES = new Set(['exit_a', 'exit_b', 'exit_c', 'exit_d', 'exit_e']);

const tempMatrix = new THREE.Matrix4();
const tempPos = new THREE.Vector3();
const tempScale = new THREE.Vector3();
const tempQuat = new THREE.Quaternion();
const instPlacementMatrix = new THREE.Matrix4();
const instFinalMatrix = new THREE.Matrix4();
const instPos = new THREE.Vector3();
const instQuat = new THREE.Quaternion();
const instScale = new THREE.Vector3(1, 1, 1);
const instYAxis = new THREE.Vector3(0, 1, 0);
const poweredTroughColor = new THREE.Color(1.15, 1.11, 1.04);
const poweredConcourseTubeColor = new THREE.Color(1.15, 1.11, 1.04);
const failedTroughColor = new THREE.Color(0.06, 0.06, 0.065);

function createParts() {
    return {
        redMosaic: [],
        greyMosaic: [],
        concourseEnamel: [],
        silverEnamel: [],
        pewterBeam: [],
        blackPrivacyGlass: [],
        perforatedSteel: [],
        escalatorWall: [],
        terrazzo: [],
        terrazzoBorder: [],
        terrazzoRoseBorder: [],
        platformEdge: [],
        tactileStrip: [],
        tactileCharcoal: [],
        queueOrange: [],
        plinth: [],
        ceilingGroove: [],
        mtrNavy: [],
        ktlLineGreen: [],
        baffle: [],
        baffleLit: [],
        baffleDark: [],
        soffit: [],
        soffitPlain: [],
        concourseCeiling: [],
        plenum: [],
        steel: [],
        brushedStainless: [],
        smoothConcreteGrey: [],
        concourseGlass: [],
        liftDoors: [],
        liftFrostedMint: [],
        liftPriorityPanel: [],
        concourseExitMural: [],
        concourseSignsL1: [],
        concourseFloorDecals: [],
        stairTread: [],
        stairGranite: [],
        stairNosingDark: [],
        whiteEnamel: [],
        stairYellow: [],
        stairCeiling: [],
        escalatorStep: [],
        handrailBlack: [],
        escalatorGreenLed: [],
        escalatorAmberLed: [],
        escalatorRedLed: [],
        tunnelConcrete: [],
        tunnelCoping: [],
        tunnelYellow: [],
        railSteel: [],
        lightPanel: [],
        psdGlass: [],
        contactShadow: [],
        signMongKok: [],
        pillarPanels: [],
        pillarPanelsL2: [],
        stationLayoutMap: [],
        mongkokStreetMap: [],
        ticketCanopySign: [],
        toiletFascia: [],
        platformMicrosigns: [],
        platformExtraSigns: [],
        platformHdSigns: [],
        escalatorPosters: [],
        trackAds: [],
    };
}

// ============================================================================
// Pure 2D Opening Subtraction & Slotted Slab Builders
// ============================================================================

function subtractOpeningFromRect(rect, hole) {
    const ix0 = Math.max(rect.xMin, hole.xMin);
    const ix1 = Math.min(rect.xMax, hole.xMax);
    const iz0 = Math.max(rect.zMin, hole.zMin);
    const iz1 = Math.min(rect.zMax, hole.zMax);
    if (ix1 - ix0 < 0.01 || iz1 - iz0 < 0.01) return [rect];

    const out = [];
    if (ix0 - rect.xMin > 0.01) {
        out.push({ xMin: rect.xMin, xMax: ix0, zMin: rect.zMin, zMax: rect.zMax });
    }
    if (rect.xMax - ix1 > 0.01) {
        out.push({ xMin: ix1, xMax: rect.xMax, zMin: rect.zMin, zMax: rect.zMax });
    }
    if (iz0 - rect.zMin > 0.01) {
        out.push({ xMin: ix0, xMax: ix1, zMin: rect.zMin, zMax: iz0 });
    }
    if (rect.zMax - iz1 > 0.01) {
        out.push({ xMin: ix0, xMax: ix1, zMin: iz1, zMax: rect.zMax });
    }
    return out;
}

function splitRectAroundOpenings(xMin, xMax, zMin, zMax, openings) {
    let rects = [{ xMin, xMax, zMin, zMax }];
    if (!openings || openings.length === 0) return rects;
    for (const hole of openings) {
        const next = [];
        for (const r of rects) {
            next.push(...subtractOpeningFromRect(r, hole));
        }
        rects = next;
    }
    return rects;
}

function overlapsAnyOpening(xMin, xMax, zMin, zMax, openings, pad = 0) {
    if (!openings || openings.length === 0) return false;
    for (const o of openings) {
        if (xMax + pad > o.xMin && xMin - pad < o.xMax && zMax + pad > o.zMin && zMin - pad < o.zMax) {
            return true;
        }
    }
    return false;
}

function splitInterval1D(minVal, maxVal, gaps) {
    let segs = [[minVal, maxVal]];
    for (const [g0, g1] of gaps) {
        const next = [];
        for (const [a, b] of segs) {
            if (g1 <= a + 0.01 || g0 >= b - 0.01) {
                next.push([a, b]);
                continue;
            }
            if (g0 > a + 0.01) next.push([a, g0]);
            if (g1 < b - 0.01) next.push([g1, b]);
        }
        segs = next;
    }
    return segs;
}

function createSubdividedPlane(x, y, z, sx, sz, facingUp, tileScale = TERRAZZO_TILE) {
    const geom = new THREE.PlaneGeometry(sx, sz, Math.max(2, Math.ceil(sx / 2.4)), Math.max(2, Math.ceil(sz / 2.4)));
    geom.rotateX(facingUp ? -Math.PI / 2 : Math.PI / 2);
    geom.translate(x, y, z);
    const pos = geom.attributes.position;
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, pos.getX(i) / tileScale, -pos.getZ(i) / tileScale);
    }
    return geom;
}

function createMosaicBox(x, y, z, sx, sy, sz, tileScale = MOSAIC_TILE) {
    const segX = Math.max(1, Math.ceil(sx / 2.6));
    const segY = 2;
    const segZ = Math.max(1, Math.ceil(sz / 2.6));
    const geom = new THREE.BoxGeometry(sx, sy, sz, segX, segY, segZ);
    const pos = geom.attributes.position;
    const norm = geom.attributes.normal;
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        const px = pos.getX(i) + x;
        const py = pos.getY(i) + y;
        const pz = pos.getZ(i) + z;
        const horizontal = Math.abs(norm.getX(i)) > 0.5 ? pz : px;
        uv.setXY(i, horizontal / tileScale, py / tileScale);
    }
    return geom.translate(x, y, z);
}

/**
 * Splits any floor or ceiling slab cleanly around rectangular `openings`
 * so escalators and stairwells pass through real physical cutouts with zero clipping.
 */
function addSlottedHorizontalSlab(
    parts,
    xMin,
    xMax,
    zMin,
    zMax,
    y,
    thickness,
    openings,
    materialKey,
    { facingUp = true, tileScale = TERRAZZO_TILE } = {},
) {
    const rects = splitRectAroundOpenings(xMin, xMax, zMin, zMax, openings);
    for (const r of rects) {
        const sx = r.xMax - r.xMin;
        const sz = r.zMax - r.zMin;
        if (sx < 0.02 || sz < 0.02) continue;
        const mx = (r.xMin + r.xMax) / 2;
        const mz = (r.zMin + r.zMax) / 2;
        if (thickness > 0) {
            parts[materialKey].push(createMosaicBox(mx, y, mz, sx, thickness, sz, tileScale));
        } else {
            parts[materialKey].push(createSubdividedPlane(mx, y, mz, sx, sz, facingUp, tileScale));
        }
    }
}

// ============================================================================
// Reusable Architectural Primitives (Floor-Y Parameterized)
// ============================================================================

function addContactShadow(parts, x, z, sx, sz, pad = 0.34, floorY = 0) {
    const geom = new THREE.PlaneGeometry(sx + pad * 2, sz + pad * 2);
    geom.rotateX(-Math.PI / 2);
    geom.translate(x, floorY + 0.005, z);
    parts.contactShadow.push(geom);
}

function buildBullnoseRing(sizeX, sizeZ, bevel) {
    const hx = sizeX / 2;
    const hz = sizeZ / 2;
    const r = Math.min(bevel, Math.min(hx, hz) * 0.45);
    const arcSteps = 4;
    const corners = [
        [hx - r, hz - r, Math.PI / 2, 0],
        [hx - r, -hz + r, 0, -Math.PI / 2],
        [-hx + r, -hz + r, -Math.PI / 2, -Math.PI],
        [-hx + r, hz - r, -Math.PI, -1.5 * Math.PI],
    ];
    const ring = [];
    for (const [cx, cz, a0, a1] of corners) {
        for (let s = 0; s <= arcSteps; s++) {
            const ang = a0 + (s / arcSteps) * (a1 - a0);
            const nx = Math.cos(ang);
            const nz = Math.sin(ang);
            ring.push([cx + nx * r, cz + nz * r, nx, nz]);
        }
    }
    ring.push([...ring[0]]);
    return ring;
}

function createChamferedPillar(
    px,
    pz,
    sizeX,
    sizeZ,
    height,
    tileSize = MOSAIC_TILE,
    yBase = 0,
    bevel = 0.085,
    segY = 3,
    capTop = false,
) {
    const ring = buildBullnoseRing(sizeX, sizeZ, bevel);
    const uCoords = [0];
    for (let i = 1; i < ring.length; i++) {
        uCoords.push(uCoords[i - 1] + Math.hypot(ring[i][0] - ring[i - 1][0], ring[i][1] - ring[i - 1][1]));
    }

    const cols = ring.length;
    const rows = segY + 1;
    const capVerts = capTop ? cols + 1 : 0;
    const positions = new Float32Array((cols * rows + capVerts) * 3);
    const normals = new Float32Array((cols * rows + capVerts) * 3);
    const uvs = new Float32Array((cols * rows + capVerts) * 2);
    const indices = [];

    for (let r = 0; r < rows; r++) {
        const y = yBase + (r / segY) * height;
        for (let k = 0; k < cols; k++) {
            const idx = r * cols + k;
            const [lx, lz, nx, nz] = ring[k];
            positions[idx * 3] = px + lx;
            positions[idx * 3 + 1] = y;
            positions[idx * 3 + 2] = pz + lz;
            normals[idx * 3] = nx;
            normals[idx * 3 + 1] = 0;
            normals[idx * 3 + 2] = nz;
            uvs[idx * 2] = uCoords[k] / tileSize;
            uvs[idx * 2 + 1] = (y - yBase) / tileSize;
        }
    }
    for (let r = 0; r < segY; r++) {
        for (let k = 0; k < cols - 1; k++) {
            const a = r * cols + k;
            const bIdx = a + 1;
            const d = a + cols;
            const cIdx = d + 1;
            indices.push(a, bIdx, cIdx, a, cIdx, d);
        }
    }

    if (capTop) {
        const topY = yBase + height;
        const centerIdx = cols * rows;
        positions[centerIdx * 3] = px;
        positions[centerIdx * 3 + 1] = topY;
        positions[centerIdx * 3 + 2] = pz;
        normals[centerIdx * 3 + 1] = 1;
        uvs[centerIdx * 2] = 0.5;
        uvs[centerIdx * 2 + 1] = 0.5;
        for (let k = 0; k < cols; k++) {
            const idx = centerIdx + 1 + k;
            const [lx, lz] = ring[k];
            positions[idx * 3] = px + lx;
            positions[idx * 3 + 1] = topY;
            positions[idx * 3 + 2] = pz + lz;
            normals[idx * 3 + 1] = 1;
            uvs[idx * 2] = lx / tileSize;
            uvs[idx * 2 + 1] = lz / tileSize;
        }
        for (let k = 0; k < cols - 1; k++) {
            indices.push(centerIdx, centerIdx + 1 + k, centerIdx + 2 + k);
        }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    return geom;
}

function createVerticalQuad(x, y, z, width, height, facing, uvRect = [0, 0, 1, 1]) {
    const geom = new THREE.PlaneGeometry(width, height, 2, 2);
    const [u0, v0, u1, v1] = uvRect;
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    }
    switch (facing) {
        case '+x': {
            geom.rotateY(Math.PI / 2);
            break;
        }
        case '-x': {
            geom.rotateY(-Math.PI / 2);
            break;
        }
        case '-z': {
            geom.rotateY(Math.PI);
            break;
        }
        default: {
            break;
        }
    }
    return geom.translate(x, y, z);
}

// Circular decal mapped tightly onto the inner circular icon region of a UV tile (zero rotated square corners!)
function createRotatedCircleDecal(x, y, z, radius, facing, uvRect = [0, 0, 1, 1], rollZ = 0) {
    const geom = new THREE.CircleGeometry(radius, 24);
    const [u0, v0, u1, v1] = uvRect;
    // Trim 10% margin around square UV slot so circle cleanly hugs the painted yellow arrow ring
    const uPad = (u1 - u0) * 0.1;
    const vPad = (v1 - v0) * 0.1;
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, u0 + uPad + uv.getX(i) * (u1 - u0 - 2 * uPad), v0 + vPad + uv.getY(i) * (v1 - v0 - 2 * vPad));
    }
    if (rollZ !== 0) geom.rotateZ(rollZ);
    switch (facing) {
        case '+x': {
            geom.rotateY(Math.PI / 2);
            break;
        }
        case '-x': {
            geom.rotateY(-Math.PI / 2);
            break;
        }
        case '-z': {
            geom.rotateY(Math.PI);
            break;
        }
        default: {
            break;
        }
    }
    return geom.translate(x, y, z);
}

// Circular floor decal mapped tightly onto the inner circular icon region of a UV tile (zero rotated diamond corners!)
function createRotatedFloorCircleDecal(x, y, z, radius, uvRect = [0, 0, 1, 1], rotY = 0) {
    const geom = new THREE.CircleGeometry(radius, 20);
    const [u0, v0, u1, v1] = uvRect;
    const uPad = (u1 - u0) * 0.1;
    const vPad = (v1 - v0) * 0.1;
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, u0 + uPad + uv.getX(i) * (u1 - u0 - 2 * uPad), v0 + vPad + uv.getY(i) * (v1 - v0 - 2 * vPad));
    }
    geom.rotateX(-Math.PI / 2);
    if (rotY !== 0) geom.rotateY(rotY);
    return geom.translate(x, y, z);
}

function addFramedPanel(
    parts,
    x,
    y,
    z,
    width,
    height,
    facing,
    uvRect = [0, 0, 1, 1],
    frameW = 0.024,
    depth = 0.022,
    targetPart = 'pillarPanels',
) {
    const isX = facing === '+x' || facing === '-x';
    const sign = facing === '+x' || facing === '+z' ? 1 : -1;
    const frameOffset = sign * (depth / 2);
    const quadOffset = sign * (depth * 0.62);
    const outerW = width + frameW * 2;
    const outerH = height + frameW * 2;
    const halfW = width / 2 + frameW / 2;
    const halfH = height / 2 + frameW / 2;

    if (isX) {
        parts.steel.push(
            new THREE.BoxGeometry(depth, frameW, outerW).translate(x + frameOffset, y + halfH, z),
            new THREE.BoxGeometry(depth, frameW, outerW).translate(x + frameOffset, y - halfH, z),
            new THREE.BoxGeometry(depth, outerH, frameW).translate(x + frameOffset, y, z - halfW),
            new THREE.BoxGeometry(depth, outerH, frameW).translate(x + frameOffset, y, z + halfW),
        );
        parts.plinth.push(
            new THREE.BoxGeometry(depth * 0.45, height, width).translate(x + sign * (depth * 0.22), y, z),
        );
        parts[targetPart].push(createVerticalQuad(x + quadOffset, y, z, width, height, facing, uvRect));
        return;
    }

    parts.steel.push(
        new THREE.BoxGeometry(outerW, frameW, depth).translate(x, y + halfH, z + frameOffset),
        new THREE.BoxGeometry(outerW, frameW, depth).translate(x, y - halfH, z + frameOffset),
        new THREE.BoxGeometry(frameW, outerH, depth).translate(x - halfW, y, z + frameOffset),
        new THREE.BoxGeometry(frameW, outerH, depth).translate(x + halfW, y, z + frameOffset),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(width, height, depth * 0.45).translate(x, y, z + sign * (depth * 0.22)),
    );
    parts[targetPart].push(createVerticalQuad(x, y, z + quadOffset, width, height, facing, uvRect));
}

function addFloorAccessHatch(parts, x, z, floorY = 0, size = 0.72) {
    const barW = 0.016;
    const barH = 0.003;
    const half = size / 2;
    parts.stairNosingDark.push(
        new THREE.BoxGeometry(size, barH, barW).translate(x, floorY + 0.0015, z - half),
        new THREE.BoxGeometry(size, barH, barW).translate(x, floorY + 0.0015, z + half),
        new THREE.BoxGeometry(barW, barH, size).translate(x - half, floorY + 0.0015, z),
        new THREE.BoxGeometry(barW, barH, size).translate(x + half, floorY + 0.0015, z),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(0.03, 0.004, 0.012).translate(x - half + 0.08, floorY + 0.002, z - half + 0.08),
        new THREE.BoxGeometry(0.03, 0.004, 0.012).translate(x + half - 0.08, floorY + 0.002, z + half - 0.08),
    );
}

// Compact authentic Mong Kok upper-column key-switch & red break-glass indicator cluster (p_20b, p_45)
function addPillarMicroFixtures(parts, px, faceZ, sign, floorY = 0) {
    const alarmX = px - 0.16;
    const switchX = px + 0.14;
    const y = floorY + 2.38;
    parts.concourseEnamel.push(new THREE.BoxGeometry(0.068, 0.068, 0.024).translate(alarmX, y, faceZ + sign * 0.012));
    parts.plinth.push(new THREE.BoxGeometry(0.034, 0.034, 0.008).translate(alarmX, y, faceZ + sign * 0.026));
    parts.steel.push(new THREE.BoxGeometry(0.092, 0.056, 0.01).translate(switchX, y, faceZ + sign * 0.005));
    parts.pewterBeam.push(
        new THREE.BoxGeometry(0.022, 0.026, 0.012).translate(switchX - 0.02, y, faceZ + sign * 0.012),
        new THREE.BoxGeometry(0.022, 0.026, 0.012).translate(switchX + 0.02, y, faceZ + sign * 0.012),
    );
}

function addPillarWithPlinth(parts, x, z, floorY = 0, sizeX = PILLAR_SIZE_X, sizeZ = PILLAR_SIZE_Z, height = SOFFIT_BOTTOM) {
    const plinthH = 0.14;
    const revealH = 0.036;
    const bullnoseR = 0.085;
    parts.redMosaic.push(
        createChamferedPillar(x, z, sizeX, sizeZ, height - plinthH - revealH + 0.01, MOSAIC_TILE, floorY + plinthH - 0.005, bullnoseR, 3),
    );
    parts.plinth.push(
        createChamferedPillar(x, z, sizeX + 0.026, sizeZ + 0.026, plinthH, 1, floorY, bullnoseR + 0.006, 1, true),
        createChamferedPillar(x, z, sizeX - 0.032, sizeZ - 0.032, revealH + 0.01, 1, floorY + height - revealH, Math.max(0.03, bullnoseR - 0.012), 1),
    );
    addContactShadow(parts, x, z, sizeX, sizeZ, 0.36, floorY);
}

// Massive 22 mm bullnose grey-mosaic structural pier (hd_03, hd_11, p_09, p_16, hd_16, hd_27, p_38)
function addGreyMosaicPierWithPlinth(parts, x, z, floorY = 0, sizeX = 1.05, sizeZ = 1.15, height = SOFFIT_BOTTOM, bullnoseR = 0.068) {
    const plinthH = 0.14;
    const revealH = 0.036;
    parts.greyMosaic.push(
        createChamferedPillar(x, z, sizeX, sizeZ, height - plinthH - revealH + 0.01, MOSAIC_TILE, floorY + plinthH - 0.005, bullnoseR, 3),
    );
    parts.plinth.push(
        createChamferedPillar(x, z, sizeX + 0.024, sizeZ + 0.024, plinthH, 1, floorY, bullnoseR + 0.006, 1, true),
        createChamferedPillar(x, z, sizeX - 0.03, sizeZ - 0.03, revealH + 0.01, 1, floorY + height - revealH, Math.max(0.03, bullnoseR - 0.012), 1),
    );
    addContactShadow(parts, x, z, sizeX, sizeZ, 0.32, floorY);
}

function addTerrazzoBorderBand(parts, xMin, xMax, zMin, zMax, floorY, blocked, targetPart = 'terrazzoBorder') {
    addSlottedHorizontalSlab(parts, xMin, xMax, zMin, zMax, floorY + 0.003, 0, blocked, targetPart, {
        facingUp: true,
        tileScale: TERRAZZO_TILE,
    });
}

function addTactileRunClipped(parts, x, zMin, zMax, floorY, alongZ, openings, targetPart = 'tactileCharcoal') {
    const stripHalf = 0.15;
    if (alongZ) {
        const rects = splitRectAroundOpenings(x - stripHalf, x + stripHalf, zMin, zMax, openings);
        for (const r of rects) {
            const len = r.zMax - r.zMin;
            if (len < 0.25) continue;
            const geom = new THREE.PlaneGeometry(len, 0.3, Math.max(2, Math.ceil(len / 3)), 1).rotateX(-Math.PI / 2);
            const uv = geom.attributes.uv;
            for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (len / 1.2), uv.getY(i));
            geom.rotateY(Math.PI / 2);
            geom.translate((r.xMin + r.xMax) / 2, floorY + 0.005, (r.zMin + r.zMax) / 2);
            parts[targetPart].push(geom);
        }
        return;
    }
    const rects = splitRectAroundOpenings(zMin, zMax, x - stripHalf, x + stripHalf, openings);
    for (const r of rects) {
        const len = r.xMax - r.xMin;
        if (len < 0.25) continue;
        const geom = new THREE.PlaneGeometry(len, 0.3, Math.max(2, Math.ceil(len / 3)), 1).rotateX(-Math.PI / 2);
        const uv = geom.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (len / 1.2), uv.getY(i));
        geom.translate((r.xMin + r.xMax) / 2, floorY + 0.005, (r.zMin + r.zMax) / 2);
        parts[targetPart].push(geom);
    }
}

function getPropCullFloor(x, y) {
    if (y >= Y_L1 - 0.05) return 'L1';
    if (y < Y_L2 - 0.5) return 'L3';
    if (Math.abs(x) >= 3.2 && y < Y_L1 - 0.5) return 'L2_OUTER';
    return null;
}

function addClonedModel(group, template, x, y, z, rotY = 0, unbatched = false) {
    if (!template) return null;
    const cullFloor = getPropCullFloor(x, y);
    const batches = !unbatched && group.userData._modelBatches;
    if (batches) {
        const bucketKey = cullFloor ?? 'any';
        let bucket = batches.get(bucketKey);
        if (!bucket) {
            bucket = new Map();
            batches.set(bucketKey, bucket);
        }
        let list = bucket.get(template);
        if (!list) {
            list = [];
            bucket.set(template, list);
        }
        list.push([x, y, z, rotY]);
        return null;
    }
    const obj = template.clone();
    obj.position.set(x, y, z);
    obj.rotation.y = rotY;
    if (cullFloor) obj.userData.cullFloor = cullFloor;
    group.add(obj);
    return obj;
}

function addInstancedSubMesh(group, child, placements, cullFloor) {
    const inst = new THREE.InstancedMesh(child.geometry, child.material, placements.length);
    inst.matrixAutoUpdate = false;
    inst.renderOrder = child.renderOrder;
    inst.userData.ownsFixtureLighting = true;
    if (cullFloor) inst.userData.cullFloor = cullFloor;
    placements.forEach(([x, y, z, rotY], index) => {
        instPos.set(x, y, z);
        instQuat.setFromAxisAngle(instYAxis, rotY);
        instPlacementMatrix.compose(instPos, instQuat, instScale);
        instFinalMatrix.multiplyMatrices(instPlacementMatrix, child.matrixWorld);
        inst.setMatrixAt(index, instFinalMatrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
}

function addInstancedModelGroup(group, template, placements, cullFloor) {
    if (!template || placements.length === 0) return;
    template.updateMatrixWorld(true);
    template.traverse((child) => {
        if (!child.isMesh) return;
        addInstancedSubMesh(group, child, placements, cullFloor);
    });
}

function collectStaticPropPlacements(group, template, placements, cullFloor, staticBuckets) {
    template.updateMatrixWorld(true);
    template.traverse((child) => {
        if (!child.isMesh || !child.geometry?.attributes?.position) return;
        if (Array.isArray(child.material) || !child.material) {
            addInstancedSubMesh(group, child, placements, cullFloor);
            return;
        }
        const mat = child.material;
        const key = `${mat.uuid}|${child.renderOrder}`;
        let bucket = staticBuckets.get(key);
        if (!bucket) {
            const needsUv = Boolean(mat.map || mat.normalMap || mat.roughnessMap || mat.emissiveMap || mat.alphaMap);
            const needsIrrad = Boolean(mat.isMeshStandardMaterial || mat.isMeshLambertMaterial);
            bucket = { material: mat, renderOrder: child.renderOrder, needsUv, needsIrrad, geoms: [] };
            staticBuckets.set(key, bucket);
        }
        for (const [x, y, z, rotY] of placements) {
            instPos.set(x, y, z);
            instQuat.setFromAxisAngle(instYAxis, rotY);
            instPlacementMatrix.compose(instPos, instQuat, instScale);
            instFinalMatrix.multiplyMatrices(instPlacementMatrix, child.matrixWorld);
            bucket.geoms.push(
                normalizeGeometryForMerge(child.geometry, instFinalMatrix, {
                    needsUv: bucket.needsUv,
                    needsIrrad: bucket.needsIrrad,
                }),
            );
        }
    });
}

function emitStaticPropBuckets(group, staticBuckets, cullFloor) {
    for (const bucket of staticBuckets.values()) {
        if (bucket.geoms.length === 0) continue;
        const merged = bucket.geoms.length === 1 ? bucket.geoms[0] : mergeGeometries(bucket.geoms, false);
        if (bucket.geoms.length > 1) bucket.geoms.forEach((g) => g.dispose());
        if (!merged) continue;
        merged.computeBoundingSphere();
        const mesh = new THREE.Mesh(merged, bucket.material);
        mesh.matrixAutoUpdate = false;
        mesh.renderOrder = bucket.renderOrder;
        mesh.userData.ownsGeometry = true;
        if (bucket.needsIrrad) mesh.userData.ownsFixtureLighting = true;
        if (cullFloor) mesh.userData.cullFloor = cullFloor;
        group.add(mesh);
    }
}

function flushChunkModelBatches(group) {
    const batches = group.userData._modelBatches;
    if (!batches) return;
    for (const [bucketKey, bucket] of batches) {
        const cullFloor = bucketKey === 'any' ? null : bucketKey;
        const staticBuckets = new Map();
        for (const [template, placements] of bucket) {
            if (placements.length >= 3) {
                addInstancedModelGroup(group, template, placements, cullFloor);
            } else {
                collectStaticPropPlacements(group, template, placements, cullFloor, staticBuckets);
            }
        }
        emitStaticPropBuckets(group, staticBuckets, cullFloor);
    }
    delete group.userData._modelBatches;
}

function addInstancedLuminaireMesh(group, geometry, material, instances, litColor) {
    if (instances.length === 0) return;
    const mesh = new THREE.InstancedMesh(geometry, material, instances.length);
    mesh.matrixAutoUpdate = false;
    instances.forEach((item, index) => {
        tempPos.set(item.x, item.y, item.z);
        tempScale.set(item.sx ?? 1, 1, item.sz ?? 1);
        tempMatrix.compose(tempPos, tempQuat, tempScale);
        mesh.setMatrixAt(index, tempMatrix);
        mesh.setColorAt(index, item.powered ? litColor : failedTroughColor);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
}

// Two-tone 1979 Mong Kok Concourse bullnose column: dark plinth + 0.92 m grey mosaic dado + brushed stainless waist + crimson upper (c41, c47, c50, c57)
function addTwoTonePillarWithPlinth(parts, x, z, floorY = Y_L1, sizeX = PILLAR_SIZE_X, sizeZ = PILLAR_SIZE_Z, height = SOFFIT_BOTTOM) {
    const plinthH = 0.14;
    const dadoH = 0.92;
    const trimH = 0.026;
    const revealH = 0.036;
    const bullnoseR = 0.085;
    const upperStart = plinthH + dadoH + trimH;
    const upperH = Math.max(0.4, height - upperStart - revealH + 0.01);

    parts.greyMosaic.push(
        createChamferedPillar(x, z, sizeX, sizeZ, dadoH + 0.01, MOSAIC_TILE, floorY + plinthH - 0.005, bullnoseR, 3),
    );
    parts.steel.push(
        createChamferedPillar(x, z, sizeX + 0.012, sizeZ + 0.012, trimH, 1, floorY + plinthH + dadoH, bullnoseR + 0.003, 2, true),
    );
    parts.redMosaic.push(
        createChamferedPillar(x, z, sizeX, sizeZ, upperH, MOSAIC_TILE, floorY + upperStart - 0.005, bullnoseR, 3),
    );
    parts.plinth.push(
        createChamferedPillar(x, z, sizeX + 0.026, sizeZ + 0.026, plinthH, 1, floorY, bullnoseR + 0.006, 1, true),
        createChamferedPillar(x, z, sizeX - 0.032, sizeZ - 0.032, revealH + 0.01, 1, floorY + height - revealH, Math.max(0.03, bullnoseR - 0.012), 1),
    );
    addContactShadow(parts, x, z, sizeX, sizeZ, 0.36, floorY);
}

function getStationZBounds(cz) {
    return {
        zMin: cz === STATION_MIN_CZ ? -END_WALL_Z : -HALF_CHUNK,
        zMax: cz === STATION_MAX_CZ ? END_WALL_Z : HALF_CHUNK,
    };
}

// ============================================================================
// A. SHARED PLATFORM LEVEL BUILDER (L3 Platforms 2 & 4 + L2 Platforms 1 & 3)
// ============================================================================

function addPlatformEdgeSegment(parts, side, stripW, bz, len, floorY) {
    const cx = side * (PLATFORM_HALF_WIDTH - stripW / 2);
    const geom = new THREE.PlaneGeometry(stripW, len, 2, Math.max(1, Math.ceil(len / 1.5)));
    geom.rotateX(-Math.PI / 2);
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        const rawU = uv.getX(i);
        const rawV = uv.getY(i) * (len / PSD_BAY_WIDTH);
        uv.setXY(i, side < 0 ? rawV : len / PSD_BAY_WIDTH - rawV, side < 0 ? 1 - rawU : rawU);
    }
    geom.translate(cx, floorY + 0.004, bz);
    parts.platformEdge.push(geom);
}

function createFloorDecalQuad(x, y, z, width, depth, uvRect, rotY = 0) {
    const geom = new THREE.PlaneGeometry(width, depth, 1, 1).rotateX(-Math.PI / 2);
    const [u0, v0, u1, v1] = uvRect;
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    }
    if (rotY !== 0) geom.rotateY(rotY);
    return geom.translate(x, y, z);
}

function addBayEdgeAndQueues(parts, stripW, b0, b1, floorY, bay, cz) {
    const bz = (b0 + b1) / 2;
    const len = b1 - b0;
    for (const side of [-1, 1]) {
        addPlatformEdgeSegment(parts, side, stripW, bz, len, floorY);
        // 1080p-exact 6 orange queueing lines strictly inside the 0.68-1.30m terrazzo gap (ZERO overlap on tactile strip!)
        if (len >= 3.2) {
            const qx = side * (PLATFORM_HALF_WIDTH - 0.99);
            for (const dz of [-1.42, -1.08, -0.74, 0.74, 1.08, 1.42]) {
                parts.queueOrange.push(
                    new THREE.BoxGeometry(0.58, 0.004, 0.032).translate(qx, floorY + 0.006, bz + dz),
                );
            }
            // Slim 0.13 x 0.94 m Priority Boarding + Lift Direction decal printed flush inside the 1.58-1.72m dark navy border
            if (bay === 1 || bay === 3) {
                const decalX = side * (PLATFORM_HALF_WIDTH - 1.65);
                const towardLiftRot = cz >= -1 ? 0 : Math.PI;
                parts.platformHdSigns.push(
                    createFloorDecalQuad(decalX, floorY + 0.007, bz, 0.94, 0.13, [0, 0.625, 0.25, 0.75], side > 0 ? Math.PI / 2 + towardLiftRot : -Math.PI / 2 + towardLiftRot),
                );
            }
        }
    }
}

function addPlatformEdgeStrips(parts, cz, floorY, zMin, zMax) {
    const stripW = 1.72;
    const bayOffset = (PSD_BAY_WIDTH * PSD_BAYS_PER_CHUNK) / 2;
    for (let bay = 0; bay < PSD_BAYS_PER_CHUNK; bay++) {
        const b0 = Math.max(zMin, -bayOffset + bay * PSD_BAY_WIDTH);
        const b1 = Math.min(zMax, -bayOffset + (bay + 1) * PSD_BAY_WIDTH);
        if (b1 - b0 < 0.1) continue;
        addBayEdgeAndQueues(parts, stripW, b0, b1, floorY, bay, cz);
    }
    for (const endSign of [-1, 1]) {
        const e0 = Math.max(zMin, endSign < 0 ? -HALF_CHUNK : bayOffset);
        const e1 = Math.min(zMax, endSign < 0 ? -bayOffset : HALF_CHUNK);
        if (e1 - e0 < 0.05) continue;
        for (const side of [-1, 1]) {
            addPlatformEdgeSegment(parts, side, stripW, (e0 + e1) / 2, e1 - e0, floorY);
        }
    }
}

function collectAscendingLinkRects(links, floorY) {
    const rects = [];
    for (const link of links) {
        if (Math.abs(link.fromY - floorY) > 0.01) continue;
        const z0 = Math.min(link.zStart, link.zEnd) - 0.85;
        const z1 = Math.max(link.zStart, link.zEnd) + 0.85;
        rects.push({ xMin: link.xMin - 0.28, xMax: link.xMax + 0.28, zMin: z0, zMax: z1 });
        if (link.kind === 'open_stair') {
            const dir = Math.sign(link.zEnd - link.zStart) || 1;
            const pierZ = link.zStart - dir * 0.15;
            const pxMin = link.pairedSide === 'east' ? link.xMax : link.xMin - 0.86;
            const pxMax = link.pairedSide === 'east' ? link.xMax + 0.86 : link.xMin;
            rects.push({ xMin: pxMin, xMax: pxMax, zMin: pierZ - 0.34, zMax: pierZ + 0.34 });
        }
    }
    return rects;
}

const CROSS_TACTILE_Z = new Map([
    [-4, -2.95],
    [0, -1.2],
    [2, 0],
]);

function addPlatformTactileNetwork(parts, cz, floorY, isUpperL2, archetype, blocked) {
    const spanHalf = PLATFORM_HALF_WIDTH - 1.44;
    if (archetype === 'station_core') {
        // Through-car 3-level lift: L2 opens SOUTH (+Z), L3 opens NORTH (-Z) (p_19, p_31)
        const liftSign = isUpperL2 ? 1 : -1;
        const crossZ = liftSign * 7.35;
        addTactileRunClipped(parts, crossZ, -spanHalf, spanHalf, floorY, false, blocked, 'tactileCharcoal');
        const stemX = liftSign * -0.32;
        addTactileRunClipped(parts, stemX, Math.min(liftSign * 5.9, crossZ), Math.max(liftSign * 5.9, crossZ), floorY, true, blocked, 'tactileCharcoal');
        parts.tactileCharcoal.push(new THREE.BoxGeometry(0.36, 0.008, 0.36).translate(stemX, floorY + 0.006, crossZ));
    } else if (CROSS_TACTILE_Z.has(cz)) {
        addTactileRunClipped(parts, CROSS_TACTILE_Z.get(cz), -spanHalf, spanHalf, floorY, false, blocked, 'tactileCharcoal');
    }

    // Blister termination squares on longitudinal charcoal PSD tactile strips ~1.85 m before North/South headwalls (p_42)
    if (cz === STATION_MIN_CZ || cz === STATION_MAX_CZ) {
        const endZ = (cz === STATION_MIN_CZ ? -1 : 1) * (END_WALL_Z - 1.85);
        for (const side of [-1, 1]) {
            parts.tactileCharcoal.push(
                new THREE.BoxGeometry(0.32, 0.008, 0.32).translate(side * (PLATFORM_HALF_WIDTH - 1.44), floorY + 0.006, endZ),
            );
        }
    }
}

function addPlatformFloorDetails(parts, cz, floorY, isUpperL2, zMin, zMax, floorOpenings, archetype, links = []) {
    addPlatformEdgeStrips(parts, cz, floorY, zMin, zMax);

    const blocked = [...floorOpenings, ...collectAscendingLinkRects(links, floorY)];
    if (archetype === 'station_core') {
        blocked.push({ xMin: -2.85, xMax: 2.85, zMin: -5.95, zMax: 5.95 });
    }
    addPlatformTactileNetwork(parts, cz, floorY, isUpperL2, archetype, blocked);

    const hatches = [
        [-5, -2.2, 0.68],
        [5, 1.9, 0.68],
        [0.42, 2.55, 0.72],
        [1.18, 2.55, 0.72],
    ];
    for (const [hx, hz, hs] of hatches) {
        if (hz < zMin + 0.8 || hz > zMax - 0.8) continue;
        if (!overlapsAnyOpening(hx - hs, hx + hs, hz - hs, hz + hs, blocked, 0.15)) {
            addFloorAccessHatch(parts, hx, hz, floorY, hs);
        }
    }
}

function addSoffitBeamFixtures(parts, sx, beamY, zMin, zMax, ceilOpenings, lit) {
    const insideRange = (z) => z >= zMin + 0.3 && z <= zMax - 0.3 && !overlapsAnyOpening(sx - 0.3, sx + 0.3, z - 0.2, z + 0.2, ceilOpenings);
    const outSign = sx > 0 ? 1 : -1;
    for (const lz of [-10, -6, -2, 2, 6, 10]) {
        if (!insideRange(lz)) continue;
        parts.steel.push(
            new THREE.CylinderGeometry(0.105, 0.105, 0.012, 12).translate(sx, beamY - 0.005, lz),
            // Tiny brushed-chrome recessed ceiling sprinkler rosette beside each downlight (p_02, p_17, p_26)
            new THREE.CylinderGeometry(0.026, 0.026, 0.01, 8).translate(sx - outSign * 0.3, beamY - 0.005, lz),
        );
        const lens = new THREE.CircleGeometry(0.08, 12).rotateX(Math.PI / 2).translate(sx, beamY - 0.013, lz);
        parts[lit ? 'lightPanel' : 'soffitPlain'].push(lens);
    }
    for (const sz of [-4, 4]) {
        if (!insideRange(sz)) continue;
        parts.baffle.push(new THREE.CylinderGeometry(0.11, 0.11, 0.018, 10).translate(sx, beamY - 0.009, sz));
        parts.ceilingGroove.push(new THREE.CylinderGeometry(0.082, 0.082, 0.022, 10).translate(sx, beamY - 0.011, sz));
        const podX = sx + outSign * 0.42;
        parts.plinth.push(
            new THREE.CylinderGeometry(0.056, 0.056, 0.15, 8).rotateX(Math.PI / 2).translate(podX, beamY - 0.085, sz - 0.12),
            new THREE.CylinderGeometry(0.056, 0.056, 0.15, 8).rotateX(Math.PI / 2).translate(podX, beamY - 0.085, sz + 0.12),
        );
    }
    for (const dz of [-8, 0, 8]) {
        if (!insideRange(dz)) continue;
        parts.baffle.push(
            new THREE.CylinderGeometry(0.052, 0.06, 0.03, 8).translate(sx + outSign * 0.24, beamY - 0.015, dz),
            // Flush white circular ceiling PA speaker grille alternating between downlights (p_17, p_33)
            new THREE.CylinderGeometry(0.095, 0.095, 0.012, 12).translate(sx - outSign * 0.22, beamY - 0.006, dz),
        );
        parts.ceilingGroove.push(
            new THREE.CylinderGeometry(0.072, 0.072, 0.015, 10).translate(sx - outSign * 0.22, beamY - 0.008, dz),
        );
    }
}

function addSoffitReturnGrilleTrough(parts, gx, troughW, beamY, zMin, zMax, ceilOpenings) {
    const rects = splitRectAroundOpenings(gx - troughW / 2, gx + troughW / 2, zMin, zMax, ceilOpenings);
    for (const r of rects) {
        const rw = r.xMax - r.xMin;
        const rl = r.zMax - r.zMin;
        if (rw < 0.08 || rl < 0.2) continue;
        const rx = (r.xMin + r.xMax) / 2;
        const rz = (r.zMin + r.zMax) / 2;
        parts.plenum.push(createSubdividedPlane(rx, beamY + 0.048, rz, rw, rl, false, 1));
        for (let i = 0; i < 4; i++) {
            const bx = r.xMin + ((i + 0.5) / 4) * rw;
            parts.pewterBeam.push(new THREE.BoxGeometry(0.012, 0.022, rl).translate(bx, beamY + 0.018, rz));
        }
    }
}

function addPlatformSoffitBeam(parts, sx, width, floorY, zMin, zMax, ceilOpenings, lit) {
    const beamY = floorY + SOFFIT_BOTTOM;
    const beamH = 0.14;
    const halfW = width / 2;
    const rects = splitRectAroundOpenings(sx - halfW, sx + halfW, zMin, zMax, ceilOpenings);
    for (const r of rects) {
        const rx = (r.xMin + r.xMax) / 2;
        const rz = (r.zMin + r.zMax) / 2;
        const rw = r.xMax - r.xMin;
        const rl = r.zMax - r.zMin;
        if (rw < 0.15 || rl < 0.2) continue;

        parts.soffitPlain.push(
            new THREE.BoxGeometry(0.036, beamH, rl).translate(r.xMin, beamY + beamH / 2, rz),
            new THREE.BoxGeometry(0.036, beamH, rl).translate(r.xMax, beamY + beamH / 2, rz),
        );
        const under = new THREE.PlaneGeometry(rw, rl, 2, Math.max(2, Math.ceil(rl / 3))).rotateX(Math.PI / 2);
        const uv = under.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * (rl / 3));
        under.translate(rx, beamY, rz);
        parts.soffit.push(under);
    }
    // Signature 0.26 m dark recessed multi-slat linear HVAC return grille troughs flanking BOTH soffit beam edges (p_01, p_16, p_26)
    const sign = Math.sign(sx) || 1;
    addSoffitReturnGrilleTrough(parts, sx - sign * (halfW + 0.13), 0.26, beamY, zMin, zMax, ceilOpenings);
    addSoffitReturnGrilleTrough(parts, sx + sign * (halfW + 0.13), 0.26, beamY, zMin, zMax, ceilOpenings);
    addSoffitBeamFixtures(parts, sx, beamY, zMin, zMax, ceilOpenings, lit);
}

// 3-face-only extruded ceiling baffle fin with per-vertex slot AO (bright white bottom -Y, shadowed vertical +Z/-Z walls tapering into dark plenum)
function createBaffleFinGeometry(w, h, d, cx, yBottom, cz) {
    const hw = w / 2;
    const hd = d / 2;
    const yTop = yBottom + h;
    const positions = new Float32Array([
        // Bottom face (-Y)
        cx - hw, yBottom, cz - hd, cx + hw, yBottom, cz - hd, cx + hw, yBottom, cz + hd,
        cx - hw, yBottom, cz - hd, cx + hw, yBottom, cz + hd, cx - hw, yBottom, cz + hd,
        // Front face (+Z)
        cx - hw, yBottom, cz + hd, cx + hw, yBottom, cz + hd, cx + hw, yTop, cz + hd,
        cx - hw, yBottom, cz + hd, cx + hw, yTop, cz + hd, cx - hw, yTop, cz + hd,
        // Back face (-Z)
        cx + hw, yBottom, cz - hd, cx - hw, yBottom, cz - hd, cx - hw, yTop, cz - hd,
        cx + hw, yBottom, cz - hd, cx - hw, yTop, cz - hd, cx + hw, yTop, cz - hd,
    ]);
    const normals = new Float32Array([
        0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0,
        0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1,
        0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1,
    ]);
    const colors = new Float32Array([
        // Bright crisp off-white bottom face
        1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
        // Recessed vertical fin walls tapering into cool shadow toward dark plenum
        0.62, 0.63, 0.65, 0.62, 0.63, 0.65, 0.22, 0.23, 0.25,
        0.62, 0.63, 0.65, 0.22, 0.23, 0.25, 0.22, 0.23, 0.25,
        0.62, 0.63, 0.65, 0.62, 0.63, 0.65, 0.22, 0.23, 0.25,
        0.62, 0.63, 0.65, 0.22, 0.23, 0.25, 0.22, 0.23, 0.25,
    ]);
    const uvs = new Float32Array(36);
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    return geom;
}

// Authentic Mong Kok DEEP 3D extruded off-white transverse aluminium ceiling baffle fins (ref_mok_2024_1.jpg & ref_mok_2024_2.jpg)
function addTransversePlankZone(parts, xMin, xMax, zMin, zMax, yFace, ceilOpenings, barZList) {
    const finDepth = 0.105;
    const pitch = 0.25;
    const gapZ = 0.14;
    const barHalfZ = 0.14;
    const rects = splitRectAroundOpenings(xMin, xMax, zMin, zMax, ceilOpenings);

    for (const r of rects) {
        const sx = r.xMax - r.xMin;
        const sz = r.zMax - r.zMin;
        if (sx < 0.12 || sz < 0.12) continue;
        const mx = (r.xMin + r.xMax) / 2;
        const mz = (r.zMin + r.zMax) / 2;
        // Dark matte acoustic plenum backing clearly visible between deep white extruded baffle fins
        parts.plenum.push(createSubdividedPlane(mx, yFace + finDepth + 0.02, mz, sx, sz, false, 2));

        const barGaps = barZList.map((bz) => [bz - barHalfZ, bz + barHalfZ]);
        const zSpans = splitInterval1D(r.zMin, r.zMax, barGaps);
        for (const [s0, s1] of zSpans) {
            const spanLen = s1 - s0;
            if (spanLen < 0.12) continue;
            const count = Math.max(1, Math.round(spanLen / pitch));
            const finZ = Math.max(0.05, (spanLen - (count + 1) * gapZ) / count);
            const step = (spanLen - gapZ) / count;
            for (let i = 0; i < count; i++) {
                const pz = s0 + gapZ + finZ / 2 + i * step;
                parts.baffleLit.push(createBaffleFinGeometry(sx, finDepth, finZ, mx, yFace, pz));
            }
        }
    }
}

function addTransverseLightCoffer(parts, barX, barW, barZ, yFace, barD = 0.24) {
    const rim = 0.022;
    const depth = 0.04;
    const wallY = yFace + depth / 2;
    parts.pewterBeam.push(
        new THREE.BoxGeometry(barW + rim * 2, depth, rim).translate(barX, wallY, barZ - barD / 2 - rim / 2),
        new THREE.BoxGeometry(barW + rim * 2, depth, rim).translate(barX, wallY, barZ + barD / 2 + rim / 2),
        new THREE.BoxGeometry(rim, depth, barD).translate(barX - barW / 2 - rim / 2, wallY, barZ),
        new THREE.BoxGeometry(rim, depth, barD).translate(barX + barW / 2 + rim / 2, wallY, barZ),
        // Slim architectural pewter dividers splitting the 3-bay central light troffers (p_20b, p_31, hd_27)
        new THREE.BoxGeometry(0.032, 0.032, barD + 0.04).translate(barX - barW / 6, yFace + 0.012, barZ),
        new THREE.BoxGeometry(0.032, 0.032, barD + 0.04).translate(barX + barW / 6, yFace + 0.012, barZ),
    );
    parts.plenum.push(createSubdividedPlane(barX, yFace + depth, barZ, barW, barD, false, 1));
}

// 1.60 m vertical 22 mm grey-mosaic throat lining sealing the structural slab between lower ceiling and upper floor
function addOpeningWellThroat(parts, openings, lowerCeilY, upperFloorY) {
    const h = upperFloorY - lowerCeilY;
    if (h < 0.1 || !openings || openings.length === 0) return;
    const midY = lowerCeilY + h / 2;
    const thick = 0.14;
    for (const o of openings) {
        const w = o.xMax - o.xMin;
        const l = o.zMax - o.zMin;
        const mx = (o.xMin + o.xMax) / 2;
        const mz = (o.zMin + o.zMax) / 2;
        if (o.pairedSide !== 'east') {
            parts.greyMosaic.push(createMosaicBox(o.xMin - thick / 2, midY, mz, thick, h, l + thick * 2, MOSAIC_TILE));
            parts.steel.push(new THREE.BoxGeometry(0.04, 0.04, l + 0.08).translate(o.xMin, lowerCeilY + 0.02, mz));
        }
        if (o.pairedSide !== 'west') {
            parts.greyMosaic.push(createMosaicBox(o.xMax + thick / 2, midY, mz, thick, h, l + thick * 2, MOSAIC_TILE));
            parts.steel.push(new THREE.BoxGeometry(0.04, 0.04, l + 0.08).translate(o.xMax, lowerCeilY + 0.02, mz));
        }
        const isLikeWaterWell = o.id === 'esc_central_west_l2_l1' || o.id === 'esc_central_express_l3_l1';
        parts.greyMosaic.push(createMosaicBox(mx, midY, o.zMin - thick / 2, w, h, thick, MOSAIC_TILE));
        parts.steel.push(new THREE.BoxGeometry(w + 0.04, 0.04, 0.04).translate(mx, lowerCeilY + 0.02, o.zMin));
        if (!isLikeWaterWell) {
            parts.greyMosaic.push(createMosaicBox(mx, midY, o.zMax + thick / 2, w, h, thick, MOSAIC_TILE));
            parts.steel.push(new THREE.BoxGeometry(w + 0.04, 0.04, 0.04).translate(mx, lowerCeilY + 0.02, o.zMax));
        }
    }
}

function addAisleTrackAndBrackets(parts, trackX, sideY, zMin, zMax, ceilOpenings) {
    const trackRects = splitRectAroundOpenings(trackX - 0.018, trackX + 0.018, zMin, zMax, ceilOpenings);
    for (const r of trackRects) {
        const rl = r.zMax - r.zMin;
        if (rl < 0.2) continue;
        parts.pewterBeam.push(
            new THREE.BoxGeometry(0.032, 0.014, rl).translate(trackX, sideY + 0.008, (r.zMin + r.zMax) / 2),
        );
    }
}

function addPlatformTransverseCeiling(ctx, floorY, zMin, zMax, ceilOpenings) {
    const { parts, cz, lit, transverseBarInstances } = ctx;
    const sideY = floorY + SOFFIT_BOTTOM + 0.02;
    const centerY = floorY + SOFFIT_BOTTOM + 0.02;
    const zLen = zMax - zMin;
    const zMid = (zMin + zMax) / 2;
    const centerOpenings =
        cz === 0 && Math.abs(floorY - Y_L2) < 0.1
            ? [...ceilOpenings, { xMin: -2.02, xMax: 2.02, zMin: 1.45, zMax: 3.24 }]
            : ceilOpenings;

    addPlatformSoffitBeam(parts, -PILLAR_X, 1.15, floorY, zMin, zMax, ceilOpenings, lit);
    addPlatformSoffitBeam(parts, PILLAR_X, 1.15, floorY, zMin, zMax, ceilOpenings, lit);

    const activeCenterBars = TRANSVERSE_BAR_Z.filter(
        (bz) => bz > zMin + 0.35 && bz < zMax - 0.35 && !overlapsAnyOpening(-1.95, 1.95, bz - 0.2, bz + 0.2, centerOpenings),
    );
    addTransversePlankZone(parts, -2.46, 2.46, zMin, zMax, centerY, centerOpenings, activeCenterBars);
    for (const bz of activeCenterBars) {
        addTransverseLightCoffer(parts, 0, 3.82, bz, centerY, 0.24);
        // 3 discrete framed luminous central troffer diffusers across the 3-bay central hall (p_20b, p_31, hd_27)
        for (const bx of [-1.27, 0, 1.27]) {
            transverseBarInstances.push({ x: bx, y: centerY + 0.022, z: bz, sx: 0.54, sz: 1.05, powered: lit });
        }
        parts.baffleLit.push(
            createBaffleFinGeometry(0.55, 0.105, 0.105, -2.185, centerY, bz),
            createBaffleFinGeometry(0.55, 0.105, 0.105, 2.185, centerY, bz),
        );
    }
    // Slim recessed architectural pewter longitudinal channels splitting the 3-bay central ceiling (replaces stark black lines)
    for (const railX of [-0.637, 0.637]) {
        const railRects = splitRectAroundOpenings(railX - 0.012, railX + 0.012, zMin, zMax, centerOpenings);
        for (const r of railRects) {
            const rl = r.zMax - r.zMin;
            if (rl < 0.25) continue;
            parts.pewterBeam.push(
                new THREE.BoxGeometry(0.022, 0.012, rl).translate(railX, centerY + 0.01, (r.zMin + r.zMax) / 2),
            );
        }
    }

    // Both platform side aisles: 3D white transverse baffle fins, aisle track, and broad 0.38 m sloped luminous PSD cove valance
    for (const side of [-1, 1]) {
        const sMin = side < 0 ? -6.4 : 4.14;
        const sMax = side < 0 ? -4.14 : 6.4;
        addTransversePlankZone(parts, sMin, sMax, zMin, zMax, sideY, ceilOpenings, []);
        addAisleTrackAndBrackets(parts, side * 4.72, sideY, zMin, zMax, ceilOpenings);
        const coveDiffuser = new THREE.BoxGeometry(0.38, 0.024, zLen)
            .rotateZ(-side * 0.52)
            .translate(side * 6.56, floorY + 2.9, zMid);
        parts[lit ? 'lightPanel' : 'soffitPlain'].push(coveDiffuser);
        parts.pewterBeam.push(
            new THREE.BoxGeometry(0.036, 0.032, zLen).translate(side * 6.4, floorY + SOFFIT_BOTTOM + 0.01, zMid),
            new THREE.BoxGeometry(0.032, 0.028, zLen).translate(side * 6.72, floorY + 2.75, zMid),
        );
    }

    addOpeningWellThroat(parts, ceilOpenings, floorY + SOFFIT_BOTTOM, floorY + FLOOR_PITCH);
}

function addHeadwallPsdCornerBay(parts, side, endSign, floorY) {
    const colZ = endSign * (END_WALL_Z - 1.18);
    const cabZ = endSign * (END_WALL_Z - 0.64);
    const cornerAngle = side * endSign * (Math.PI / 4);
    const cornerX = side * (PLATFORM_HALF_WIDTH - 0.15);
    const cornerZ = endSign * (END_WALL_Z - 0.15);
    parts.concourseEnamel.push(
        new THREE.BoxGeometry(0.15, 2.06, 0.18).translate(side * (PLATFORM_HALF_WIDTH + 0.03), floorY + 1.03, colZ),
    );
    parts.stairYellow.push(
        new THREE.BoxGeometry(0.02, 0.036, 0.92).translate(side * (PLATFORM_HALF_WIDTH - 0.012), floorY + 1.05, cabZ),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.38, 0.055, 0.05).rotateY(cornerAngle).translate(cornerX, floorY + 2.1, cornerZ),
        new THREE.BoxGeometry(0.05, 2.12, 0.05).translate(side * (PLATFORM_HALF_WIDTH - 0.02), floorY + 1.06, endSign * (END_WALL_Z - 0.28)),
        new THREE.BoxGeometry(0.05, 2.12, 0.05).translate(side * (PLATFORM_HALF_WIDTH - 0.28), floorY + 1.06, endSign * (END_WALL_Z - 0.02)),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(0.38, 0.16, 0.055).rotateY(cornerAngle).translate(cornerX, floorY + 0.08, cornerZ),
    );
    const cornerGlass = new THREE.PlaneGeometry(0.34, 1.92, 1, 1);
    cornerGlass.rotateY(endSign > 0 ? Math.PI + cornerAngle : cornerAngle);
    cornerGlass.translate(cornerX, floorY + 1.12, cornerZ);
    parts.psdGlass.push(cornerGlass);
}

function addPsdEndPiers(parts, cz, floorY, zMin, zMax, lit) {
    const pierZ = (PSD_BAY_WIDTH * PSD_BAYS_PER_CHUNK) / 2 + PSD_END_PIER_LEN / 2;
    let headwallEndSign = 0;
    if (cz === STATION_MIN_CZ) headwallEndSign = -1;
    else if (cz === STATION_MAX_CZ) headwallEndSign = 1;
    for (const side of [-1, 1]) {
        const px = side * (PLATFORM_HALF_WIDTH + 0.07);
        const facing = side > 0 ? '-x' : '+x';
        const lineMat = side < 0 ? 'concourseEnamel' : 'ktlLineGreen';
        for (const endSign of [-1, 1]) {
            const pz = endSign * pierZ;
            if (pz - PSD_END_PIER_LEN / 2 >= zMax || pz + PSD_END_PIER_LEN / 2 <= zMin) continue;
            parts.steel.push(
                new THREE.BoxGeometry(0.14, SOFFIT_BOTTOM, 0.1).translate(px, floorY + SOFFIT_BOTTOM / 2, pz - PSD_END_PIER_LEN / 2 + 0.05),
                new THREE.BoxGeometry(0.14, SOFFIT_BOTTOM, 0.1).translate(px, floorY + SOFFIT_BOTTOM / 2, pz + PSD_END_PIER_LEN / 2 - 0.05),
                new THREE.BoxGeometry(0.15, 0.06, PSD_END_PIER_LEN).translate(px, floorY + 2.05, pz),
            );
            parts.plinth.push(new THREE.BoxGeometry(0.15, 0.18, PSD_END_PIER_LEN).translate(px, floorY + 0.09, pz));
            // Seamless cream-white PSD header + continuous TWL crimson / KTL emerald-green MTR line band across chunk seams (W2-12)
            parts.soffitPlain.push(new THREE.BoxGeometry(0.16, 0.62, PSD_END_PIER_LEN).translate(px, floorY + 2.39, pz));
            parts[lineMat].push(new THREE.BoxGeometry(0.166, 0.052, PSD_END_PIER_LEN).translate(px - side * 0.004, floorY + 2.11, pz));
            parts.psdGlass.push(createVerticalQuad(px - side * 0.02, floorY + 1.115, pz, PSD_END_PIER_LEN - 0.16, 1.87, facing));
            const cove = new THREE.BoxGeometry(0.17, 0.28, PSD_END_PIER_LEN).translate(px, floorY + 2.86, pz);
            parts[lit ? 'lightPanel' : 'soffitPlain'].push(cove);
        }
        // Car 1-1 / 8-5 headwall end bay: flush crimson control column + cab yellow stripe + framed glass 45° chamfered corner (p_42)
        if (headwallEndSign !== 0) {
            addHeadwallPsdCornerBay(parts, side, headwallEndSign, floorY);
        }
    }
}

function addTrackTunnels(parts, floorY, cx, cz, _lit, levelIdx) {
    const adUvs = [
        [0, 0.5, 0.5, 1],
        [0.5, 0.5, 1, 1],
        [0, 0, 0.5, 0.5],
        [0.5, 0, 1, 0.5],
    ];
    const pitBottom = floorY - 1.1;
    const roofY = floorY + TRACK_CEILING_HEIGHT;
    const wallH = roofY - pitBottom;
    const wallMidY = (roofY + pitBottom) / 2;

    for (const side of [-1, 1]) {
        const trackCenterX = side * ((PLATFORM_HALF_WIDTH + TRACK_WALL_X) / 2);
        const trackW = TRACK_WALL_X - PLATFORM_HALF_WIDTH;
        const railX = side * TRACK_CENTER_OFFSET;

        parts.tunnelConcrete.push(
            new THREE.PlaneGeometry(trackW, CHUNK_SIZE, 2, 5).rotateX(-Math.PI / 2).translate(trackCenterX, pitBottom, 0),
            new THREE.PlaneGeometry(trackW, CHUNK_SIZE, 1, 5).rotateX(Math.PI / 2).translate(trackCenterX, roofY, 0),
            new THREE.BoxGeometry(0.28, wallH + 0.1, CHUNK_SIZE, 1, 2, 5).translate(side * (TRACK_WALL_X + 0.14), wallMidY, 0),
            new THREE.BoxGeometry(0.24, 1.1, CHUNK_SIZE, 1, 1, 5).translate(side * (PLATFORM_HALF_WIDTH + 0.14), floorY - 0.55, 0),
            new THREE.BoxGeometry(0.64, 0.54, CHUNK_SIZE, 1, 1, 5).translate(side * (TRACK_WALL_X - 0.32), floorY - 0.83, 0),
            new THREE.BoxGeometry(0.36, 0.08, CHUNK_SIZE).translate(railX - 0.716, floorY - 1.04, 0),
            new THREE.BoxGeometry(0.36, 0.08, CHUNK_SIZE).translate(railX + 0.716, floorY - 1.04, 0),
        );
        parts.railSteel.push(
            new THREE.BoxGeometry(0.08, 0.12, CHUNK_SIZE, 1, 1, 5).translate(railX - 0.716, floorY - 0.94, 0),
            new THREE.BoxGeometry(0.08, 0.12, CHUNK_SIZE, 1, 1, 5).translate(railX + 0.716, floorY - 0.94, 0),
        );
        // Dark horizontal tunnel cable trays & signaling conduits along tunnel wall (p_02, p_17, p_33)
        parts.plinth.push(
            new THREE.BoxGeometry(0.14, 0.08, CHUNK_SIZE, 1, 1, 5).translate(side * (TRACK_WALL_X - 0.07), floorY - 0.42, 0),
            new THREE.BoxGeometry(0.1, 0.06, CHUNK_SIZE, 1, 1, 5).translate(side * (TRACK_WALL_X - 0.06), floorY + 0.08, 0),
            new THREE.BoxGeometry(0.08, 0.06, CHUNK_SIZE, 1, 1, 5).translate(side * (TRACK_WALL_X - 0.05), floorY + 0.28, 0),
            new THREE.BoxGeometry(0.06, 0.06, CHUNK_SIZE, 1, 1, 5).translate(side * (TRACK_WALL_X - 0.04), floorY + 2.48, 0),
        );
        // Tuck yellow third-rail protective cover cleanly underneath the platform overhang / PSD bottom sill
        parts.tunnelYellow.push(
            new THREE.BoxGeometry(0.14, 0.08, CHUNK_SIZE, 1, 1, 5).translate(side * (PLATFORM_HALF_WIDTH + 0.56), floorY - 0.68, 0),
        );

        for (const pz of [-9, -4.5, 0, 4.5, 9]) {
            parts.tunnelConcrete.push(
                new THREE.BoxGeometry(0.24, wallH, 0.34, 1, 2, 1).translate(side * (TRACK_WALL_X - 0.12), wallMidY, pz),
                new THREE.BoxGeometry(trackW, 0.22, 0.28).translate(trackCenterX, roofY - 0.11, pz),
            );
            parts.plinth.push(new THREE.BoxGeometry(0.26, 0.05, 2.8).translate(trackCenterX, roofY - 0.04, pz));
            parts.soffitPlain.push(new THREE.PlaneGeometry(0.2, 2.64).rotateX(Math.PI / 2).translate(trackCenterX, roofY - 0.07, pz));
        }

        const facing = side > 0 ? '-x' : '+x';
        [-8.7, -2.9, 2.9, 8.7].forEach((az, idx) => {
            const uvRect = adUvs[Math.abs(cx * 3 + cz * 5 + idx + levelIdx * 2 + (side > 0 ? 1 : 0)) % adUvs.length];
            parts.plinth.push(new THREE.BoxGeometry(0.1, 1.92, 3.84).translate(side * (TRACK_WALL_X - 0.05), floorY + 1.32, az));
            parts.trackAds.push(createVerticalQuad(side * (TRACK_WALL_X - 0.12), floorY + 1.32, az, 3.7, 1.78, facing, uvRect));
        });
        // Subtle red & amber railway tunnel LED indicators visible through clear PSD glass (p_46: 車尾 / 333)
        parts.plinth.push(
            new THREE.BoxGeometry(0.08, 0.24, 0.42).translate(side * (TRACK_WALL_X - 0.22), floorY + 1.72, -5.8),
            new THREE.BoxGeometry(0.08, 0.24, 0.48).translate(side * (TRACK_WALL_X - 0.22), floorY + 1.72, 5.8),
        );
        parts.escalatorRedLed.push(
            new THREE.BoxGeometry(0.02, 0.14, 0.3).translate(side * (TRACK_WALL_X - 0.27), floorY + 1.72, -5.8),
        );
        parts.escalatorAmberLed.push(
            new THREE.BoxGeometry(0.02, 0.14, 0.34).translate(side * (TRACK_WALL_X - 0.27), floorY + 1.72, 5.8),
        );
    }
}

function addHeadwallFlushFireCabinet(parts, x, floorY, faceZ, endSign, inwardFacing) {
    const zSign = -endSign;
    parts.brushedStainless.push(new THREE.BoxGeometry(0.94, 1.38, 0.055).translate(x, floorY + 0.84, faceZ + zSign * 0.01));
    parts.steel.push(
        new THREE.BoxGeometry(1, 0.04, 0.072).translate(x, floorY + 1.55, faceZ + zSign * 0.014),
        new THREE.BoxGeometry(1, 0.04, 0.072).translate(x, floorY + 0.13, faceZ + zSign * 0.014),
        new THREE.BoxGeometry(0.04, 1.44, 0.072).translate(x - 0.48, floorY + 0.84, faceZ + zSign * 0.014),
        new THREE.BoxGeometry(0.04, 1.44, 0.072).translate(x + 0.48, floorY + 0.84, faceZ + zSign * 0.014),
    );
    parts.platformHdSigns.push(
        createVerticalQuad(x, floorY + 0.84, faceZ + zSign * 0.044, 0.9, 1.34, inwardFacing, [0.375, 0.625, 0.4375, 0.71875]),
        createVerticalQuad(x, floorY + 2.34, faceZ + zSign * 0.025, 0.64, 0.2, inwardFacing, [0.5, 0.70996, 0.625, 0.74707]),
    );
}

function addPlatformEndHeadwall(ctx, floorY, endSign, isUpperL2 = false) {
    const { group, parts, resources, lit } = ctx;
    const wallZ = endSign * END_WALL_Z;
    const inwardFacing = endSign < 0 ? '+z' : '-z';
    const faceZ = wallZ - endSign * 0.015;
    const doorRotY = endSign < 0 ? 0 : Math.PI;

    // 1080p-exact warm-grey 22 mm mosaic headwall (p_26, p_41b, p_42, hd_18, hd_25) — NO invented calligraphy or street map
    parts.greyMosaic.push(
        createMosaicBox(0, floorY + SOFFIT_BOTTOM / 2, wallZ + endSign * 0.18, PLATFORM_HALF_WIDTH * 2, SOFFIT_BOTTOM, 0.36, MOSAIC_TILE),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(PLATFORM_HALF_WIDTH * 2, 0.15, 0.05).translate(0, floorY + 0.075, wallZ - endSign * 0.01),
    );
    // Center recessed double brushed-stainless plant-room door + brushed-stainless transom + vertical D-handles + kickplates (hd_25)
    parts.brushedStainless.push(
        new THREE.BoxGeometry(0.95, 2.22, 0.04).translate(-0.49, floorY + 1.11, faceZ - endSign * 0.01),
        new THREE.BoxGeometry(0.95, 2.22, 0.04).translate(0.49, floorY + 1.11, faceZ - endSign * 0.01),
        new THREE.BoxGeometry(1.96, 0.28, 0.04).translate(0, floorY + 2.45, faceZ - endSign * 0.008),
    );
    parts.steel.push(
        new THREE.BoxGeometry(PLATFORM_HALF_WIDTH * 2, 0.05, 0.06).translate(0, floorY + SOFFIT_BOTTOM - 0.025, wallZ - endSign * 0.02),
        new THREE.BoxGeometry(0.075, 2.6, 0.08).translate(-1.01, floorY + 1.3, faceZ - endSign * 0.018),
        new THREE.BoxGeometry(0.075, 2.6, 0.08).translate(1.01, floorY + 1.3, faceZ - endSign * 0.018),
        new THREE.BoxGeometry(2.1, 0.065, 0.08).translate(0, floorY + 2.27, faceZ - endSign * 0.018),
        new THREE.BoxGeometry(2.1, 0.055, 0.08).translate(0, floorY + 2.61, faceZ - endSign * 0.018),
        new THREE.BoxGeometry(0.9, 0.22, 0.014).translate(-0.49, floorY + 0.14, faceZ - endSign * 0.036),
        new THREE.BoxGeometry(0.9, 0.22, 0.014).translate(0.49, floorY + 0.14, faceZ - endSign * 0.036),
        new THREE.CylinderGeometry(0.014, 0.014, 0.34, 8).translate(-0.1, floorY + 1.04, faceZ - endSign * 0.055),
        new THREE.CylinderGeometry(0.014, 0.014, 0.34, 8).translate(0.1, floorY + 1.04, faceZ - endSign * 0.055),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(0.022, 2.22, 0.048).translate(0, floorY + 1.11, faceZ - endSign * 0.012),
    );
    // Yellow "小心強風 Beware Strong Wind" & "職員專用 STAFF ONLY" steel-door plaques (hd_25)
    parts.platformExtraSigns.push(
        createVerticalQuad(endSign < 0 ? 0.48 : -0.48, floorY + 1.56, faceZ - endSign * 0.038, 0.5, 0.25, inwardFacing, [0.75, 0.875, 1, 1]),
        createVerticalQuad(endSign < 0 ? -0.48 : 0.48, floorY + 1.56, faceZ - endSign * 0.038, 0.4, 0.2, inwardFacing, [0.75, 0.75, 1, 0.875]),
    );

    // Centered North Headwall directional sign pair directly in front of double doors (p_26, hd_15)
    const signs = resources.models.hangingSigns || [];
    if (endSign < 0 && signs.length >= 4) {
        const westSign = isUpperL2 ? signs[2] : signs[0];
        const eastSign = isUpperL2 ? signs[3] : signs[1];
        addClonedModel(group, westSign, -1.04, floorY + 2.58, -END_WALL_Z + 1.65, 0);
        addClonedModel(group, eastSign, 1.04, floorY + 2.58, -END_WALL_Z + 1.65, 0);
    }

    // Symmetrical flanks: diagonal yellow/black hazard alarm boxes, North flush Fire Cabinets (p_26), South twin B.T.M. plant doors (p_41b), outer Fire Cabinets & Train Captain CCTV hoods
    for (const side of [-1, 1]) {
        const lx = side * 1.48;
        parts.steel.push(new THREE.BoxGeometry(0.32, 0.26, 0.045).translate(lx, floorY + 2.08, faceZ - endSign * 0.015));
        parts.platformHdSigns.push(
            createVerticalQuad(lx, floorY + 2.08, faceZ - endSign * 0.042, 0.28, 0.24, inwardFacing, [0.46875, 0.65625, 0.5, 0.6875]),
        );
        parts.concourseEnamel.push(
            new THREE.BoxGeometry(0.095, 0.095, 0.036).translate(lx, floorY + 1.38, faceZ - endSign * 0.018),
        );
        if (endSign > 0) {
            const dx = side * 2.85;
            parts.plinth.push(new THREE.BoxGeometry(0.96, 2.2, 0.022).translate(dx, floorY + 1.1, faceZ - endSign * 0.004));
            parts.brushedStainless.push(
                new THREE.BoxGeometry(0.9, 2.16, 0.038).translate(dx, floorY + 1.08, faceZ - endSign * 0.012),
            );
            parts.steel.push(
                new THREE.BoxGeometry(0.06, 2.22, 0.072).translate(dx - 0.48, floorY + 1.11, faceZ - endSign * 0.018),
                new THREE.BoxGeometry(0.06, 2.22, 0.072).translate(dx + 0.48, floorY + 1.11, faceZ - endSign * 0.018),
                new THREE.BoxGeometry(1.02, 0.06, 0.072).translate(dx, floorY + 2.22, faceZ - endSign * 0.018),
                new THREE.BoxGeometry(0.86, 0.2, 0.014).translate(dx, floorY + 0.13, faceZ - endSign * 0.036),
                new THREE.BoxGeometry(0.11, 0.024, 0.048).translate(dx - side * 0.32, floorY + 1.02, faceZ - endSign * 0.042),
            );
            parts.platformHdSigns.push(
                createVerticalQuad(dx, floorY + 1.54, faceZ - endSign * 0.038, 0.28, 0.28, inwardFacing, [0.25, 0.5625, 0.375, 0.625]),
            );
        } else {
            addHeadwallFlushFireCabinet(parts, side * 2.55, floorY, faceZ, endSign, inwardFacing);
        }
        const fx = side * 5.05;
        addClonedModel(group, resources.models.fireCabinet, fx, floorY, faceZ - endSign * 0.01, doorRotY);
        parts.platformHdSigns.push(
            createVerticalQuad(fx, floorY + 2.38, faceZ - endSign * 0.026, 0.68, 0.22, inwardFacing, [0.5, 0.70996, 0.625, 0.74707]),
            createVerticalQuad(fx, floorY + 1.98, faceZ - endSign * 0.026, 0.68, 0.22, inwardFacing, [0.5, 0.66797, 0.625, 0.70703]),
            createVerticalQuad(fx, floorY + 1.72, faceZ - endSign * 0.026, 0.68, 0.18, inwardFacing, [0.5, 0.62891, 0.625, 0.66504]),
        );
        // Train Captain angled black trapezoidal platform CCTV monitor hoods at all 4 ends (p_41b, p_42, hd_24)
        addClonedModel(group, resources.models.driverCctv, side * 5.25, floorY + SOFFIT_BOTTOM, wallZ - endSign * 1.15, doorRotY);
    }

    const trackW = TRACK_WALL_X - PLATFORM_HALF_WIDTH;
    const portalY = floorY + (TRACK_CEILING_HEIGHT - 1.09) / 2;
    const portalH = TRACK_CEILING_HEIGHT + 1.09;
    for (const side of [-1, 1]) {
        const tx = side * ((PLATFORM_HALF_WIDTH + TRACK_WALL_X) / 2);
        parts.tunnelConcrete.push(
            new THREE.BoxGeometry(trackW, 0.65, 0.4).translate(tx, floorY + TRACK_CEILING_HEIGHT - 0.325, wallZ + endSign * 0.2),
            new THREE.BoxGeometry(0.45, portalH, 0.4).translate(side * (PLATFORM_HALF_WIDTH + 0.22), portalY, wallZ + endSign * 0.2),
            new THREE.BoxGeometry(0.45, portalH, 0.4).translate(side * (TRACK_WALL_X - 0.22), portalY, wallZ + endSign * 0.2),
        );
        parts.plenum.push(
            createVerticalQuad(tx, portalY - 0.2, wallZ + endSign * 0.42, trackW - 0.4, portalH - 0.4, inwardFacing),
        );
        if (lit) {
            parts.lightPanel.push(new THREE.BoxGeometry(0.18, 0.02, 0.48).translate(side * 3.1, floorY + SOFFIT_BOTTOM - 0.01, wallZ - endSign * 0.85));
        }
    }
}

function addWallAedCabinet(parts, x, y, z, facing) {
    const isX = facing === '+x' || facing === '-x';
    const sign = facing === '+x' || facing === '+z' ? 1 : -1;
    const depth = 0.14;
    if (isX) {
        parts.steel.push(new THREE.BoxGeometry(depth, 0.42, 0.56).translate(x + sign * (depth / 2), y, z));
        parts.platformMicrosigns.push(
            createVerticalQuad(x + sign * (depth + 0.008), y, z, 0.5, 0.25, facing, [0.5, 0.5, 0.75, 0.745]),
        );
        return;
    }
    parts.steel.push(new THREE.BoxGeometry(0.56, 0.42, depth).translate(x, y, z + sign * (depth / 2)));
    parts.platformMicrosigns.push(
        createVerticalQuad(x, y, z + sign * (depth + 0.008), 0.5, 0.25, facing, [0.5, 0.5, 0.75, 0.745]),
    );
}

// Giant Mong Kok Neighborhood Street Map with cantilevered brushed-stainless linear top light pelmet & white multi-slat HVAC grille (p_35, p_29)
function addGiantMapWithPelmet(parts, x, y, z, width, height, facing) {
    const sign = facing === '+x' ? 1 : -1;
    addFramedPanel(parts, x, y, z, width, height, facing, [0, 0, 1, 1], 0.028, 0.024, 'mongkokStreetMap');
    const pelmetY = y + height / 2 + 0.14;
    const ventY = y - height / 2 - 0.42;
    parts.steel.push(
        new THREE.BoxGeometry(0.32, 0.042, width + 0.08).translate(x + sign * 0.16, pelmetY, z),
        new THREE.BoxGeometry(0.03, 0.08, 0.04).translate(x + sign * 0.02, pelmetY - 0.04, z - width * 0.36),
        new THREE.BoxGeometry(0.03, 0.08, 0.04).translate(x + sign * 0.02, pelmetY - 0.04, z + width * 0.36),
    );
    parts.lightPanel.push(
        new THREE.BoxGeometry(0.08, 0.014, width - 0.08).translate(x + sign * 0.22, pelmetY - 0.024, z),
    );
    // Authentic white/silver multi-slat recessed ventilation louvre grille below street map (p_29)
    parts.ceilingGroove.push(new THREE.BoxGeometry(0.016, 0.28, 0.62).translate(x + sign * 0.008, ventY, z));
    parts.whiteEnamel.push(
        new THREE.BoxGeometry(0.032, 0.03, 0.68).translate(x + sign * 0.016, ventY + 0.155, z),
        new THREE.BoxGeometry(0.032, 0.03, 0.68).translate(x + sign * 0.016, ventY - 0.155, z),
        new THREE.BoxGeometry(0.032, 0.34, 0.03).translate(x + sign * 0.016, ventY, z - 0.325),
        new THREE.BoxGeometry(0.032, 0.34, 0.03).translate(x + sign * 0.016, ventY, z + 0.325),
    );
    for (let i = 0; i < 6; i++) {
        const sy = ventY - 0.115 + (i / 5) * 0.23;
        parts.whiteEnamel.push(new THREE.BoxGeometry(0.024, 0.014, 0.61).rotateZ(sign * 0.28).translate(x + sign * 0.022, sy, z));
    }
}

// 1080p-exact Mong Kok Through-Car 3-Level Lift Surround: L2 opens SOUTH (+Z, p_19), L3 opens NORTH (-Z, p_31, hd_21)
function addPlatformLiftSurround(parts, floorY, isUpperL2, lit) {
    const liftSign = isUpperL2 ? 1 : -1;
    const faceZ = liftSign * 5.845;
    const facing = isUpperL2 ? '+z' : '-z';
    // Facing the lift doors: Glass+3-stripe flank is ALWAYS on viewer's LEFT; Crimson Priority directory is ALWAYS on viewer's RIGHT!
    const leftX = -liftSign * 1.42;
    const rightX = liftSign * 1.42;
    const priorityUv = isUpperL2 ? [1 / 3, 0, 2 / 3, 1] : [2 / 3, 0, 1, 1];
    const badgeUv = isUpperL2 ? [0.625, 0.5, 0.6875, 0.625] : [0.6875, 0.5, 0.75, 0.625];

    // Full-width sea-green frosted upper transom spanning doors & both flanks (p_19, p_31)
    parts.liftFrostedMint.push(
        createVerticalQuad(leftX, floorY + 1.38, faceZ + liftSign * 0.018, 1.12, 2.58, facing),
        createVerticalQuad(0, floorY + 2.84, faceZ + liftSign * 0.018, 4.02, 0.28, facing),
    );
    for (const stripeY of [1.02, 1.09, 1.16]) {
        parts.redMosaic.push(new THREE.BoxGeometry(1.08, 0.028, 0.012).translate(leftX, floorY + stripeY, faceZ + liftSign * 0.026));
    }
    // Right flank: Level-specific crimson "優先使用 Priority" + L1/L2/L3 directory panel (yellow You Are Here on L2/L3!)
    parts.liftPriorityPanel.push(createVerticalQuad(rightX, floorY + 1.38, faceZ + liftSign * 0.018, 1.12, 2.58, facing, priorityUv));
    // Silver square L2 / L3 transom badge mounted cleanly on left side of lift header beside liftPanel (p_19)
    parts.platformHdSigns.push(createVerticalQuad(-liftSign * 0.74, floorY + 2.52, faceZ + liftSign * 0.036, 0.19, 0.19, facing, badgeUv));

    // Brushed-stainless mullions, flush upper transom rail & cylindrical bottom bumper rails (clear of LIFT indicator!)
    parts.steel.push(
        new THREE.BoxGeometry(0.044, 2.74, 0.04).translate(-2, floorY + 1.4, faceZ + liftSign * 0.02),
        new THREE.BoxGeometry(0.044, 2.74, 0.04).translate(-0.84, floorY + 1.4, faceZ + liftSign * 0.02),
        new THREE.BoxGeometry(0.044, 2.74, 0.04).translate(0.84, floorY + 1.4, faceZ + liftSign * 0.02),
        new THREE.BoxGeometry(0.044, 2.74, 0.04).translate(2, floorY + 1.4, faceZ + liftSign * 0.02),
        new THREE.BoxGeometry(4.06, 0.048, 0.038).translate(0, floorY + 2.76, faceZ + liftSign * 0.016),
        new THREE.BoxGeometry(1.12, 0.052, 0.028).translate(leftX, floorY + 0.86, faceZ + liftSign * 0.026),
        new THREE.BoxGeometry(1.12, 0.052, 0.028).translate(rightX, floorY + 0.56, faceZ + liftSign * 0.026),
        new THREE.CylinderGeometry(0.02, 0.02, 1.04, 8).rotateZ(Math.PI / 2).translate(leftX, floorY + 0.14, faceZ + liftSign * 0.068),
        new THREE.CylinderGeometry(0.02, 0.02, 1.04, 8).rotateZ(Math.PI / 2).translate(rightX, floorY + 0.14, faceZ + liftSign * 0.068),
    );
    // Right-side-only crimson Priority floor strip beside longitudinal charcoal tactile stem (p_19, p_31)
    parts.plinth.push(new THREE.BoxGeometry(1.62, 0.008, 0.48).translate(0, floorY + 0.004, liftSign * 6.18));
    parts.platformExtraSigns.push(
        createFloorDecalQuad(liftSign * 0.58, floorY + 0.006, liftSign * 6.96, 0.92, 0.92, [0.5, 0.5, 0.75, 0.75], isUpperL2 ? 0 : Math.PI),
    );
    // 4 warm recessed round vestibule ceiling downlights directly in front of lift doors (p_19, p_31)
    for (const dx of [-1.1, 1.1]) {
        for (const dz of [6.45, 7.25]) {
            parts.steel.push(new THREE.CylinderGeometry(0.09, 0.09, 0.012, 10).translate(dx, floorY + SOFFIT_BOTTOM - 0.004, liftSign * dz));
            const disc = new THREE.CircleGeometry(0.068, 10).rotateX(Math.PI / 2).translate(dx, floorY + SOFFIT_BOTTOM - 0.012, liftSign * dz);
            parts[lit ? 'lightPanel' : 'soffitPlain'].push(disc);
        }
    }
}

// 1080p-exact L2 North Core 3-tier sea-green frosted glass + 3 vertical brushed-stainless sheets bulkhead (p_20b)
function addL2NorthMachineryBulkhead(group, parts, models, floorY) {
    const faceZ = -5.84;
    // Lower 0.64m & upper 0.48m 3-bay sea-green frosted glass bands + middle 1.66m gleaming vertical brushed-stainless panels
    parts.liftFrostedMint.push(
        createVerticalQuad(0, floorY + 0.47, faceZ - 0.028, 5.32, 0.64, '-z'),
        createVerticalQuad(0, floorY + 2.72, faceZ - 0.028, 5.32, 0.48, '-z'),
    );
    parts.brushedStainless.push(
        new THREE.BoxGeometry(1.75, 1.66, 0.055).translate(-1.78, floorY + 1.63, faceZ - 0.008),
        new THREE.BoxGeometry(1.75, 1.66, 0.055).translate(0, floorY + 1.63, faceZ - 0.008),
        new THREE.BoxGeometry(1.75, 1.66, 0.055).translate(1.78, floorY + 1.63, faceZ - 0.008),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(0.016, 1.66, 0.02).translate(-0.89, floorY + 1.63, faceZ - 0.036),
        new THREE.BoxGeometry(0.016, 1.66, 0.02).translate(0.89, floorY + 1.63, faceZ - 0.036),
    );
    parts.steel.push(
        new THREE.BoxGeometry(5.38, 0.048, 0.084).translate(0, floorY + 0.8, faceZ - 0.014),
        new THREE.BoxGeometry(5.38, 0.048, 0.084).translate(0, floorY + 2.47, faceZ - 0.014),
        new THREE.BoxGeometry(5.38, 0.045, 0.084).translate(0, floorY + 2.96, faceZ - 0.014),
        new THREE.BoxGeometry(0.032, 0.64, 0.072).translate(-0.89, floorY + 0.47, faceZ - 0.014),
        new THREE.BoxGeometry(0.032, 0.64, 0.072).translate(0.89, floorY + 0.47, faceZ - 0.014),
        new THREE.BoxGeometry(0.032, 0.48, 0.072).translate(-0.89, floorY + 2.72, faceZ - 0.014),
        new THREE.BoxGeometry(0.032, 0.48, 0.072).translate(0.89, floorY + 2.72, faceZ - 0.014),
        // Full-width cylindrical brushed-stainless bottom bumper rail
        new THREE.CylinderGeometry(0.022, 0.022, 5.24, 8).rotateZ(Math.PI / 2).translate(0, floorY + 0.16, faceZ - 0.078),
    );
    // Centered portable evaporative air cooler inside thin yellow floor tape outline (p_20b)
    addClonedModel(group, models.airCooler, 0, floorY, -6.32, Math.PI);
    addContactShadow(parts, 0, -6.32, 0.86, 0.56, 0.28, floorY);
    parts.stairYellow.push(
        new THREE.BoxGeometry(1.06, 0.004, 0.028).translate(0, floorY + 0.005, -6.68),
        new THREE.BoxGeometry(0.028, 0.004, 0.72).translate(-0.53, floorY + 0.005, -6.32),
        new THREE.BoxGeometry(0.028, 0.004, 0.72).translate(0.53, floorY + 0.005, -6.32),
    );
}

function addCoreFlushFireCabinet(parts, x, floorY, z, facing) {
    const sign = facing === '+x' ? 1 : -1;
    parts.brushedStainless.push(new THREE.BoxGeometry(0.06, 1.38, 0.96).translate(x + sign * 0.01, floorY + 0.84, z));
    parts.steel.push(
        new THREE.BoxGeometry(0.075, 0.04, 1.02).translate(x + sign * 0.014, floorY + 1.55, z),
        new THREE.BoxGeometry(0.075, 0.04, 1.02).translate(x + sign * 0.014, floorY + 0.13, z),
        new THREE.BoxGeometry(0.075, 1.44, 0.04).translate(x + sign * 0.014, floorY + 0.84, z - 0.49),
        new THREE.BoxGeometry(0.075, 1.44, 0.04).translate(x + sign * 0.014, floorY + 0.84, z + 0.49),
    );
    parts.platformHdSigns.push(
        createVerticalQuad(x + sign * 0.046, floorY + 0.84, z, 0.92, 1.34, facing, [0.375, 0.625, 0.4375, 0.71875]),
        createVerticalQuad(x + sign * 0.025, floorY + 2.34, z, 0.64, 0.2, facing, [0.5, 0.70996, 0.625, 0.74707]),
    );
}

function addPlatformCoreStructure(ctx, floorY, isUpperL2 = false) {
    const { group, parts, resources, lit } = ctx;
    const { models } = resources;
    const liftSign = isUpperL2 ? 1 : -1;
    const liftRotY = isUpperL2 ? 0 : Math.PI;

    parts.greyMosaic.push(createMosaicBox(0, floorY + CEILING_HEIGHT / 2, 0, 5.4, CEILING_HEIGHT, 11.6, MOSAIC_TILE));
    parts.plinth.push(new THREE.BoxGeometry(5.44, 0.15, 11.64).translate(0, floorY + 0.075, 0));
    addContactShadow(parts, 0, 0, 5.4, 11.6, 0.45, floorY);
    for (const cxSign of [-1, 1]) {
        for (const czSign of [-1, 1]) {
            parts.steel.push(
                new THREE.BoxGeometry(0.042, SOFFIT_BOTTOM, 0.042).translate(cxSign * 2.7, floorY + SOFFIT_BOTTOM / 2, czSign * 5.8),
            );
        }
    }

    // Giant white 旺角 Mong Kok calligraphy on West & East cool-grey core walls (u_104)
    parts.signMongKok.push(
        createVerticalQuad(-2.72, floorY + 2.02, -2.8, 2.7, 1.35, '-x'),
        createVerticalQuad(2.72, floorY + 2.02, 2.6, 2.7, 1.35, '+x'),
    );

    // Through-car 3-level KONE passenger lift: L2 opens SOUTH (+Z, p_19), L3 opens NORTH (-Z, p_31, hd_21)
    parts.liftDoors.push(createVerticalQuad(0, floorY + 1.08, liftSign * 5.875, 1.44, 2.16, isUpperL2 ? '+z' : '-z'));
    addClonedModel(group, models.liftPanel, 0, floorY, liftSign * 5.845, liftRotY);
    addPlatformLiftSurround(parts, floorY, isUpperL2, lit);

    // Dual-sided platform directional signs positioned clear of lift transom/badge (z = liftSign * 8.15, p_19, p_31)
    const signs = models.hangingSigns || [];
    if (signs.length >= 4) {
        const westSign = isUpperL2 ? signs[2] : signs[0];
        const eastSign = isUpperL2 ? signs[3] : signs[1];
        addClonedModel(group, westSign, -1.42, floorY + 2.58, liftSign * 8.15, 0);
        addClonedModel(group, eastSign, 1.42, floorY + 2.58, liftSign * 8.15, 0);
    }

    // Authentic flush double-bay brushed-stainless Fire Cabinets (p_06, p_17, p_39), AED, East Help Line & 3-stream recycling bin
    addCoreFlushFireCabinet(parts, 2.7, floorY, 0.2, '+x');
    addCoreFlushFireCabinet(parts, -2.7, floorY, 3.6, '-x');
    addWallAedCabinet(parts, 2.705, floorY + 1.48, -1.15, '+x');
    addClonedModel(group, models.phone, 2.705, floorY + 1.44, 4.6, Math.PI / 2);
    // 3-stream brushed-stainless HK EPD recycling bin tucked cleanly against West grey core wall (p_32)
    addClonedModel(group, models.recyclingBin, -2.9, floorY, -1.85, -Math.PI / 2);

    // NW stainless plant door with B.T.M. + DANGER notices, security card reader & diagonal yellow/black hazard alarm box (p_06, p_29)
    parts.brushedStainless.push(
        new THREE.BoxGeometry(0.055, 2.14, 0.94).translate(-2.72, floorY + 1.07, -4.75),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.08, 2.2, 0.06).translate(-2.725, floorY + 1.1, -5.24),
        new THREE.BoxGeometry(0.08, 2.2, 0.06).translate(-2.725, floorY + 1.1, -4.26),
        new THREE.BoxGeometry(0.08, 0.06, 1.04).translate(-2.725, floorY + 2.17, -4.75),
        new THREE.BoxGeometry(0.045, 0.26, 0.26).translate(-2.722, floorY + 1.92, -3.95),
    );
    parts.plinth.push(new THREE.BoxGeometry(0.032, 0.14, 0.09).translate(-2.72, floorY + 1.24, -4.08));
    parts.platformHdSigns.push(
        createVerticalQuad(-2.754, floorY + 1.48, -4.75, 0.34, 0.34, '-x', [0.25, 0.5, 0.375, 0.625]),
        createVerticalQuad(-2.752, floorY + 1.92, -3.95, 0.24, 0.24, '-x', [0.46875, 0.65625, 0.5, 0.6875]),
    );
    parts.escalatorRedLed.push(new THREE.BoxGeometry(0.03, 0.09, 0.34).translate(-2.735, floorY + 2.34, -4.75));

    // Closed rear core bulkhead & authentic portable air coolers (matching layout.js A3 1:1, NO invented stationKiosk!)
    if (isUpperL2) {
        addL2NorthMachineryBulkhead(group, parts, models, floorY);
        // Cylindrical stainless trash bin tucked beside L2 South Lift left red pillar (p_19)
        addClonedModel(group, models.trashBin, -2.55, floorY, 7.85, 0);
        addContactShadow(parts, -2.55, 7.85, 0.44, 0.44, 0.2, floorY);
    } else {
        // L3 closed South rear face + twin L3 North waiting-hall air coolers flush against pz = -8 pillars (p_31, hd_21)
        parts.signMongKok.push(createVerticalQuad(0, floorY + 2, 5.84, 2.65, 1.32, '+z'));
        addClonedModel(group, models.airCooler, -3.3, floorY, -8.88, Math.PI);
        addClonedModel(group, models.airCooler, 3.3, floorY, -8.88, Math.PI);
        addContactShadow(parts, -3.3, -8.88, 0.84, 0.52, 0.26, floorY);
        addContactShadow(parts, 3.3, -8.88, 0.84, 0.52, 0.26, floorY);
    }

    // Twin sculpted white/red-cushion hourglass benches nestled against East grey-mosaic core wall (hd_06, u_052)
    if (models.bench) {
        addClonedModel(group, models.bench, 2.91, floorY, -2.85, Math.PI / 2);
        addClonedModel(group, models.bench, 2.91, floorY, -4.05, Math.PI / 2);
        addContactShadow(parts, 2.94, -3.45, 0.44, 2.35, 0.24, floorY);
    }

    // Giant Mong Kok Neighborhood Street Maps with cantilevered stainless linear light pelmets & white HVAC grilles (p_35, p_29)
    addGiantMapWithPelmet(parts, -2.705, floorY + 1.54, 0.8, 1.72, 1.1, '-x');
    addGiantMapWithPelmet(parts, 2.705, floorY + 1.72, -3.45, 1.72, 1.06, '+x');
}

function addHeroPlatformExtras(ctx, floorY) {
    const { group, parts, resources } = ctx;
    const { models } = resources;
    const faceZ = PILLAR_SIZE_Z / 2;

    parts.steel.push(new THREE.BoxGeometry(0.21, 0.24, 0.008).translate(PILLAR_X, floorY + 2.28, faceZ + 0.004));
    parts.plinth.push(new THREE.BoxGeometry(0.195, 0.092, 0.007).translate(PILLAR_X, floorY + 1.82, faceZ + 0.004));
    parts.pillarPanels.push(
        createVerticalQuad(PILLAR_X, floorY + 2.28, faceZ + 0.011, 0.19, 0.22, '+z', [0.5, 0, 0.75, 0.5]),
    );
    parts.baffle.push(
        new THREE.BoxGeometry(0.072, 0.072, 0.014).translate(PILLAR_X - 0.052, floorY + 1.82, faceZ + 0.012),
        new THREE.BoxGeometry(0.072, 0.072, 0.014).translate(PILLAR_X + 0.052, floorY + 1.82, faceZ + 0.012),
    );
    // 1080p-exact L3 portable air cooler sits on bare terrazzo (NO thick orange floor tape box — p_31, hd_21, hd_27)
    addClonedModel(group, models.airCooler, -2.65, floorY, -1.25, 0);
    addContactShadow(parts, -2.65, -1.25, 0.86, 0.56, 0.3, floorY);
    const railX = PILLAR_X - PILLAR_SIZE_X / 2 - 0.14;
    addClonedModel(group, models.railing, railX, floorY, -1.5, Math.PI / 2);
    addContactShadow(parts, railX, -1.5, 0.24, 1.88, 0.22, floorY);
    addClonedModel(group, models.ceilingMonitor, 3.92, floorY + 2.66, -2.1, 0);
    // Track-facing Help Line + Emergency Train Stop safety clusters on platform columns
    addClonedModel(group, models.phone, PILLAR_X + PILLAR_SIZE_X / 2 + 0.008, floorY + 1.15, 0, Math.PI / 2);
    addClonedModel(group, models.phone, -PILLAR_X - PILLAR_SIZE_X / 2 - 0.008, floorY + 1.15, -8, -Math.PI / 2);
}

function addPillarWifiAndSwitch(parts, px, faceZ, sign, floorY) {
    const facing = sign > 0 ? '+z' : '-z';
    parts.steel.push(new THREE.BoxGeometry(0.21, 0.24, 0.008).translate(px, floorY + 2.28, faceZ + sign * 0.004));
    parts.plinth.push(new THREE.BoxGeometry(0.195, 0.092, 0.007).translate(px, floorY + 1.82, faceZ + sign * 0.004));
    parts.pillarPanels.push(
        createVerticalQuad(px, floorY + 2.28, faceZ + sign * 0.011, 0.19, 0.22, facing, [0.5, 0, 0.75, 0.5]),
    );
    parts.baffle.push(
        new THREE.BoxGeometry(0.072, 0.072, 0.014).translate(px - 0.052, floorY + 1.82, faceZ + sign * 0.012),
        new THREE.BoxGeometry(0.072, 0.072, 0.014).translate(px + 0.052, floorY + 1.82, faceZ + sign * 0.012),
    );
}

// 1080p-exact compact square black hanging Help Point "?" cube with white B&W speaking-head+question pictogram (p_19, p_29, p_36, hd_27)
function addHelpLineHangingFlag(parts, px, pz, side, floorY) {
    const fx = px + side * 0.52;
    const fy = floorY + 2.66;
    const uv = [0.25, 0.625, 0.375, 0.75];
    parts.plinth.push(
        new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6).translate(fx, fy + 0.22, pz),
        new THREE.BoxGeometry(0.28, 0.28, 0.08).translate(fx, fy, pz),
    );
    parts.platformHdSigns.push(
        createVerticalQuad(fx, fy, pz + 0.044, 0.25, 0.25, '+z', uv),
        createVerticalQuad(fx, fy, pz - 0.044, 0.25, 0.25, '-z', uv),
    );
}

const EMERGENCY_PHONE_CZS = new Set([-3, 0, 2, 3]);
const PILLAR_HD_POSTERS = [
    ['platformHdSigns', [0, 0.75, 0.25, 1]], // 隨時為你提供協助 We're here to help (2928 4220 + 鐵仔 — p_44)
    ['platformHdSigns', [0.25, 0.75, 0.5, 1]], // 緊握扶手 左右企穩 安全要緊 (p_27, hd_16)
    ['platformHdSigns', [0.5, 0.75, 0.75, 1]], // Modern blue-header 小心月台空隙 (p_01)
    ['platformExtraSigns', [0.5, 0.75, 0.75, 1]], // 列車緊急疏散篇 (hd_18, p_26)
];

function addCoreColumnPanels(parts, px, pz, side, floorY, isUpperL2, faceZ, panelTarget, benchPlacements) {
    // Mirror layout.js A3: inward pillar benches sit ONLY on the closed bulkhead end (L2 pz = -8, L3 pz = +8)
    const isClosedBulkheadSide = (isUpperL2 && pz < 0) || (!isUpperL2 && pz > 0);
    if (isClosedBulkheadSide) {
        const benchX = PILLAR_X - PILLAR_SIZE_X / 2 - 0.21;
        const bx = side * benchX;
        benchPlacements.push([bx, floorY, pz, side < 0 ? Math.PI / 2 : -Math.PI / 2]);
        addContactShadow(parts, bx, pz, 0.48, 1.06, 0.26, floorY);
    }
    const outSign = pz < 0 ? -1 : 1;
    // L2 South Lift right pillar carries paired side-by-side safety posters (p_19)
    if (isUpperL2 && pz > 0 && side > 0) {
        addFramedPanel(parts, px - 0.19, floorY + 1.54, pz + faceZ, 0.34, 0.44, '+z', [0.5, 0.75, 0.75, 1], 0.016, 0.016, 'platformExtraSigns');
        addFramedPanel(parts, px + 0.19, floorY + 1.54, pz + faceZ, 0.34, 0.44, '+z', [0, 0.75, 0.25, 1], 0.016, 0.016, 'platformHdSigns');
    } else {
        const [target, uv] = PILLAR_HD_POSTERS[(side > 0 ? 0 : 3)];
        addFramedPanel(parts, px, floorY + 1.56, pz + outSign * faceZ, 0.54, 0.54, outSign < 0 ? '-z' : '+z', uv, 0.02, 0.018, target);
    }
    addFramedPanel(parts, px, floorY + 1.56, pz - outSign * faceZ, 0.44, 0.54, outSign < 0 ? '+z' : '-z', [0.5, 0.5, 0.75, 1], 0.02, 0.018, panelTarget);
    addPillarMicroFixtures(parts, px, pz + outSign * faceZ, outSign, floorY);
}

function addEndColumnPanels(parts, cz, px, side, floorY, faceZ, panelTarget) {
    if (cz === STATION_MAX_CZ) {
        // South headwall flanking crimson columns carry 列車緊急疏散篇 Evacuating from the train (p_41b, NO retro yellow-foot poster!)
        addFramedPanel(parts, px, floorY + 1.56, 8 - faceZ, 0.56, 0.56, '-z', [0.5, 0.75, 0.75, 1], 0.022, 0.02, 'platformExtraSigns');
    } else {
        addFramedPanel(parts, px, floorY + 1.56, 8 - faceZ, 0.44, 0.54, '-z', [0.5, 0.5, 0.75, 1], 0.02, 0.018, panelTarget);
    }
    if (cz === STATION_MIN_CZ && side < 0) {
        // Zone 1 Car 1 North crimson column right of 2016 esc carries 緊握扶手 左右企穩 安全要緊 (p_27, hd_16)
        addFramedPanel(parts, px, floorY + 1.58, 8 + faceZ, 0.56, 0.56, '+z', [0.25, 0.75, 0.5, 1], 0.022, 0.02, 'platformHdSigns');
    } else if ((cz + (side > 0 ? 1 : 0)) % 2 === 0) {
        const [target, uv] = PILLAR_HD_POSTERS[Math.abs(cz + (side > 0 ? 1 : 0)) % PILLAR_HD_POSTERS.length];
        addFramedPanel(parts, px, floorY + 1.58, 8 + faceZ, 0.56, 0.56, '+z', uv, 0.022, 0.02, target);
    } else {
        addFramedPanel(parts, px, floorY + 1.54, 8 + faceZ, 0.58, 1.12, '+z', [0.75, 0, 1, 1], 0.022, 0.02, panelTarget);
    }
    addPillarMicroFixtures(parts, px, 8 + faceZ, 1, floorY);
}

function addStandardColumnFrontFace(parts, cz, px, pz, side, floorY, faceZ, uv, panelTarget) {
    // North Headwall flanking columns (cz=-4, pz=-8) carry 列車緊急疏散篇 with NO Wi-Fi above (p_26, hd_18)
    if (cz === STATION_MIN_CZ && pz === -8) {
        addFramedPanel(parts, px, floorY + 1.56, pz + faceZ, 0.56, 0.56, '+z', [0.5, 0.75, 0.75, 1], 0.022, 0.02, 'platformExtraSigns');
        return;
    }
    if ((cz + (pz === 0 ? 1 : 0) + (side > 0 ? 1 : 0)) % 3 === 0) {
        const [target, posterUv] = PILLAR_HD_POSTERS[Math.abs(cz * 2 + (side > 0 ? 1 : 0)) % PILLAR_HD_POSTERS.length];
        addFramedPanel(parts, px, floorY + 1.52, pz + faceZ, 0.56, 0.56, '+z', posterUv, 0.022, 0.02, target);
        addPillarWifiAndSwitch(parts, px, pz + faceZ, 1, floorY);
        return;
    }
    addFramedPanel(parts, px, floorY + 1.54, pz + faceZ, 0.62, 1.32, '+z', uv, 0.024, 0.022, panelTarget);
    addPillarMicroFixtures(parts, px, pz + faceZ, 1, floorY);
}

function addStandardColumnNorthFace(parts, cz, px, pz, side, floorY, faceZ, uv, panelTarget) {
    // Zone 1 L3 North 2016 escalator right red pillar carries blue 緊握扶手 左右企穩 安全要緊 facing North (-z, p_27, hd_16)
    if (cz === STATION_MIN_CZ && pz === 0 && side < 0) {
        addFramedPanel(parts, px, floorY + 1.56, pz - faceZ, 0.56, 0.56, '-z', [0.25, 0.75, 0.5, 1], 0.022, 0.02, 'platformHdSigns');
        addPillarWifiAndSwitch(parts, px, pz - faceZ, -1, floorY);
        return;
    }
    if (cz === 0 && pz === -8 && side > 0) {
        // Hero North-East red pillar carries 隨時為你提供協助 2928 4220 + 鐵仔 mascot (p_44)
        addFramedPanel(parts, px, floorY + 1.56, pz - faceZ, 0.58, 0.58, '-z', [0, 0.75, 0.25, 1], 0.022, 0.02, 'platformHdSigns');
        addPillarMicroFixtures(parts, px, pz - faceZ, -1, floorY);
        return;
    }
    addFramedPanel(parts, px, floorY + 1.54, pz - faceZ, 0.62, 1.32, '-z', uv, 0.024, 0.022, panelTarget);
}

function addColumnTrackSideFixture(ctx, px, pz, side, floorY, isHeroFrontCol) {
    const { group, parts, cz, resources } = ctx;
    if (pz !== 0) return;
    // Track-facing Help Line + Emergency Train Stop + B&W "?" cube (hd_09, hd_27) OR standalone pill 緊急停車掣 (p_16)
    if (EMERGENCY_PHONE_CZS.has(cz) && !isHeroFrontCol) {
        addClonedModel(group, resources.models.phone, px + side * (PILLAR_SIZE_X / 2 + 0.008), floorY + 1.15, pz, side > 0 ? Math.PI / 2 : -Math.PI / 2);
        addHelpLineHangingFlag(parts, px, pz, side, floorY);
        return;
    }
    if (cz === -2 || cz === 1) {
        const stopX = px + side * (PILLAR_SIZE_X / 2 + 0.018);
        parts.steel.push(new THREE.BoxGeometry(0.028, 0.34, 0.2).translate(stopX, floorY + 1.34, pz));
        parts.platformHdSigns.push(
            createVerticalQuad(stopX + side * 0.018, floorY + 1.34, pz, 0.18, 0.32, side > 0 ? '+x' : '-x', [0.375, 0.5, 0.5, 0.625]),
        );
    }
}

function addSinglePlatformColumn(ctx, side, pz, floorY, isUpperL2, benchPlacements) {
    const { parts, cz, archetype } = ctx;
    const isZone1FlushRed = cz === STATION_MIN_CZ && !isUpperL2 && side < 0 && pz === 0;
    const px = isZone1FlushRed ? -2.98 : side * PILLAR_X;
    const sizeX = isZone1FlushRed ? 1.59 : PILLAR_SIZE_X;
    addPillarWithPlinth(parts, px, pz, floorY, sizeX, PILLAR_SIZE_Z);
    const panelTarget = isUpperL2 ? 'pillarPanelsL2' : 'pillarPanels';
    const faceZ = PILLAR_SIZE_Z / 2;
    const faceX = sizeX / 2 + 0.012;
    const benchX = PILLAR_X - PILLAR_SIZE_X / 2 - 0.21;
    const isHeroFrontCol = archetype === 'station_hero' && !isUpperL2 && side > 0 && pz === 0;

    // Larger authentic 旺角 Mong Kok calligraphy facing the tracks on every red bullnose column (p_32c, hd_18)
    parts.signMongKok.push(createVerticalQuad(px + side * faceX, floorY + 1.9, pz, 1.06, 0.53, side > 0 ? '+x' : '-x'));

    if (archetype === 'station_core') {
        addCoreColumnPanels(parts, px, pz, side, floorY, isUpperL2, faceZ, panelTarget, benchPlacements);
        return;
    }
    if (pz === 8) {
        addEndColumnPanels(parts, cz, px, side, floorY, faceZ, panelTarget);
        if (cz === STATION_MAX_CZ && !isPointNearAnyLinkOnFloor(cz, pz, floorY, 1.5)) {
            // South headwall flanking columns carry authentic inward benches (p_41b, P20)
            const bx = side * benchX;
            benchPlacements.push([bx, floorY, pz, side < 0 ? Math.PI / 2 : -Math.PI / 2]);
            addContactShadow(parts, bx, pz, 0.48, 1.06, 0.26, floorY);
        }
        return;
    }

    const uv = side < 0 ? [0, 0, 0.25, 1] : [0.25, 0, 0.5, 1];
    addStandardColumnNorthFace(parts, cz, px, pz, side, floorY, faceZ, uv, panelTarget);
    if (!isHeroFrontCol) {
        addStandardColumnFrontFace(parts, cz, px, pz, side, floorY, faceZ, uv, panelTarget);
    }
    addColumnTrackSideFixture(ctx, px, pz, side, floorY, isHeroFrontCol);

    const allowBenchZ = pz === 0 || Math.abs(cz) <= 2;
    if (allowBenchZ && !isPointNearAnyLinkOnFloor(cz, pz, floorY, 1.5)) {
        const bx = side * benchX;
        benchPlacements.push([bx, floorY, pz, side < 0 ? Math.PI / 2 : -Math.PI / 2]);
        addContactShadow(parts, bx, pz, 0.48, 1.06, 0.26, floorY);
    }
}

function shouldSkipPlatformColumn(cz, side, pz, isUpperL2, allOpenings) {
    const floorY = isUpperL2 ? Y_L2 : Y_L3;
    if (isReplacedByStructuralPier(cz, side, pz, floorY)) return true;
    const px = side * PILLAR_X;
    return overlapsAnyOpening(px - 0.65, px + 0.65, pz - 0.75, pz + 0.75, allOpenings, 0.25);
}

// Iconic L2 open-top 1.10 m bullnose grey-mosaic half-wall twin-bench alcove with chunky 1.02 m framing piers + header lintel (hd_06, cz=+3)
function addL2HalfWallBenchAlcove(parts, floorY, benchPlacements) {
    const wallX = 0;
    const wallZ = 0;
    const wallLen = 2.66;
    const pierSize = 1.02;
    addSolidParapetSegment(parts, wallX, wallZ, wallLen, floorY, true, 1, true);
    for (const endSign of [-1, 1]) {
        const pz = wallZ + endSign * (wallLen / 2 + pierSize / 2);
        addGreyMosaicPierWithPlinth(parts, wallX, pz, floorY, pierSize, pierSize);
    }
    // Overhead 22 mm grey-mosaic structural lintel tying the two framing piers cleanly (hd_06)
    parts.greyMosaic.push(createMosaicBox(wallX, floorY + 2.83, wallZ, pierSize, 0.34, wallLen + 0.08, MOSAIC_TILE));
    const northPierZ = wallZ - wallLen / 2 - pierSize / 2;
    parts.signMongKok.push(
        createVerticalQuad(wallX + pierSize / 2 + 0.015, floorY + 2.16, northPierZ, 0.82, 0.41, '+x'),
        createVerticalQuad(wallX - pierSize / 2 - 0.015, floorY + 2.16, northPierZ, 0.82, 0.41, '-x'),
    );
    benchPlacements.push([wallX + 0.52, floorY, wallZ - 0.62, Math.PI / 2], [wallX + 0.52, floorY, wallZ + 0.62, Math.PI / 2]);
    addContactShadow(parts, wallX + 0.54, wallZ, 0.48, 2.35, 0.24, floorY);
}

// Recessed North-facing (-z) full-height 22 mm grey-mosaic B.C.F. machine-room wall & West framing pier RIGHT behind the North-Mid bullnose parapet (hd_11, p_23, P08!)
function addNorthMidExpressFramingWalls(parts, cz) {
    if (cz === -3) {
        const frontZ = 11.2; // world z = -60.8 (only 1.8 m behind the -62.6 parapet bullnose, exact hd_11!)
        const bx = 2.18;
        parts.greyMosaic.push(createMosaicBox(bx, Y_L2 + SOFFIT_BOTTOM / 2, 11.6, 2.14, SOFFIT_BOTTOM, 0.8, MOSAIC_TILE));
        parts.plinth.push(new THREE.BoxGeometry(2.18, 0.14, 0.82).translate(bx, Y_L2 + 0.07, 11.6));
        // Recessed stainless double B.C.F. / 安全帽 / 小心碰頭 door + red 3014 indicator directly behind left parapet lip
        const doorX = 2.02;
        parts.brushedStainless.push(new THREE.BoxGeometry(1.48, 1.84, 0.044).translate(doorX, Y_L2 + 0.96, frontZ - 0.014));
        parts.steel.push(
            new THREE.BoxGeometry(1.56, 0.055, 0.074).translate(doorX, Y_L2 + 1.9, frontZ - 0.018),
            new THREE.BoxGeometry(0.055, 1.9, 0.074).translate(doorX - 0.76, Y_L2 + 0.96, frontZ - 0.018),
            new THREE.BoxGeometry(0.055, 1.9, 0.074).translate(doorX + 0.76, Y_L2 + 0.96, frontZ - 0.018),
            new THREE.BoxGeometry(0.028, 0.18, 0.05).translate(doorX - 0.08, Y_L2 + 1.02, frontZ - 0.036),
            new THREE.BoxGeometry(0.028, 0.18, 0.05).translate(doorX + 0.08, Y_L2 + 1.02, frontZ - 0.036),
        );
        parts.plinth.push(new THREE.BoxGeometry(0.018, 1.82, 0.048).translate(doorX, Y_L2 + 0.96, frontZ - 0.02));
        parts.platformExtraSigns.push(
            createVerticalQuad(doorX, Y_L2 + 1.38, frontZ - 0.044, 1.06, 0.92, '-z', [0.25, 0.75, 0.5, 1]),
        );
        // White square 3014 alarm box with red center LED & top red 3014 label (hd_11)
        parts.whiteEnamel.push(new THREE.BoxGeometry(0.15, 0.15, 0.028).translate(doorX + 0.36, Y_L2 + 2.1, frontZ - 0.016));
        parts.escalatorRedLed.push(
            new THREE.BoxGeometry(0.056, 0.056, 0.032).translate(doorX + 0.36, Y_L2 + 2.1, frontZ - 0.02),
            new THREE.BoxGeometry(0.15, 0.048, 0.024).translate(doorX + 0.36, Y_L2 + 2.25, frontZ - 0.016),
        );
        // Massive West (-X) foreground bullnose grey-mosaic framing pier abutting right parapet corner (p_23, hd_11)
        addGreyMosaicPierWithPlinth(parts, -2.03, 11.6, Y_L2, 1.84, 0.8, SOFFIT_BOTTOM, 0.055);
        // Authentic dark architectural bronze recessed horizontal-slat soffit + bright transverse fluorescent bar (hd_11!)
        parts.baffleDark.push(new THREE.BoxGeometry(2.3, 0.1, 0.8).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.03, 11.6));
        parts.plinth.push(new THREE.BoxGeometry(2.26, 0.018, 0.03).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.082, 11.24));
        parts.lightPanel.push(new THREE.BoxGeometry(1.78, 0.02, 0.12).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.088, 11.62));
        return;
    }
    if (cz === -2) {
        // Continuation of East B.C.F. machine-room wall + West foreground & rear framing piers + dark bronze chute soffit
        parts.greyMosaic.push(createMosaicBox(2.18, Y_L2 + SOFFIT_BOTTOM / 2, -10.4, 2.14, SOFFIT_BOTTOM, 3.2, MOSAIC_TILE));
        parts.plinth.push(new THREE.BoxGeometry(2.18, 0.14, 3.22).translate(2.18, Y_L2 + 0.07, -10.4));
        addGreyMosaicPierWithPlinth(parts, -2.03, -11.6, Y_L2, 1.84, 0.8, SOFFIT_BOTTOM, 0.055);
        addGreyMosaicPierWithPlinth(parts, -1.98, -7.9, Y_L2, 1.74, 1.4, SOFFIT_BOTTOM, 0.068);
        parts.baffleDark.push(new THREE.BoxGeometry(2.3, 0.1, 4.6).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.03, -9.7));
        for (const lz of [-11.3, -10.1, -8.9]) {
            parts.plinth.push(new THREE.BoxGeometry(2.24, 0.018, 0.03).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.082, lz));
        }
        for (const lz of [-10.7, -8.4]) {
            parts.lightPanel.push(new THREE.BoxGeometry(1.78, 0.02, 0.12).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.088, lz));
        }
    }
}

// Zone 4 South side-by-side escalator massive framing piers, overhead lintel, vertical TWL route board & L3 enclosure (p_09, p_38)
function addZone4StructuralPiers(parts, floorY, isUpperL2) {
    if (isUpperL2) {
        for (const sz of [-9.35, 9.35]) {
            const outSign = Math.sign(sz);
            const faceDir = outSign > 0 ? '+z' : '-z';
            addGreyMosaicPierWithPlinth(parts, -2.48, sz, floorY, 1.15, 1.15);
            addGreyMosaicPierWithPlinth(parts, 2.48, sz, floorY, 1.15, 1.15);
            // Continuous 22 mm grey-mosaic overhead structural lintel tying both piers across BOTH escalator lanes (p_09)
            parts.greyMosaic.push(createMosaicBox(0, floorY + 2.83, sz, 3.84, 0.34, 0.96, MOSAIC_TILE));
            // Tall white vertical TWL transfer route board (↙ ② 往中環 / ④ 往黃埔) mounted on the East grey pier (p_09)
            addFramedPanel(parts, 2.48, floorY + 1.56, sz + outSign * 0.58, 0.56, 1.12, faceDir, [0.875, 0.75, 1, 1], 0.022, 0.02, 'platformHdSigns');
            addEscalatorSilverLightbox(parts, 1.9, floorY + 1.56, sz, 0.56, 0.82, '-x', ESCALATOR_POSTER_UVS[outSign > 0 ? 1 : 3]);
        }
        return;
    }
    // L3 Zone 4 framing grey piers beside BOTH East L3->L2 escalator mouths (North z=-9.35 facing wide cz=+1 hall per p_38, South z=+1.45)
    addGreyMosaicPierWithPlinth(parts, 2.48, -9.35, floorY, 1.12, 1.15);
    addGreyMosaicPierWithPlinth(parts, 2.48, 1.45, floorY, 1.08, 1.1);
    parts.greyMosaic.push(
        createMosaicBox(0.95, floorY + 2.84, -9.35, 2.04, 0.32, 0.92, MOSAIC_TILE),
        createMosaicBox(-0.95, floorY + SOFFIT_BOTTOM / 2, -5.5, 1.75, SOFFIT_BOTTOM, 7.4, MOSAIC_TILE),
        createMosaicBox(-0.95, floorY + SOFFIT_BOTTOM / 2, 5.5, 1.75, SOFFIT_BOTTOM, 7.4, MOSAIC_TILE),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(1.78, 0.14, 7.42).translate(-0.95, floorY + 0.07, -5.5),
        new THREE.BoxGeometry(1.78, 0.14, 7.42).translate(-0.95, floorY + 0.07, 5.5),
    );
    addContactShadow(parts, -0.95, -5.5, 1.75, 7.4, 0.24, floorY);
    addContactShadow(parts, -0.95, 5.5, 1.75, 7.4, 0.24, floorY);
    // Sleek 2-bar brushed-stainless crowd guardrails flanking L3 Zone 4 escalator mouths (p_38!)
    addTwoBarTubularGuardrail(parts, 1.92, -10.55, -9.5, floorY);
    addTwoBarTubularGuardrail(parts, 0.04, -10.55, -9.5, floorY);
    addTwoBarTubularGuardrail(parts, 1.92, 0.45, 1.45, floorY);
    addTwoBarTubularGuardrail(parts, 0.04, 0.45, 1.45, floorY);
}

function addPlatformZoneStructuralPiers(parts, cz, floorY, isUpperL2) {
    if (isUpperL2 && (cz === -3 || cz === -2)) {
        addNorthMidExpressFramingWalls(parts, cz);
    }
    // Zone 3 L2 Central Express landing twin massive bullnose grey-mosaic pillars (hd_03, P02!)
    if (cz === 0 && isUpperL2) {
        addGreyMosaicPierWithPlinth(parts, -2.42, 2.35, floorY, 1, 1);
        addGreyMosaicPierWithPlinth(parts, 2.42, 2.35, floorY, 1, 1);
        // Subtle brushed-stainless trim post kissing the right balustrade of esc_central_west_l2_l1 (hd_03)
        parts.brushedStainless.push(new THREE.BoxGeometry(0.08, 1.24, 0.1).translate(-1.89, floorY + 0.62, 1.82));
    }
    // Zone 3B Exit C2 L2 massive bullnose grey-mosaic framing piers + 2-bar crowd guardrail (p_16)
    if (cz === 1 && isUpperL2) {
        addGreyMosaicPierWithPlinth(parts, 2.5, 7.6, floorY, 1, 1);
        addGreyMosaicPierWithPlinth(parts, -0.45, 7.6, floorY, 0.8, 1);
        addGreyMosaicPierWithPlinth(parts, -2.5, -6.6, floorY, 1, 1);
        parts.greyMosaic.push(createMosaicBox(1.1, floorY + 2.84, 7.6, 2.15, 0.32, 0.88, MOSAIC_TILE));
        addTwoBarTubularGuardrail(parts, 0.14, 7.65, 8.85, floorY);
        addTwoBarTubularGuardrail(parts, 2.04, 7.65, 8.85, floorY);
        parts.signMongKok.push(createVerticalQuad(3.01, floorY + 2.04, 7.6, 0.72, 0.36, '+x'));
    }
    if (cz === 2) {
        addZone4StructuralPiers(parts, floorY, isUpperL2);
    }
}

function addPlatformFurnitureExtras(ctx, floorY, isUpperL2, allOpenings) {
    const { group, parts, cz, archetype, resources } = ctx;
    if (archetype === 'station_hero' && !isUpperL2) {
        addHeroPlatformExtras(ctx, floorY);
        addHelpLineHangingFlag(parts, PILLAR_X, 0, 1, floorY);
        if (resources.models.recyclingBin) {
            addClonedModel(group, resources.models.recyclingBin, PILLAR_X - 0.72, floorY, -8.85, Math.PI);
            addContactShadow(parts, PILLAR_X - 0.72, -8.85, 0.96, 0.44, 0.22, floorY);
        }
    } else if (archetype === 'station_hero' && isUpperL2) {
        const railX = -PILLAR_X - PILLAR_SIZE_X / 2 + 0.14;
        addClonedModel(group, resources.models.railing, railX, floorY, 1.5, Math.PI / 2);
        addContactShadow(parts, railX, 1.5, 0.24, 1.88, 0.22, floorY);
    }
    if (archetype !== 'station_core' && !overlapsAnyOpening(-3.1, -2.1, -9.2, -8.3, allOpenings)) {
        // Keep cz=+1 L3 North Express #5 foreground open (hd_27) by tucking recycling bin beside z=0 column instead
        const binZ = cz === 1 && !isUpperL2 ? 0.85 : -8.8;
        const binModel = (cz === 1 || cz === -2) && resources.models.recyclingBin ? resources.models.recyclingBin : resources.models.trashBin;
        addClonedModel(group, binModel, -PILLAR_X + 0.78, floorY, binZ, 0);
        addContactShadow(parts, -PILLAR_X + 0.78, binZ, 0.62, 0.46, 0.22, floorY);
    }
}

function addPlatformColumnsAndFurniture(ctx, floorY, isUpperL2, zMin, zMax, allOpenings) {
    const { group, parts, cz, archetype, resources } = ctx;
    const benchPlacements = [];

    for (const pz of PILLAR_Z_POSITIONS) {
        if (pz < zMin + 0.9 || pz > zMax - 0.9) continue;
        if (archetype === 'station_core' && pz === 0) continue;
        for (const side of [-1, 1]) {
            if (shouldSkipPlatformColumn(cz, side, pz, isUpperL2, allOpenings)) continue;
            addSinglePlatformColumn(ctx, side, pz, floorY, isUpperL2, benchPlacements);
        }
    }

    addPlatformZoneStructuralPiers(parts, cz, floorY, isUpperL2);

    if (cz === 3 && isUpperL2) {
        addL2HalfWallBenchAlcove(parts, floorY, benchPlacements);
    }
    addInstancedModelGroup(group, resources.models.bench, benchPlacements, getPropCullFloor(0, floorY));
    addPlatformFurnitureExtras(ctx, floorY, isUpperL2, allOpenings);
}

const CAR_DOOR_DECAL_UVS = [
    [0.75, 0.6875, 0.875, 0.75], // 1-1 0000
    [0.875, 0.6875, 1, 0.75], // 2-5 wheelchair
    [0.75, 0.625, 0.875, 0.6875], // 3-5
    [0.875, 0.625, 1, 0.6875], // 4-2
    [0.75, 0.5625, 0.875, 0.625], // 5-3 0000
    [0.875, 0.5625, 1, 0.625], // 6-1
    [0.75, 0.5, 0.875, 0.5625], // 7-3 wheelchair
    [0.875, 0.5, 1, 0.5625], // 8-3 wheelchair
];

function addPlatformPsdBays(group, parts, models, cz, floorY, isUpperL2, zMin, zMax) {
    const westPsdModel = isUpperL2 ? (models.psdP1 || models.psdRed) : models.psdRed;
    const eastPsdModel = isUpperL2 ? (models.psdP3 || models.psdGreen) : models.psdGreen;
    const bayOffset = (PSD_BAY_WIDTH * PSD_BAYS_PER_CHUNK) / 2;
    const westPlacements = [];
    const eastPlacements = [];
    const carIdxBase = Math.max(0, Math.min(7, STATION_MAX_CZ - cz));
    for (let bay = 0; bay < PSD_BAYS_PER_CHUNK; bay++) {
        const bz = -bayOffset + (bay + 0.5) * PSD_BAY_WIDTH;
        if (bz + PSD_BAY_WIDTH / 2 <= zMin || bz - PSD_BAY_WIDTH / 2 >= zMax) continue;
        westPlacements.push([-PLATFORM_HALF_WIDTH, floorY, bz, Math.PI / 2]);
        eastPlacements.push([PLATFORM_HALF_WIDTH, floorY, bz, -Math.PI / 2]);
        // Compact translucent sequential car-door codes cleanly inside upper fixed glass corner (never straddling mullions!)
        const uv = CAR_DOOR_DECAL_UVS[(carIdxBase + (bay >= 3 ? 1 : 0)) % CAR_DOOR_DECAL_UVS.length];
        parts.platformHdSigns.push(
            createVerticalQuad(-PLATFORM_HALF_WIDTH + 0.028, floorY + 2.02, bz + 1.48, 0.16, 0.08, '+x', uv),
            createVerticalQuad(PLATFORM_HALF_WIDTH - 0.028, floorY + 2.02, bz - 1.48, 0.16, 0.08, '-x', uv),
        );
    }
    addInstancedModelGroup(group, westPsdModel, westPlacements);
    addInstancedModelGroup(group, eastPsdModel, eastPlacements);
}

const SIDE_EXIT_SIGN_ARCHETYPES = new Set(['station_core', 'station_north_mid', 'station_south_gates', 'station_argyle_hall']);
const LIFT_APPROACH_CZS = new Set([-3, -2, 0, 1]);

function addMidPlatformLiftSigns(group, extra, cz, floorY, levelTransferSign) {
    // 1080p-exact Lift wayfinding: arrowless at cz = -1 (p_19/p_31), directional ↑ approaching, U-turn ↷ past lift (p_03/p_22)
    if (cz === -1 && extra.liftNoArrow) {
        addClonedModel(group, extra.liftNoArrow, -4.72, floorY + 2.6, -0.8, 0);
        addClonedModel(group, extra.liftNoArrow, 4.72, floorY + 2.6, -0.8, 0);
        return;
    }
    if (LIFT_APPROACH_CZS.has(cz) && extra.lift) {
        const liftRot = cz >= 0 ? 0 : Math.PI;
        addClonedModel(group, extra.lift, -4.72, floorY + 2.6, -0.8, liftRot);
        addClonedModel(group, extra.lift, 4.72, floorY + 2.6, -0.8, liftRot);
        return;
    }
    if (extra.exitEscStair) addClonedModel(group, extra.exitEscStair, -4.72, floorY + 2.6, -0.8, 0);
    if (levelTransferSign) addClonedModel(group, levelTransferSign, 4.72, floorY + 2.6, -0.8, 0);
}

function addPlatformHangingSigns(group, models, cz, floorY, isUpperL2, lit, ceilOpenings, archetype) {
    const signs = models.hangingSigns || [];
    const extra = models.hangingSignsExtra || {};
    if (signs.length < 8) return;
    let westSign = signs[7];
    if (lit) {
        westSign = isUpperL2 ? signs[2] : signs[0];
    }
    const eastSign = isUpperL2 ? signs[3] : signs[1];

    // Skip center z=-4 pair at North End (cz=-4) so Zone 1 open stair & 2016 escalator stay unobstructed (North Headwall carries centered pair at z=-8.85)
    if (cz !== STATION_MIN_CZ && !overlapsAnyOpening(-1.8, 1.8, -4.4, -3.6, ceilOpenings)) {
        addClonedModel(group, westSign, -0.96, floorY + 2.6, -4, 0);
        addClonedModel(group, eastSign, 0.96, floorY + 2.6, -4, 0);
    }
    addClonedModel(group, eastSign, 4.72, floorY + 2.6, -8, 0);
    addClonedModel(group, westSign, -4.72, floorY + 2.6, -8, 0);

    const levelTransferSign = isUpperL2 ? extra.lowerPlatform : extra.upperPlatform;
    addMidPlatformLiftSigns(group, extra, cz, floorY, levelTransferSign);

    if (SIDE_EXIT_SIGN_ARCHETYPES.has(archetype)) {
        addClonedModel(group, extra.exitEscStair || signs[4], -4.72, floorY + 2.6, 4.4, 0);
        addClonedModel(group, levelTransferSign || signs[5], 4.72, floorY + 2.6, 4.4, 0);
    }
    // Zone 1 Car 1 North (hd_16): flanking aisle sign pairs [出 EXIT][esc][stair] + platform route on BOTH sides facing North
    if (cz === STATION_MIN_CZ && !isUpperL2) {
        addClonedModel(group, extra.exitEscStair || signs[4], 4.18, floorY + 2.58, -2.7, 0);
        addClonedModel(group, eastSign, 5.26, floorY + 2.58, -2.7, 0);
        addClonedModel(group, extra.exitEscStair || signs[4], -4.18, floorY + 2.58, -2.7, 0);
        addClonedModel(group, westSign, -5.26, floorY + 2.58, -2.7, 0);
    }
    // Zone 4 South L2 (p_09): flanking Central ② / Whampoa ④ lower-platform transfer signs cleanly inside outer aisles
    if (cz === 2 && isUpperL2 && levelTransferSign) {
        for (const sz of [-10.1, 10.1]) {
            const rot = sz > 0 ? 0 : Math.PI;
            addClonedModel(group, levelTransferSign, -4.35, floorY + 2.58, sz, rot);
            addClonedModel(group, levelTransferSign, 4.35, floorY + 2.58, sz, rot);
        }
    }
}

const EXTRA_MONITOR_CZS = new Set([-4, -2, 2, 4]);

function addPlatformPropsAndSigns(ctx, floorY, isUpperL2, zMin, zMax, ceilOpenings) {
    const { group, parts, cz, archetype, lit, resources } = ctx;
    const { models } = resources;

    addPlatformPsdBays(group, parts, models, cz, floorY, isUpperL2, zMin, zMax);

    // Only spawn parked M-Trains on far north/south station ends (|cz| === 4) so primary chunks stay station-focused
    if (models.trainCar && Math.abs(cz) === STATION_MAX_CZ) {
        const trainSide = (cz > 0 ? 1 : -1) * (isUpperL2 ? -1 : 1);
        addClonedModel(group, models.trainCar, trainSide * TRACK_CENTER_OFFSET, floorY, 0, trainSide > 0 ? Math.PI : 0);
    }

    addPlatformHangingSigns(group, models, cz, floorY, isUpperL2, lit, ceilOpenings, archetype);

    // 4 platform-specific bright white/sky-blue MTR PIDS: L2 West P1 / East P3, L3 West P2 / East P4 (p_02, p_11, p_28, p_39)
    const pids = models.pidMonitors || {};
    const westPid = (isUpperL2 ? pids.p1 : pids.p2) || models.pidMonitor;
    const eastPid = (isUpperL2 ? pids.p3 : pids.p4) || models.pidMonitor;
    if (cz !== STATION_MIN_CZ) {
        addClonedModel(group, eastPid, 4.72, floorY + 2.58, -5.8, 0);
    }
    addClonedModel(group, westPid, -4.72, floorY + 2.58, 2.6, 0);
    if (EXTRA_MONITOR_CZS.has(cz)) {
        addClonedModel(group, models.ceilingMonitor, 3.92, floorY + 2.66, -2.1, 0);
    }
    addClonedModel(group, models.clock, 4.18, floorY + 2.58, -3.4, 0);
    addClonedModel(group, models.clock, -4.18, floorY + 2.58, -4.5, 0);
    addClonedModel(group, models.platformFan, 3.9, floorY + 2.98, -4.2, Math.PI);
    addClonedModel(group, models.platformFan, -3.9, floorY + 2.98, 4.2, 0);
    if (cz === 1 && !isUpperL2) {
        addClonedModel(group, models.clock, 4.18, floorY + 2.58, 4.2, 0);
        addClonedModel(group, models.platformFan, 3.9, floorY + 2.98, 3.4, Math.PI);
    }
    // Paired ceiling CCTV domes on soffit beams (p_26, hd_18) + sleek hanging black aisle CCTV dome boxes (p_18, p_32)
    addClonedModel(group, models.cctv, -PILLAR_X - 0.16, floorY + SOFFIT_BOTTOM, -4, 0);
    addClonedModel(group, models.cctv, -PILLAR_X + 0.16, floorY + SOFFIT_BOTTOM, -4, 0);
    addClonedModel(group, models.cctv, PILLAR_X - 0.16, floorY + SOFFIT_BOTTOM, 4, 0);
    addClonedModel(group, models.cctv, PILLAR_X + 0.16, floorY + SOFFIT_BOTTOM, 4, 0);
    if (Math.abs(cz) <= 1 && models.cctvAisle) {
        addClonedModel(group, models.cctvAisle, -5.25, floorY + SOFFIT_BOTTOM, 0.8, 0);
        addClonedModel(group, models.cctvAisle, 5.25, floorY + SOFFIT_BOTTOM, 0.8, Math.PI);
    }
}

function buildPlatformLevel(ctx, floorY, isUpperL2) {
    const { parts, cx, cz, archetype, lit } = ctx;
    const { zMin, zMax } = getStationZBounds(cz);
    const floorOpenings = getFloorOpenings(cx, cz, floorY) || [];
    const upperFloorY = isUpperL2 ? Y_L1 : Y_L2;
    const ceilOpenings = getFloorOpenings(cx, cz, upperFloorY) || [];
    const allOpenings = [...floorOpenings, ...ceilOpenings];
    const links = getChunkVerticalLinks(cx, cz) || [];

    addSlottedHorizontalSlab(parts, -PLATFORM_HALF_WIDTH, PLATFORM_HALF_WIDTH, zMin, zMax, floorY, 0, floorOpenings, 'terrazzo', {
        facingUp: true,
        tileScale: TERRAZZO_TILE,
    });
    addPlatformFloorDetails(parts, cz, floorY, isUpperL2, zMin, zMax, floorOpenings, archetype, links);
    addPlatformTransverseCeiling(ctx, floorY, zMin, zMax, ceilOpenings);
    addPsdEndPiers(parts, cz, floorY, zMin, zMax, lit);
    addTrackTunnels(parts, floorY, cx, cz, lit, isUpperL2 ? 1 : 0);

    if (cz === STATION_MIN_CZ) addPlatformEndHeadwall(ctx, floorY, -1, isUpperL2);
    if (cz === STATION_MAX_CZ) addPlatformEndHeadwall(ctx, floorY, 1, isUpperL2);

    if (archetype === 'station_core') {
        addPlatformCoreStructure(ctx, floorY, isUpperL2);
    }
    addPlatformColumnsAndFurniture(ctx, floorY, isUpperL2, zMin, zMax, allOpenings);
    addPlatformPropsAndSigns(ctx, floorY, isUpperL2, zMin, zMax, ceilOpenings);
}

// ============================================================================
// B. REAL WALKABLE VERTICAL LINKS (4.6 m Escalators & 26-Step Stairwells)
// ============================================================================

function addSolidParapetSegment(parts, x, z, len, toY, alongZ, outerDir = 0, omitRail = false) {
    const wallW = 0.18;
    const plinthH = 0.12;
    const totalWallH = omitRail ? 1.04 : 1.0;
    const copingW = 0.22;
    const copingH = omitRail ? 0.032 : 0.045;
    const copingY = toY + totalWallH + copingH / 2;
    const railH = 0.12;
    const railY = toY + totalWallH + copingH + railH;
    const stanchionCount = Math.max(2, Math.round(len / 1.5));

    if (alongZ) {
        if (outerDir !== 0) {
            parts.plinth.push(
                new THREE.BoxGeometry(0.024, plinthH, len).translate(x + outerDir * (wallW / 2 + 0.008), toY + plinthH / 2, z),
            );
        }
        parts.greyMosaic.push(createMosaicBox(x, toY + totalWallH / 2, z, wallW, totalWallH, len, MOSAIC_TILE));
        if (omitRail) {
            // Smooth rounded bullnose 22 mm grey-mosaic parapet cap with NO raised chrome rail (hd_03, hd_11)
            parts.greyMosaic.push(
                new THREE.CylinderGeometry(wallW / 2, wallW / 2, len, 10).rotateX(Math.PI / 2).translate(x, toY + totalWallH, z),
            );
        } else {
            parts.steel.push(
                new THREE.BoxGeometry(copingW, copingH, len + 0.04).translate(x, copingY, z),
                new THREE.CylinderGeometry(0.022, 0.022, len, 8).rotateX(Math.PI / 2).translate(x, railY, z),
            );
            for (let k = 0; k <= stanchionCount; k++) {
                const sz = z - len / 2 + 0.08 + (k / stanchionCount) * Math.max(0.1, len - 0.16);
                parts.steel.push(
                    new THREE.CylinderGeometry(0.032, 0.032, 0.012, 8).translate(x, copingY + copingH / 2 + 0.006, sz),
                    new THREE.CylinderGeometry(0.015, 0.015, railH, 8).translate(x, copingY + copingH / 2 + railH / 2, sz),
                );
            }
        }
        if (outerDir !== 0) {
            addContactShadow(parts, x + outerDir * (wallW / 2 + 0.14), z, 0.24, len + 0.12, 0.06, toY);
        }
        return;
    }

    if (outerDir !== 0) {
        parts.plinth.push(
            new THREE.BoxGeometry(len, plinthH, 0.024).translate(x, toY + plinthH / 2, z + outerDir * (wallW / 2 + 0.008)),
        );
    }
    parts.greyMosaic.push(createMosaicBox(x, toY + totalWallH / 2, z, len, totalWallH, wallW, MOSAIC_TILE));
    if (omitRail) {
        parts.greyMosaic.push(
            new THREE.CylinderGeometry(wallW / 2, wallW / 2, len, 10).rotateZ(Math.PI / 2).translate(x, toY + totalWallH, z),
        );
    } else {
        parts.steel.push(
            new THREE.BoxGeometry(len + 0.04, copingH, copingW).translate(x, copingY, z),
            new THREE.CylinderGeometry(0.022, 0.022, len, 8).rotateZ(Math.PI / 2).translate(x, railY, z),
        );
        for (let k = 0; k <= stanchionCount; k++) {
            const sx = x - len / 2 + 0.08 + (k / stanchionCount) * Math.max(0.1, len - 0.16);
            parts.steel.push(
                new THREE.CylinderGeometry(0.032, 0.032, 0.012, 8).translate(sx, copingY + copingH / 2 + 0.006, z),
                new THREE.CylinderGeometry(0.015, 0.015, railH, 8).translate(sx, copingY + copingH / 2 + railH / 2, z),
            );
        }
    }
    if (outerDir !== 0) {
        addContactShadow(parts, x, z + outerDir * (wallW / 2 + 0.14), len + 0.12, 0.24, 0.06, toY);
    }
}

// Authentic Mong Kok 1.05 m solid 22 mm grey-mosaic parapet wall (L1 uses smooth rounded bullnose except Like Water rail)
function addUpperOpeningBalustrade(
    parts,
    xMin,
    xMax,
    zStart,
    zEnd,
    toY,
    pairedSide = null,
    { keepBackRail = false, keepAllRails = false, withBlackPrivacyGlass = false } = {},
) {
    const dir = Math.sign(zEnd - zStart) || 1;
    const zMin = Math.min(zStart, zEnd);
    const zMax = Math.max(zStart, zEnd);
    const spanZ = zMax - zMin;
    const midZ = (zMin + zMax) / 2;
    const sideLen = spanZ + 0.36;
    const isL1 = toY >= Y_L1 - 0.1;
    const omitSideRail = isL1 && !keepAllRails;

    if (pairedSide !== 'east') {
        const leftX = xMin - 0.16;
        addSolidParapetSegment(parts, leftX, midZ, sideLen, toY, true, -1, omitSideRail);
        if (withBlackPrivacyGlass && isL1) {
            parts.blackPrivacyGlass.push(createVerticalQuad(leftX, toY + 1.38, midZ, sideLen - 0.24, 0.62, '-x'));
            parts.plinth.push(new THREE.BoxGeometry(0.036, 0.045, sideLen - 0.2).translate(leftX, toY + 1.07, midZ));
            parts.steel.push(new THREE.BoxGeometry(0.032, 0.022, sideLen - 0.22).translate(leftX, toY + 1.7, midZ));
        }
    }
    if (pairedSide !== 'west') {
        const rightX = xMax + 0.16;
        addSolidParapetSegment(parts, rightX, midZ, sideLen, toY, true, 1, omitSideRail);
        if (withBlackPrivacyGlass && isL1) {
            parts.blackPrivacyGlass.push(createVerticalQuad(rightX, toY + 1.38, midZ, sideLen - 0.24, 0.62, '+x'));
            parts.plinth.push(new THREE.BoxGeometry(0.036, 0.045, sideLen - 0.2).translate(rightX, toY + 1.07, midZ));
            parts.steel.push(new THREE.BoxGeometry(0.032, 0.022, sideLen - 0.22).translate(rightX, toY + 1.7, midZ));
        }
    }

    const backZ = zStart - dir * 0.16;
    const backX0 = pairedSide === 'east' ? 0 : xMin - 0.25;
    const backX1 = pairedSide === 'west' ? 0 : xMax + 0.25;
    addSolidParapetSegment(parts, (backX0 + backX1) / 2, backZ, backX1 - backX0, toY, false, -dir, isL1 && !keepBackRail && !keepAllRails);
}

function addEscalatorSilverLightbox(parts, x, y, z, width, height, facing, uvRect) {
    const sign = facing === '+x' ? 1 : -1;
    const depth = 0.045;
    const bezel = 0.028;
    const outerW = width + bezel * 2;
    const outerH = height + bezel * 2;
    parts.steel.push(
        new THREE.BoxGeometry(depth, bezel, outerW).translate(x + sign * (depth / 2), y + height / 2 + bezel / 2, z),
        new THREE.BoxGeometry(depth, bezel, outerW).translate(x + sign * (depth / 2), y - height / 2 - bezel / 2, z),
        new THREE.BoxGeometry(depth, outerH, bezel).translate(x + sign * (depth / 2), y, z - width / 2 - bezel / 2),
        new THREE.BoxGeometry(depth, outerH, bezel).translate(x + sign * (depth / 2), y, z + width / 2 + bezel / 2),
    );
    parts.plinth.push(new THREE.BoxGeometry(depth * 0.5, height, width).translate(x + sign * (depth * 0.25), y, z));
    parts.escalatorPosters.push(createVerticalQuad(x + sign * (depth * 0.85), y, z, width, height, facing, uvRect));
}

function pushArcPoints(pts, cs, ch, radius, a0, a1, segs, skipFirst = false) {
    for (let i = skipFirst ? 1 : 0; i <= segs; i++) {
        const a = a0 + (i / segs) * (a1 - a0);
        pts.push([cs + Math.cos(a) * radius, ch + Math.sin(a) * radius]);
    }
}

function sampleEscalatorDeckCurve(run, rise, slopeAngle, railHeight) {
    const rElbow = 0.9;
    const tElbow = rElbow * Math.tan(slopeAngle / 2);
    const sNose = 0.68;
    const pts = [[-sNose, railHeight]];
    pushArcPoints(pts, -tElbow, railHeight + rElbow, rElbow, -Math.PI / 2, -Math.PI / 2 + slopeAngle, 6, false);
    pushArcPoints(pts, run + tElbow, rise + railHeight - rElbow, rElbow, Math.PI / 2 + slopeAngle, Math.PI / 2, 6, false);
    pts.push([run + sNose, rise + railHeight]);
    return pts;
}

function sampleEscalatorHandrailPath(run, rise, slopeAngle) {
    const railH = 0.9;
    const rNose = 0.24;
    const sNose = 0.68;
    const pts = [[-0.46, railH - rNose * 2]];
    // Smooth 180° rounded front newel nose curving around lower entry up onto landing deck
    pushArcPoints(pts, -sNose, railH - rNose, rNose, -Math.PI / 2, -1.5 * Math.PI, 8, false);
    const deckPts = sampleEscalatorDeckCurve(run, rise, slopeAngle, railH);
    for (let i = 1; i < deckPts.length; i++) pts.push(deckPts[i]);
    // Smooth 180° rounded upper newel nose curving back underneath into upper entry guard
    pushArcPoints(pts, run + sNose, rise + railH - rNose, rNose, Math.PI / 2, -Math.PI / 2, 8, true);
    pts.push([run + 0.46, rise + railH - rNose * 2]);
    return pts;
}

function createIndexedSweptHandrail(bx, fromY, zStart, dir, pts, halfW = 0.044, halfH = 0.026) {
    const ringSegs = 8;
    const cols = ringSegs + 1;
    const rows = pts.length;
    const positions = new Float32Array(rows * cols * 3);
    const normals = new Float32Array(rows * cols * 3);
    const uvs = new Float32Array(rows * cols * 2);
    const indices = [];
    let arcLen = 0;

    for (let k = 0; k < rows; k++) {
        const [s, h] = pts[k];
        if (k > 0) arcLen += Math.hypot(s - pts[k - 1][0], h - pts[k - 1][1]);
        const pPrev = pts[Math.max(0, k - 1)];
        const pNext = pts[Math.min(rows - 1, k + 1)];
        const ds = pNext[0] - pPrev[0];
        const dh = pNext[1] - pPrev[1];
        const len = Math.hypot(ds, dh) || 1;
        const ts = ds / len;
        const th = dh / len;
        const ns = -th;
        const nh = ts;

        for (let j = 0; j < cols; j++) {
            const phi = (j / ringSegs) * Math.PI * 2;
            const cp = Math.cos(phi);
            const sp = Math.sin(phi);
            const lx = cp * halfW;
            const ln = sp * halfH;
            const idx = k * cols + j;
            positions[idx * 3] = bx + lx;
            positions[idx * 3 + 1] = fromY + h + ln * nh;
            positions[idx * 3 + 2] = zStart + dir * (s + ln * ns);

            const nx = cp / halfW;
            const ny = (sp / halfH) * nh;
            const nz = dir * (sp / halfH) * ns;
            const nLen = Math.hypot(nx, ny, nz) || 1;
            normals[idx * 3] = nx / nLen;
            normals[idx * 3 + 1] = ny / nLen;
            normals[idx * 3 + 2] = nz / nLen;
            uvs[idx * 2] = j / ringSegs;
            uvs[idx * 2 + 1] = arcLen;
        }
    }
    for (let k = 0; k < rows - 1; k++) {
        for (let j = 0; j < ringSegs; j++) {
            const a = k * cols + j;
            const b = a + cols;
            if (dir > 0) {
                indices.push(a, a + 1, b + 1, a, b + 1, b);
            } else {
                indices.push(a, b + 1, a + 1, a, b, b + 1);
            }
        }
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    return geom;
}

function pushQuadStripVertex(buf, x, y, z, nx, ny, nz, u, v) {
    buf.pos.push(x, y, z);
    buf.norm.push(nx, ny, nz);
    buf.uv.push(u, v);
}

function createIndexedBalustradeBody(bx, fromY, zStart, dir, topPts, botPts, halfW = 0.094) {
    const n = topPts.length;
    const buf = { pos: [], norm: [], uv: [], idx: [] };

    // Left (-X) & Right (+X) solid brushed-stainless balustrade side panels
    for (const side of [-1, 1]) {
        const base = buf.pos.length / 3;
        const x = bx + side * halfW;
        for (let k = 0; k < n; k++) {
            const [s, hTop] = topPts[k];
            const [, hBot] = botPts[k];
            const z = zStart + dir * s;
            pushQuadStripVertex(buf, x, fromY + hBot, z, side, 0, 0, s * 0.5, hBot * 0.5);
            pushQuadStripVertex(buf, x, fromY + hTop, z, side, 0, 0, s * 0.5, hTop * 0.5);
        }
        const flip = (side > 0) === (dir > 0);
        for (let k = 0; k < n - 1; k++) {
            const b0 = base + k * 2;
            const t0 = b0 + 1;
            const b1 = b0 + 2;
            const t1 = b0 + 3;
            if (flip) {
                buf.idx.push(b0, t0, t1, b0, t1, b1);
            } else {
                buf.idx.push(b0, t1, t0, b0, b1, t1);
            }
        }
    }

    // Continuous brushed-stainless top decking crown directly beneath curved black handrail
    const topBase = buf.pos.length / 3;
    for (let k = 0; k < n; k++) {
        const [s, hTop] = topPts[k];
        const pPrev = topPts[Math.max(0, k - 1)];
        const pNext = topPts[Math.min(n - 1, k + 1)];
        const ds = pNext[0] - pPrev[0];
        const dh = pNext[1] - pPrev[1];
        const len = Math.hypot(ds, dh) || 1;
        const ny = ds / len;
        const nz = -dir * (dh / len);
        const z = zStart + dir * s;
        pushQuadStripVertex(buf, bx - halfW, fromY + hTop, z, 0, ny, nz, 0, s * 0.5);
        pushQuadStripVertex(buf, bx + halfW, fromY + hTop, z, 0, ny, nz, 1, s * 0.5);
    }
    for (let k = 0; k < n - 1; k++) {
        const l0 = topBase + k * 2;
        const r0 = l0 + 1;
        const l1 = l0 + 2;
        const r1 = l0 + 3;
        if (dir > 0) {
            buf.idx.push(l0, l1, r1, l0, r1, r0);
        } else {
            buf.idx.push(l0, r1, l1, l0, r0, r1);
        }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(buf.norm, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
    geom.setIndex(buf.idx);
    return geom;
}

// Authentic Mong Kok OTIS/Schindler curved brushed-stainless balustrades + smoothly rounded 180° tubular black handrails (hd_01, hd_03, p_09, hd_16)
function addEscalatorBalustradeLine(parts, bx, fromY, toY, zStart, zEnd, dir, slopeAngle, slopeLen, arrivesL1 = false) {
    const run = Math.abs(zEnd - zStart);
    const rise = toY - fromY;
    const midY = (fromY + toY) / 2;
    const midZ = (zStart + zEnd) / 2;
    const rotX = -dir * slopeAngle;

    // 1. Smooth continuous curved black rubber handrail (180° rounded front/rear bullnose + smooth circular elbow transitions)
    const handrailPts = sampleEscalatorHandrailPath(run, rise, slopeAngle);
    parts.handrailBlack.push(createIndexedSweptHandrail(bx, fromY, zStart, dir, handrailPts, 0.044, 0.026));

    // 2. Solid brushed-stainless curved balustrade body + rounded semicircular stainless bullnose newel drums
    const deckTopPts = sampleEscalatorDeckCurve(run, rise, slopeAngle, 0.872);
    const tanSlope = Math.tan(slopeAngle);
    const deckBotPts = deckTopPts.map(([s]) => [s, Math.max(0.08, Math.min(rise + 0.08, s * tanSlope + 0.04))]);
    parts.brushedStainless.push(
        createIndexedBalustradeBody(bx, fromY, zStart, dir, deckTopPts, deckBotPts, 0.094),
        // Smooth semicircular brushed-stainless bullnose drums nested skin-tight inside the 180° rounded handrail loops
        new THREE.CylinderGeometry(0.214, 0.214, 0.186, 12).rotateZ(Math.PI / 2).translate(bx, fromY + 0.66, zStart - dir * 0.68),
        new THREE.CylinderGeometry(0.214, 0.214, 0.186, 12).rotateZ(Math.PI / 2).translate(bx, toY + 0.66, zEnd + dir * 0.68),
        // Grounded stainless newel lower plinth housings (flush down to dark floor toe-kick — zero floating!)
        new THREE.BoxGeometry(0.194, 0.44, 0.56).translate(bx, fromY + 0.3, zStart - dir * 0.52),
        new THREE.BoxGeometry(0.194, 0.44, 0.56).translate(bx, toY + 0.3, zEnd + dir * 0.52),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(0.204, 0.18, slopeLen + 0.16).rotateX(rotX).translate(bx, midY + 0.08, midZ),
        new THREE.BoxGeometry(0.202, 0.08, 0.62).translate(bx, fromY + 0.04, zStart - dir * 0.5),
        new THREE.BoxGeometry(0.202, 0.08, 0.62).translate(bx, toY + 0.04, zEnd + dir * 0.5),
        // Black rubber handrail entry-guard collars where the curved loop tucks cleanly back inside the newel
        new THREE.BoxGeometry(0.11, 0.09, 0.06).translate(bx, fromY + 0.42, zStart - dir * 0.68),
        new THREE.BoxGeometry(0.11, 0.09, 0.06).translate(bx, toY + 0.42, zEnd + dir * 0.68),
    );

    // 3. Compact flush 0.064 m boarding LED indicators inset on curved stainless front/rear newel noses + amber skirt strip
    parts.escalatorGreenLed.push(
        new THREE.BoxGeometry(0.064, 0.064, 0.02).translate(bx, fromY + 0.34, zStart - dir * 0.805),
    );
    parts[arrivesL1 ? 'lightPanel' : 'escalatorGreenLed'].push(
        new THREE.BoxGeometry(0.064, 0.064, 0.02).translate(bx, toY + 0.34, zEnd + dir * 0.805),
    );
    parts.escalatorAmberLed.push(
        new THREE.BoxGeometry(0.204, 0.016, slopeLen).rotateX(rotX).translate(bx, midY + 0.06, midZ),
    );
    // Authentic yellow top-deck caution stickers & compact red emergency stop housings on horizontal stainless deck (hd_03!)
    parts.stairYellow.push(
        new THREE.BoxGeometry(0.056, 0.008, 0.32).translate(bx, fromY + 0.878, zStart - dir * 0.46),
        new THREE.BoxGeometry(0.056, 0.008, 0.32).translate(bx, toY + 0.878, zEnd + dir * 0.46),
    );
    parts.concourseEnamel.push(
        new THREE.BoxGeometry(0.055, 0.046, 0.055).translate(bx, fromY + 0.896, zStart - dir * 0.24),
        new THREE.BoxGeometry(0.055, 0.046, 0.055).translate(bx, toY + 0.896, zEnd + dir * 0.24),
    );
    // Crisp 6-icon MTR Escalator Safety Decal Plates on inner/outer flanks of lower & upper newels
    for (const faceSign of [-1, 1]) {
        const decalX = bx + faceSign * 0.102;
        const decalFacing = faceSign > 0 ? '+x' : '-x';
        parts.platformExtraSigns.push(
            createVerticalQuad(decalX, fromY + 0.46, zStart - dir * 0.46, 0.24, 0.24, decalFacing, [0, 0.75, 0.25, 1]),
            createVerticalQuad(decalX, toY + 0.46, zEnd + dir * 0.46, 0.24, 0.24, decalFacing, [0, 0.75, 0.25, 1]),
        );
    }
}

function addSingleEscalatorStatusBox(parts, cx, ceilingY, boxZ, isAllow, dropY = 0.42) {
    const boxY = ceilingY - dropY;
    // Sleek brushed-stainless casing + recessed matte-black dual-sided indicator face + twin ceiling suspension rods
    parts.steel.push(
        new THREE.BoxGeometry(0.56, 0.3, 0.11).translate(cx, boxY, boxZ),
        new THREE.CylinderGeometry(0.012, 0.012, dropY - 0.14, 8).translate(cx - 0.18, boxY + (dropY + 0.14) / 2, boxZ),
        new THREE.CylinderGeometry(0.012, 0.012, dropY - 0.14, 8).translate(cx + 0.18, boxY + (dropY + 0.14) / 2, boxZ),
    );
    parts.plinth.push(new THREE.BoxGeometry(0.5, 0.24, 0.118).translate(cx, boxY, boxZ));
    for (const faceSign of [-1, 1]) {
        const faceZ = boxZ + faceSign * 0.063;
        if (isAllow) {
            // Crisp centered white upward arrow (↑) matching ref_mongkok_escalator.jpg
            parts.lightPanel.push(
                new THREE.BoxGeometry(0.036, 0.15, 0.006).translate(cx, boxY - 0.01, faceZ),
                new THREE.BoxGeometry(0.036, 0.105, 0.006).rotateZ(-Math.PI / 4).translate(cx - 0.036, boxY + 0.036, faceZ),
                new THREE.BoxGeometry(0.036, 0.105, 0.006).rotateZ(Math.PI / 4).translate(cx + 0.036, boxY + 0.036, faceZ),
            );
        } else {
            // Crisp centered glowing red cross (✕) matching p_09, p_16, p_38
            parts.escalatorRedLed.push(
                new THREE.BoxGeometry(0.036, 0.18, 0.006).rotateZ(Math.PI / 4).translate(cx, boxY, faceZ),
                new THREE.BoxGeometry(0.036, 0.18, 0.006).rotateZ(-Math.PI / 4).translate(cx, boxY, faceZ),
            );
        }
    }
}

function addEscalatorOverheadStatusBoxes(parts, link, dir) {
    const { fromY, toY, xMin, xMax, zStart, zEnd, cz = 0 } = link;
    const width = xMax - xMin;
    const midX = (xMin + xMax) / 2;
    // Zone 4 South L2/L3 & Zone 3B C2 mouths show authentic red X no-entry box on down-running escalator mouths (p_09, p_16, p_38)
    const lowerIsAllow = !(cz === 2 || (cz === 1 && Math.abs(fromY - Y_L2) < 0.1));
    const lanes = width < 2.2 ? [[midX, lowerIsAllow]] : [[midX - width / 4, true], [midX + width / 4, false]];
    // Zone 4 & Zone 3B L2 mouths pull the red X box cleanly in front of the grey-mosaic overhead lintel (p_09, p_16, p_38!)
    const hasOverheadLintel = cz === 2 || (cz === 1 && Math.abs(fromY - Y_L2) < 0.1);
    const lowerOffset = hasOverheadLintel ? 0.65 : 0.22;
    const lowerDrop = hasOverheadLintel ? 0.66 : 0.42;
    for (const [laneX, isAllow] of lanes) {
        if (link.id !== 'esc_central_express_l3_l1' && !link.openOuterBalustrade) {
            addSingleEscalatorStatusBox(parts, laneX, fromY + CEILING_HEIGHT, zStart - dir * lowerOffset, isAllow, lowerDrop);
        }
        // On Zone 4 L2 East downwards lane (toY === Y_L2), the [train | ② 中環 | ④ 黃埔] sign takes the header instead of a status box (p_09)
        if (!(cz === 2 && Math.abs(toY - Y_L2) < 0.1)) {
            addSingleEscalatorStatusBox(parts, laneX, toY + CEILING_HEIGHT, zEnd + dir * 0.12, !isAllow);
        }
    }
}

function addHvacLouvreGrille(parts, x, y, z, width, height, facing) {
    const isX = facing === '+x' || facing === '-x';
    const sign = facing === '+x' || facing === '+z' ? 1 : -1;
    const frameW = 0.022;
    const slats = 5;
    if (isX) {
        parts.plinth.push(new THREE.BoxGeometry(0.018, height, width).translate(x + sign * 0.01, y, z));
        parts.steel.push(
            new THREE.BoxGeometry(0.028, frameW, width + frameW * 2).translate(x + sign * 0.014, y + height / 2 + frameW / 2, z),
            new THREE.BoxGeometry(0.028, frameW, width + frameW * 2).translate(x + sign * 0.014, y - height / 2 - frameW / 2, z),
            new THREE.BoxGeometry(0.028, height, frameW).translate(x + sign * 0.014, y, z - width / 2 - frameW / 2),
            new THREE.BoxGeometry(0.028, height, frameW).translate(x + sign * 0.014, y, z + width / 2 + frameW / 2),
        );
        for (let i = 0; i < slats; i++) {
            const sy = y - height / 2 + ((i + 0.5) / slats) * height;
            parts.steel.push(new THREE.BoxGeometry(0.024, 0.012, width - 0.02).translate(x + sign * 0.018, sy, z));
        }
        return;
    }
    parts.plinth.push(new THREE.BoxGeometry(width, height, 0.018).translate(x, y, z + sign * 0.01));
    parts.steel.push(
        new THREE.BoxGeometry(width + frameW * 2, frameW, 0.028).translate(x, y + height / 2 + frameW / 2, z + sign * 0.014),
        new THREE.BoxGeometry(width + frameW * 2, frameW, 0.028).translate(x, y - height / 2 - frameW / 2, z + sign * 0.014),
        new THREE.BoxGeometry(frameW, height, 0.028).translate(x - width / 2 - frameW / 2, y, z + sign * 0.014),
        new THREE.BoxGeometry(frameW, height, 0.028).translate(x + width / 2 + frameW / 2, y, z + sign * 0.014),
    );
    for (let i = 0; i < slats; i++) {
        const sy = y - height / 2 + ((i + 0.5) / slats) * height;
        parts.steel.push(new THREE.BoxGeometry(width - 0.02, 0.012, 0.024).translate(x, sy, z + sign * 0.018));
    }
}

function addEscalatorStepsAndDecks(parts, link, dir, run, rise, slopeAngle, slopeLen) {
    const { fromY, toY, xMin, xMax, zStart, zEnd } = link;
    const width = xMax - xMin;
    const midX = (xMin + xMax) / 2;
    const midY = (fromY + toY) / 2;
    const midZ = (zStart + zEnd) / 2;
    const steps = Math.max(24, Math.round(24 * (rise / FLOOR_PITCH)));
    const stepRun = run / steps;
    const stepRise = rise / steps;
    const singleLane = width < 2.2;
    const flightW = singleLane ? Math.max(0.95, width - 0.44) : Math.max(0.85, (width - 0.62) / 2);
    const flightOffsets = singleLane ? [midX] : [midX - width / 4, midX + width / 4];

    for (let s = 0; s < steps; s++) {
        const sz = zStart + dir * (s + 0.5) * stepRun;
        const zFront = zStart + dir * s * stepRun;
        const yTop = fromY + (s + 1) * stepRise;
        for (const fx of flightOffsets) {
            parts.escalatorStep.push(
                new THREE.BoxGeometry(flightW, 0.036, stepRun + 0.015).translate(fx, yTop - 0.018, sz),
            );
            parts.stairNosingDark.push(
                new THREE.BoxGeometry(flightW - 0.01, stepRise + 0.01, 0.032).translate(fx, yTop - stepRise / 2 - 0.01, zFront + dir * 0.016),
            );
            parts.stairYellow.push(
                new THREE.BoxGeometry(0.032, 0.008, stepRun).translate(fx - flightW / 2 + 0.022, yTop + 0.003, sz),
                new THREE.BoxGeometry(0.032, 0.008, stepRun).translate(fx + flightW / 2 - 0.022, yTop + 0.003, sz),
                new THREE.BoxGeometry(flightW - 0.06, 0.008, 0.028).translate(fx, yTop + 0.003, zFront + dir * 0.024),
            );
        }
    }

    parts.steel.push(
        new THREE.BoxGeometry(width - 0.06, 0.48, slopeLen + 0.4).rotateX(-dir * slopeAngle).translate(midX, midY - 0.36, midZ),
        new THREE.BoxGeometry(width - 0.08, 0.018, 0.84).translate(midX, fromY + 0.009, zStart - dir * 0.42),
        new THREE.BoxGeometry(width - 0.08, 0.018, 0.84).translate(midX, toY + 0.009, zEnd + dir * 0.42),
    );
    parts.stairYellow.push(
        new THREE.BoxGeometry(width - 0.36, 0.02, 0.11).translate(midX, fromY + 0.012, zStart - dir * 0.05),
        new THREE.BoxGeometry(width - 0.36, 0.02, 0.11).translate(midX, toY + 0.012, zEnd + dir * 0.05),
    );

    // 1080p-exact ribbed rubber landing mat (esc_central_west_l2_l1 uses sleek dark charcoal ribbed mat matching hd_03; others use Hold the Handrail stencil)
    const matW = Math.min(1.42, width - 0.24);
    const matDepth = link.cz === 2 ? 0.34 : 0.46;
    const matOff = link.cz === 2 ? 0.96 : 1.06;
    const isDownLink = link.id === 'esc_central_west_l2_l1';
    const lowerRot = (dir > 0) === isDownLink ? 0 : Math.PI;
    const upperRot = dir > 0 ? 0 : Math.PI;
    if (isDownLink) {
        parts.tactileCharcoal.push(
            new THREE.BoxGeometry(width - 0.14, 0.008, 0.44).translate(midX, fromY + 0.004, zStart - dir * 1.06),
        );
    } else {
        parts.platformHdSigns.push(
            createFloorDecalQuad(midX, fromY + 0.007, zStart - dir * matOff, matW, matDepth, [0, 0.5, 0.25, 0.625], lowerRot),
        );
    }
    if (toY >= Y_L1 - 0.1) {
        parts.concourseFloorDecals.push(
            createFloorDecalQuad(midX, toY + 0.007, zEnd + dir * 1.12, matW, 0.56, [0, 0.5, 0.5, 1], upperRot),
        );
        parts.plinth.push(
            new THREE.BoxGeometry(0.036, 0.004, 1.35).translate(midX - width / 2 + 0.04, toY + 0.003, zEnd + dir * 1.12),
            new THREE.BoxGeometry(0.036, 0.004, 1.35).translate(midX + width / 2 - 0.04, toY + 0.003, zEnd + dir * 1.12),
        );
    } else {
        parts.platformHdSigns.push(
            createFloorDecalQuad(midX, toY + 0.007, zEnd + dir * matOff, matW, matDepth, [0, 0.5, 0.25, 0.625], upperRot),
        );
    }
}

const ESCALATOR_POSTER_UVS = [
    [0, 0, 0.25, 0.5],
    [0.25, 0, 0.5, 0.5],
    [0.5, 0, 0.75, 0.5],
    [0.75, 0, 1, 0.5],
];

// Dress outer platform-facing 22 mm grey-mosaic escalator/stair walls with authentic HK MTR calligraphy, ads, maps, AED, HVAC & Zone 3B/4 transfer boards
function addEscalatorOuterWallDetails(parts, wx, outerFacing, baseY, wallMidZ, wallLen, withAed = false, withLowerTransferBoard = false) {
    const outerSign = outerFacing === '+x' ? 1 : -1;
    const faceX = wx + outerSign * 0.125;
    const halfLen = wallLen / 2;

    parts.plinth.push(new THREE.BoxGeometry(0.026, 0.14, wallLen + 0.04).translate(faceX, baseY + 0.07, wallMidZ));
    parts.steel.push(
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(faceX, baseY + SOFFIT_BOTTOM / 2, wallMidZ - halfLen),
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(faceX, baseY + SOFFIT_BOTTOM / 2, wallMidZ + halfLen),
    );
    if (wallLen < 3.2) return;

    parts.signMongKok.push(
        createVerticalQuad(faceX + outerSign * 0.012, baseY + 2.08, wallMidZ - halfLen + 1.45, 2.05, 1.02, outerFacing),
    );
    const adIdx = Math.abs(Math.round(wallMidZ + baseY)) % ESCALATOR_POSTER_UVS.length;
    addEscalatorSilverLightbox(parts, faceX, baseY + 1.52, wallMidZ + halfLen - 1.15, 0.86, 1.16, outerFacing, ESCALATOR_POSTER_UVS[adIdx]);

    if (wallLen >= 4.5) {
        addHvacLouvreGrille(parts, faceX, baseY + 2.48, wallMidZ + halfLen - 1.15, 0.56, 0.34, outerFacing);
    }
    if (withLowerTransferBoard) {
        // 1080p-exact Zone 3B/4 Vertical Pier Transfer Board (↙ [train] ② 往中環 / ④ 往黃埔 / 請前行往下一層月台 — p_03, p_04)
        addFramedPanel(parts, faceX, baseY + 1.58, wallMidZ - halfLen + 0.42, 0.44, 0.88, outerFacing, [0.875, 0.75, 1, 1], 0.02, 0.02, 'platformHdSigns');
    }

    if (wallLen >= 5.6) {
        addFramedPanel(parts, faceX, baseY + 1.5, wallMidZ + 0.15, 1.44, 0.92, outerFacing, [0, 0, 1, 1], 0.026, 0.022, 'stationLayoutMap');
        parts.platformMicrosigns.push(
            createVerticalQuad(faceX + outerSign * 0.015, baseY + 2.26, wallMidZ + 0.15, 0.58, 0.17, outerFacing, [0, 0.5, 0.25, 1]),
        );
        if (withAed) {
            addWallAedCabinet(parts, faceX, baseY + 1.46, wallMidZ - halfLen + 0.45, outerFacing);
        }
    }
}

function addEscalatorWallSegmentWithPosters(parts, wx, innerX, facing, baseY, zA, dir, segRun, segRise, withAed = false, withLowerTransferBoard = false) {
    const wallH = FLOOR_PITCH;
    const wallInset = 0.55;
    const wallLen = Math.max(1, segRun - wallInset + 0.2);
    const wallMidZ = zA + dir * (wallInset + (segRun - wallInset) / 2);
    parts.greyMosaic.push(createMosaicBox(wx, baseY + wallH / 2, wallMidZ, 0.24, wallH, wallLen, MOSAIC_TILE));
    for (let i = 0; i < 4; i++) {
        const dist = 1.25 + i * 1.5;
        if (dist > segRun - 0.85) break;
        const pz = zA + dir * dist;
        const py = baseY + 1.48 + (dist / segRun) * segRise * 0.72;
        if (py < baseY + wallH - 0.55) {
            addEscalatorSilverLightbox(parts, innerX, py, pz, 0.68, 0.88, facing, ESCALATOR_POSTER_UVS[i]);
        }
    }
    // Dress outer aisle-facing side when this wall faces the open platform (not a shared center divider at x = 0)
    if (Math.abs(wx) > 0.3) {
        const outerFacing = facing === '+x' ? '-x' : '+x';
        addEscalatorOuterWallDetails(parts, wx, outerFacing, baseY, wallMidZ, wallLen, withAed, withLowerTransferBoard);
    }
}

// 1080p-exact bullnose 22 mm grey-mosaic U-shaped parapet wrapping a direct L3 -> L1 express escalator passing through L2 (hd_03, p_24b)
function addExpressPassThroughParapet(parts, link, dir, halfRun) {
    const { xMin, xMax, zStart, pairedSide = null } = link;
    const leftX = pairedSide === 'east' ? 0 : xMin - 0.16;
    const rightX = pairedSide === 'west' ? 0 : xMax + 0.16;
    const zNose = zStart + dir * 1.4;
    const zPassEnd = zStart + dir * (halfRun + 0.8);
    const passLen = Math.abs(zPassEnd - zNose);
    const passMidZ = (zNose + zPassEnd) / 2;
    const capX = (leftX + rightX) / 2;
    const capW = rightX - leftX + 0.22;

    addSolidParapetSegment(parts, leftX, passMidZ, passLen, Y_L2, true, -1, true);
    addSolidParapetSegment(parts, rightX, passMidZ, passLen, Y_L2, true, 1, true);
    addSolidParapetSegment(parts, capX, zNose, capW, Y_L2, false, -dir, true);

    // Subtle flush satin-pewter 6-screw access panel on front bullnose with thin metallic bevel (p_24b)
    parts.pewterBeam.push(new THREE.BoxGeometry(0.54, 0.48, 0.012).translate(capX, Y_L2 + 0.52, zNose - dir * 0.095));
    parts.steel.push(
        new THREE.BoxGeometry(0.56, 0.012, 0.014).translate(capX, Y_L2 + 0.76, zNose - dir * 0.096),
        new THREE.BoxGeometry(0.56, 0.012, 0.014).translate(capX, Y_L2 + 0.28, zNose - dir * 0.096),
    );
    for (const sx of [-0.23, 0.23]) {
        for (const sy of [0.33, 0.52, 0.71]) {
            parts.steel.push(
                new THREE.CylinderGeometry(0.007, 0.007, 0.016, 6).rotateX(Math.PI / 2).translate(capX + sx, Y_L2 + sy, zNose - dir * 0.098),
            );
        }
    }
}

// 1080p-exact Liao Yibai "Like Water" (上善若水) enclosed grey-mosaic shaft, 2x3 dark-bronze soffit, L1 crimson corner piers & deep Express ads (hd_01, hd_03)
function addLikeWaterShaftLandmarks(ctx) {
    const { group, parts, resources } = ctx;
    const fasciaZ = 1.48; // Front face z=1.36 cleanly conceals L1 slab lip at z=1.50
    const fasciaBottomY = Y_L2 + 3.45; // 8.05 m (3.45 m headroom + reveals recessed 2x3 dark-bronze fluorescent soffit directly below Like Water, hd_01!)
    const fasciaTopY = Y_L1 + 1.04; // 10.24 m (flush beneath L1 stainless top handrail)
    const fasciaH = fasciaTopY - fasciaBottomY;

    // 1. Enclosed 22 mm grey-mosaic shaft back wall + continuous flanking shaft side walls (inner face ±1.84, hd_01)
    parts.greyMosaic.push(
        createMosaicBox(0, fasciaBottomY + fasciaH / 2, fasciaZ, 4.16, fasciaH, 0.24, MOSAIC_TILE),
        createMosaicBox(-1.96, (Y_L2 + fasciaTopY) / 2, -2.5, 0.24, fasciaTopY - Y_L2, 8.2, MOSAIC_TILE),
        createMosaicBox(1.96, (Y_L2 + fasciaTopY) / 2, -2.5, 0.24, fasciaTopY - Y_L2, 8.2, MOSAIC_TILE),
    );
    // Flanking crimson-mosaic L1 corner piers framing top-left & top-right of the enclosed Like Water shaft (clear of x = ±3.6 L1 paid spines!)
    for (const side of [-1, 1]) {
        addPillarWithPlinth(parts, side * 2.38, 1.88, Y_L1, 0.62, 0.62, SOFFIT_BOTTOM);
    }
    if (resources.models.starburstRelief) {
        // Wide ~2:1 liquid-chrome starburst plaque on dark-bronze slate framed by crisp ~25-30 cm grey-mosaic margin on all 4 sides (hd_01)
        const art = addClonedModel(group, resources.models.starburstRelief, 0, (fasciaBottomY + fasciaTopY) / 2, fasciaZ - 0.14, Math.PI, true);
        if (art) art.scale.set(1.16, 0.84, 1);
    }

    // 2. Sealed recessed dark-bronze slatted underside soffit tucked BEHIND fasciaZ with 2 rows x 3 bright recessed light bars (hd_01!)
    const soffitLen = 1.65;
    const soffitZ = fasciaZ + 0.12 + soffitLen / 2;
    const cheekH = fasciaBottomY - (Y_L2 + SOFFIT_BOTTOM) + 0.06;
    const cheekMidY = Y_L2 + SOFFIT_BOTTOM + cheekH / 2 - 0.02;
    parts.baffleDark.push(
        new THREE.BoxGeometry(4.04, 0.1, soffitLen).translate(0, fasciaBottomY + 0.05, soffitZ),
        new THREE.BoxGeometry(4.04, cheekH, 0.08).translate(0, cheekMidY, fasciaZ + 0.12 + soffitLen),
    );
    parts.greyMosaic.push(
        createMosaicBox(-1.98, cheekMidY, soffitZ, 0.14, cheekH, soffitLen, MOSAIC_TILE),
        createMosaicBox(1.98, cheekMidY, soffitZ, 0.14, cheekH, soffitLen, MOSAIC_TILE),
    );
    parts.plinth.push(new THREE.BoxGeometry(0.032, 0.02, soffitLen).translate(0, fasciaBottomY - 0.002, soffitZ));
    for (let r = 0; r < 5; r++) {
        const ribZ = fasciaZ + 0.18 + r * 0.36;
        parts.plinth.push(new THREE.BoxGeometry(3.84, 0.018, 0.028).translate(0, fasciaBottomY - 0.002, ribZ));
    }
    for (const rowZ of [fasciaZ + 0.44, fasciaZ + 1.24]) {
        for (const colX of [-1.2, 0, 1.2]) {
            parts.lightPanel.push(new THREE.BoxGeometry(1.04, 0.022, 0.095).translate(colX, fasciaBottomY - 0.006, rowZ));
        }
    }

    // 3. Stepped eye-level silver-framed portrait lightboxes on BOTH descending shaft walls + deep L2->L3 Express chute wall (hd_01 & hd_03!)
    const upperWallStops = [
        [-5.1, 9.24, 0],
        [-3.4, 8.34, 1],
        [-1.7, 7.44, 2],
        [0, 6.54, 3],
    ];
    for (const [pz, py, idx] of upperWallStops) {
        addEscalatorSilverLightbox(parts, -1.835, py, pz, 0.74, 1.04, '+x', ESCALATOR_POSTER_UVS[idx]);
        addEscalatorSilverLightbox(parts, 1.835, py, pz, 0.74, 1.04, '-x', ESCALATOR_POSTER_UVS[(idx + 2) % 4]);
    }
    // Deep Express chute descending wall lightboxes visible on left of P01 (hd_01) & cleanly below L2 parapet lip in P02 (hd_03)
    const deepExpressStops = [
        [3.2, 4.65, 2],
        [4.7, 3.78, 0],
        [6.2, 2.92, 1],
        [7.7, 2.08, 3],
    ];
    for (const [pz, py, idx] of deepExpressStops) {
        addEscalatorSilverLightbox(parts, 1.89, py, pz, 0.72, 0.98, '-x', ESCALATOR_POSTER_UVS[idx]);
    }

    // 4. Swept brushed-stainless outer deck fairing bridging esc_central_west_l2_l1 left balustrade flush into Express parapet (hd_03!)
    const twinSlope = Math.atan2(FLOOR_PITCH, 8);
    const twinSlopeLen = Math.hypot(FLOOR_PITCH, 8);
    parts.brushedStainless.push(
        new THREE.BoxGeometry(0.22, 0.12, twinSlopeLen).rotateX(twinSlope).translate(-0.12, Y_L2 + FLOOR_PITCH / 2 + 0.56, -2.5),
        new THREE.BoxGeometry(0.22, 0.52, 0.95).translate(-0.12, Y_L2 + 0.56, 1.82),
    );
    // Trapezoidal brushed-stainless anti-slide bumper blocks along shared central deck (x = 0) of Zone 3 twin escalators (hd_01)
    for (let k = 0; k < 4; k++) {
        const t = 0.18 + k * 0.22;
        const bz = 1.5 - t * 8;
        const by = Y_L2 + t * FLOOR_PITCH + 0.64;
        parts.steel.push(new THREE.BoxGeometry(0.11, 0.095, 0.18).rotateX(twinSlope).translate(0, by, bz));
    }
}

// 1080p-exact L3 Express #5 wide smooth-concrete utility room (grey-mosaic West cheek) + massive East grey-mosaic pier (hd_27, p_34b, p_46)
function addCentralExpressLandmarks(ctx, link, dir) {
    const { group, parts, resources } = ctx;
    const { zStart } = link;

    addLikeWaterShaftLandmarks(ctx);

    // Wide smooth painted concrete utility room spanning x ∈ [-3.05, +0.02], z ∈ [6.5, 9.15] (hd_27)
    const utilMidX = -1.515;
    const utilW = 3.07;
    const utilD = 2.65;
    const utilZ = 7.825;
    const utilFrontZ = utilZ + utilD / 2;
    const doorX = -0.78;
    parts.smoothConcreteGrey.push(new THREE.BoxGeometry(utilW, SOFFIT_BOTTOM, utilD).translate(utilMidX, Y_L3 + SOFFIT_BOTTOM / 2, utilZ));
    // Authentic 22 mm grey-mosaic West cheek wall facing Platform 2 aisle (p_46!)
    parts.greyMosaic.push(createMosaicBox(-3.04, Y_L3 + SOFFIT_BOTTOM / 2, utilZ, 0.06, SOFFIT_BOTTOM, utilD, MOSAIC_TILE));
    parts.plinth.push(
        new THREE.BoxGeometry(utilW + 0.04, 0.14, utilD + 0.04).translate(utilMidX, Y_L3 + 0.07, utilZ),
        new THREE.BoxGeometry(0.98, 2.22, 0.024).translate(doorX, Y_L3 + 1.11, utilFrontZ + 0.006),
    );
    parts.brushedStainless.push(
        new THREE.BoxGeometry(0.9, 2.15, 0.04).translate(doorX, Y_L3 + 1.075, utilFrontZ + 0.018),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-3.05, Y_L3 + SOFFIT_BOTTOM / 2, utilFrontZ),
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(0.02, Y_L3 + SOFFIT_BOTTOM / 2, utilFrontZ),
        new THREE.BoxGeometry(1.02, 0.06, 0.075).translate(doorX, Y_L3 + 2.19, utilFrontZ + 0.025),
        new THREE.BoxGeometry(0.06, 2.22, 0.075).translate(doorX - 0.48, Y_L3 + 1.11, utilFrontZ + 0.025),
        new THREE.BoxGeometry(0.06, 2.22, 0.075).translate(doorX + 0.48, Y_L3 + 1.11, utilFrontZ + 0.025),
        // Lever handle, top door closer & bottom stainless kickplate
        new THREE.BoxGeometry(0.11, 0.024, 0.05).translate(doorX + 0.36, Y_L3 + 1.02, utilFrontZ + 0.048),
        new THREE.BoxGeometry(0.24, 0.045, 0.05).translate(doorX + 0.2, Y_L3 + 2.06, utilFrontZ + 0.048),
        new THREE.BoxGeometry(0.88, 0.22, 0.014).translate(doorX, Y_L3 + 0.14, utilFrontZ + 0.04),
    );
    parts.platformExtraSigns.push(
        createVerticalQuad(doorX, Y_L3 + 1.48, utilFrontZ + 0.044, 0.34, 0.17, '+z', [0.75, 0.75, 1, 0.875]),
    );
    // Paired 請勿飲食 / 請勿吸煙 decals + overhead white aluminium HVAC grille + red fire call point (p_34b, hd_27)
    parts.platformHdSigns.push(
        createVerticalQuad(-1.82, Y_L3 + 1.56, utilFrontZ + 0.018, 0.36, 0.36, '+z', [0.625, 0.625, 0.75, 0.75]),
    );
    addHvacLouvreGrille(parts, doorX, Y_L3 + 2.58, utilFrontZ + 0.008, 0.56, 0.24, '+z');
    parts.concourseEnamel.push(new THREE.BoxGeometry(0.1, 0.1, 0.036).translate(-2.82, Y_L3 + 1.38, utilFrontZ + 0.018));
    addClonedModel(group, resources.models.airCooler, -2.35, Y_L3, utilFrontZ + 0.34, 0);
    addContactShadow(parts, -2.35, utilFrontZ + 0.34, 0.82, 0.54, 0.26, Y_L3);
    addTwoBarTubularGuardrail(parts, 0.06, zStart - dir * 0.15, zStart - dir * 1.15, Y_L3);
    // Massive East bullnose grey-mosaic structural pier directly beside Express Esc #5 (hd_27!)
    addGreyMosaicPierWithPlinth(parts, 2.48, 8.2, Y_L3, 1.05, 1.15);
}

function addExpressRearBulkheadDetails(parts, capX, rearZ, dir) {
    const faceZ = rearZ + dir * 0.125;
    const facing = dir > 0 ? '+z' : '-z';
    // Recessed double-leaf brushed-steel equipment cabinet + Hard Hats / Mind Your Head / B.C.F. caution cluster + 3014 tag + HVAC (hd_11, p_13)
    parts.brushedStainless.push(
        new THREE.BoxGeometry(1.06, 1.94, 0.04).translate(capX - 0.14, Y_L2 + 1.06, faceZ + dir * 0.015),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.032, 0.16, 0.052).translate(capX - 0.22, Y_L2 + 1.06, faceZ + dir * 0.028),
        new THREE.BoxGeometry(0.032, 0.16, 0.052).translate(capX - 0.06, Y_L2 + 1.06, faceZ + dir * 0.028),
    );
    parts.plinth.push(new THREE.BoxGeometry(0.018, 1.9, 0.046).translate(capX - 0.14, Y_L2 + 1.06, faceZ + dir * 0.022));
    parts.platformExtraSigns.push(
        createVerticalQuad(capX - 0.14, Y_L2 + 1.48, faceZ + dir * 0.042, 0.64, 0.64, facing, [0.25, 0.75, 0.5, 1]),
    );
    parts.escalatorRedLed.push(
        new THREE.BoxGeometry(0.14, 0.055, 0.024).translate(capX + 0.56, Y_L2 + 1.72, faceZ + dir * 0.016),
    );
    addHvacLouvreGrille(parts, capX, Y_L2 + 2.48, faceZ, 0.58, 0.34, facing);
}

function addExpressEscalatorEnclosure(ctx, link, dir, run) {
    const { parts } = ctx;
    const { xMin, xMax, zStart, zEnd, pairedSide = null } = link;
    const halfRun = run / 2;
    const zMid = zStart + dir * halfRun;
    const leftX = pairedSide === 'east' ? 0 : xMin - 0.16;
    const rightX = pairedSide === 'west' ? 0 : xMax + 0.16;
    const capX = (leftX + rightX) / 2;
    const capW = rightX - leftX + 0.24;
    const isCentralHero = link.id === 'esc_central_express_l3_l1';

    // 1. L3 lower ascending half: both sides enclosed in 22 mm grey-mosaic walls + posters & outer signage
    addEscalatorWallSegmentWithPosters(parts, leftX, leftX + 0.12, '+x', Y_L3, zStart, dir, halfRun, FLOOR_PITCH, false);
    addEscalatorWallSegmentWithPosters(parts, rightX, rightX - 0.12, '-x', Y_L3, zStart, dir, halfRun, FLOOR_PITCH, isCentralHero);

    // 2. L2 pass-through bullnose U-shaped parapet wrapping the floor cutout (s ∈ [1.4 .. 8.8 m])
    addExpressPassThroughParapet(parts, link, dir, halfRun);

    // 3. L2 upper rising half: outer side walls + rear under-belly bulkhead sealing space behind upper truss
    if (pairedSide !== 'east') {
        addEscalatorWallSegmentWithPosters(parts, leftX, leftX + 0.12, '+x', Y_L2, zMid, dir, halfRun, FLOOR_PITCH, false);
    }
    if (pairedSide !== 'west') {
        addEscalatorWallSegmentWithPosters(parts, rightX, rightX - 0.12, '-x', Y_L2, zMid, dir, halfRun, FLOOR_PITCH, isCentralHero);
    }
    const rearZ = zEnd - dir * 0.2;
    parts.greyMosaic.push(createMosaicBox(capX, Y_L2 + SOFFIT_BOTTOM / 2, rearZ, capW, SOFFIT_BOTTOM, 0.24, MOSAIC_TILE));
    parts.plinth.push(new THREE.BoxGeometry(capW, 0.14, 0.025).translate(capX, Y_L2 + 0.07, rearZ + dir * 0.125));
    addExpressRearBulkheadDetails(parts, capX, rearZ, dir);

    // 4. L1 arrival parapet wrapping only the upper half [zMid .. zEnd] (Like Water keeps solid grey shaft + stainless top rails on all 3 sides!)
    addUpperOpeningBalustrade(parts, xMin, xMax, zMid, zEnd, Y_L1, pairedSide, {
        keepAllRails: isCentralHero,
        withBlackPrivacyGlass: false,
    });

    if (isCentralHero) {
        addCentralExpressLandmarks(ctx, link, dir);
    }
}

function addEscalatorSideWallsAndPosters(parts, link, dir, run, rise) {
    const { fromY, xMin, xMax, zStart, pairedSide = null, openOuterBalustrade = false, stackedAbove = false, cz = 0 } = link;
    // Paired Zone 1 open-stair escalator (f_08_06 / u_098) keeps an open West balustrade facing the crimson column
    if (openOuterBalustrade) return;
    const effectiveRun = stackedAbove ? Math.max(1.5, run - 0.25) : run;
    const isL2LowerTransferZone = Math.abs(fromY - Y_L2) < 0.1 && (cz === 1 || cz === 2);
    for (const side of [-1, 1]) {
        if (side > 0 && pairedSide === 'west') continue;
        if (side < 0 && pairedSide === 'east') continue;
        const wx = side < 0 ? xMin - 0.16 : xMax + 0.16;
        const innerX = side < 0 ? xMin - 0.04 : xMax + 0.04;
        const facing = side < 0 ? '+x' : '-x';
        addEscalatorWallSegmentWithPosters(
            parts,
            wx,
            innerX,
            facing,
            fromY,
            zStart,
            dir,
            effectiveRun,
            rise,
            cz === 1 && side > 0,
            isL2LowerTransferZone,
        );
    }
    // Zone 4 side-by-side East L3->L2 lane: solid bullnose grey-mosaic center divider along x = 0 separating UP & DOWN lanes on L2
    if (cz === 2 && pairedSide === 'east') {
        const midZ = zStart + dir * (run / 2);
        addSolidParapetSegment(parts, 0, midZ, run, Y_L2, true, 0, true);
    }
}

function resolveUpperEscalatorSign(models, link) {
    const signs = models.hangingSigns || [];
    const extra = models.hangingSignsExtra || {};
    if (link.toY < Y_L1 - 0.1) return extra.lowerStairCompact || extra.lowerPlatform || signs[4];
    const l1Signs = models.concourseSignsL1 || {};
    const l1DownSign = isExpressLink(link) ? l1Signs.escDownL3 : l1Signs.escDownL2;
    return l1DownSign || models.exitSigns?.platforms || signs[6];
}

function addCentralExpressEscalatorSigns(group, models, link, midX, dir) {
    const signs = models.hangingSigns || [];
    const extra = models.hangingSignsExtra || {};
    const { fromY, toY, zStart, zEnd } = link;
    // 1080p-exact hd_27: compact green-left [出 EXIT] box cleanly below baffles over Express Esc #5 throat + flanking 直上大堂 signs (hd_27, p_46!)
    if (extra.exitWideLeft) {
        const s = addClonedModel(group, extra.exitWideLeft, midX, fromY + 2.5, zStart + 0.35, 0, true);
        if (s) s.scale.set(0.76, 0.76, 0.85);
    }
    addClonedModel(group, extra.expressConcourse || signs[4], 3.72, fromY + 2.58, zStart - 0.6, 0);
    addClonedModel(group, extra.expressConcourseMirrored || extra.expressConcourse || signs[4], -3.72, fromY + 2.58, zStart - 0.6, 0);
    const l1Down = models.concourseSignsL1?.escDownL3;
    if (l1Down) addClonedModel(group, l1Down, midX, toY + 2.58, zEnd + dir * 1.65, dir > 0 ? Math.PI : 0);
}

function addEscalatorHangingSigns(group, models, link, midX, dir) {
    const signs = models.hangingSigns || [];
    const extra = models.hangingSignsExtra || {};
    if (signs.length < 7) return;
    const { fromY, toY, zStart, zEnd, pairedSide = null, stackedBelow = false, openOuterBalustrade = false, cz = 0 } = link;
    const upperRot = dir > 0 ? Math.PI : 0;
    const lowerRot = dir > 0 ? 0 : Math.PI;
    // Zone 4 L3->L2 East downwards lane arriving at L2 (zEnd = +9.5 or -1.5): place [train | ② 中環 | ④ 黃埔] cleanly in front of grey lintel + center CCTV dome (p_09!)
    if (cz === 2 && Math.abs(toY - Y_L2) < 0.1 && Math.abs(zEnd) > 5 && extra.lowerStairCompact) {
        addClonedModel(group, extra.lowerStairCompact, midX, toY + 2.5, zEnd + dir * 0.65, upperRot);
        if (models.cctv) addClonedModel(group, models.cctv, 0, toY + SOFFIT_BOTTOM, zEnd + dir * 0.58, 0);
    } else if (!stackedBelow && pairedSide !== 'east') {
        addClonedModel(group, resolveUpperEscalatorSign(models, link), midX, toY + 2.58, zEnd + dir * 1.65, upperRot);
    }
    if (link.id === 'esc_central_express_l3_l1') {
        addCentralExpressEscalatorSigns(group, models, link, midX, dir);
        return;
    }
    if (openOuterBalustrade && extra.exitWideLeft) {
        // Zone 1 2016 escalator: sleek wide dark box with green 出 EXIT square on left half (hd_16)
        const s = addClonedModel(group, extra.exitWideLeft, midX, fromY + 2.58, zStart - dir * 0.82, lowerRot, true);
        if (s) s.scale.set(0.84, 0.82, 0.9);
        return;
    }
    // Zone 4 L2 & Central West descending L2 landing keep clear headroom without blocking overhead sign (hd_03, p_09)
    if (cz === 2 || link.id === 'esc_central_west_l2_l1') return;
    const express = isExpressLink(link);
    if ((pairedSide !== 'east' || express) && !openOuterBalustrade) {
        const lowerSign = express ? (extra.expressConcourse || signs[4]) : (extra.exitEscStair || signs[4]);
        addClonedModel(group, lowerSign, midX, fromY + 2.58, zStart - dir * 2.35, lowerRot);
    }
}

function addTwoBarTubularGuardrail(parts, rx, zA, zB, floorY) {
    const len = Math.abs(zB - zA);
    const midZ = (zA + zB) / 2;
    parts.brushedStainless.push(
        new THREE.CylinderGeometry(0.02, 0.02, len, 8).rotateX(Math.PI / 2).translate(rx, floorY + 0.96, midZ),
        new THREE.CylinderGeometry(0.018, 0.018, len, 8).rotateX(Math.PI / 2).translate(rx, floorY + 0.52, midZ),
    );
    for (const pz of [zA, midZ, zB]) {
        parts.brushedStainless.push(
            new THREE.CylinderGeometry(0.02, 0.02, 0.96, 8).translate(rx, floorY + 0.48, pz),
            new THREE.CylinderGeometry(0.048, 0.052, 0.016, 10).translate(rx, floorY + 0.008, pz),
        );
    }
}

function buildEscalatorLink(ctx, link) {
    const { group, parts, resources } = ctx;
    const { models } = resources;
    const { fromY, toY, xMin, xMax, zStart, zEnd, pairedSide = null, stackedBelow = false } = link;
    const dir = Math.sign(zEnd - zStart) || 1;
    const run = Math.abs(zEnd - zStart);
    const rise = toY - fromY;
    const slopeAngle = Math.atan2(rise, run);
    const slopeLen = Math.hypot(rise, run);
    const width = xMax - xMin;
    const midX = (xMin + xMax) / 2;
    const arrivesL1 = toY >= Y_L1 - 0.1;

    addEscalatorStepsAndDecks(parts, link, dir, run, rise, slopeAngle, slopeLen);
    const balustradeXs = width < 2.2 ? [xMin + 0.1, xMax - 0.1] : [xMin + 0.1, midX, xMax - 0.1];
    for (const bx of balustradeXs) {
        addEscalatorBalustradeLine(parts, bx, fromY, toY, zStart, zEnd, dir, slopeAngle, slopeLen, arrivesL1);
    }

    if (isExpressLink(link)) {
        addExpressEscalatorEnclosure(ctx, link, dir, run);
    } else {
        addEscalatorSideWallsAndPosters(parts, link, dir, run, rise);
        if (!stackedBelow) {
            const isCentralWest = link.id === 'esc_central_west_l2_l1';
            addUpperOpeningBalustrade(parts, xMin, xMax, zStart, zEnd, toY, pairedSide, {
                keepAllRails: isCentralWest,
                withBlackPrivacyGlass: false,
            });
        }
    }
    // Zone 4 South L2 escalator mouth: flanking open 2-bar brushed-stainless tubular guardrails clear of downwards lane (p_09)
    if (link.cz === 2 && Math.abs(fromY - Y_L2) < 0.1) {
        addTwoBarTubularGuardrail(parts, xMin - 0.12, zStart - dir * 0.15, zStart - dir * 1.15, fromY);
    }
    addEscalatorOverheadStatusBoxes(parts, link, dir);
    addEscalatorHangingSigns(group, models, link, midX, dir);
    addContactShadow(parts, midX, zStart - dir * 0.4, width, 1, 0.26, fromY);
    addContactShadow(parts, midX, zEnd + dir * 0.4, width, 1, 0.26, toY);
}

function addHandrailBracket(parts, wallX, railX, ry, bz) {
    parts.steel.push(
        new THREE.CylinderGeometry(0.032, 0.032, 0.014, 8).rotateZ(Math.PI / 2).translate(wallX, ry - 0.048, bz),
        new THREE.CylinderGeometry(0.012, 0.012, 0.088, 6).rotateZ(Math.PI / 2).translate((wallX + railX) / 2, ry - 0.048, bz),
        new THREE.CylinderGeometry(0.011, 0.011, 0.048, 6).translate(railX, ry - 0.024, bz),
    );
}

function evalMidLandingY(s, fromY, rise, run) {
    const midRise = rise / 2;
    if (s <= STAIRWELL_LOWER_RUN) return fromY + (s / STAIRWELL_LOWER_RUN) * midRise;
    if (s < STAIRWELL_LANDING_END) return fromY + midRise;
    const upperRun = Math.max(0.01, run - STAIRWELL_LANDING_END);
    return fromY + midRise + ((s - STAIRWELL_LANDING_END) / upperRun) * (rise - midRise);
}

function addMidLandingHandrailRun(parts, railX, wallX, height, radius, geomSpec) {
    const {
        zStart, zEnd, fromY, toY, dir, run, rise, midY, midRise,
        lowerRun, landingLen, upperRun, lowerLen, upperLen, lowerRotX, upperRotX,
        zLowerMid, zLandStart, zLandMid, zLandEnd, zUpperMid,
    } = geomSpec;
    const elbow = (ey, ez) => new THREE.SphereGeometry(radius * 1.05, 8, 6).translate(railX, ey, ez);

    parts.steel.push(
        new THREE.CylinderGeometry(radius, radius, 0.36, 8).rotateX(Math.PI / 2).translate(railX, fromY + height, zStart - dir * 0.18),
        new THREE.CylinderGeometry(radius, radius, lowerLen, 10).rotateX(lowerRotX).translate(railX, fromY + midRise / 2 + height, zLowerMid),
        new THREE.CylinderGeometry(radius, radius, landingLen, 10).rotateX(Math.PI / 2).translate(railX, midY + height, zLandMid),
        new THREE.CylinderGeometry(radius, radius, upperLen, 10).rotateX(upperRotX).translate(railX, midY + (rise - midRise) / 2 + height, zUpperMid),
        new THREE.CylinderGeometry(radius, radius, 0.36, 8).rotateX(Math.PI / 2).translate(railX, toY + height, zEnd + dir * 0.18),
        elbow(fromY + height, zStart),
        elbow(midY + height, zLandStart),
        elbow(midY + height, zLandEnd),
        elbow(toY + height, zEnd),
    );
    const bracketStops = [0.15, lowerRun * 0.35, lowerRun * 0.7, lowerRun, (lowerRun + STAIRWELL_LANDING_END) / 2, STAIRWELL_LANDING_END, STAIRWELL_LANDING_END + upperRun * 0.33, STAIRWELL_LANDING_END + upperRun * 0.67, run - 0.15];
    for (const s of bracketStops) {
        addHandrailBracket(parts, wallX, railX, evalMidLandingY(s, fromY, rise, run) + height, zStart + dir * s);
    }
}

function addMidLandingHandrails(parts, xMin, xMax, zStart, zEnd, fromY, toY, dir) {
    const run = Math.abs(zEnd - zStart);
    const rise = toY - fromY;
    const midRise = rise / 2;
    const midY = fromY + midRise;
    const lowerRun = STAIRWELL_LOWER_RUN;
    const landingLen = STAIRWELL_LANDING_END - lowerRun;
    const upperRun = Math.max(0.01, run - STAIRWELL_LANDING_END);
    const lowerAngle = Math.atan2(midRise, lowerRun);
    const upperAngle = Math.atan2(rise - midRise, upperRun);
    const geomSpec = {
        zStart,
        zEnd,
        fromY,
        toY,
        dir,
        run,
        rise,
        midY,
        midRise,
        lowerRun,
        landingLen,
        upperRun,
        lowerLen: Math.hypot(midRise, lowerRun),
        upperLen: Math.hypot(rise - midRise, upperRun),
        lowerRotX: Math.PI / 2 - dir * lowerAngle,
        upperRotX: Math.PI / 2 - dir * upperAngle,
        zLowerMid: zStart + dir * (lowerRun / 2),
        zLandStart: zStart + dir * lowerRun,
        zLandMid: zStart + dir * ((lowerRun + STAIRWELL_LANDING_END) / 2),
        zLandEnd: zStart + dir * STAIRWELL_LANDING_END,
        zUpperMid: zStart + dir * (STAIRWELL_LANDING_END + upperRun / 2),
    };

    for (const side of [-1, 1]) {
        const wallX = side < 0 ? xMin + 0.01 : xMax - 0.01;
        const railX = wallX - side * 0.09;
        for (const [height, radius] of [[0.85, 0.021], [0.65, 0.018]]) {
            addMidLandingHandrailRun(parts, railX, wallX, height, radius, geomSpec);
        }
    }
}

function addStairwellLinkHandrails(
    parts,
    xMin,
    xMax,
    zStart,
    zEnd,
    fromY,
    toY,
    dir,
    slopeAngle,
    slopeLen,
    hasMidLanding = false,
    bottomStubLen = 0.36,
) {
    if (hasMidLanding) {
        addMidLandingHandrails(parts, xMin, xMax, zStart, zEnd, fromY, toY, dir);
        return;
    }
    const midY = (fromY + toY) / 2;
    const midZ = (zStart + zEnd) / 2;
    const rise = toY - fromY;
    const run = Math.abs(zEnd - zStart);
    const rotX = Math.PI / 2 - dir * slopeAngle;

    for (const side of [-1, 1]) {
        const wallX = side < 0 ? xMin + 0.01 : xMax - 0.01;
        const railX = wallX - side * 0.09;
        for (const [height, radius] of [[0.85, 0.021], [0.65, 0.018]]) {
            parts.steel.push(
                new THREE.CylinderGeometry(radius, radius, slopeLen, 10).rotateX(rotX).translate(railX, midY + height, midZ),
                new THREE.CylinderGeometry(radius, radius, 0.36, 8).rotateX(Math.PI / 2).translate(railX, toY + height, zEnd + dir * 0.18),
            );
            if (bottomStubLen > 0.02) {
                parts.steel.push(
                    new THREE.CylinderGeometry(radius, radius, bottomStubLen, 8)
                        .rotateX(Math.PI / 2)
                        .translate(railX, fromY + height, zStart - dir * (bottomStubLen / 2)),
                    new THREE.SphereGeometry(radius * 1.05, 8, 6).translate(railX, fromY + height, zStart - dir * bottomStubLen),
                );
            }
            for (let b = 0; b <= 6; b++) {
                const t = b / 6;
                addHandrailBracket(parts, wallX, railX, fromY + height + t * rise, zStart + dir * t * run);
            }
        }
    }
}

function addStairFlightSteps(parts, { xMin, xMax, zStart, fromY, run, rise, dir, steps, centerYellowLine = false, yellowNosingIndices = [] }) {
    const width = xMax - xMin;
    const midX = (xMin + xMax) / 2;
    const stepD = run / steps;
    const stepH = rise / steps;
    const yellowSet = new Set(yellowNosingIndices);

    for (let s = 0; s < steps; s++) {
        const yTop = fromY + (s + 1) * stepH;
        const zFront = zStart + dir * s * stepD;
        const zCenter = zFront + dir * (stepD / 2);
        const riserH = Math.min(stepH * 2.2, yTop - fromY);
        parts.stairGranite.push(
            new THREE.BoxGeometry(width, riserH, stepD + 0.015).translate(midX, yTop - riserH / 2 - 0.004, zCenter),
        );
        const tread = new THREE.PlaneGeometry(width, stepD + 0.01).rotateX(-Math.PI / 2);
        if (dir < 0) {
            const uv = tread.attributes.uv;
            for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
        }
        tread.translate(midX, yTop + 0.002, zCenter);
        parts.stairTread.push(tread);
        parts.stairNosingDark.push(
            new THREE.BoxGeometry(width - 0.04, 0.008, 0.032).translate(midX, yTop + 0.004, zFront + dir * 0.016),
        );
        if (centerYellowLine) {
            parts.stairYellow.push(
                new THREE.BoxGeometry(0.06, 0.006, stepD + 0.012).translate(midX, yTop + 0.006, zCenter),
                new THREE.BoxGeometry(0.06, stepH + 0.004, 0.007).translate(midX, yTop - stepH / 2, zFront - dir * 0.01),
            );
        }
        if (yellowSet.has(s)) {
            parts.stairYellow.push(
                new THREE.BoxGeometry(width - 0.04, 0.01, 0.042).translate(midX, yTop + 0.006, zFront + dir * 0.022),
            );
        }
    }

    const slopeAngle = Math.atan2(rise, run);
    const slopeLen = Math.hypot(rise, run);
    const midZ = zStart + dir * (run / 2);
    const midY = fromY + rise / 2;
    parts.stairGranite.push(
        new THREE.BoxGeometry(width, 0.28, slopeLen + 0.2).rotateX(-dir * slopeAngle).translate(midX, midY - 0.2, midZ),
    );
}

function addGraniteStairSteps(parts, link, dir, run, rise) {
    const { fromY, toY, xMin, xMax, zStart, zEnd } = link;
    const width = xMax - xMin;
    const midX = (xMin + xMax) / 2;
    // 26 bright speckled light-grey HK granite steps + bold yellow center traffic divider & top/bottom nosings (hd_16)
    addStairFlightSteps(parts, {
        xMin,
        xMax,
        zStart,
        fromY,
        run,
        rise,
        dir,
        steps: 26,
        centerYellowLine: true,
        yellowNosingIndices: [0, 25],
    });
    // Dark charcoal tactile blister pads at bottom & top landings + clean charcoal lead-in clear of cross-tactile (hd_12, hd_16)
    parts.tactileCharcoal.push(
        new THREE.PlaneGeometry(width - 0.12, 0.54).rotateX(-Math.PI / 2).translate(midX, fromY + 0.006, zStart - dir * 0.42),
        new THREE.PlaneGeometry(width - 0.12, 0.54).rotateX(-Math.PI / 2).translate(midX, toY + 0.006, zEnd + dir * 0.42),
    );
}

// 1:1 Enclosed stairwell with two 12-step flights, 1.4 m flat bright-granite mid-landing,
// dark charcoal blister tactile pads, crisp 0.06 m center yellow divider & straight N/S yellow circular floor arrows (hd_14)
function addEnclosedStairwellSteps(parts, link, dir, run, rise) {
    const { fromY, toY, xMin, xMax, zStart, zEnd } = link;
    const width = xMax - xMin;
    const midX = (xMin + xMax) / 2;
    const lowerRun = STAIRWELL_LOWER_RUN;
    const landingEnd = STAIRWELL_LANDING_END;
    const landingLen = landingEnd - lowerRun;
    const upperRun = Math.max(0.1, run - landingEnd);
    const midRise = rise / 2;
    const midY = fromY + midRise;
    const landingMidZ = zStart + dir * ((lowerRun + landingEnd) / 2);

    // Lower flight: s ∈ [0..3.3 m], 12 steps rising fromY -> fromY + 2.3 m
    addStairFlightSteps(parts, {
        xMin,
        xMax,
        zStart,
        fromY,
        run: lowerRun,
        rise: midRise,
        dir,
        steps: 12,
        centerYellowLine: true,
        yellowNosingIndices: [0, 11],
    });

    // Flat bright-granite mid-landing: s ∈ [3.3..4.7 m], y = fromY + 2.3 m
    parts.stairGranite.push(
        new THREE.BoxGeometry(width, 0.32, landingLen + 0.08).translate(midX, midY - 0.16, landingMidZ),
    );
    const landingTop = new THREE.PlaneGeometry(width, landingLen + 0.04).rotateX(-Math.PI / 2);
    const uv = landingTop.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getX(i) * 1.4, 0.04 + uv.getY(i) * 0.78);
    }
    landingTop.translate(midX, midY + 0.002, landingMidZ);
    parts.stairTread.push(landingTop);

    // 1080p-exact dark charcoal rubber blister tactile pads at BOTH mid-landing ends + center 0.06 m yellow divider (hd_14)
    parts.tactileCharcoal.push(
        new THREE.BoxGeometry(width - 0.08, 0.008, 0.34).translate(midX, midY + 0.004, zStart + dir * (lowerRun + 0.17)),
        new THREE.BoxGeometry(width - 0.08, 0.008, 0.34).translate(midX, midY + 0.004, zStart + dir * (landingEnd - 0.17)),
    );
    parts.stairYellow.push(
        new THREE.BoxGeometry(0.06, 0.008, Math.max(0.08, landingLen - 0.68)).translate(midX, midY + 0.004, landingMidZ),
    );
    // Yellow circular directional floor arrows rotated +PI/4 to cancel baked 45-degree icon tilt (circular geometry = zero diamond corners, hd_14)
    const upFloorRot = dir > 0 ? (-3 * Math.PI) / 4 : Math.PI / 4;
    const downFloorRot = dir > 0 ? Math.PI / 4 : (-3 * Math.PI) / 4;
    const upX = midX + dir * width * 0.24;
    const downX = midX - dir * width * 0.24;
    parts.platformHdSigns.push(
        createRotatedFloorCircleDecal(upX, midY + 0.006, landingMidZ, 0.155, [0.5, 0.5, 0.625, 0.625], upFloorRot),
        createRotatedFloorCircleDecal(downX, midY + 0.006, landingMidZ, 0.155, [0.5, 0.5, 0.625, 0.625], downFloorRot),
    );

    // Upper flight: s ∈ [4.7..8.0 m], 12 steps rising fromY + 2.3 m -> toY
    addStairFlightSteps(parts, {
        xMin,
        xMax,
        zStart: zStart + dir * landingEnd,
        fromY: midY,
        run: upperRun,
        rise: rise - midRise,
        dir,
        steps: 12,
        centerYellowLine: true,
        yellowNosingIndices: [0, 11],
    });

    // Bottom & top landing dark charcoal rubber blister tactile pads (hd_12, hd_14)
    parts.tactileCharcoal.push(
        new THREE.PlaneGeometry(width - 0.08, 0.58).rotateX(-Math.PI / 2).translate(midX, fromY + 0.006, zStart - dir * 0.44),
        new THREE.PlaneGeometry(width - 0.08, 0.58).rotateX(-Math.PI / 2).translate(midX, toY + 0.006, zEnd + dir * 0.44),
    );
}

// Stepped & sloped 22 mm grey-mosaic & brushed-stainless balustrade parapet (Frame 08 side-by-side bank)
function addSlopedGreyMosaicParapet(parts, bx, fromY, toY, zStart, zEnd, dir, slopeAngle, slopeLen, widthX = 0.22, omitBottomCap = false) {
    const run = Math.abs(zEnd - zStart);
    const rise = toY - fromY;
    const midY = (fromY + toY) / 2;
    const midZ = (zStart + zEnd) / 2;
    const rotX = -dir * slopeAngle;

    // Stepped 22 mm grey-mosaic under-wall sealing beneath the rising parapet cleanly down to fromY
    const segs = 4;
    const segRun = run / segs;
    for (let i = 0; i < segs; i++) {
        const segMidZ = zStart + dir * (i + 0.5) * segRun;
        const topH = Math.min(SOFFIT_BOTTOM, ((i + 0.5) / segs) * rise + 0.72);
        parts.greyMosaic.push(createMosaicBox(bx, fromY + topH / 2, segMidZ, widthX, topH, segRun + 0.04, MOSAIC_TILE));
    }
    parts.plinth.push(new THREE.BoxGeometry(widthX + 0.03, 0.12, run + 0.3).translate(bx, fromY + 0.06, midZ));

    // Sloped grey-mosaic parapet fascia & continuous brushed stainless coping cap riding the 30° incline
    parts.greyMosaic.push(
        new THREE.BoxGeometry(widthX, 0.68, slopeLen + 0.2).rotateX(rotX).translate(bx, midY + 0.56, midZ),
    );
    parts.steel.push(
        new THREE.BoxGeometry(widthX + 0.04, 0.045, slopeLen + 0.24).rotateX(rotX).translate(bx, midY + 0.92, midZ),
        new THREE.BoxGeometry(widthX + 0.04, 0.045, 0.52).translate(bx, toY + 0.92, zEnd + dir * 0.24),
    );
    if (!omitBottomCap) {
        parts.steel.push(new THREE.BoxGeometry(widthX + 0.04, 0.045, 0.52).translate(bx, fromY + 0.92, zStart - dir * 0.24));
    }
    addContactShadow(parts, bx, midZ, widthX + 0.1, run + 0.4, 0.22, fromY);
}

function addOpenStairEntrancePier(parts, fromY, _xMin, _xMax, _zStart, dir, isEastStair) {
    // Massive 1.24 x 1.15 m bullnose grey-mosaic structural pier fronting Platform 4 (hd_16, P13)
    const pierX = isEastStair ? 2.68 : -2.68;
    const pierW = 1.24;
    const pierD = 1.15;
    const pierZ = -0.35;
    const pierFrontEdgeZ = pierZ - dir * (pierD / 2);
    addGreyMosaicPierWithPlinth(parts, pierX, pierZ, fromY, pierW, pierD);
    // Continuous 22 mm grey-mosaic overhead structural lintel flush between East grey pier and widened West crimson pillar (hd_16)
    parts.greyMosaic.push(
        createMosaicBox(-0.04, fromY + 2.84, pierZ, 4.16, 0.32, 0.96, MOSAIC_TILE),
    );
    addFramedPanel(
        parts,
        pierX,
        fromY + 1.56,
        pierFrontEdgeZ,
        0.54,
        1.04,
        dir > 0 ? '-z' : '+z',
        [0.75, 0.75, 0.875, 1],
        0.022,
        0.02,
        'platformHdSigns',
    );
}

function addCompactGreenExitCube(parts, x, y, z) {
    const uv = [0.4375, 0.65625, 0.46875, 0.6875];
    parts.plinth.push(
        new THREE.BoxGeometry(0.46, 0.46, 0.15).translate(x, y, z),
        new THREE.CylinderGeometry(0.014, 0.014, 0.28, 6).translate(x - 0.14, y + 0.34, z),
        new THREE.CylinderGeometry(0.014, 0.014, 0.28, 6).translate(x + 0.14, y + 0.34, z),
    );
    parts.platformHdSigns.push(
        createVerticalQuad(x, y, z + 0.078, 0.4, 0.4, '+z', uv),
        createVerticalQuad(x, y, z - 0.078, 0.4, 0.4, '-z', uv),
    );
}

function addOpenStairSignsAndRailings(group, parts, resources, link, midX, dir) {
    const { fromY, toY, zStart, zEnd, pairedSide = null } = link;
    // Sleek brushed-stainless 2-bar guardrails cleanly flanking the adjacent 2016 escalator mouth clear of z=-2.95 cross-tactile (hd_16)
    if (pairedSide === 'east') {
        addTwoBarTubularGuardrail(parts, -1.98, zStart - dir * 0.25, zStart - dir * 1.45, fromY);
        addTwoBarTubularGuardrail(parts, -0.1, zStart - dir * 0.25, zStart - dir * 1.45, fromY);
    }
    // Authentic compact square green 出 EXIT cube centered over Zone 1 open granite stair (hd_16, P13!)
    addCompactGreenExitCube(parts, midX, fromY + 2.56, zStart - dir * 0.72);
    const extra = resources.models.hangingSignsExtra || {};
    const lowerSign = extra.lowerStairCompact || extra.lowerPlatform;
    if (toY < Y_L1 - 0.1 && lowerSign) {
        addClonedModel(group, lowerSign, midX, toY + 2.58, zEnd + dir * 0.95, dir > 0 ? Math.PI : 0);
    }
}

// Authentic Mong Kok side-by-side Open Granite Staircase beside an ascending escalator (hd_16 / hd_17 / hd_12)
function buildOpenStairwellLink(ctx, link) {
    const { group, parts, resources } = ctx;
    const { fromY, toY, xMin, xMax, zStart, zEnd, pairedSide = null, stackedBelow = false } = link;
    const dir = Math.sign(zEnd - zStart) || 1;
    const run = Math.abs(zEnd - zStart);
    const rise = toY - fromY;
    const width = xMax - xMin;
    const midX = (xMin + xMax) / 2;
    const slopeAngle = Math.atan2(rise, run);
    const slopeLen = Math.hypot(rise, run);
    const isEastStair = pairedSide === 'east';

    addGraniteStairSteps(parts, link, dir, run, rise);

    const outerX = isEastStair ? xMax + 0.16 : xMin - 0.16;
    addSlopedGreyMosaicParapet(parts, outerX, fromY, toY, zStart, zEnd, dir, slopeAngle, slopeLen, 0.22, true);
    addOpenStairEntrancePier(parts, fromY, xMin, xMax, zStart, dir, isEastStair);

    // Sleek brushed-stainless & grey-mosaic center divider separating open staircase from adjacent ascending escalator + slope-aligned arrows (hd_16)
    const centerX = pairedSide ? 0 : xMax + 0.16;
    addSlopedGreyMosaicParapet(parts, centerX, fromY, toY, zStart, zEnd, dir, slopeAngle, slopeLen, 0.22);
    const innerSign = isEastStair ? 1 : -1;
    const centerFace = isEastStair ? '+x' : '-x';
    const outerFace = isEastStair ? '-x' : '+x';
    const leftRoll = dir > 0 ? -slopeAngle - Math.PI / 4 : slopeAngle - Math.PI / 4;
    const rightRoll = dir > 0 ? slopeAngle - Math.PI / 4 : -slopeAngle - Math.PI / 4;
    for (const frac of [0.28, 0.68]) {
        const az = zStart + dir * (frac * run);
        const ay = fromY + frac * rise + 0.56;
        parts.platformHdSigns.push(
            createRotatedCircleDecal(centerX + innerSign * 0.12, ay, az, 0.115, centerFace, [0.5, 0.5, 0.625, 0.625], centerFace === '+x' ? leftRoll : rightRoll),
            createRotatedCircleDecal(outerX - innerSign * 0.12, ay, az, 0.115, outerFace, [0.5, 0.5, 0.625, 0.625], outerFace === '+x' ? leftRoll : rightRoll),
        );
    }

    if (!stackedBelow) {
        addUpperOpeningBalustrade(parts, xMin, xMax, zStart, zEnd, toY, pairedSide);
    }
    addStairwellLinkHandrails(parts, xMin, xMax, zStart, zEnd, fromY, toY, dir, slopeAngle, slopeLen, false, 0.08);
    addOpenStairSignsAndRailings(group, parts, resources, link, midX, dir);
    addContactShadow(parts, midX, zStart - dir * 0.4, width, 1, 0.24, fromY);
    addContactShadow(parts, midX, zEnd + dir * 0.4, width, 1, 0.24, toY);
}

function addStairwellCeilingTunnel(parts, midX, xMax, width, midZ, zStart, dir, run, fromY, toY) {
    const soffitStartY = fromY + 3;
    const soffitEndY = toY + 3;
    const soffitRise = soffitEndY - soffitStartY;
    const soffitAngle = Math.atan2(soffitRise, run);
    const soffitLen = Math.hypot(soffitRise, run);
    const soffitMidY = (soffitStartY + soffitEndY) / 2;

    const ceilSlab = new THREE.PlaneGeometry(width + 0.12, soffitLen + 0.24, 4, 12);
    ceilSlab.rotateX(Math.PI / 2 - dir * soffitAngle);
    ceilSlab.translate(midX, soffitMidY, midZ);
    parts.stairCeiling.push(ceilSlab);

    parts.plinth.push(
        new THREE.CylinderGeometry(0.032, 0.032, soffitLen + 0.1, 8)
            .rotateX(Math.PI / 2 - dir * soffitAngle)
            .translate(xMax - 0.11, soffitMidY - 0.06, midZ),
    );

    const cageRot = -dir * soffitAngle;
    for (let i = 0; i < 5; i++) {
        const frac = (i + 0.5) / 5;
        const lz = zStart + dir * (frac * run);
        const ly = soffitStartY + frac * soffitRise;
        parts.steel.push(new THREE.BoxGeometry(1.36, 0.024, 0.22).rotateX(cageRot).translate(midX, ly + 0.008, lz));
        parts.ceilingGroove.push(new THREE.BoxGeometry(1.28, 0.036, 0.16).rotateX(cageRot).translate(midX, ly + 0.002, lz));
        parts.lightPanel.push(new THREE.BoxGeometry(1.18, 0.02, 0.11).rotateX(cageRot).translate(midX, ly - 0.014, lz));
    }
}

function addStairwellHangingSigns(group, resources, midX, fromY, toY, zStart, zEnd, dir) {
    const signs = resources.models.hangingSigns || [];
    const extra = resources.models.hangingSignsExtra || {};
    if (signs.length >= 5) {
        addClonedModel(group, extra.exitEscStair || signs[4], midX, fromY + 2.58, zStart - dir * 0.7, dir > 0 ? 0 : Math.PI);
    }
    const lowerSign = extra.lowerStairCompact || extra.lowerPlatform;
    if (toY < Y_L1 - 0.1 && lowerSign) {
        addClonedModel(group, lowerSign, midX, toY + 2.58, zEnd + dir * 0.85, dir > 0 ? Math.PI : 0);
    }
}

// 1:1 Enclosed 22 mm grey-mosaic stairwell box with continuous 8.0 m sloped dark-concrete ceiling tunnel,
// 5 recessed horizontal fluorescent tube cages, upper-right conduit pipe, slope-aligned circular yellow arrows & outer aisle signage (hd_12 / hd_14)
function buildStairwellLink(ctx, link) {
    const { group, parts, resources } = ctx;
    const { fromY, toY, xMin, xMax, zStart, zEnd, pairedSide = null, cz = 0 } = link;
    const dir = Math.sign(zEnd - zStart) || 1;
    const run = Math.abs(zEnd - zStart);
    const rise = toY - fromY;
    const width = xMax - xMin;
    const midX = (xMin + xMax) / 2;
    const midZ = (zStart + zEnd) / 2;
    const slopeAngle = Math.atan2(rise, run);
    const slopeLen = Math.hypot(rise, run);
    const totalWallH = FLOOR_PITCH + SOFFIT_BOTTOM;
    const isL2LowerTransferZone = Math.abs(fromY - Y_L2) < 0.1 && cz === 1;

    addEnclosedStairwellSteps(parts, link, dir, run, rise);

    // Seamless full-height 22 mm grey-mosaic stairwell enclosure walls + outer platform signage & corner guards
    const leftWallX = pairedSide === 'east' ? 0 : xMin - 0.16;
    const rightWallX = pairedSide === 'west' ? 0 : xMax + 0.16;
    for (const [side, wx] of [[-1, leftWallX], [1, rightWallX]]) {
        parts.greyMosaic.push(createMosaicBox(wx, fromY + totalWallH / 2, midZ, 0.24, totalWallH, run + 0.4, MOSAIC_TILE));
        parts.plinth.push(
            new THREE.BoxGeometry(0.025, 0.14, run + 0.4).translate(wx + side * 0.125, fromY + 0.07, midZ),
            new THREE.BoxGeometry(0.025, 0.14, run + 0.4).translate(wx + side * 0.125, toY + 0.07, midZ),
        );
        if (Math.abs(wx) > 0.3) {
            const outerFacing = side < 0 ? '-x' : '+x';
            addEscalatorOuterWallDetails(parts, wx, outerFacing, fromY, midZ, run + 0.2, false, isL2LowerTransferZone);
            if (toY < Y_L1 - 0.1) {
                addEscalatorOuterWallDetails(parts, wx, outerFacing, toY, midZ, run + 0.2, false, false);
            }
        }
    }
    // Slope-aligned circular yellow directional arrows on BOTH inner grey-mosaic stairwell walls at mid-landing height (hd_14)
    const landingMidZ = zStart + dir * ((STAIRWELL_LOWER_RUN + STAIRWELL_LANDING_END) / 2);
    const midY = fromY + rise / 2;
    const leftRoll = dir > 0 ? -slopeAngle - Math.PI / 4 : slopeAngle - Math.PI / 4;
    const rightRoll = dir > 0 ? slopeAngle - Math.PI / 4 : -slopeAngle - Math.PI / 4;
    parts.platformHdSigns.push(
        createRotatedCircleDecal(leftWallX + 0.132, midY + 1.48, landingMidZ, 0.125, '+x', [0.5, 0.5, 0.625, 0.625], leftRoll),
        createRotatedCircleDecal(rightWallX - 0.132, midY + 1.48, landingMidZ, 0.125, '-x', [0.5, 0.5, 0.625, 0.625], rightRoll),
    );

    // Solid upper-floor back enclosure wall sealing the rear of the stairwell shaft + upper entry portal lintel
    const backZ = zStart - dir * 0.16;
    const backSpanX = rightWallX - leftWallX + 0.24;
    const backCenterX = (leftWallX + rightWallX) / 2;
    parts.greyMosaic.push(
        createMosaicBox(backCenterX, toY + SOFFIT_BOTTOM / 2, backZ, backSpanX, SOFFIT_BOTTOM, 0.24, MOSAIC_TILE),
        createMosaicBox(midX, toY + 2.95, zEnd + dir * 0.08, width + 0.08, 0.14, 0.24, MOSAIC_TILE),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(backSpanX, 0.14, 0.025).translate(backCenterX, toY + 0.07, backZ - dir * 0.125),
    );
    addContactShadow(parts, backCenterX, midZ, backSpanX + 0.08, run + 0.48, 0.24, toY);

    addStairwellCeilingTunnel(parts, midX, xMax, width, midZ, zStart, dir, run, fromY, toY);
    addStairwellLinkHandrails(parts, xMin, xMax, zStart, zEnd, fromY, toY, dir, slopeAngle, slopeLen, true);
    addStairwellHangingSigns(group, resources, midX, fromY, toY, zStart, zEnd, dir);
}

// ============================================================================
// C. REAL L1 TICKET HALL CONCOURSE (y = Y_L1 = 9.20 m, 21.60 m wide)
// ============================================================================

const L1_SHOP_MODEL_SPEC = {
    seven_eleven: { key: 'shop711', width: 4.8 },
    maxims_cakes: { key: 'shopMaxims', width: 4.4 },
    kiosk_bakery: { key: 'shopMaxims', width: 4.4 },
    kiosk_convenience: { key: 'shopMaxims', width: 4.4 },
    hung_fook_tong: { key: 'shopHungFookTong', width: 4.2 },
    kiosk_herbal: { key: 'shopHungFookTong', width: 4.2 },
    tong_ren_tang: { key: 'shopTongRenTang', width: 4.2 },
    herbal_pharmacy: { key: 'shopTongRenTang', width: 4.2 },
    pop_pop_rangers: { key: 'shopPopPop', width: 4.2 },
    kiosk_snacks: { key: 'shopPopPop', width: 4.2 },
    kiosk_cosmetics: { key: 'shopPopPop', width: 4.2 },
    kiosk_retail: { key: 'shopPopPop', width: 4.2 },
    hang_seng_bank: { key: 'bankHangSeng', width: 5.2 },
    boc_jetco: { key: 'atmBoc', width: 2.4 },
};

function getShopModelSpec(tenant) {
    return L1_SHOP_MODEL_SPEC[tenant] || { key: 'shopHungFookTong', width: 4.2 };
}

function addConcourseTransverseSlatBand(parts, xMin, xMax, zMin, zMax, ceilY, luminaireGaps) {
    const spanX = xMax - xMin;
    if (spanX < 0.2) return;
    const xMid = (xMin + xMax) / 2;
    const zSegs = splitInterval1D(zMin, zMax, luminaireGaps);
    const grooveZ = 0.028;
    for (const [s0, s1] of zSegs) {
        const segLen = s1 - s0;
        if (segLen < 0.16) continue;
        const count = Math.max(1, Math.round(segLen / 0.25));
        const slatD = (segLen - (count + 1) * grooveZ) / count;
        if (slatD < 0.06) continue;
        for (let i = 0; i < count; i++) {
            const sz = s0 + grooveZ + slatD / 2 + i * (slatD + grooveZ);
            parts.concourseCeiling.push(new THREE.BoxGeometry(spanX, 0.024, slatD).translate(xMid, ceilY + 0.018, sz));
        }
    }
}

function addConcourseLuminaireRowSlats(parts, fz, ceilY) {
    const fillerXBays = [
        [-CONCOURSE_HALF_WIDTH + 0.06, -8.72],
        [-6.88, -5.98],
        [-4.82, -3.52],
        [-1.68, 1.68],
        [3.52, 4.82],
        [5.98, 6.88],
        [8.72, CONCOURSE_HALF_WIDTH - 0.06],
    ];
    for (const [x0, x1] of fillerXBays) {
        const spanX = x1 - x0;
        const xMid = (x0 + x1) / 2;
        parts.concourseCeiling.push(
            new THREE.BoxGeometry(spanX, 0.024, 0.18).translate(xMid, ceilY + 0.018, fz - 0.105),
            new THREE.BoxGeometry(spanX, 0.024, 0.18).translate(xMid, ceilY + 0.018, fz + 0.105),
        );
    }
}

// 90°-corrected Mong Kok L1 Concourse ceiling: transverse East–West extruded aluminum slats,
// brushed pewter-silver flat metallic column-line beams (x = ±5.4), narrow 60 mm N-S cassette channels,
// and flush transverse East–West rectangular fluorescent luminaires (c24–c60; zero fake beam downlights).
function addConcourseCeilingL1(ctx, zMin, zMax) {
    const { parts, lit, concourseLuminaireInstances } = ctx;
    const ceilY = Y_L1 + CONCOURSE_CEILING_OFFSET;
    const beamY = ceilY - 0.014;
    const zLen = zMax - zMin;
    const zMid = (zMin + zMax) / 2;

    // Dark recessed acoustic plenum backing behind transverse aluminum slats
    parts.ceilingGroove.push(createSubdividedPlane(0, ceilY + 0.036, zMid, CONCOURSE_HALF_WIDTH * 2, zLen, false, 2));

    // Transverse East–West luminaire gaps along Z (3.0 m rhythm)
    const activeLuminaireZs = L1_CEILING_LIGHT_GRID.luminaireZRows.filter((fz) => fz > zMin + 0.35 && fz < zMax - 0.35);
    const luminaireGaps = activeLuminaireZs.map((fz) => [fz - 0.21, fz + 0.21]);

    // Transverse East–West aluminum slats spanning each structural X bay cleanly between column beams
    const xSlatBays = [
        [-CONCOURSE_HALF_WIDTH + 0.06, -5.98],
        [-4.82, 4.82],
        [5.98, CONCOURSE_HALF_WIDTH - 0.06],
    ];
    for (const [x0, x1] of xSlatBays) {
        addConcourseTransverseSlatBand(parts, x0, x1, zMin, zMax, ceilY, luminaireGaps);
    }

    // Wide brushed pewter-silver flat metallic column-line beams at x = ±5.4 (NOT black!)
    for (const bx of [-5.4, 5.4]) {
        parts.pewterBeam.push(new THREE.BoxGeometry(1.12, 0.044, zLen).translate(bx, beamY + 0.022, zMid));
        parts.steel.push(
            new THREE.BoxGeometry(0.026, 0.02, zLen).translate(bx - 0.56, beamY + 0.01, zMid),
            new THREE.BoxGeometry(0.026, 0.02, zLen).translate(bx + 0.56, beamY + 0.01, zMid),
        );
    }

    // Narrow 60 mm dark North–South modular cassette channels every ~2.4 m across X
    for (const cxRail of [-8.4, -2.4, 0, 2.4, 8.4]) {
        parts.ceilingGroove.push(new THREE.BoxGeometry(0.06, 0.022, zLen).translate(cxRail, ceilY + 0.011, zMid));
    }

    // Flush transverse East–West rectangular fluorescent luminaire boxes + continuous filler slats between fixtures
    for (const fz of activeLuminaireZs) {
        addConcourseLuminaireRowSlats(parts, fz, ceilY);
        for (const fx of L1_CEILING_LIGHT_GRID.xBays) {
            parts.steel.push(new THREE.BoxGeometry(1.82, 0.024, 0.38).translate(fx, ceilY + 0.012, fz));
            parts.ceilingGroove.push(new THREE.BoxGeometry(1.76, 0.018, 0.34).translate(fx, ceilY + 0.006, fz));
            concourseLuminaireInstances.push({ x: fx, y: ceilY - 0.004, z: fz, sx: 1, sz: 1, powered: lit });
        }
    }
}

function addConcourseExitStub(group, parts, side, ex, h, models) {
    const ew = ex.zMax - ex.zMin;
    const emz = (ex.zMin + ex.zMax) / 2;
    const stubSpan = HALF_CHUNK - CONCOURSE_HALF_WIDTH;
    const stubX = side * (CONCOURSE_HALF_WIDTH + stubSpan / 2);
    parts.terrazzo.push(createSubdividedPlane(stubX, Y_L1, emz, stubSpan, ew, true, TERRAZZO_TILE));
    parts.pewterBeam.push(createSubdividedPlane(stubX, Y_L1 + h, emz, stubSpan, ew, false, 2));
    for (const endZ of [ex.zMin, ex.zMax]) {
        const zSign = endZ === ex.zMin ? -1 : 1;
        // Authentic 22 mm ruby-crimson glass mosaic exit subway portal walls + rounded bullnose portal piers
        parts.redMosaic.push(
            createMosaicBox(stubX, Y_L1 + h / 2, endZ + zSign * 0.16, stubSpan, h, 0.32, MOSAIC_TILE),
            createChamferedPillar(side * CONCOURSE_HALF_WIDTH, endZ + zSign * 0.14, 0.34, 0.34, h - 0.14, MOSAIC_TILE, Y_L1 + 0.14, 0.065, 2),
        );
        parts.plinth.push(
            new THREE.BoxGeometry(stubSpan, 0.14, 0.04).translate(stubX, Y_L1 + 0.07, endZ - zSign * 0.01),
            createChamferedPillar(side * CONCOURSE_HALF_WIDTH, endZ + zSign * 0.14, 0.36, 0.36, 0.14, 1, Y_L1, 0.07, 1, true),
        );
    }
    parts.steel.push(new THREE.BoxGeometry(0.18, 0.22, ew + 0.2).translate(side * CONCOURSE_HALF_WIDTH, Y_L1 + h - 0.11, emz));
    addTactileRunClipped(
        parts,
        emz,
        side < 0 ? -HALF_CHUNK : CONCOURSE_HALF_WIDTH - 2.4,
        side < 0 ? -CONCOURSE_HALF_WIDTH + 2.4 : HALF_CHUNK,
        Y_L1,
        false,
        [],
        'tactileCharcoal',
    );
    const exitLetter = ex.exitLetter || ex.id[0];
    const exitSign = models.exitSigns?.[exitLetter] || models.hangingSigns?.[5];
    if (exitSign) {
        addClonedModel(group, exitSign, side * (CONCOURSE_HALF_WIDTH - 0.75), Y_L1 + 2.58, emz, side > 0 ? -Math.PI / 2 : Math.PI / 2);
    }
}

function addConcourseHeadwallDecor(parts, wallZ, inwardFacing, adUv) {
    const sign = inwardFacing === '+z' ? 1 : -1;
    parts.signMongKok.push(createVerticalQuad(0, Y_L1 + 1.95, wallZ + sign * 0.03, 2.2, 1.1, inwardFacing));
    addFramedPanel(parts, -3.4, Y_L1 + 1.55, wallZ + sign * 0.04, 2.1, 1.32, inwardFacing, [0, 0, 1, 1], 0.03, 0.026, 'stationLayoutMap');
    const adW = 2.1;
    const adH = 1.36;
    parts.plinth.push(new THREE.BoxGeometry(adW + 0.14, adH + 0.14, 0.08).translate(3.4, Y_L1 + 1.55, wallZ + sign * 0.04));
    parts.steel.push(
        new THREE.BoxGeometry(adW + 0.16, 0.022, 0.088).translate(3.4, Y_L1 + 1.55 + adH / 2 + 0.07, wallZ + sign * 0.044),
        new THREE.BoxGeometry(adW + 0.16, 0.022, 0.088).translate(3.4, Y_L1 + 1.55 - adH / 2 - 0.07, wallZ + sign * 0.044),
    );
    parts.trackAds.push(createVerticalQuad(3.4, Y_L1 + 1.55, wallZ + sign * 0.09, adW, adH, inwardFacing, adUv));
}

function collectSideWallOpenings(cz, side, sideExits) {
    const gaps = sideExits.map((e) => [e.zMin, e.zMax]);
    for (const shop of L1_SHOP_PLACEMENTS) {
        if (shop.cz !== cz || shop.side !== side) continue;
        const halfW = getShopModelSpec(shop.tenant).width / 2 - 0.02;
        gaps.push([shop.z - halfW, shop.z + halfW]);
    }
    return gaps;
}

function addConcourseOuterWallsL1(ctx, zMin, zMax, exitOpenings) {
    const { group, parts, cz, resources } = ctx;
    const h = CONCOURSE_CEILING_OFFSET;
    const wallThick = 0.4;

    for (const side of [-1, 1]) {
        const sideExits = exitOpenings.filter((e) => e.side === side);
        const gaps = collectSideWallOpenings(cz, side, sideExits);
        const segs = splitInterval1D(zMin, zMax, gaps);
        for (const [s0, s1] of segs) {
            const len = s1 - s0;
            if (len < 0.05) continue;
            const mz = (s0 + s1) / 2;
            const useSilverNe = cz === -4 && side === 1 && s1 <= -2;
            const wallTarget = useSilverNe ? 'silverEnamel' : 'concourseEnamel';
            parts[wallTarget].push(
                createMosaicBox(side * (CONCOURSE_HALF_WIDTH + 0.2), Y_L1 + h / 2, mz, wallThick, h, len, ENAMEL_TILE),
            );
            parts.plinth.push(
                new THREE.BoxGeometry(0.04, 0.14, len).translate(side * (CONCOURSE_HALF_WIDTH - 0.01), Y_L1 + 0.07, mz),
            );
        }
        for (const ex of sideExits) {
            addConcourseExitStub(group, parts, side, ex, h, resources.models);
        }
    }

    if (cz === STATION_MIN_CZ) {
        parts.concourseEnamel.push(createMosaicBox(0, Y_L1 + h / 2, -END_WALL_Z - 0.2, CONCOURSE_HALF_WIDTH * 2 + 0.8, h, 0.4, ENAMEL_TILE));
        parts.plinth.push(new THREE.BoxGeometry(CONCOURSE_HALF_WIDTH * 2, 0.14, 0.04).translate(0, Y_L1 + 0.07, -END_WALL_Z + 0.01));
        addConcourseHeadwallDecor(parts, -END_WALL_Z, '+z', [0, 0.5, 0.5, 1]);
    }
    if (cz === STATION_MAX_CZ) {
        parts.concourseEnamel.push(createMosaicBox(0, Y_L1 + h / 2, END_WALL_Z + 0.2, CONCOURSE_HALF_WIDTH * 2 + 0.8, h, 0.4, ENAMEL_TILE));
        parts.plinth.push(new THREE.BoxGeometry(CONCOURSE_HALF_WIDTH * 2, 0.14, 0.04).translate(0, Y_L1 + 0.07, END_WALL_Z - 0.01));
        addConcourseHeadwallDecor(parts, END_WALL_Z, '-z', [0.5, 0, 1, 0.5]);
    }
}

function addConcourseWallAd(parts, side, z, w, h, uvRect) {
    const wallX = side * CONCOURSE_HALF_WIDTH;
    const facing = side < 0 ? '+x' : '-x';
    parts.plinth.push(new THREE.BoxGeometry(0.08, h + 0.14, w + 0.14).translate(wallX - side * 0.04, Y_L1 + 1.54, z));
    parts.steel.push(
        new THREE.BoxGeometry(0.088, 0.022, w + 0.16).translate(wallX - side * 0.044, Y_L1 + 1.54 + h / 2 + 0.07, z),
        new THREE.BoxGeometry(0.088, 0.022, w + 0.16).translate(wallX - side * 0.044, Y_L1 + 1.54 - h / 2 - 0.07, z),
    );
    parts.trackAds.push(createVerticalQuad(wallX - side * 0.09, Y_L1 + 1.54, z, w, h, facing, uvRect));
}

function addConcourseExitMural(parts, side, zCenter) {
    // Wide flush Mong Kok L1 Concourse Exit Directory & Street Map mural (4.60 m W x 1.72 m H, ref_mok_exit_map.jpg)
    const wallX = side * (CONCOURSE_HALF_WIDTH - 0.035);
    const facing = side < 0 ? '+x' : '-x';
    addFramedPanel(parts, wallX, Y_L1 + 1.66, zCenter, 4.6, 1.72, facing, [0, 0, 1, 1], 0.026, 0.022, 'concourseExitMural');
}

function isWallSpotClear(cz, side, zCenter, halfSpan, exitOpenings) {
    const z0 = zCenter - halfSpan;
    const z1 = zCenter + halfSpan;
    if (exitOpenings.some((e) => e.side === side && z1 > e.zMin - 0.3 && z0 < e.zMax + 0.3)) return false;
    if (cz === L1_STREET_LIFT_ALCOVE.cz && side === -1 && z1 > -8.6 && z0 < -3.6) return false;
    for (const shop of L1_SHOP_PLACEMENTS) {
        if (shop.cz !== cz || shop.side !== side) continue;
        const sw = getShopModelSpec(shop.tenant).width / 2 + 0.25;
        if (z1 > shop.z - sw && z0 < shop.z + sw) return false;
    }
    for (const bank of L1_TICKET_BANKS) {
        if (bank.cz !== cz || bank.freestanding) continue;
        const bankSide = bank.x > 0 ? 1 : -1;
        if (bankSide !== side) continue;
        if (z1 > bank.z - bank.sz / 2 - 0.25 && z0 < bank.z + bank.sz / 2 + 0.25) return false;
    }
    return true;
}

// Authentic East perforated stainless barrier (c33-c45), West 3-bar tubular stainless railing (c35, c48-c54),
// and full-height mosaic / silver-enamel service-core partitions driven directly by L1_BARRIER_SEGMENTS.
function addPerforatedBarrier(parts, seg) {
    const cx = (seg.xMin + seg.xMax) / 2;
    const czPos = (seg.zMin + seg.zMax) / 2;
    const len = seg.orientation === 'ew' ? seg.xMax - seg.xMin : seg.zMax - seg.zMin;
    if (len < 0.15) return;
    const h = seg.height;
    const postCount = Math.max(2, Math.round(len / 1.55) + 1);
    const alongZ = seg.orientation === 'ns';

    if (alongZ) {
        parts.steel.push(
            new THREE.CylinderGeometry(0.025, 0.025, len, 8).rotateX(Math.PI / 2).translate(cx, Y_L1 + h, czPos),
            new THREE.BoxGeometry(0.055, 0.075, len).translate(cx, Y_L1 + 0.038, czPos),
            new THREE.BoxGeometry(0.032, 0.026, len).translate(cx, Y_L1 + 0.92, czPos),
            new THREE.BoxGeometry(0.032, 0.026, len).translate(cx, Y_L1 + 0.2, czPos),
        );
        parts.perforatedSteel.push(new THREE.BoxGeometry(0.018, 0.72, len - 0.04).translate(cx, Y_L1 + 0.56, czPos));
        for (let i = 0; i < postCount; i++) {
            const pz = seg.zMin + 0.04 + (i / (postCount - 1)) * Math.max(0.04, len - 0.08);
            parts.steel.push(new THREE.CylinderGeometry(0.022, 0.022, h, 8).translate(cx, Y_L1 + h / 2, pz));
        }
        addContactShadow(parts, cx, czPos, 0.18, len, 0.18, Y_L1);
        return;
    }
    parts.steel.push(
        new THREE.CylinderGeometry(0.025, 0.025, len, 8).rotateZ(Math.PI / 2).translate(cx, Y_L1 + h, czPos),
        new THREE.BoxGeometry(len, 0.075, 0.055).translate(cx, Y_L1 + 0.038, czPos),
    );
    parts.perforatedSteel.push(new THREE.BoxGeometry(len - 0.04, 0.72, 0.018).translate(cx, Y_L1 + 0.56, czPos));
    addContactShadow(parts, cx, czPos, len, 0.18, 0.18, Y_L1);
}

function addThreeBarRailing(parts, seg) {
    const cx = (seg.xMin + seg.xMax) / 2;
    const czPos = (seg.zMin + seg.zMax) / 2;
    const len = seg.zMax - seg.zMin;
    if (len < 0.15) return;
    const h = seg.height;
    const postCount = Math.max(2, Math.round(len / 1.55) + 1);
    for (const [ry, rad] of [[h, 0.024], [0.72, 0.016], [0.38, 0.016]]) {
        parts.steel.push(new THREE.CylinderGeometry(rad, rad, len, 8).rotateX(Math.PI / 2).translate(cx, Y_L1 + ry, czPos));
    }
    for (let i = 0; i < postCount; i++) {
        const pz = seg.zMin + 0.04 + (i / (postCount - 1)) * Math.max(0.04, len - 0.08);
        parts.steel.push(
            new THREE.CylinderGeometry(0.022, 0.022, h, 8).translate(cx, Y_L1 + h / 2, pz),
            new THREE.CylinderGeometry(0.045, 0.048, 0.014, 8).translate(cx, Y_L1 + 0.007, pz),
        );
    }
    addContactShadow(parts, cx, czPos, 0.14, len, 0.14, Y_L1);
}

function addL1PerimeterBarriers(parts, cz) {
    for (const seg of L1_BARRIER_SEGMENTS) {
        if (seg.cz !== cz) continue;
        const cx = (seg.xMin + seg.xMax) / 2;
        const czPos = (seg.zMin + seg.zMax) / 2;
        const sx = seg.xMax - seg.xMin;
        const sz = seg.zMax - seg.zMin;
        switch (seg.style) {
            case 'perforated_steel': {
                addPerforatedBarrier(parts, seg);
                break;
            }
            case 'three_bar_rail': {
                addThreeBarRailing(parts, seg);
                break;
            }
            case 'service_wall': {
                // NE Exit B arrival satin silver-grey service-core wall + backlit "✕ 不准等候 No waiting ✕" fascia (c22-c26)
                parts.silverEnamel.push(createMosaicBox(cx, Y_L1 + CONCOURSE_CEILING_OFFSET / 2, czPos, sx, CONCOURSE_CEILING_OFFSET, sz, ENAMEL_TILE));
                parts.plinth.push(new THREE.BoxGeometry(sx + 0.04, 0.14, sz + 0.04).translate(cx, Y_L1 + 0.07, czPos));
                const panelSteps = Math.max(2, Math.round(sz / 1.4));
                for (let k = 1; k < panelSteps; k++) {
                    const jz = seg.zMin + (k / panelSteps) * sz;
                    parts.ceilingGroove.push(new THREE.BoxGeometry(sx + 0.012, CONCOURSE_CEILING_OFFSET - 0.16, 0.014).translate(cx, Y_L1 + 1.56, jz));
                }
                // Backlit "✕ 不准等候 No waiting ✕" fascia facing Exit B arrival (+x, Slot 12 flipY=true: [0, 0.125, 0.5, 0.25])
                addFramedPanel(parts, seg.xMax + 0.015, Y_L1 + 2.38, 0.2, 2.2, 0.54, '+x', [0, 0.125, 0.5, 0.25], 0.022, 0.024, 'concourseSignsL1');
                addContactShadow(parts, cx, czPos, sx, sz, 0.3, Y_L1);
                break;
            }
            case 'solid_partition': {
                parts.greyMosaic.push(createMosaicBox(cx, Y_L1 + CONCOURSE_CEILING_OFFSET / 2, czPos, sx, CONCOURSE_CEILING_OFFSET, sz, MOSAIC_TILE));
                parts.plinth.push(new THREE.BoxGeometry(sx + 0.04, 0.14, sz + 0.04).translate(cx, Y_L1 + 0.07, czPos));
                if (seg.orientation === 'ew' && sx >= 4) {
                    parts.signMongKok.push(
                        createVerticalQuad(cx, Y_L1 + 2.02, seg.zMin - 0.02, 2.1, 1.05, '-z'),
                        createVerticalQuad(cx, Y_L1 + 2.02, seg.zMax + 0.02, 2.1, 1.05, '+z'),
                    );
                }
                addContactShadow(parts, cx, czPos, sx, sz, 0.3, Y_L1);
                break;
            }
            default: {
                break;
            }
        }
    }
}

function getBankCabinetPositions(seg) {
    const margin = 0.16;
    if (seg.len < 0.54) return [seg.mid];
    const usable = seg.len - margin * 2;
    const count = Math.max(2, Math.round(usable / 0.84) + 1);
    const out = [];
    for (let i = 0; i < count; i++) {
        out.push(seg.min + margin + (i / (count - 1)) * usable);
    }
    return out;
}

function chooseGateRotation(bank, pos, isFirst, isLast, segIndex, totalSegs) {
    if (bank.orientation === 'ew') {
        const defaultRot = bank.entryDir === '+z' ? Math.PI : 0;
        if (isLast && segIndex < totalSegs - 1) return Math.PI; // flap points -X (away from wide lane)
        if (isFirst && segIndex > 0) return 0; // flap points +X (away from wide lane)
        return defaultRot;
    }
    // orientation === 'ns': rotY = +PI/2 faces +X (flap -Z); rotY = -PI/2 faces -X (flap +Z)
    const defaultRot = bank.entryDir === '-x' ? Math.PI / 2 : -Math.PI / 2;
    if (isLast && segIndex < totalSegs - 1) return Math.PI / 2; // flap points -Z (away from wide lane)
    if (isFirst && segIndex > 0) return -Math.PI / 2; // flap points +Z (away from wide lane)
    return defaultRot;
}

// 8 perimeter C3025 contactless fare-gate banks (49 gates) with clear 1.36 m wide accessible lanes & overhead lightboxes.
function addL1FareGateBanks(ctx) {
    const { group, parts, cz, resources } = ctx;
    const { models } = resources;
    const l1Signs = models.concourseSignsL1 || {};
    const placements = [];

    for (const bank of L1_FARE_GATE_BANKS) {
        if (bank.cz !== cz) continue;
        const segments = getFareGateSolidSegments(bank);
        const signRot = bank.orientation === 'ew' ? 0 : Math.PI / 2;

        segments.forEach((seg, segIndex) => {
            const coords = getBankCabinetPositions(seg);
            coords.forEach((coord, idx) => {
                const rotY = chooseGateRotation(bank, coord, idx === 0, idx === coords.length - 1, segIndex, segments.length);
                if (bank.orientation === 'ew') {
                    placements.push([coord, Y_L1, bank.axisCoord, rotY]);
                } else {
                    placements.push([bank.axisCoord, Y_L1, coord, rotY]);
                }
            });
            if (bank.orientation === 'ew') {
                addContactShadow(parts, seg.mid, bank.axisCoord, seg.len, bank.depth, 0.24, Y_L1);
            } else {
                addContactShadow(parts, bank.axisCoord, seg.mid, bank.depth, seg.len, 0.24, Y_L1);
            }
            if (seg.len >= 1.5 && l1Signs.gateEntry) {
                const sx = bank.orientation === 'ew' ? seg.mid : bank.axisCoord;
                const sz = bank.orientation === 'ew' ? bank.axisCoord : seg.mid;
                addClonedModel(group, l1Signs.gateEntry, sx, Y_L1 + 2.58, sz, signRot);
            }
        });

        for (const laneCenter of bank.wideLanes) {
            if (!l1Signs.gateWide) continue;
            const wx = bank.orientation === 'ew' ? laneCenter : bank.axisCoord;
            const wz = bank.orientation === 'ew' ? bank.axisCoord : laneCenter;
            addClonedModel(group, l1Signs.gateWide, wx, Y_L1 + 2.58, wz, signRot);
        }
    }

    addInstancedModelGroup(group, models.fareGate, placements, 'L1');
}

// Freestanding NE Ticket+AVM Island (walkable behind against crimson wall, NO phantom navy canopy!) + 3 compact wall banks.
function addL1TicketAndAvmBanks(ctx) {
    const { group, parts, cz, resources } = ctx;
    const { models } = resources;
    const ticketPlacements = [];
    const avmPlacements = [];

    for (const bank of L1_TICKET_BANKS) {
        if (bank.cz !== cz) continue;
        const rotY = bank.facing === '-x' ? -Math.PI / 2 : Math.PI / 2;
        const count = bank.units.length;
        const pitch = Math.min(0.84, (bank.sz - 0.36) / Math.max(1, count - 1));
        const startZ = bank.z - ((count - 1) * pitch) / 2;

        bank.units.forEach((unitType, idx) => {
            const uz = startZ + idx * pitch;
            if (unitType === 'avm' && models.avmMachine) {
                avmPlacements.push([bank.x, Y_L1, uz, rotY]);
            } else {
                ticketPlacements.push([bank.x, Y_L1, uz, rotY]);
            }
        });

        parts.plinth.push(new THREE.BoxGeometry(bank.sx + 0.04, 0.04, bank.sz).translate(bank.x, Y_L1 + 0.02, bank.z));
        addContactShadow(parts, bank.x, bank.z, bank.sx + 0.16, bank.sz + 0.18, 0.28, Y_L1);
    }

    addInstancedModelGroup(group, models.ticketMachine, ticketPlacements, 'L1');
    addInstancedModelGroup(group, models.avmMachine, avmPlacements, 'L1');
}

// Unpaid-Only Retail & Banking Clusters (ZERO shops in Paid Area; flush into concourse wall cutouts).
function addL1ShopsAndBanks(ctx) {
    const { group, parts, cz, resources } = ctx;
    const { models } = resources;
    for (const shop of L1_SHOP_PLACEMENTS) {
        if (shop.cz !== cz) continue;
        const spec = getShopModelSpec(shop.tenant);
        const model = models[spec.key] || models.shopfrontBank;
        const x = shop.side * CONCOURSE_HALF_WIDTH;
        const rotY = shop.side < 0 ? Math.PI / 2 : -Math.PI / 2;
        addClonedModel(group, model, x, Y_L1, shop.z, rotY);
        addContactShadow(parts, shop.side * (CONCOURSE_HALF_WIDTH - 0.36), shop.z, 0.72, spec.width, 0.3, Y_L1);
    }
}

// Two curved yellow-band East CSCs straddling x = +6.0 + white 乘客資訊 QR Totem + Wall AED + overhead 客務中心 ? ↑ signs.
function addL1CscBooths(ctx) {
    const { group, parts, cz, resources } = ctx;
    const { models } = resources;
    const l1Signs = models.concourseSignsL1 || {};

    for (const csc of L1_CSC_BOOTHS) {
        if (csc.cz !== cz) continue;
        const booth = addClonedModel(group, models.customerService, csc.x, Y_L1, csc.z, Math.PI / 2, true);
        if (booth) {
            booth.scale.set(csc.shape === 'circular' ? 0.66 : 0.84, 1, 0.96);
        }
        addContactShadow(parts, csc.x, csc.z, csc.sx + 0.35, csc.sz + 0.35, 0.4, Y_L1);

        if (csc.hasInfoTotem && csc.totemPos && models.infoTotem) {
            addClonedModel(group, models.infoTotem, csc.totemPos.x, Y_L1, csc.totemPos.z, -Math.PI / 2);
            addContactShadow(parts, csc.totemPos.x, csc.totemPos.z, 0.34, 0.72, 0.22, Y_L1);
        }
        if (csc.hasAed && csc.aedPos) {
            parts.steel.push(new THREE.BoxGeometry(0.18, 2.15, 0.68).translate(csc.aedPos.x, Y_L1 + 1.075, csc.aedPos.z));
            addWallAedCabinet(parts, csc.aedPos.x - 0.09, Y_L1 + 1.48, csc.aedPos.z, '-x');
            addWallAedCabinet(parts, csc.aedPos.x + 0.09, Y_L1 + 1.48, csc.aedPos.z, '+x');
        }
        if (l1Signs.cscDir) {
            addClonedModel(group, l1Signs.cscDir, csc.x - 2.2, Y_L1 + 2.58, csc.z, 0);
        }
    }
}

// Authentic Paid-Area Public Toilets tucked inside NW Paid corner (cz = -4, x ∈ [-5.90, -3.80], z ∈ [-4.05, -0.55], opening +X).
function addL1PaidToilets(ctx) {
    const { group, parts, resources } = ctx;
    const { models } = resources;
    const t = L1_PAID_TOILET_BOX;
    const frontX = t.x + t.sx / 2; // -3.80
    const backX = t.x - t.sx / 2; // -5.90
    const zMin = t.z - t.sz / 2; // -4.05
    const zMax = t.z + t.sz / 2; // -0.55

    parts.greyMosaic.push(
        createMosaicBox(backX + 0.12, Y_L1 + 1.5, t.z, 0.24, 3, t.sz, MOSAIC_TILE),
        createMosaicBox(t.x, Y_L1 + 1.5, zMin + 0.1, t.sx, 3, 0.2, MOSAIC_TILE),
        createMosaicBox(t.x, Y_L1 + 1.5, zMax - 0.1, t.sx, 3, 0.2, MOSAIC_TILE),
        createMosaicBox(frontX - 0.12, Y_L1 + 2.58, t.z, 0.24, 0.84, t.sz, MOSAIC_TILE),
    );
    parts.soffitPlain.push(createSubdividedPlane(t.x + 0.1, Y_L1 + 2.52, t.z, t.sx - 0.4, t.sz - 0.4, false, 2));
    parts.lightPanel.push(new THREE.PlaneGeometry(0.24, t.sz - 0.7).rotateX(Math.PI / 2).translate(t.x + 0.12, Y_L1 + 2.5, t.z));

    const piers = [
        [zMin + 0.24, 0.48],
        [t.z - 0.56, 0.28],
        [t.z + 0.56, 0.28],
        [zMax - 0.24, 0.48],
    ];
    for (const [pz, pw] of piers) {
        parts.greyMosaic.push(createMosaicBox(frontX - 0.12, Y_L1 + 1.08, pz, 0.24, 2.16, pw, MOSAIC_TILE));
        parts.plinth.push(new THREE.BoxGeometry(0.28, 0.14, pw + 0.02).translate(frontX - 0.12, Y_L1 + 0.07, pz));
    }
    for (const doorZ of [t.z - 1.08, t.z, t.z + 1.08]) {
        parts.steel.push(
            new THREE.BoxGeometry(0.26, 2.16, 0.04).translate(frontX - 0.12, Y_L1 + 1.08, doorZ - 0.38),
            new THREE.BoxGeometry(0.26, 2.16, 0.04).translate(frontX - 0.12, Y_L1 + 1.08, doorZ + 0.38),
            new THREE.BoxGeometry(0.28, 0.055, 0.82).translate(frontX - 0.12, Y_L1 + 2.16, doorZ),
        );
    }

    // Authentic dark charcoal MTR backlit `洗手間 Toilets` fascia (exit-signs-atlas Row 2 Col 1, flipY=true: [0.5, 0.25, 1, 0.5])
    parts.plinth.push(new THREE.BoxGeometry(0.1, 0.44, 2.26).translate(frontX + 0.05, Y_L1 + 2.56, t.z));
    parts.steel.push(
        new THREE.BoxGeometry(0.12, 0.022, 2.3).translate(frontX + 0.055, Y_L1 + 2.79, t.z),
        new THREE.BoxGeometry(0.12, 0.022, 2.3).translate(frontX + 0.055, Y_L1 + 2.33, t.z),
    );
    parts.toiletFascia.push(createVerticalQuad(frontX + 0.106, Y_L1 + 2.56, t.z, 2.16, 0.38, '+x', [0.5, 0.25, 1, 0.5]));
    addTactileRunClipped(parts, t.z, frontX + 0.1, -0.6, Y_L1, false, [], 'tactileCharcoal');
    addContactShadow(parts, t.x, t.z, t.sx, t.sz, 0.32, Y_L1);

    if (models.exitSigns?.toilets) {
        addClonedModel(group, models.exitSigns.toilets, -1.6, Y_L1 + 2.58, t.z, Math.PI / 2);
    }
}

// Exit A1 Street Lift Alcove + HK Post Box in NW Unpaid Corridor (cz = -4, -X, matching mok_layout_official.png).
function addL1StreetLiftAlcove(ctx) {
    const { group, parts, resources } = ctx;
    const { models } = resources;
    const s = L1_STREET_LIFT_ALCOVE;
    const frontX = s.x + s.sx / 2; // -9.90

    parts.greyMosaic.push(createMosaicBox(s.x, Y_L1 + 1.5, s.z, s.sx, 3, s.sz, MOSAIC_TILE));
    parts.plinth.push(new THREE.BoxGeometry(s.sx + 0.04, 0.14, s.sz + 0.04).translate(s.x, Y_L1 + 0.07, s.z));
    parts.liftDoors.push(createVerticalQuad(frontX + 0.02, Y_L1 + 1.08, s.z, 1.38, 2.16, '+x'));
    parts.liftFrostedMint.push(
        createVerticalQuad(frontX + 0.018, Y_L1 + 1.38, s.z - 1.12, 0.78, 2.58, '+x'),
        createVerticalQuad(frontX + 0.018, Y_L1 + 1.38, s.z + 1.12, 0.78, 2.58, '+x'),
        createVerticalQuad(frontX + 0.018, Y_L1 + 2.8, s.z, 3.08, 0.26, '+x'),
    );
    addClonedModel(group, models.liftPanel, frontX + 0.005, Y_L1, s.z, Math.PI / 2);
    addContactShadow(parts, s.x, s.z, s.sx + 0.12, s.sz + 0.12, 0.3, Y_L1);

    // Cylindrical HK green/silver street-concourse Post Box at Exit A1 alcove shoulder
    if (s.postBoxPos) {
        const { x: px, z: pz } = s.postBoxPos;
        parts.plinth.push(new THREE.CylinderGeometry(0.24, 0.26, 0.18, 12).translate(px, Y_L1 + 0.09, pz));
        parts.steel.push(
            new THREE.CylinderGeometry(0.22, 0.22, 1.18, 12).translate(px, Y_L1 + 0.77, pz),
            new THREE.CylinderGeometry(0.25, 0.23, 0.12, 12).translate(px, Y_L1 + 1.4, pz),
        );
        parts.mtrNavy.push(new THREE.BoxGeometry(0.04, 0.06, 0.22).translate(px + 0.21, Y_L1 + 1.16, pz));
        addContactShadow(parts, px, pz, 0.56, 0.56, 0.2, Y_L1);
    }

    if (models.concourseSignsL1?.exitLift) {
        addClonedModel(group, models.concourseSignsL1.exitLift, -8.35, Y_L1 + 2.58, s.z, Math.PI / 2);
    }
}

// 90°-Corrected Translucent Frosted-Mint Glass 3-Level L1 Lift Shaft (cz = -1, sx = 4.1, sz = 3.5):
// Doors face SOUTH (+Z) & NORTH (-Z) matching L2/L3; full frosted pale-mint glass & 3 red safety stripes on ±X flanks (c48, ref_mongkok_lift.jpg).
function addConcourseLiftEnclosure(parts, group, models) {
    const l = L1_LIFT_SHAFT;
    const hx = l.sx / 2; // 2.05
    const hz = l.sz / 2; // 1.75

    // Inner core structural frame recessed slightly behind translucent mint-glass curtain walls
    parts.greyMosaic.push(createMosaicBox(0, Y_L1 + 1.5, 0, l.sx - 0.14, 2.94, l.sz - 0.14, MOSAIC_TILE));
    parts.plinth.push(new THREE.BoxGeometry(l.sx + 0.04, 0.14, l.sz + 0.04).translate(0, Y_L1 + 0.07, 0));
    parts.steel.push(
        new THREE.BoxGeometry(l.sx + 0.04, 0.06, l.sz + 0.04).translate(0, Y_L1 + 2.97, 0),
        new THREE.BoxGeometry(l.sx + 0.02, 0.055, l.sz + 0.02).translate(0, Y_L1 + 2.68, 0),
    );
    addContactShadow(parts, 0, 0, l.sx, l.sz, 0.4, Y_L1);

    // Full translucent frosted pale-mint glass side walls on ±X with brushed-stainless vertical mullions & 3 horizontal red stripes
    for (const sideX of [-1, 1]) {
        const fx = sideX * hx;
        const facingX = sideX > 0 ? '+x' : '-x';
        parts.liftFrostedMint.push(createVerticalQuad(fx, Y_L1 + 1.54, 0, l.sz - 0.08, 2.8, facingX));
        for (const stripeY of [1.03, 1.09, 1.15]) {
            parts.redMosaic.push(new THREE.BoxGeometry(0.014, 0.028, l.sz - 0.12).translate(fx + sideX * 0.008, Y_L1 + stripeY, 0));
        }
        for (const mz of [-hz, -0.58, 0.58, hz]) {
            parts.steel.push(new THREE.BoxGeometry(0.048, 2.96, 0.048).translate(fx, Y_L1 + 1.5, mz));
        }
        parts.steel.push(
            new THREE.CylinderGeometry(0.02, 0.02, l.sz - 0.18, 8).rotateX(Math.PI / 2).translate(fx + sideX * 0.06, Y_L1 + 0.14, 0),
        );
    }

    // SOUTH (+Z) & NORTH (-Z) Lift Door Portals + Left Frosted-Mint Flank + Right Crimson Priority Directory + Priority/Others Floor Tiles
    for (const sideZ of [-1, 1]) {
        const fz = sideZ * hz;
        const facingZ = sideZ > 0 ? '+z' : '-z';
        const rotY = sideZ > 0 ? 0 : Math.PI;
        const leftX = -sideZ * 1.42;
        const rightX = sideZ * 1.42;

        parts.liftDoors.push(createVerticalQuad(0, Y_L1 + 1.08, fz + sideZ * 0.018, 1.44, 2.16, facingZ));
        addClonedModel(group, models.liftPanel, 0, Y_L1, fz + sideZ * 0.005, rotY);

        parts.liftFrostedMint.push(
            createVerticalQuad(leftX, Y_L1 + 1.38, fz + sideZ * 0.014, 1.14, 2.58, facingZ),
            createVerticalQuad(0, Y_L1 + 2.82, fz + sideZ * 0.014, l.sx - 0.08, 0.28, facingZ),
        );
        for (const stripeY of [1.03, 1.09, 1.15]) {
            parts.redMosaic.push(new THREE.BoxGeometry(1.1, 0.028, 0.014).translate(leftX, Y_L1 + stripeY, fz + sideZ * 0.022));
        }
        // Right flank: Crimson "優先使用 Priority" + L1 directory panel (Col 0 = L1)
        parts.liftPriorityPanel.push(createVerticalQuad(rightX, Y_L1 + 1.38, fz + sideZ * 0.014, 1.14, 2.58, facingZ, [0, 0, 1 / 3, 1]));

        parts.steel.push(
            new THREE.BoxGeometry(0.044, 2.68, 0.042).translate(-0.84, Y_L1 + 1.38, fz + sideZ * 0.018),
            new THREE.BoxGeometry(0.044, 2.68, 0.042).translate(0.84, Y_L1 + 1.38, fz + sideZ * 0.018),
            new THREE.CylinderGeometry(0.02, 0.02, 1.04, 8).rotateZ(Math.PI / 2).translate(leftX, Y_L1 + 0.14, fz + sideZ * 0.065),
            new THREE.CylinderGeometry(0.02, 0.02, 1.04, 8).rotateZ(Math.PI / 2).translate(rightX, Y_L1 + 0.14, fz + sideZ * 0.065),
        );

        // Charcoal threshold mat + crimson 優先使用 Priority (BL) & navy 其他乘客 Others (BR) queue tiles
        parts.plinth.push(new THREE.BoxGeometry(1.56, 0.008, 0.52).translate(0, Y_L1 + 0.004, fz + sideZ * 0.28));
        parts.concourseFloorDecals.push(
            createFloorDecalQuad(rightX * 0.45, Y_L1 + 0.006, fz + sideZ * 1.02, 0.84, 0.84, [0, 0, 0.5, 0.5], rotY),
            createFloorDecalQuad(leftX * 0.45, Y_L1 + 0.006, fz + sideZ * 1.02, 0.84, 0.84, [0.5, 0, 1, 0.5], rotY),
        );
    }

    if (models.concourseSignsL1?.liftTrain) {
        addClonedModel(group, models.concourseSignsL1.liftTrain, 0, Y_L1 + 2.58, 4.2, 0);
        addClonedModel(group, models.concourseSignsL1.liftTrain, 0, Y_L1 + 2.58, -4.2, Math.PI);
    }
}

const L1_CURVED_HYDRANT_SPOTS = [
    { cz: -2, x: 5.4, z: 8 + PILLAR_SIZE_Z / 2 + 0.01, rotY: 0 },
    { cz: 0, x: -5.4, z: -8 - PILLAR_SIZE_Z / 2 - 0.01, rotY: Math.PI },
    { cz: 1, x: 5.4, z: -8 - PILLAR_SIZE_Z / 2 - 0.01, rotY: Math.PI },
];

function addConcourseColumnPropsL1(ctx, zMin, zMax, floorOpenings, beamSoffitH) {
    const { group, parts, cz, resources } = ctx;
    const { models } = resources;

    // Curved brushed-stainless Fire Hydrant cabinets hugging escalator-end / paid-aisle columns (c44)
    for (const spot of L1_CURVED_HYDRANT_SPOTS) {
        if (spot.cz !== cz || !models.hydrantCurved) continue;
        addClonedModel(group, models.hydrantCurved, spot.x, Y_L1, spot.z, spot.rotY);
        addContactShadow(parts, spot.x, spot.z + (spot.rotY === 0 ? 0.2 : -0.2), 0.84, 0.44, 0.22, Y_L1);
    }

    for (const [cxPos, czPos] of [[-5.4, -3], [5.4, -3], [-5.4, 5], [5.4, 5]]) {
        if (czPos > zMin + 1 && czPos < zMax - 1) {
            addClonedModel(group, models.cctv, cxPos, Y_L1 + beamSoffitH, czPos, 0);
        }
    }
    for (const [tx, tz] of [[-4.5, -8], [4.5, -8], [-4.5, 8], [4.5, 8]]) {
        if (tz > zMin + 1 && tz < zMax - 1 && !overlapsAnyOpening(tx - 0.4, tx + 0.4, tz - 0.4, tz + 0.4, floorOpenings)) {
            addClonedModel(group, models.trashBin, tx, Y_L1, tz, 0);
            addContactShadow(parts, tx, tz, 0.46, 0.46, 0.22, Y_L1);
        }
    }

    // Blue-bar 14°C 15:29 Concourse Weather/Service Info LCDs (NOT platform train-arrival PIDs!)
    const infoLcd = models.concourseInfoLcd || models.pidMonitor;
    addClonedModel(group, infoLcd, -4.15, Y_L1 + 2.56, -6.2, 0);
    addClonedModel(group, infoLcd, 4.15, Y_L1 + 2.56, 6.2, 0);
}

function addSingleConcourseColumnL1(parts, px, pz, beamSoffitH, useTwoTone, boardUvs) {
    const faceZ = PILLAR_SIZE_Z / 2;
    if (useTwoTone) {
        addTwoTonePillarWithPlinth(parts, px, pz, Y_L1, PILLAR_SIZE_X, PILLAR_SIZE_Z, beamSoffitH);
    } else {
        addPillarWithPlinth(parts, px, pz, Y_L1, PILLAR_SIZE_X, PILLAR_SIZE_Z, beamSoffitH);
    }
    const frontUv = pz < 0 ? boardUvs.exit : boardUvs.plat;
    const backUv = px > 0 ? boardUvs.esc : boardUvs.exit;
    addFramedPanel(parts, px, Y_L1 + 1.66, pz + faceZ, 0.58, 0.88, '+z', frontUv, 0.022, 0.02, 'concourseSignsL1');
    addFramedPanel(parts, px, Y_L1 + 1.66, pz - faceZ, 0.56, 0.84, '-z', backUv, 0.022, 0.02, 'concourseSignsL1');
    parts.concourseSignsL1.push(createVerticalQuad(px, Y_L1 + 2.34, pz + faceZ + 0.012, 0.22, 0.22, '+z', boardUvs.wifi));
    addPillarMicroFixtures(parts, px, pz - faceZ, -1, Y_L1);
}

function addConcourseColumnsL1(ctx, zMin, zMax, floorOpenings) {
    const { parts, cz } = ctx;
    const beamSoffitH = CONCOURSE_CEILING_OFFSET - 0.014;
    const useTwoTone = cz >= -2 && cz <= 2;
    const boardUvs = {
        exit: cz <= -1 ? [0.65625, 0.25, 0.828125, 0.5] : [0.828125, 0.25, 1, 0.5],
        plat: [0.5, 0.25, 0.65625, 0.5],
        esc: [0.828125, 0, 1, 0.25],
        wifi: [0.25, 0, 0.375, 0.125],
    };

    for (const px of [-5.4, 5.4]) {
        for (const pz of [-8, 8]) {
            if (pz < zMin + 0.9 || pz > zMax - 0.9) continue;
            if (overlapsAnyOpening(px - 0.7, px + 0.7, pz - 0.8, pz + 0.8, floorOpenings, 0.3)) continue;
            addSingleConcourseColumnL1(parts, px, pz, beamSoffitH, useTwoTone, boardUvs);
        }
    }

    addConcourseColumnPropsL1(ctx, zMin, zMax, floorOpenings, beamSoffitH);
}

const L1_WALL_AD_UVS = [
    [0, 0.5, 0.5, 1],
    [0.5, 0.5, 1, 1],
    [0, 0, 0.5, 0.5],
    [0.5, 0, 1, 0.5],
];

const L1_EXIT_MURAL_SPOTS = [
    { cz: -3, side: -1, z: -8.2 },
    { cz: -1, side: 1, z: 3.5 },
    { cz: 0, side: 1, z: -2.5 },
    { cz: 2, side: -1, z: -6.8 },
];

function addConcourseWallSlot(parts, cz, side, wz, exitOpenings) {
    if (!isWallSpotClear(cz, side, wz, 1.35, exitOpenings)) return;
    if (cz === -4 && side === 1 && wz < 0) return;
    if (wz === 0 && Math.abs(cz) % 2 === 1) {
        addFramedPanel(
            parts,
            side * (CONCOURSE_HALF_WIDTH - 0.04),
            Y_L1 + 1.55,
            wz,
            2,
            1.28,
            side < 0 ? '+x' : '-x',
            [0, 0, 1, 1],
            0.028,
            0.026,
            'stationLayoutMap',
        );
        return;
    }
    const uv = L1_WALL_AD_UVS[Math.abs(cz * 3 + wz + (side > 0 ? 1 : 0)) % L1_WALL_AD_UVS.length];
    addConcourseWallAd(parts, side, wz, 2, 1.38, uv);
}

function addConcourseWallAdsAndMaps(parts, cz, exitOpenings) {
    for (const m of L1_EXIT_MURAL_SPOTS) {
        if (m.cz === cz && isWallSpotClear(cz, m.side, m.z, 2.5, exitOpenings)) {
            addConcourseExitMural(parts, m.side, m.z);
        }
    }
    for (const side of [-1, 1]) {
        for (const wz of [-8, 0, 8]) {
            addConcourseWallSlot(parts, cz, side, wz, exitOpenings);
        }
    }
}

function addConcourseCorridorWayfinding(group, cz, models) {
    const exitSigns = models.exitSigns || {};
    const fallback = models.hangingSigns?.[5];
    switch (cz) {
        case -4: {
            addClonedModel(group, exitSigns.A || fallback, -8.4, Y_L1 + 2.58, 3.8, 0);
            addClonedModel(group, exitSigns.B || fallback, 8.4, Y_L1 + 2.58, 3.8, 0);
            break;
        }
        case -3: {
            addClonedModel(group, exitSigns.B || fallback, 8.4, Y_L1 + 2.58, -5.5, 0);
            addClonedModel(group, exitSigns.A || fallback, -8.4, Y_L1 + 2.58, -5.5, 0);
            addClonedModel(group, exitSigns.toilets || fallback, -3.6, Y_L1 + 2.58, -7.8, 0);
            break;
        }
        case 2: {
            addClonedModel(group, exitSigns.C || fallback, -8.4, Y_L1 + 2.58, 0, Math.PI / 2);
            addClonedModel(group, exitSigns.D || fallback, 8.4, Y_L1 + 2.58, 0, -Math.PI / 2);
            break;
        }
        case 3:
        case 4: {
            addClonedModel(group, exitSigns.E || fallback, 0, Y_L1 + 2.58, cz === 3 ? 2.5 : -2.5, 0);
            break;
        }
        default: {
            break;
        }
    }
}

function addConcourseWallExtrasAndWayfinding(ctx, exitOpenings) {
    addConcourseWallAdsAndMaps(ctx.parts, ctx.cz, exitOpenings);
    addConcourseCorridorWayfinding(ctx.group, ctx.cz, ctx.resources.models);
}

function addL1FloorMarkingsAndHatches(parts, cz, zMin, zMax, tactileBlocked) {
    // Warm Mong Kok rose-terracotta inlaid terrazzo border bands framing Paid/Unpaid boundaries & column axes
    addTerrazzoBorderBand(parts, -6.24, -5.76, zMin, zMax, Y_L1, tactileBlocked, 'terrazzoRoseBorder');
    addTerrazzoBorderBand(parts, 5.76, 6.24, zMin, zMax, Y_L1, tactileBlocked, 'terrazzoRoseBorder');
    for (const tz of [-8, 8]) {
        if (tz > zMin + 0.35 && tz < zMax - 0.35) {
            addTerrazzoBorderBand(parts, -5.76, 5.76, tz - 0.22, tz + 0.22, Y_L1, tactileBlocked, 'terrazzoRoseBorder');
        }
    }

    // Dark-charcoal BFA-2008 tactile guide strips along East/West unpaid corridors & central paid spines
    addTactileRunClipped(parts, -8.4, zMin + 0.6, zMax - 0.6, Y_L1, true, tactileBlocked, 'tactileCharcoal');
    addTactileRunClipped(parts, 8.4, zMin + 0.6, zMax - 0.6, Y_L1, true, tactileBlocked, 'tactileCharcoal');
    if (cz >= -3 && cz <= 2) {
        addTactileRunClipped(parts, -3.5, zMin + 0.6, zMax - 0.6, Y_L1, true, tactileBlocked, 'tactileCharcoal');
        addTactileRunClipped(parts, 3.5, zMin + 0.6, zMax - 0.6, Y_L1, true, tactileBlocked, 'tactileCharcoal');
    }

    // Orange diagonal cross-hatched Keep-Clear floor zones (transparent alpha TR quad [0.5, 0.5, 1, 1], c48-c59)
    if (cz === -2 || cz === -1) {
        for (const hz of [-7.5, -2.5, 2.5, 7.5]) {
            parts.concourseFloorDecals.push(createFloorDecalQuad(-6.8, Y_L1 + 0.006, hz, 1.3, 4.6, [0.5, 0.5, 1, 1], 0));
        }
    }
    if (cz === 0) {
        // Keep-clear orange cross-hatch directly outside Central Twin Escalators L1 mouth (c57-c59)
        parts.concourseFloorDecals.push(createFloorDecalQuad(0, Y_L1 + 0.006, -8.98, 3.9, 1.6, [0.5, 0.5, 1, 1], 0));
    }

    for (const [hx, hz] of [[1.4, -1.2], [-1.8, 3.8]]) {
        if (!overlapsAnyOpening(hx - 0.5, hx + 0.5, hz - 0.5, hz + 0.5, tactileBlocked)) {
            addFloorAccessHatch(parts, hx, hz, Y_L1, 0.72);
        }
    }
}

function buildConcourseLevel(ctx) {
    const { group, parts, cx, cz, resources } = ctx;
    const { zMin, zMax } = getStationZBounds(cz);
    const floorOpenings = getFloorOpenings(cx, cz, Y_L1) || [];
    const exitOpenings = getExitOpenings(cx, cz) || [];

    addSlottedHorizontalSlab(parts, -CONCOURSE_HALF_WIDTH, CONCOURSE_HALF_WIDTH, zMin, zMax, Y_L1, 0, floorOpenings, 'terrazzo', {
        facingUp: true,
        tileScale: TERRAZZO_TILE,
    });
    const tactileBlocked = [...floorOpenings];
    if (cz === L1_LIFT_SHAFT.cz) {
        tactileBlocked.push({ xMin: -2.2, xMax: 2.2, zMin: -2, zMax: 2 });
    }
    if (cz === L1_PAID_TOILET_BOX.cz) {
        tactileBlocked.push({ xMin: -6, xMax: -3.7, zMin: -4.2, zMax: -0.4 });
    }

    addL1FloorMarkingsAndHatches(parts, cz, zMin, zMax, tactileBlocked);
    addConcourseCeilingL1(ctx, zMin, zMax);
    addConcourseOuterWallsL1(ctx, zMin, zMax, exitOpenings);
    addConcourseColumnsL1(ctx, zMin, zMax, floorOpenings);
    addL1PerimeterBarriers(parts, cz);
    addL1FareGateBanks(ctx);
    addL1TicketAndAvmBanks(ctx);
    addL1ShopsAndBanks(ctx);
    addL1CscBooths(ctx);

    if (cz === L1_PAID_TOILET_BOX.cz) {
        addL1PaidToilets(ctx);
        addL1StreetLiftAlcove(ctx);
    }
    if (cz === L1_LIFT_SHAFT.cz) {
        addConcourseLiftEnclosure(parts, group, resources.models);
    }
    addConcourseWallExtrasAndWayfinding(ctx, exitOpenings);
}

// ============================================================================
// D. L1 STREET EXIT SUBWAY CHUNKS (cx = ±1: exit_a, exit_b, exit_c, exit_d, exit_e)
// ============================================================================

function addExitSubwayHandrails(parts, dirX, midZ, hasEscalator = false) {
    const slopeAngle = Math.atan2(EXIT_RAMP_RISE, EXIT_RAMP_RUN);
    const slopeLen = Math.hypot(EXIT_RAMP_RISE, EXIT_RAMP_RUN);
    const midX = dirX * (EXIT_RAMP_START_X + EXIT_RAMP_RUN / 2);
    const midY = Y_L1 + EXIT_RAMP_RISE / 2;
    const rotZ = -dirX * (Math.PI / 2 - slopeAngle);
    const sides = hasEscalator ? [-1] : [-1, 1];

    for (const side of sides) {
        const wallZ = midZ + side * (EXIT_HALF_Z - 0.01);
        const railZ = wallZ - side * 0.09;
        for (const [height, radius] of [[0.85, 0.021], [0.65, 0.018]]) {
            parts.steel.push(
                new THREE.CylinderGeometry(radius, radius, slopeLen, 10).rotateZ(rotZ).translate(midX, midY + height, railZ),
                new THREE.CylinderGeometry(radius, radius, 0.4, 8).rotateZ(Math.PI / 2).translate(dirX * (EXIT_RAMP_START_X - 0.2), Y_L1 + height, railZ),
                new THREE.CylinderGeometry(radius, radius, 0.4, 8).rotateZ(Math.PI / 2).translate(dirX * (EXIT_RAMP_START_X + EXIT_RAMP_RUN + 0.2), Y_L1 + EXIT_RAMP_RISE + height, railZ),
            );
            for (let b = 0; b <= 5; b++) {
                const t = b / 5;
                const bx = dirX * (EXIT_RAMP_START_X + t * EXIT_RAMP_RUN);
                const ry = Y_L1 + height + t * EXIT_RAMP_RISE;
                parts.steel.push(
                    new THREE.CylinderGeometry(0.032, 0.032, 0.014, 8).rotateX(Math.PI / 2).translate(bx, ry - 0.048, wallZ),
                    new THREE.CylinderGeometry(0.012, 0.012, 0.088, 6).rotateX(Math.PI / 2).translate(bx, ry - 0.048, (wallZ + railZ) / 2),
                    new THREE.CylinderGeometry(0.011, 0.011, 0.048, 6).translate(bx, ry - 0.024, railZ),
                );
            }
        }
    }
}

// 22 mm ruby-crimson mosaic sloped divider parapet separating Exit stairs from street escalator (c14, c20)
function addExitSubwayRedDivider(parts, dirX, dividerZ) {
    const slopeAngle = Math.atan2(EXIT_RAMP_RISE, EXIT_RAMP_RUN);
    const slopeLen = Math.hypot(EXIT_RAMP_RISE, EXIT_RAMP_RUN);
    const midX = dirX * (EXIT_RAMP_START_X + EXIT_RAMP_RUN / 2);
    const midY = Y_L1 + EXIT_RAMP_RISE / 2;
    const rotZ = dirX * slopeAngle;

    parts.redMosaic.push(
        new THREE.BoxGeometry(slopeLen + 0.28, 0.86, 0.18).rotateZ(rotZ).translate(midX, midY + 0.48, dividerZ),
        createMosaicBox(dirX * (EXIT_RAMP_START_X - 0.12), Y_L1 + 0.46, dividerZ, 0.34, 0.92, 0.18, MOSAIC_TILE),
    );
    parts.steel.push(
        new THREE.BoxGeometry(slopeLen + 0.32, 0.04, 0.22).rotateZ(rotZ).translate(midX, midY + 0.92, dividerZ),
        new THREE.CylinderGeometry(0.022, 0.022, slopeLen + 0.24, 8)
            .rotateZ(-dirX * (Math.PI / 2 - slopeAngle))
            .translate(midX, midY + 1.04, dividerZ),
    );
}

function addExitSubwayEscalatorLane(parts, dirX, zEscMin, zEscMax) {
    const escW = zEscMax - zEscMin;
    const escMidZ = (zEscMin + zEscMax) / 2;
    const flightW = Math.max(0.86, escW - 0.34);
    const steps = 16;
    const stepRun = EXIT_RAMP_RUN / steps;
    const stepRise = EXIT_RAMP_RISE / steps;
    const slopeAngle = Math.atan2(EXIT_RAMP_RISE, EXIT_RAMP_RUN);
    const slopeLen = Math.hypot(EXIT_RAMP_RISE, EXIT_RAMP_RUN);
    const midX = dirX * (EXIT_RAMP_START_X + EXIT_RAMP_RUN / 2);
    const midY = Y_L1 + EXIT_RAMP_RISE / 2;
    const rotZ = dirX * slopeAngle;

    for (let s = 0; s < steps; s++) {
        const xFront = dirX * (EXIT_RAMP_START_X + s * stepRun);
        const xMid = xFront + dirX * (stepRun / 2);
        const yTop = Y_L1 + (s + 1) * stepRise;
        parts.escalatorStep.push(
            new THREE.BoxGeometry(stepRun + 0.015, 0.036, flightW).translate(xMid, yTop - 0.018, escMidZ),
        );
        parts.stairNosingDark.push(
            new THREE.BoxGeometry(0.028, stepRise + 0.01, flightW - 0.01).translate(xFront + dirX * 0.014, yTop - stepRise / 2 - 0.01, escMidZ),
        );
        parts.stairYellow.push(
            new THREE.BoxGeometry(stepRun, 0.008, 0.028).translate(xMid, yTop + 0.003, escMidZ - flightW / 2 + 0.02),
            new THREE.BoxGeometry(stepRun, 0.008, 0.028).translate(xMid, yTop + 0.003, escMidZ + flightW / 2 - 0.02),
            new THREE.BoxGeometry(0.026, 0.008, flightW - 0.05).translate(xFront + dirX * 0.022, yTop + 0.003, escMidZ),
        );
    }

    // Truss underbody & steel comb plates
    parts.steel.push(
        new THREE.BoxGeometry(slopeLen + 0.3, 0.38, escW - 0.04).rotateZ(rotZ).translate(midX, midY - 0.24, escMidZ),
        new THREE.BoxGeometry(0.76, 0.018, escW - 0.06).translate(dirX * (EXIT_RAMP_START_X - 0.38), Y_L1 + 0.009, escMidZ),
    );
    parts.stairYellow.push(
        new THREE.BoxGeometry(0.11, 0.02, escW - 0.32).translate(dirX * (EXIT_RAMP_START_X - 0.05), Y_L1 + 0.012, escMidZ),
    );

    // Authentic solid brushed-stainless opaque balustrades (NO glass, c14 & c20), black rubber handrails & white/green comb LEDs
    for (const bz of [zEscMin + 0.09, zEscMax - 0.09]) {
        parts.steel.push(
            new THREE.BoxGeometry(slopeLen + 0.36, 0.32, 0.16).rotateZ(rotZ).translate(midX, midY + 0.14, bz),
            new THREE.BoxGeometry(slopeLen, 0.54, 0.042).rotateZ(rotZ).translate(midX, midY + 0.56, bz),
            new THREE.BoxGeometry(0.68, 0.16, 0.18).translate(dirX * (EXIT_RAMP_START_X - 0.3), Y_L1 + 0.44, bz),
            new THREE.BoxGeometry(0.62, 0.16, 0.18).translate(dirX * (EXIT_RAMP_START_X + EXIT_RAMP_RUN + 0.26), Y_L1 + EXIT_RAMP_RISE + 0.44, bz),
        );
        parts.handrailBlack.push(
            new THREE.BoxGeometry(slopeLen + 0.2, 0.06, 0.075).rotateZ(rotZ).translate(midX, midY + 0.88, bz),
            new THREE.BoxGeometry(0.72, 0.06, 0.075).translate(dirX * (EXIT_RAMP_START_X - 0.34), Y_L1 + 0.86, bz),
            new THREE.BoxGeometry(0.66, 0.06, 0.075).translate(dirX * (EXIT_RAMP_START_X + EXIT_RAMP_RUN + 0.3), Y_L1 + EXIT_RAMP_RISE + 0.86, bz),
            new THREE.CylinderGeometry(0.17, 0.17, 0.072, 10).rotateX(Math.PI / 2).translate(dirX * (EXIT_RAMP_START_X - 0.68), Y_L1 + 0.7, bz),
        );
        parts.lightPanel.push(
            new THREE.BoxGeometry(0.48, 0.026, 0.19).translate(dirX * (EXIT_RAMP_START_X - 0.24), Y_L1 + 0.16, bz),
        );
    }

    // Backlit portrait MTR posters ascending along the outer escalator mosaic wall (c15-c18)
    for (let p = 0; p < 3; p++) {
        const frac = 0.22 + p * 0.28;
        const px = dirX * (EXIT_RAMP_START_X + frac * EXIT_RAMP_RUN);
        const py = Y_L1 + frac * EXIT_RAMP_RISE + 1.52;
        addFramedPanel(parts, px, py, EXIT_HALF_Z - 0.02, 0.78, 1.06, '-z', ESCALATOR_POSTER_UVS[p], 0.022, 0.024, 'escalatorPosters');
    }
}

function addExitSubwayStairs(parts, dirX, widthZ, midZ, hasEscalator = false) {
    // Matches layout.js groundHeightAt: climbs +2.0 m from outwardX = 4.0 to 10.0 (12 granite steps + landing to 10.55)
    // When paired with a street escalator (Exits B–E, c14/c20), a 22 mm red-mosaic divider separates stairs from escalator.
    const stairZMin = midZ - widthZ / 2;
    const stairZMax = hasEscalator ? midZ + 0.48 : midZ + widthZ / 2;
    const stairW = stairZMax - stairZMin;
    const stairMidZ = (stairZMin + stairZMax) / 2;
    const steps = 12;
    const stepRun = EXIT_RAMP_RUN / steps;
    const stepRise = EXIT_RAMP_RISE / steps;
    for (let s = 0; s < steps; s++) {
        const xFront = dirX * (EXIT_RAMP_START_X + s * stepRun);
        const xMid = xFront + dirX * (stepRun / 2);
        const yTop = Y_L1 + (s + 1) * stepRise;
        parts.stairGranite.push(
            new THREE.BoxGeometry(stepRun + 0.015, yTop - Y_L1, stairW).translate(xMid, (Y_L1 + yTop) / 2, stairMidZ),
        );
        parts.stairTread.push(
            new THREE.PlaneGeometry(stepRun + 0.01, stairW).rotateX(-Math.PI / 2).translate(xMid, yTop + 0.002, stairMidZ),
        );
        parts.stairNosingDark.push(
            new THREE.BoxGeometry(0.032, 0.008, stairW - 0.08).translate(xFront + dirX * 0.02, yTop + 0.004, stairMidZ),
        );
        // Yellow dashed center keep-left stripe + top/bottom high-contrast yellow nosings (c10, c16, c20)
        if (s % 2 === 0) {
            parts.stairYellow.push(new THREE.BoxGeometry(stepRun * 0.72, 0.006, 0.06).translate(xMid, yTop + 0.005, stairMidZ));
        }
        if (s === 0 || s === steps - 1) {
            parts.stairYellow.push(new THREE.BoxGeometry(0.044, 0.01, stairW - 0.08).translate(xFront + dirX * 0.022, yTop + 0.006, stairMidZ));
        }
    }
    if (hasEscalator) {
        addExitSubwayRedDivider(parts, dirX, midZ + 0.58);
        addExitSubwayEscalatorLane(parts, dirX, midZ + 0.68, midZ + widthZ / 2 - 0.04);
    }
    // Upper street-level landing & authentic dark-charcoal tactile warning pad at stair foot (c10, c16, c20)
    const landLen = EXIT_SHUTTER_X - (EXIT_RAMP_START_X + EXIT_RAMP_RUN);
    const landX = dirX * (EXIT_RAMP_START_X + EXIT_RAMP_RUN + landLen / 2);
    parts.stairGranite.push(
        new THREE.BoxGeometry(landLen + 0.05, EXIT_RAMP_RISE, widthZ).translate(landX, Y_L1 + EXIT_RAMP_RISE / 2, midZ),
    );
    parts.stairTread.push(
        new THREE.PlaneGeometry(landLen + 0.02, widthZ).rotateX(-Math.PI / 2).translate(landX, Y_L1 + EXIT_RAMP_RISE + 0.002, midZ),
    );
    parts.stairNosingDark.push(
        new THREE.PlaneGeometry(0.6, stairW - 0.12).rotateX(-Math.PI / 2).translate(dirX * (EXIT_RAMP_START_X - 0.45), Y_L1 + 0.006, stairMidZ),
    );
    addExitSubwayHandrails(parts, dirX, midZ, hasEscalator);
}

function addExitSubwayStairCeilingTubes(parts, dirX, stairCeilX, stairCeilLen, widthZ, midZ, wallH, lit) {
    const ceilY = Y_L1 + wallH;
    const tubeMatKey = lit ? 'lightPanel' : 'soffitPlain';

    // Continuous dark-charcoal slatted soffit overhead with crisp ceiling-flush transverse fluorescent tube rows (c14)
    parts.stairCeiling.push(createSubdividedPlane(stairCeilX, ceilY, midZ, stairCeilLen + 0.16, widthZ + 0.16, false, 2));
    for (const offsetZ of [-1.85, 1.85]) {
        parts.steel.push(new THREE.BoxGeometry(stairCeilLen - 0.35, 0.032, 0.16).translate(stairCeilX, ceilY - 0.016, midZ + offsetZ));
    }
    for (const stepFrac of [0.14, 0.38, 0.62, 0.86]) {
        const tx = dirX * (EXIT_RAMP_START_X + stepFrac * EXIT_RAMP_RUN);
        parts.steel.push(new THREE.BoxGeometry(0.24, 0.024, widthZ - 0.56).translate(tx, ceilY - 0.012, midZ));
        parts.ceilingGroove.push(new THREE.BoxGeometry(0.18, 0.032, widthZ - 0.62).translate(tx, ceilY - 0.016, midZ));
        parts[tubeMatKey].push(new THREE.BoxGeometry(0.11, 0.022, widthZ - 0.7).translate(tx, ceilY - 0.028, midZ));
    }
}

// Brushed pewter linear plank flat subway ceiling with twin red painted longitudinal trim strips & circular downlights (c12)
function addExitSubwayFlatCeiling(parts, flatMidX, flatLen, widthZ, midZ, xEntry, dirX, lit, concourseTubeInstances) {
    const ceilY = Y_L1 + CONCOURSE_CEILING_OFFSET;
    parts.pewterBeam.push(createSubdividedPlane(flatMidX, ceilY, midZ, flatLen, widthZ, false, 2));
    for (const redZ of [-1.52, 1.52]) {
        parts.concourseEnamel.push(new THREE.BoxGeometry(flatLen, 0.026, 0.14).translate(flatMidX, ceilY - 0.012, midZ + redZ));
    }
    for (let i = 0; i < 4; i++) {
        const lx = xEntry + dirX * (2.2 + i * 3.8);
        parts.steel.push(new THREE.BoxGeometry(2.5, 0.01, 0.42).translate(lx, ceilY - 0.005, midZ));
        parts.ceilingGroove.push(new THREE.BoxGeometry(2.44, 0.02, 0.36).translate(lx, ceilY - 0.01, midZ));
        concourseTubeInstances.push(
            { x: lx, y: ceilY - 0.022, z: midZ - 0.1, sx: 2.4 / 0.075, sz: 0.075 / 2.4, powered: lit },
            { x: lx, y: ceilY - 0.022, z: midZ + 0.1, sx: 2.4 / 0.075, sz: 0.075 / 2.4, powered: lit },
        );
        for (const dz of [-1.05, 1.05]) {
            parts.steel.push(new THREE.CylinderGeometry(0.088, 0.088, 0.012, 10).translate(lx, ceilY - 0.005, midZ + dz));
            const disc = new THREE.CircleGeometry(0.066, 10).rotateX(Math.PI / 2).translate(lx, ceilY - 0.012, midZ + dz);
            parts[lit ? 'lightPanel' : 'soffitPlain'].push(disc);
        }
    }
}

function buildExitSubwayChunk(ctx) {
    const { group, parts, cx, cz, archetype, lit, resources, concourseTubeInstances } = ctx;
    const { models } = resources;
    const dirX = cx < 0 ? -1 : 1;
    const zMin = -EXIT_HALF_Z;
    const zMax = EXIT_HALF_Z;
    const widthZ = EXIT_HALF_Z * 2;
    const midZ = 0;

    // Flat subway corridor from station edge (-dirX * 12) to stair foot (dirX * 4.0) = 16.0 m
    const xEntry = -dirX * HALF_CHUNK;
    const xStairStart = dirX * EXIT_RAMP_START_X;
    const flatLen = HALF_CHUNK + EXIT_RAMP_START_X;
    const flatMidX = (xEntry + xStairStart) / 2;
    const totalLen = HALF_CHUNK + EXIT_SHUTTER_X;
    const totalMidX = (xEntry + dirX * EXIT_SHUTTER_X) / 2;
    const wallH = CONCOURSE_CEILING_OFFSET + EXIT_RAMP_RISE + 0.1;

    parts.terrazzo.push(createSubdividedPlane(flatMidX, Y_L1, midZ, flatLen, widthZ, true, TERRAZZO_TILE));
    const flatXMin = Math.min(xEntry, xStairStart);
    const flatXMax = Math.max(xEntry, xStairStart);
    addTerrazzoBorderBand(parts, flatXMin, flatXMax, zMin + 0.24, zMin + 0.62, Y_L1, [], 'terrazzoRoseBorder');
    addTerrazzoBorderBand(parts, flatXMin, flatXMax, zMax - 0.62, zMax - 0.24, Y_L1, [], 'terrazzoRoseBorder');

    addExitSubwayFlatCeiling(parts, flatMidX, flatLen, widthZ, midZ, xEntry, dirX, lit, concourseTubeInstances);
    // Watertight 22 mm ruby-crimson glass-mosaic vertical header bulkhead sealing the 2.1 m ceiling step (c14)
    const dropH = wallH - CONCOURSE_CEILING_OFFSET;
    const bulkheadX = dirX * (EXIT_RAMP_START_X - 0.12);
    parts.redMosaic.push(
        createMosaicBox(bulkheadX, Y_L1 + CONCOURSE_CEILING_OFFSET + dropH / 2, midZ, 0.24, dropH + 0.08, widthZ + 0.36, MOSAIC_TILE),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.28, 0.045, widthZ + 0.04).translate(bulkheadX, Y_L1 + CONCOURSE_CEILING_OFFSET, midZ),
    );

    const stairCeilLen = EXIT_SHUTTER_X - EXIT_RAMP_START_X;
    const stairCeilX = dirX * (EXIT_RAMP_START_X + stairCeilLen / 2);
    addExitSubwayStairCeilingTubes(parts, dirX, stairCeilX, stairCeilLen, widthZ, midZ, wallH, lit);

    addTactileRunClipped(parts, midZ, flatXMin + 0.4, flatXMax - 0.8, Y_L1, false, [], 'tactileCharcoal');

    // Authentic Mong Kok 22 mm ruby-crimson glass mosaic exit subway walls + rounded bullnose portal piers (c10-c22)
    const pierX = dirX * (EXIT_RAMP_START_X - 0.18);
    for (const [wz, zSign] of [[zMin, -1], [zMax, 1]]) {
        parts.redMosaic.push(
            createMosaicBox(totalMidX, Y_L1 + wallH / 2, wz + zSign * 0.16, totalLen + 0.4, wallH, 0.32, MOSAIC_TILE),
            createChamferedPillar(pierX, wz + zSign * 0.14, 0.34, 0.34, wallH - 0.14, MOSAIC_TILE, Y_L1 + 0.14, 0.065, 2),
        );
        parts.plinth.push(
            new THREE.BoxGeometry(flatLen, 0.14, 0.04).translate(flatMidX, Y_L1 + 0.07, wz - zSign * 0.01),
            createChamferedPillar(pierX, wz + zSign * 0.14, 0.36, 0.36, 0.14, 1, Y_L1, 0.07, 1, true),
        );
    }
    parts.redMosaic.push(createMosaicBox(dirX * (EXIT_SHUTTER_X + 0.2), Y_L1 + wallH / 2, midZ, 0.4, wallH, widthZ + 0.64, MOSAIC_TILE));

    addExitSubwayStairs(parts, dirX, widthZ, midZ, archetype !== 'exit_a');

    const adUvs = [
        [0, 0.5, 0.5, 1],
        [0.5, 0.5, 1, 1],
        [0, 0, 0.5, 0.5],
        [0.5, 0, 1, 0.5],
    ];
    for (let i = 0; i < 4; i++) {
        const lx = xEntry + dirX * (2.2 + i * 3.8);
        const uvA = adUvs[(i + Math.abs(cz)) % adUvs.length];
        const uvB = adUvs[(i + 2 + Math.abs(cz)) % adUvs.length];
        parts.plinth.push(
            new THREE.BoxGeometry(2.04, 1.48, 0.08).translate(lx, Y_L1 + 1.54, zMin + 0.04),
            new THREE.BoxGeometry(2.04, 1.48, 0.08).translate(lx, Y_L1 + 1.54, zMax - 0.04),
        );
        parts.trackAds.push(
            createVerticalQuad(lx, Y_L1 + 1.54, zMin + 0.09, 1.9, 1.34, '+z', uvA),
            createVerticalQuad(lx, Y_L1 + 1.54, zMax - 0.09, 1.9, 1.34, '-z', uvB),
        );
    }

    // Exit B concourse-arrival "✕ 不准等候 No waiting ✕" fascia (c22)
    if (archetype === 'exit_b') {
        addFramedPanel(parts, xEntry + dirX * 1.4, Y_L1 + 2.52, zMin + 0.03, 2, 0.5, '+z', [0, 0.125, 0.5, 0.25], 0.02, 0.022, 'concourseSignsL1');
    }

    const exitId = archetype.slice(-1).toUpperCase();
    const exitSign = models.exitSigns?.[exitId] || models.hangingSigns?.[5];
    const signRot = dirX > 0 ? -Math.PI / 2 : Math.PI / 2;
    if (exitSign) {
        addClonedModel(group, exitSign, xEntry + dirX * 2.4, Y_L1 + 2.58, midZ, signRot);
        addClonedModel(group, exitSign, dirX * (EXIT_RAMP_START_X - 1.4), Y_L1 + 2.58, midZ, signRot);
    }
    addClonedModel(group, models.exitPortal, dirX * (EXIT_SHUTTER_X - 0.04), Y_L1 + EXIT_RAMP_RISE, midZ, signRot);
}

// ============================================================================
// Merged Mesh Flush, Fixtures & Multi-Level Lighting Bake Context
// ============================================================================

function stampStaticMeshIrradiance(mesh, baseVal, heightBoost = 0) {
    if (!mesh) return;
    const pos = mesh.geometry.getAttribute('position');
    const values = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        let localY = y;
        if (y >= Y_L1 - 0.6) {
            localY = y - Y_L1;
        } else if (y >= Y_L2 - 1.2) {
            localY = y - Y_L2;
        }
        const hNorm = Math.min(1, Math.max(0, (localY + 1.09) / 4.7));
        values[i] = baseVal + hNorm * heightBoost;
    }
    mesh.geometry.setAttribute('fixtureIrradiance', new THREE.BufferAttribute(values, 1));
    mesh.userData.ownsFixtureLighting = true;
}

function flushArchitectureMeshes(group, parts, materials, lit) {
    const irrad = (hi, lo = 0.14) => (lit ? hi : lo);
    addMergedMesh(group, parts.redMosaic, materials.redMosaic, { castShadow: true, receiveShadow: true });
    addMergedMesh(group, parts.greyMosaic, materials.greyMosaic, { castShadow: true, receiveShadow: true });
    addMergedMesh(group, parts.concourseEnamel, materials.concourseEnamel, { castShadow: true, receiveShadow: true });
    addStampedPart(group, parts.smoothConcreteGrey, materials.smoothConcreteGrey, irrad(0.95, 0.16), { castShadow: true, receiveShadow: true });
    addStampedPart(group, parts.silverEnamel, materials.silverEnamel, irrad(0.96, 0.16), { receiveShadow: true });
    addStampedPart(group, parts.pewterBeam, materials.pewterBeam, irrad(0.95, 0.16), { receiveShadow: true });
    addStampedPart(group, parts.perforatedSteel, materials.perforatedSteel, irrad(0.94, 0.16), { receiveShadow: true });
    addMergedMesh(group, parts.escalatorWall, materials.escalatorWall, { receiveShadow: true });
    addMergedMesh(group, parts.terrazzo, materials.terrazzo, { receiveShadow: true });
    if (materials.terrazzoBorder) {
        addMergedMesh(group, parts.terrazzoBorder, materials.terrazzoBorder, { receiveShadow: true });
    } else if (materials.plinth) {
        stampStaticMeshIrradiance(addMergedMesh(group, parts.terrazzoBorder, materials.plinth, { receiveShadow: true }), irrad(0.92));
    }
    addStampedPart(group, parts.terrazzoRoseBorder, materials.terrazzoRoseBorder, irrad(0.96, 0.16), { receiveShadow: true });
    stampStaticMeshIrradiance(addMergedMesh(group, parts.platformEdge, materials.platformEdge, { receiveShadow: true }), irrad(0.95));
    stampStaticMeshIrradiance(addMergedMesh(group, parts.tactileStrip, materials.tactileStrip, { receiveShadow: true }), irrad(0.94));
    addStampedPart(group, parts.tactileCharcoal, materials.tactileCharcoal, irrad(0.92, 0.14), { receiveShadow: true });
    stampStaticMeshIrradiance(addMergedMesh(group, parts.queueOrange, materials.queueOrange, { receiveShadow: true }), irrad(0.98));
    stampStaticMeshIrradiance(addMergedMesh(group, parts.plinth, materials.plinth, { receiveShadow: true }), irrad(0.92));
    stampStaticMeshIrradiance(addMergedMesh(group, parts.ceilingGroove, materials.ceilingGroove), irrad(0.72, 0.12));
    stampStaticMeshIrradiance(addMergedMesh(group, parts.mtrNavy, materials.mtrNavy, { receiveShadow: true }), irrad(0.96));
    addStampedPart(group, parts.ktlLineGreen, materials.ktlLineGreen, irrad(0.96, 0.14), { receiveShadow: true });
    stampStaticMeshIrradiance(addMergedMesh(group, parts.baffle, materials.baffle, { receiveShadow: true }), irrad(0.92));
    stampStaticMeshIrradiance(addMergedMesh(group, parts.baffleLit, lit ? materials.baffleLit : materials.baffleDark, { receiveShadow: true }), irrad(1));
    addStampedPart(group, parts.baffleDark, materials.baffleDark, irrad(0.84, 0.12), { receiveShadow: true });
    stampStaticMeshIrradiance(addMergedMesh(group, parts.soffit, materials.soffit, { receiveShadow: true }), irrad(0.92));
    stampStaticMeshIrradiance(addMergedMesh(group, parts.soffitPlain, materials.soffitPlain, { receiveShadow: true }), irrad(0.9));
    stampStaticMeshIrradiance(addMergedMesh(group, parts.concourseCeiling, materials.concourseCeiling, { receiveShadow: true }), irrad(0.94));
    stampStaticMeshIrradiance(addMergedMesh(group, parts.plenum, materials.plenum), irrad(0.52, 0.1));
    stampStaticMeshIrradiance(addMergedMesh(group, parts.steel, materials.steel, { receiveShadow: true }), irrad(0.96, 0.16));
    addStampedPart(group, parts.brushedStainless, materials.brushedStainless, irrad(0.98, 0.16), { receiveShadow: true });
    const glassBalustrades = addMergedMesh(group, parts.concourseGlass, materials.concourseGlass);
    if (glassBalustrades) {
        stampStaticMeshIrradiance(glassBalustrades, irrad(0.95, 0.16));
        glassBalustrades.renderOrder = 2;
    }
    const privacyGlass = addStampedPart(group, parts.blackPrivacyGlass, materials.blackPrivacyGlass, irrad(0.95, 0.16));
    if (privacyGlass) privacyGlass.renderOrder = 2;
}

function addStampedPart(group, geoms, material, value, opts = undefined, heightBoost = 0) {
    if (!material) return null;
    const mesh = addMergedMesh(group, geoms, material, opts);
    stampStaticMeshIrradiance(mesh, value, heightBoost);
    return mesh;
}

function addOptionalMesh(group, geoms, material, opts = undefined) {
    if (!material) return null;
    return addMergedMesh(group, geoms, material, opts);
}

function flushDetailMeshes(group, parts, materials, lit) {
    addStampedPart(group, parts.liftDoors, materials.liftDoors, lit ? 0.96 : 0.14, { receiveShadow: true });
    addStampedPart(group, parts.liftFrostedMint, materials.liftFrostedMint, lit ? 0.96 : 0.14, { receiveShadow: true });
    addStampedPart(group, parts.stairTread, materials.stairTread, lit ? 0.78 : 0.14, { receiveShadow: true });
    addStampedPart(group, parts.stairGranite, materials.stairGranite, lit ? 0.72 : 0.14, { receiveShadow: true });
    addStampedPart(group, parts.stairNosingDark, materials.stairNosingDark, lit ? 0.66 : 0.14, { receiveShadow: true });
    addStampedPart(group, parts.whiteEnamel, materials.whiteEnamel, lit ? 0.98 : 0.16, { receiveShadow: true });
    addStampedPart(group, parts.stairYellow, materials.stairYellow, lit ? 0.85 : 0.14, { receiveShadow: true });
    addStampedPart(group, parts.stairCeiling, materials.stairCeiling, lit ? 0.84 : 0.14, { receiveShadow: true });
    addStampedPart(group, parts.escalatorStep, materials.escalatorStep, lit ? 0.96 : 0.16, { receiveShadow: true });
    addStampedPart(group, parts.handrailBlack, materials.handrailBlack, lit ? 0.9 : 0.14);
    addOptionalMesh(group, parts.escalatorGreenLed, materials.escalatorGreenLed);
    addOptionalMesh(group, parts.escalatorAmberLed, materials.escalatorAmberLed);
    addOptionalMesh(group, parts.escalatorRedLed, materials.escalatorRedLed);
    addStampedPart(group, parts.tunnelConcrete, materials.tunnelConcrete, lit ? 0.36 : 0.08, undefined, lit ? 0.08 : 0.02);
    addStampedPart(group, parts.tunnelCoping, materials.soffitPlain, lit ? 0.32 : 0.08);
    addStampedPart(group, parts.tunnelYellow, materials.stairYellow, lit ? 0.55 : 0.1);
    addStampedPart(group, parts.railSteel, materials.railSteel, lit ? 0.58 : 0.12, undefined, lit ? 0.1 : 0.04);
    addStampedPart(group, parts.lightPanel, materials.lightPanel, 1);
    const pierGlass = addStampedPart(group, parts.psdGlass, materials.psdGlass, lit ? 0.96 : 0.14);
    if (pierGlass) pierGlass.renderOrder = 2;
    const shadows = addStampedPart(group, parts.contactShadow, materials.contactShadow, 1);
    if (shadows) shadows.renderOrder = 1;
}

function flushSignageMeshes(group, parts, materials, lit) {
    const signVal = lit ? 0.98 : 0.14;
    addStampedPart(group, parts.signMongKok, materials.signMongKok, signVal, { receiveShadow: true });
    addStampedPart(group, parts.pillarPanels, materials.pillarPanels, signVal, { receiveShadow: true });
    addStampedPart(group, parts.pillarPanelsL2, materials.pillarPanelsL2, signVal, { receiveShadow: true });
    addStampedPart(group, parts.stationLayoutMap, materials.stationLayoutMap, lit ? 1 : 0.14);
    addStampedPart(group, parts.mongkokStreetMap, materials.mongkokStreetMap, lit ? 1 : 0.14);
    addStampedPart(group, parts.liftPriorityPanel, materials.liftPriorityPanel, signVal);
    addStampedPart(group, parts.concourseExitMural, materials.concourseExitMural, lit ? 1 : 0.14);
    addStampedPart(group, parts.concourseSignsL1, materials.concourseSignsL1, signVal, { receiveShadow: true });
    const floorDecals = addStampedPart(group, parts.concourseFloorDecals, materials.concourseFloorDecals, lit ? 0.98 : 0.14, { receiveShadow: true });
    if (floorDecals) floorDecals.renderOrder = 1;
    addStampedPart(group, parts.ticketCanopySign, materials.ticketCanopySign, lit ? 1.02 : 0.14);
    addStampedPart(group, parts.toiletFascia, materials.toiletFascia, lit ? 1 : 0.14);
    addStampedPart(group, parts.platformMicrosigns, materials.platformMicrosigns, signVal, { receiveShadow: true });
    addStampedPart(group, parts.platformExtraSigns, materials.platformExtraSigns, signVal, { receiveShadow: true });
    addStampedPart(group, parts.platformHdSigns, materials.platformHdSigns, signVal, { receiveShadow: true });
    addStampedPart(group, parts.escalatorPosters, materials.escalatorPosters, signVal, { receiveShadow: true });
    stampStaticMeshIrradiance(addMergedMesh(group, parts.trackAds, materials.trackAds), lit ? 1.05 : 0.12);
}

function flushMergedParts(group, parts, materials, lit) {
    flushArchitectureMeshes(group, parts, materials, lit);
    flushDetailMeshes(group, parts, materials, lit);
    flushSignageMeshes(group, parts, materials, lit);
}

function registerChunkFixtures(ctx) {
    const { group, state, cx, cz, resources, transverseBarInstances, concourseTubeInstances, concourseLuminaireInstances } = ctx;
    for (const fixture of getChunkFixtures(cx, cz)) {
        state.lightPanels.push(
            createFixtureRecord(cx * CHUNK_SIZE + fixture.x, fixture.y, cz * CHUNK_SIZE + fixture.z, fixture.powered),
        );
        state.lightPanels.at(-1).userData.intensity = fixture.intensity;
    }

    const barGeom = resources.geometry.transverseBar || resources.geometry.linearTrough;
    addInstancedLuminaireMesh(group, barGeom, resources.materials.lightPanel, transverseBarInstances, poweredTroughColor);
    addInstancedLuminaireMesh(
        group,
        resources.geometry.concourseTube,
        resources.materials.lightPanel,
        concourseTubeInstances,
        poweredConcourseTubeColor,
    );
    if (resources.geometry.concourseLuminaire) {
        addInstancedLuminaireMesh(
            group,
            resources.geometry.concourseLuminaire,
            resources.materials.lightPanel,
            concourseLuminaireInstances,
            poweredConcourseTubeColor,
        );
    }
}

export function buildMongKokChunk({ cx, cz, group, state, debugMode, debugNormals, phoneSeed }) {
    const archetype = getChunkArchetype(cx, cz);
    if (archetype === 'outside') return;

    const resources = getMongKokResources();
    const lit = isChunkLit(cx, cz);
    const parts = createParts();
    group.userData._modelBatches = new Map();
    const ctx = {
        cx,
        cz,
        archetype,
        lit,
        group,
        state,
        parts,
        resources,
        transverseBarInstances: [],
        concourseTubeInstances: [],
        concourseLuminaireInstances: [],
    };

    if (EXIT_ARCHETYPES.has(archetype)) {
        buildExitSubwayChunk(ctx);
    } else {
        // True 3-level stacked Mong Kok Station: L3 (Platforms 2 & 4) + L2 (Platforms 1 & 3) + L1 (Concourse)
        buildPlatformLevel(ctx, Y_L3, false);
        buildPlatformLevel(ctx, Y_L2, true);
        buildConcourseLevel(ctx);

        // Real walkable vertical links (4.6 m escalators, side-by-side open granite staircase & enclosed grey-mosaic stairwells)
        for (const link of getChunkVerticalLinks(cx, cz) || []) {
            switch (link.kind) {
                case 'escalator': {
                    buildEscalatorLink(ctx, link);
                    break;
                }
                case 'open_stair': {
                    buildOpenStairwellLink(ctx, link);
                    break;
                }
                case 'stairwell': {
                    buildStairwellLink(ctx, link);
                    break;
                }
                default: {
                    break;
                }
            }
        }
    }

    flushChunkModelBatches(group);
    flushMergedParts(group, parts, resources.materials, lit);
    registerChunkFixtures(ctx);

    for (const block of getCollisionBlocks(cx, cz)) {
        state.walls.push(createWallRecord(cx, cz, block.x, block.y, block.z, block.sx, block.sy, block.sz));
    }

    if (isPhoneChunk(cx, cz, phoneSeed) && resources.models.phone) {
        const spot = getPhoneSpot(cx, cz);
        if (spot) {
            const phone = resources.models.phone.clone();
            phone.position.set(spot.x, spot.y, spot.z);
            phone.rotation.y = Math.atan2(spot.nx, spot.nz);
            registerPhone(group, state, phone, cx, cz, spot.x, spot.z, spot.y);
            addDebugHelpers(phone, group, debugNormals, debugMode, 0x00ff88, 1);
        }
    }
}

function addFloorSlabLightOccluders(walls, nx, nz) {
    if (nx !== 0 || nz < STATION_MIN_CZ || nz > STATION_MAX_CZ) return;
    for (const upperY of [Y_L2, Y_L1]) {
        const openings = (getFloorOpenings(nx, nz, upperY) || []).map((o) => ({
            xMin: o.xMin - 0.25,
            xMax: o.xMax + 0.25,
            zMin: o.zMin - 0.25,
            zMax: o.zMax + 0.25,
        }));
        const halfW = upperY === Y_L1 ? CONCOURSE_HALF_WIDTH : PLATFORM_HALF_WIDTH;
        const rects = splitRectAroundOpenings(-halfW, halfW, -HALF_CHUNK, HALF_CHUNK, openings);
        for (const r of rects) {
            const sx = r.xMax - r.xMin;
            const sz = r.zMax - r.zMin;
            if (sx < 0.2 || sz < 0.2) continue;
            walls.push(
                createWallRecord(nx, nz, (r.xMin + r.xMax) / 2, upperY - 0.5, (r.zMin + r.zMax) / 2, sx, 0.8, sz),
            );
        }
    }
}

export function createMongKokLightingContext(cx, cz) {
    const panels = [];
    const walls = [];
    for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
            const nx = cx + dx;
            const nz = cz + dz;
            if (getChunkArchetype(nx, nz) === 'outside') continue;
            for (const fixture of getChunkFixtures(nx, nz)) {
                const record = createFixtureRecord(nx * CHUNK_SIZE + fixture.x, fixture.y, nz * CHUNK_SIZE + fixture.z, fixture.powered);
                record.userData.intensity = fixture.intensity;
                panels.push(record);
            }
            for (const block of getCollisionBlocks(nx, nz)) {
                if (block.sy >= 2) {
                    walls.push(createWallRecord(nx, nz, block.x, block.y, block.z, block.sx, block.sy, block.sz));
                }
            }
            addFloorSlabLightOccluders(walls, nx, nz);
        }
    }
    return createFixtureBakeContext(panels, walls, MONGKOK_LIGHT);
}
