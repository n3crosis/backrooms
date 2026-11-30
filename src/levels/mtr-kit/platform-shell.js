import * as THREE from 'three';
import { CHUNK_SIZE } from '../../constants.js';
import {
    CEILING_HEIGHT,
    END_WALL_Z,
    FLOOR_PITCH,
    MOSAIC_TILE,
    PILLAR_X,
    PLATFORM_HALF_WIDTH,
    PSD_BAY_WIDTH,
    SOFFIT_BOTTOM,
    TRACK_CEILING_HEIGHT,
    TRACK_CENTER_OFFSET,
    TRACK_WALL_X,
    TRANSVERSE_BAR_Z,
    Y_L2,
} from './constants.js';
import {
    addClonedModel,
    addFloorAccessHatch,
    addTactileRunClipped,
    createFloorDecalQuad,
    createMosaicBox,
    createRotatedCircleDecal,
    createSubdividedPlane,
    createVerticalQuad,
    overlapsAnyOpening,
    splitInterval1D,
    splitRectAroundOpenings,
} from './geometry.js';

/**
 * Reusable Hong Kong MTR Island Platform Shell Component:
 * 6-zone platform edge strips, BFA-2008 tactile guidance network, slatted aluminum
 * transverse baffle ceilings, HVAC soffit return troughs, dark subterranean track tunnels,
 * backlit track ads, and flush end headwalls with fire cabinets & B.T.M. plant doors.
 */


const GLOBAL_PSD_MIN_K = -22;
const GLOBAL_PSD_MAX_K = 22;
const GLOBAL_PSD_SPAN_HALF = (GLOBAL_PSD_MAX_K + 0.5) * PSD_BAY_WIDTH; // 101.25 m

function addPlatformEdgeSegment(parts, side, stripW, bz, len, floorY, tNorth = 0, tSouth = len / PSD_BAY_WIDTH) {
    const cx = side * (PLATFORM_HALF_WIDTH - stripW / 2);
    const geom = new THREE.PlaneGeometry(stripW, len, 2, Math.max(1, Math.ceil(len / 1.5)));
    geom.rotateX(-Math.PI / 2);
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        const rawU = uv.getX(i);
        // PlaneGeometry rotated -PI/2 maps uv.y=1 -> North (-Z) and uv.y=0 -> South (+Z)
        const t = tSouth + uv.getY(i) * (tNorth - tSouth);
        const bayCoord = 1 - t;
        uv.setXY(i, side < 0 ? bayCoord : 1 - bayCoord, side < 0 ? 1 - rawU : rawU);
    }
    geom.translate(cx, floorY + 0.004, bz);
    parts.platformEdge.push(geom);
}

function addBayEdgeAndQueues(parts, stripW, bayCenterLocal, b0, b1, floorY, k, cz, zMin, zMax) {
    const bz = (b0 + b1) / 2;
    const len = b1 - b0;
    const bayStart = bayCenterLocal - PSD_BAY_WIDTH / 2;
    const tNorth = (b0 - bayStart) / PSD_BAY_WIDTH;
    const tSouth = (b1 - bayStart) / PSD_BAY_WIDTH;
    for (const side of [-1, 1]) {
        addPlatformEdgeSegment(parts, side, stripW, bz, len, floorY, tNorth, tSouth);
        // 1080p-exact 4 terracotta-orange queueing lines per door spanning cleanly between granite coping & tactile strip (p_17, p_33, p_39, ref_mok_platform_2022)
        const qx = side * (PLATFORM_HALF_WIDTH - 0.86);
        for (const dz of [-0.94, -0.34, 0.34, 0.94]) {
            const qz = bayCenterLocal + dz;
            if (qz < zMin + 0.05 || qz > zMax - 0.05) continue;
            parts.queueOrange.push(new THREE.PlaneGeometry(0.76, 0.032).rotateX(-Math.PI / 2).translate(qx, floorY + 0.011, qz));
        }
        // Slim 0.13 x 0.94 m Priority Boarding + Lift Direction decal printed flush inside the 1.58-1.72m dark navy border
        if (((k % 3) + 3) % 3 === 1 && bayCenterLocal >= zMin + 0.5 && bayCenterLocal <= zMax - 0.5) {
            const decalX = side * (PLATFORM_HALF_WIDTH - 1.65);
            const pointSouth = cz < -1 || (cz === -1 && bayCenterLocal < 0);
            const rotY = pointSouth ? Math.PI / 2 : -Math.PI / 2;
            parts.platformHdSigns.push(
                createFloorDecalQuad(decalX, floorY + 0.011, bayCenterLocal, 0.94, 0.13, [0, 0.625, 0.25, 0.75], rotY),
            );
        }
    }
}

function addPlatformEdgeStrips(parts, cz, floorY, zMin, zMax) {
    const stripW = 1.72;
    const baseZ = cz * CHUNK_SIZE;
    const wzMin = baseZ + zMin;
    const wzMax = baseZ + zMax;
    const kStart = Math.max(GLOBAL_PSD_MIN_K, Math.floor((wzMin - PSD_BAY_WIDTH / 2) / PSD_BAY_WIDTH));
    const kEnd = Math.min(GLOBAL_PSD_MAX_K, Math.ceil((wzMax + PSD_BAY_WIDTH / 2) / PSD_BAY_WIDTH));
    for (let k = kStart; k <= kEnd; k++) {
        const bayCenterLocal = k * PSD_BAY_WIDTH - baseZ;
        const b0 = Math.max(zMin, bayCenterLocal - PSD_BAY_WIDTH / 2);
        const b1 = Math.min(zMax, bayCenterLocal + PSD_BAY_WIDTH / 2);
        if (b1 - b0 < 0.05) continue;
        addBayEdgeAndQueues(parts, stripW, bayCenterLocal, b0, b1, floorY, k, cz, zMin, zMax);
    }
    // Extreme North & South headwall fixed-glass run-outs (beyond ±101.25 m): clean plain tactile/terrazzo edge, ZERO chopped arrows!
    for (const [rw0, rw1] of [[-Infinity, -GLOBAL_PSD_SPAN_HALF], [GLOBAL_PSD_SPAN_HALF, Infinity]]) {
        const e0 = Math.max(zMin, rw0 - baseZ);
        const e1 = Math.min(zMax, rw1 - baseZ);
        if (e1 - e0 < 0.05) continue;
        for (const side of [-1, 1]) {
            addPlatformEdgeSegment(parts, side, stripW, (e0 + e1) / 2, e1 - e0, floorY, 0.02, 0.14);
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

const CROSS_TACTILE_Z_L3 = new Map([
    [-4, [-2.95]],
    [-2, [10]],
    [0, [-1.2]],
    [2, [-8.05, 8.05]],
]);

const CROSS_TACTILE_Z_L2 = new Map([
    [-4, [9.4]],
    [0, [5]],
]);

function addNonCoreCrossTactiles(parts, cz, floorY, isUpperL2, spanHalf, blocked, floorOpenings, stationMinCz) {
    const crossMap = isUpperL2 ? CROSS_TACTILE_Z_L2 : CROSS_TACTILE_Z_L3;
    const crossZs = crossMap.get(cz);
    if (crossZs) {
        for (const crossZ of crossZs) {
            addTactileRunClipped(parts, crossZ, -spanHalf, spanHalf, floorY, false, blocked, 'tactileCharcoal');
        }
    }
    // Zone 1 (cz = -4) charcoal tactile guidance stems leading cleanly into stair_north_l3_l2 mouths on L2 & L3 (hd_12, hd_16)
    if (cz === stationMinCz) {
        const stemX = isUpperL2 ? 0.75 : 1.05;
        const [stemZ0, stemZ1, junctionZ] = isUpperL2 ? [8.22, 9.22, 9.4] : [-2.77, -1.22, -2.95];
        addTactileRunClipped(parts, stemX, stemZ0, stemZ1, floorY, true, floorOpenings, 'tactileCharcoal');
        parts.tactileCharcoal.push(new THREE.PlaneGeometry(0.36, 0.36).rotateX(-Math.PI / 2).translate(stemX, floorY + 0.012, junctionZ));
    }
    // Zone 3B (cz = +1) L2 charcoal tactile guidance path into stair_c2_l2_l1 North mouth (hd_04)
    if (isUpperL2 && cz === 1) {
        addTactileRunClipped(parts, 1.05, -9.32, -7.22, floorY, true, floorOpenings, 'tactileCharcoal');
        parts.tactileCharcoal.push(new THREE.PlaneGeometry(0.36, 0.36).rotateX(-Math.PI / 2).translate(1.05, floorY + 0.012, -9.5));
    }
}

function addPlatformTactileNetwork(parts, cz, floorY, isUpperL2, archetype, blocked, floorOpenings, station) {
    const { stationMinCz, stationMaxCz } = station;
    const spanHalf = PLATFORM_HALF_WIDTH - 1.72;
    if (archetype === 'station_core') {
        // Through-car 3-level lift: L2 opens SOUTH (+Z, right jamb x = +0.92, p_18/p_19), L3 opens NORTH (-Z, right jamb x = -0.83, p_31/hd_21)
        const crossZ = isUpperL2 ? 7.35 : -9.6;
        const doorZ = isUpperL2 ? 6.18 : -6.18;
        const stemX = isUpperL2 ? 0.92 : -0.83;
        addTactileRunClipped(parts, crossZ, -spanHalf, spanHalf, floorY, false, blocked, 'tactileCharcoal');
        const stemMin = isUpperL2 ? doorZ : crossZ + 0.18;
        const stemMax = isUpperL2 ? crossZ - 0.18 : doorZ;
        addTactileRunClipped(parts, stemX, stemMin, stemMax, floorY, true, blocked, 'tactileCharcoal');
        parts.tactileCharcoal.push(new THREE.PlaneGeometry(0.36, 0.36).rotateX(-Math.PI / 2).translate(stemX, floorY + 0.012, crossZ));
    } else {
        addNonCoreCrossTactiles(parts, cz, floorY, isUpperL2, spanHalf, blocked, floorOpenings, stationMinCz);
    }

    // Blister termination squares on longitudinal charcoal PSD tactile strips ~1.85 m before North/South headwalls (p_42)
    if (cz === stationMinCz || cz === stationMaxCz) {
        const endZ = (cz === stationMinCz ? -1 : 1) * (END_WALL_Z - 1.85);
        for (const side of [-1, 1]) {
            parts.tactileCharcoal.push(
                new THREE.PlaneGeometry(0.32, 0.32).rotateX(-Math.PI / 2).translate(side * (PLATFORM_HALF_WIDTH - 1.44), floorY + 0.011, endZ),
            );
        }
    }
}

export function addPlatformFloorDetails(parts, cz, floorY, isUpperL2, zMin, zMax, floorOpenings, archetype, links, station) {
    addPlatformEdgeStrips(parts, cz, floorY, zMin, zMax);

    const blocked = [...floorOpenings, ...collectAscendingLinkRects(links, floorY)];
    if (archetype === 'station_core') {
        blocked.push({ xMin: -2.15, xMax: 2.15, zMin: -5.9, zMax: isUpperL2 ? 5.9 : 0.3 });
    }
    addPlatformTactileNetwork(parts, cz, floorY, isUpperL2, archetype, blocked, floorOpenings, station);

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
    // Missing recessed terrazzo floor access hatches verified from 1080p walkthrough (p_09, p_20b, p_37)
    if (cz === 2 && isUpperL2) addFloorAccessHatch(parts, 2.6, 10.8, floorY, 0.72);
    if (cz === -1 && isUpperL2) addFloorAccessHatch(parts, -1.7, -9.5, floorY, 0.72);
    if (cz === 1 && !isUpperL2) addFloorAccessHatch(parts, -2, -4, floorY, 0.72);
}

function addSoffitBeamFixtures(parts, sx, beamY, zMin, zMax, ceilOpenings, lit) {
    const insideRange = (z) => z >= zMin + 0.3 && z <= zMax - 0.3 && !overlapsAnyOpening(sx - 0.3, sx + 0.3, z - 0.2, z + 0.2, ceilOpenings);
    const outSign = sx > 0 ? 1 : -1;
    for (const lz of [-10, -6, -2, 2, 6, 10]) {
        if (!insideRange(lz)) continue;
        parts.steel.push(
            new THREE.CylinderGeometry(0.105, 0.105, 0.012, 12).translate(sx, beamY - 0.006, lz),
            // Tiny brushed-chrome recessed ceiling sprinkler rosette beside each downlight (p_02, p_17, p_26)
            new THREE.CylinderGeometry(0.026, 0.026, 0.01, 8).translate(sx - outSign * 0.3, beamY - 0.006, lz),
        );
        const lens = new THREE.CircleGeometry(0.08, 12).rotateX(Math.PI / 2).translate(sx, beamY - 0.019, lz);
        parts[lit ? 'lightPanel' : 'soffitPlain'].push(lens);
    }
    for (const sz of [-4, 4]) {
        if (!insideRange(sz)) continue;
        parts.baffle.push(new THREE.CylinderGeometry(0.11, 0.11, 0.012, 10).translate(sx, beamY - 0.008, sz));
        parts.ceilingGroove.push(new THREE.CylinderGeometry(0.082, 0.082, 0.008, 10).translate(sx, beamY - 0.018, sz));
        const podX = sx + outSign * 0.42;
        parts.plinth.push(
            new THREE.CylinderGeometry(0.056, 0.056, 0.15, 8).rotateX(Math.PI / 2).translate(podX, beamY - 0.085, sz - 0.12),
            new THREE.CylinderGeometry(0.056, 0.056, 0.15, 8).rotateX(Math.PI / 2).translate(podX, beamY - 0.085, sz + 0.12),
        );
    }
    for (const dz of [-8, 0, 8]) {
        if (!insideRange(dz)) continue;
        parts.baffle.push(
            new THREE.CylinderGeometry(0.052, 0.06, 0.03, 8).translate(sx + outSign * 0.24, beamY - 0.017, dz),
            // Flush white circular ceiling PA speaker grille alternating between downlights (p_17, p_33)
            new THREE.CylinderGeometry(0.095, 0.095, 0.01, 12).translate(sx - outSign * 0.22, beamY - 0.007, dz),
        );
        parts.ceilingGroove.push(
            new THREE.CylinderGeometry(0.072, 0.072, 0.008, 10).translate(sx - outSign * 0.22, beamY - 0.016, dz),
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
            parts.baffleDark.push(new THREE.BoxGeometry(0.012, 0.022, rl).translate(bx, beamY + 0.018, rz));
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

        parts.baffleDark.push(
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

// 3-face-only extruded ceiling baffle fin with per-vertex slot AO (warm champagne bottom -Y, softly shadowed vertical +Z/-Z walls)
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
    // Map bottom face v ∈ [0.02..0.48] (dual ~9 cm warm-beige slats + dark center groove) and vertical reveal walls v ∈ [0.54..0.98] (vertical AO gradient) — zero vertexColors attribute, shares soffit shader!
    const uvs = new Float32Array([
        0.5, 0.02, 0.5, 0.02, 0.5, 0.48,
        0.5, 0.02, 0.5, 0.48, 0.5, 0.48,
        0.5, 0.54, 0.5, 0.54, 0.5, 0.98,
        0.5, 0.54, 0.5, 0.98, 0.5, 0.98,
        0.5, 0.54, 0.5, 0.54, 0.5, 0.98,
        0.5, 0.54, 0.5, 0.98, 0.5, 0.98,
    ]);
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    return geom;
}

// Authentic Mong Kok fine closely-spaced warm-champagne linear aluminium ceiling slats (p_10, p_15, p_33, p_35, p_37)
function addTransversePlankZone(parts, xMin, xMax, zMin, zMax, yFace, ceilOpenings, barZList) {
    const finDepth = 0.068;
    const pitch = 0.2;
    const gapZ = 0.028;
    const barHalfZ = 0.14;
    const rects = splitRectAroundOpenings(xMin, xMax, zMin, zMax, ceilOpenings);

    for (const r of rects) {
        const sx = r.xMax - r.xMin;
        const sz = r.zMax - r.zMin;
        if (sx < 0.08 || sz < 0.08) continue;
        const mx = (r.xMin + r.xMax) / 2;
        const mz = (r.zMin + r.zMax) / 2;
        if (sx < 0.72 || sz < 0.45) {
            parts.soffit.push(new THREE.PlaneGeometry(sx, sz).rotateX(Math.PI / 2).translate(mx, yFace, mz));
            continue;
        }
        // Dark matte acoustic plenum backing visible through fine linear slat reveals
        parts.plenum.push(createSubdividedPlane(mx, yFace + finDepth + 0.018, mz, sx, sz, false, 2));

        const barGaps = barZList.map((bz) => [bz - barHalfZ, bz + barHalfZ]);
        const zSpans = splitInterval1D(r.zMin, r.zMax, barGaps);
        for (const [s0, s1] of zSpans) {
            const spanLen = s1 - s0;
            if (spanLen < 0.12) continue;
            const count = Math.max(1, Math.round(spanLen / pitch));
            const finZ = Math.max(0.055, (spanLen - (count + 1) * gapZ) / count);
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
    parts.baffleDark.push(
        new THREE.BoxGeometry(barW + rim * 2, depth, rim).translate(barX, wallY, barZ - barD / 2 - rim / 2),
        new THREE.BoxGeometry(barW + rim * 2, depth, rim).translate(barX, wallY, barZ + barD / 2 + rim / 2),
        new THREE.BoxGeometry(rim, depth, barD).translate(barX - barW / 2 - rim / 2, wallY, barZ),
        new THREE.BoxGeometry(rim, depth, barD).translate(barX + barW / 2 + rim / 2, wallY, barZ),
        // Crisp dark architectural mullions splitting the 3-bay central light troffers (exact p_20b, p_31, p_41b, hd_27!)
        new THREE.BoxGeometry(0.036, 0.036, barD + 0.04).translate(barX - barW / 6, yFace + 0.01, barZ),
        new THREE.BoxGeometry(0.036, 0.036, barD + 0.04).translate(barX + barW / 6, yFace + 0.01, barZ),
    );
    parts.plenum.push(createSubdividedPlane(barX, yFace + depth, barZ, barW, barD, false, 1));
}

function addSingleOpeningWellThroat(parts, o, openings, midY, throatH, hooks, skipSideWalls = false) {
    const thick = 0.14;
    const halfChunk = CHUNK_SIZE / 2;
    const l = o.zMax - o.zMin;
    const mz = (o.zMin + o.zMax) / 2;
    const hasWestMate = openings.some((other) => other !== o && Math.abs(other.xMax - o.xMin) < 0.3 && other.zMax > o.zMin && other.zMin < o.zMax);
    const hasEastMate = openings.some((other) => other !== o && Math.abs(other.xMin - o.xMax) < 0.3 && other.zMax > o.zMin && other.zMin < o.zMax);
    // Express chutes & L2->L1 vertical links already emit full-height shaft side walls spanning up to Y_L1 (zero duplicate coplanar walls!)
    if (!o.express && !skipSideWalls) {
        if (!hasWestMate) {
            parts.greyMosaic.push(createMosaicBox(o.xMin - thick / 2, midY, mz, thick, throatH, l, MOSAIC_TILE));
        }
        if (!hasEastMate) {
            parts.greyMosaic.push(createMosaicBox(o.xMax + thick / 2, midY, mz, thick, throatH, l, MOSAIC_TILE));
        }
    }
    const isLikeWaterWell = hooks.omitSouthWellThroat ? hooks.omitSouthWellThroat(o) : false;
    // Zone 1 descending stair tunnel & Zone 4 upper-escalator sealed bulkheads provide continuous monolithic end walls across the slab
    const omitNorthEnd = o.zMin <= -halfChunk + 0.02 || o.id === 'stair_north_l3_l2' || o.id === 'esc_south_s_l3_l2';
    const omitSouthEnd = isLikeWaterWell || o.zMax >= halfChunk - 0.02 || o.id === 'esc_south_n_l3_l2';
    const endXMin = hasWestMate || skipSideWalls ? o.xMin : o.xMin - thick;
    const endXMax = hasEastMate || skipSideWalls ? o.xMax : o.xMax + thick;
    const endW = endXMax - endXMin;
    const endMx = (endXMin + endXMax) / 2;
    const endBucket = o.express ? parts.smoothConcreteGrey : parts.greyMosaic;
    const makeEndBox = (ez) =>
        o.express
            ? new THREE.BoxGeometry(endW, throatH, thick).translate(endMx, midY, ez)
            : createMosaicBox(endMx, midY, ez, endW, throatH, thick, MOSAIC_TILE);
    if (!omitNorthEnd) endBucket.push(makeEndBox(o.zMin - thick / 2));
    if (!omitSouthEnd) endBucket.push(makeEndBox(o.zMax + thick / 2));
}

// Flush vertical 22 mm grey-mosaic throat lining sealing the structural floor-to-ceiling slab cleanly without protruding into ceiling baffles or upper floors
function addOpeningWellThroat(parts, openings, lowerCeilY, upperFloorY, hooks = {}) {
    const botY = lowerCeilY + 0.032;
    const topY = upperFloorY - 0.008;
    const throatH = topY - botY;
    if (throatH < 0.1 || !openings || openings.length === 0) return;
    const midY = botY + throatH / 2;
    const isL2ToL1 = upperFloorY > Y_L2 + 1;
    for (const o of openings) {
        addSingleOpeningWellThroat(parts, o, openings, midY, throatH, hooks, isL2ToL1);
    }
}

function snapSlatEdgeX(val, isMin) {
    if (isMin) {
        if (val <= -1.55) return -2.46;
        if (val >= 0 && val <= 0.35) return 0;
        return val;
    }
    if (val >= 1.55) return 2.46;
    if (val <= 0 && val >= -0.35) return 0;
    return val;
}

// Expand central ceiling-baffle cutouts flush to flanking soffit beams (±2.46) or center spine (0) so ZERO <0.85 m slat slivers ever hang over walls/openings!
function buildCleanCentralSlatOpenings(centerOpenings) {
    if (!centerOpenings || centerOpenings.length === 0) return [];
    return centerOpenings.map((o) => ({
        xMin: snapSlatEdgeX(o.xMin, true),
        xMax: snapSlatEdgeX(o.xMax, false),
        zMin: o.zMin,
        zMax: o.zMax,
    }));
}

function addCleanCeilingSoffitCollars(parts, centerOpenings, slatOpenings, yFace) {
    if (slatOpenings.length === 0) return;
    for (let idx = 0; idx < slatOpenings.length; idx++) {
        const s = slatOpenings[idx];
        const blockers = idx === 0 ? centerOpenings : [...centerOpenings, ...slatOpenings.slice(0, idx)];
        const collarRects = splitRectAroundOpenings(s.xMin, s.xMax, s.zMin, s.zMax, blockers);
        for (const r of collarRects) {
            const rw = r.xMax - r.xMin;
            const rl = r.zMax - r.zMin;
            if (rw < 0.04 || rl < 0.04) continue;
            const mx = (r.xMin + r.xMax) / 2;
            const mz = (r.zMin + r.zMax) / 2;
            const under = new THREE.PlaneGeometry(rw, rl, 1, Math.max(1, Math.ceil(rl / 3))).rotateX(Math.PI / 2);
            under.translate(mx, yFace, mz);
            parts.soffit.push(under);
        }
    }
}

function isSqueezedBetweenOpenings(bz, zMin, zMax, openings) {
    let prevEdge = -Infinity;
    let nextEdge = Infinity;
    for (const o of openings) {
        if (o.xMax <= -1.8 || o.xMin >= 1.8) continue;
        if (o.zMax <= bz && o.zMax > prevEdge) prevEdge = o.zMax;
        if (o.zMin >= bz && o.zMin < nextEdge) nextEdge = o.zMin;
    }
    // Reject light bars squeezed into a <3.4 m pocket between two openings OR <0.55 m from an opening lip inside the chunk
    if (Number.isFinite(prevEdge) && Number.isFinite(nextEdge) && nextEdge - prevEdge < 3.4) return true;
    if (Number.isFinite(prevEdge) && bz - prevEdge < 0.55) return true;
    if (Number.isFinite(nextEdge) && nextEdge - bz < 0.55) return true;
    return bz <= zMin + 0.35 || bz >= zMax - 0.35;
}

function addAisleTrackAndBrackets(parts, trackX, sideY, zMin, zMax, ceilOpenings) {
    const trackRects = splitRectAroundOpenings(trackX - 0.018, trackX + 0.018, zMin, zMax, ceilOpenings);
    for (const r of trackRects) {
        const rl = r.zMax - r.zMin;
        if (rl < 0.2) continue;
        // Signature single crisp dark charcoal longitudinal centerline mounting rail splitting outer aisle slats (exact hd_07, p_10, p_35, p_43!)
        parts.plinth.push(
            new THREE.BoxGeometry(0.028, 0.022, rl).translate(trackX, sideY + 0.004, (r.zMin + r.zMax) / 2),
        );
    }
}

function addCentralCeilingDividerRails(parts, centerY, zMin, zMax, slatOpenings) {
    // Signature twin hairline dark charcoal longitudinal divider rails splitting the 3-bay central slatted ceiling (exact p_19, p_20b, p_26, p_31, p_41b, hd_27!)
    for (const railX of [-0.637, 0.637]) {
        const railRects = splitRectAroundOpenings(railX - 0.016, railX + 0.016, zMin, zMax, slatOpenings);
        for (const r of railRects) {
            const rl = r.zMax - r.zMin;
            if (rl < 0.45) continue;
            parts.plinth.push(
                new THREE.BoxGeometry(0.024, 0.022, rl).translate(railX, centerY + 0.004, (r.zMin + r.zMax) / 2),
            );
        }
    }
}

export function addPlatformTransverseCeiling(ctx, floorY, zMin, zMax, ceilOpenings) {
    const { parts, cz, lit, transverseBarInstances } = ctx;
    const sideY = floorY + SOFFIT_BOTTOM + 0.02;
    const centerY = floorY + SOFFIT_BOTTOM + 0.02;
    const extraCenter = ctx.station?.hooks?.getCenterCeilingExtraOpenings?.(cz, floorY) || [];
    const centerOpenings = extraCenter.length > 0 ? [...ceilOpenings, ...extraCenter] : ceilOpenings;
    const slatOpenings = buildCleanCentralSlatOpenings(centerOpenings);

    addPlatformSoffitBeam(parts, -PILLAR_X, 1.15, floorY, zMin, zMax, ceilOpenings, lit);
    addPlatformSoffitBeam(parts, PILLAR_X, 1.15, floorY, zMin, zMax, ceilOpenings, lit);

    const activeCenterBars = TRANSVERSE_BAR_Z.filter(
        (bz) => !isSqueezedBetweenOpenings(bz, zMin, zMax, slatOpenings) && !overlapsAnyOpening(-1.95, 1.95, bz - 0.25, bz + 0.25, slatOpenings),
    );
    addTransversePlankZone(parts, -2.46, 2.46, zMin, zMax, centerY, slatOpenings, activeCenterBars);
    addCleanCeilingSoffitCollars(parts, centerOpenings, slatOpenings, centerY - 0.02);
    for (const bz of activeCenterBars) {
        addTransverseLightCoffer(parts, 0, 3.82, bz, centerY, 0.24);
        // 3 discrete framed luminous central troffer diffusers across the 3-bay central hall (p_20b, p_31, hd_27)
        for (const bx of [-1.27, 0, 1.27]) {
            transverseBarInstances.push({ x: bx, y: centerY + 0.022, z: bz, sx: 0.54, sz: 1.05, powered: lit });
        }
        if (!overlapsAnyOpening(-2.46, -1.91, bz - 0.14, bz + 0.14, slatOpenings)) {
            parts.baffleLit.push(createBaffleFinGeometry(0.55, 0.105, 0.105, -2.185, centerY, bz));
        }
        if (!overlapsAnyOpening(1.91, 2.46, bz - 0.14, bz + 0.14, slatOpenings)) {
            parts.baffleLit.push(createBaffleFinGeometry(0.55, 0.105, 0.105, 2.185, centerY, bz));
        }
    }
    addCentralCeilingDividerRails(parts, centerY, zMin, zMax, slatOpenings);

    // Both platform side aisles: fine dual-slat linear baffles, dark centerline track, meeting PSD dark upper shadow cornice cleanly at +/-6.54
    for (const side of [-1, 1]) {
        const sMin = side < 0 ? -6.54 : 4.14;
        const sMax = side < 0 ? -4.14 : 6.54;
        addTransversePlankZone(parts, sMin, sMax, zMin, zMax, sideY, ceilOpenings, []);
        addAisleTrackAndBrackets(parts, side * 5.22, sideY, zMin, zMax, ceilOpenings);
    }

    addOpeningWellThroat(parts, ceilOpenings, floorY + SOFFIT_BOTTOM, floorY + FLOOR_PITCH, ctx.station?.hooks);
}

// Exact Kaba Gilgen curved bullnose fascia & luminous opal cove cross-section shared with build_psd_bay()
const HEADWALL_FASCIA_SEGMENTS = [
    [-0.026, 2.225, -0.062, 2.24],
    [-0.062, 2.24, -0.084, 2.268],
    [-0.084, 2.268, -0.09, 2.305],
    [-0.09, 2.305, -0.084, 2.61],
    [-0.084, 2.61, -0.072, 2.635],
];
const HEADWALL_COVE_SEGMENTS = [
    [-0.064, 2.647, -0.106, 2.748],
    [-0.106, 2.748, -0.154, 2.856],
    [-0.154, 2.856, -0.205, 2.965],
];

function pushExtrudedTiltSegment(target, side, floorY, midZ, len, y0, z0, y1, z1, thickness) {
    const dx = side * (y1 - y0);
    const dy = z1 - z0;
    const segH = Math.hypot(dx, dy);
    const angle = Math.atan2(-dx, dy);
    const cx = side * (PLATFORM_HALF_WIDTH + (y0 + y1) / 2);
    const cy = floorY + (z0 + z1) / 2;
    target.push(new THREE.BoxGeometry(thickness, segH + 0.004, len).rotateZ(angle).translate(cx, cy, midZ));
}

function addHeadwallFixedPsdSide(parts, side, floorY, e0, e1, isNorthEnd, lit) {
    const len = e1 - e0;
    const midZ = (e0 + e1) / 2;
    const facing = side > 0 ? '-x' : '+x';
    const lineMat = side < 0 ? 'concourseEnamel' : 'ktlLineGreen';
    const mx = side * PLATFORM_HALF_WIDTH;
    const glassX = side * (PLATFORM_HALF_WIDTH - 0.02);

    // Overlap last door bay's blank outer 1.26m fixed fascia cleanly (+2.2mm proud) so line pinstripe & white bullnose run seamlessly to headwall!
    const fasciaStart = isNorthEnd ? e0 : e0 - 1.26;
    const fasciaEnd = isNorthEnd ? e1 + 1.26 : e1;
    const fasciaLen = fasciaEnd - fasciaStart;
    const fasciaMidZ = (fasciaStart + fasciaEnd) / 2;

    // Floor sill + horizontally-ribbed 12.1cm brushed-aluminium bottom kickplate + 10cm dark charcoal top transom
    parts.brushedStainless.push(
        new THREE.BoxGeometry(0.14, 0.024, len).translate(mx, floorY + 0.012, midZ),
        new THREE.BoxGeometry(0.046, 0.121, len).translate(glassX, floorY + 0.0845, midZ),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(0.048, 0.012, len).translate(glassX, floorY + 0.151, midZ),
        new THREE.BoxGeometry(0.172, 0.1, len).translate(side * (PLATFORM_HALF_WIDTH + 0.028), floorY + 2.175, midZ),
        new THREE.BoxGeometry(0.22, 0.014, len).translate(side * (PLATFORM_HALF_WIDTH + 0.036), floorY + 2.641, midZ),
        new THREE.BoxGeometry(0.26, 0.042, len).translate(side * (PLATFORM_HALF_WIDTH - 0.105), floorY + 2.986, midZ),
    );

    // Ultra-slim 3.6cm dark fixed-glass mullions + crimson end-of-train structural post + twin-leaf EED yellow push-bar (p_42, p_41b, p_26)
    const panes = 4;
    const paneLen = len / panes;
    const crimsonIdx = isNorthEnd ? panes : 0;
    for (let i = 0; i <= panes; i++) {
        if (i === crimsonIdx) continue;
        const mz = e0 + i * paneLen;
        const postW = i === 0 || i === panes ? 0.042 : 0.036;
        let shift = 0;
        if (i === 0) shift = postW / 2;
        else if (i === panes) shift = -postW / 2;
        parts.plinth.push(new THREE.BoxGeometry(0.068, 2.1, postW).translate(glassX, floorY + 1.074, mz + shift));
    }
    const innerEdgeZ = isNorthEnd ? e1 : e0;
    const inwardDir = isNorthEnd ? -1 : 1;
    // Iconic slim crimson end-of-train column (cleanly stopping 10 mm below top transom) & waist-height yellow EED push-bars (p_42, p_41b)
    parts.concourseEnamel.push(
        new THREE.BoxGeometry(0.12, 2.09, 0.11).translate(side * (PLATFORM_HALF_WIDTH - 0.015), floorY + 1.07, innerEdgeZ + inwardDir * 0.055),
    );
    parts.stairYellow.push(
        new THREE.BoxGeometry(0.022, 0.044, paneLen * 0.84).translate(side * (PLATFORM_HALF_WIDTH - 0.044), floorY + 1.04, innerEdgeZ + inwardDir * (paneLen * 0.52)),
        new THREE.BoxGeometry(0.022, 0.044, paneLen * 0.84).translate(side * (PLATFORM_HALF_WIDTH - 0.044), floorY + 1.04, innerEdgeZ + inwardDir * (paneLen * 1.52)),
    );
    parts.psdGlass.push(createVerticalQuad(glassX, floorY + 1.136, midZ, len - 0.04, 1.958, facing));

    // Curved pearl-white bullnose fascia + exact tangent line-color pinstripe (spanning seamlessly from headwall to last sliding door jamb ±99.99!)
    for (const [y0, z0, y1, z1] of HEADWALL_FASCIA_SEGMENTS) {
        pushExtrudedTiltSegment(parts.whiteEnamel, side, floorY, fasciaMidZ, fasciaLen, y0 + 0.001, z0, y1 + 0.001, z1, 0.007);
    }
    parts.whiteEnamel.push(
        new THREE.BoxGeometry(0.22, 0.41, len).translate(side * (PLATFORM_HALF_WIDTH + 0.042), floorY + 2.43, midZ),
    );
    parts[lineMat].push(
        new THREE.BoxGeometry(0.01, 0.016, fasciaLen).translate(side * (PLATFORM_HALF_WIDTH - 0.091), floorY + 2.273, fasciaMidZ),
    );

    // Matched 4-segment curved luminous white opal cove diffuser running seamlessly into headwall
    const coveTarget = parts[lit ? 'coveDiffuser' : 'soffitPlain'];
    for (const [y0, z0, y1, z1] of HEADWALL_COVE_SEGMENTS) {
        pushExtrudedTiltSegment(coveTarget, side, floorY, midZ, len, y0, z0, y1, z1, 0.026);
    }
}

// Extreme North (cz = -4, wz ∈ [-106.5, -101.25]) & South (cz = +4, wz ∈ [+101.25, +106.5]) headwall fixed-glass + EED PSD run-outs,
// matching psd-bay.glb curved bullnose/cove profile to the millimeter (ZERO 24 m chunk-seam end-pier glitches!)
export function addPsdEndPiers(parts, cz, floorY, zMin, zMax, lit, station) {
    const { stationMinCz, stationMaxCz } = station;
    if (cz !== stationMinCz && cz !== stationMaxCz) return;
    const baseZ = cz * CHUNK_SIZE;
    const isNorthEnd = cz === stationMinCz;
    const [e0, e1] = isNorthEnd
        ? [zMin, -GLOBAL_PSD_SPAN_HALF - baseZ]
        : [GLOBAL_PSD_SPAN_HALF - baseZ, zMax];
    if (e1 - e0 < 0.1) return;
    for (const side of [-1, 1]) {
        addHeadwallFixedPsdSide(parts, side, floorY, e0, e1, isNorthEnd, lit);
    }
}

export function addTrackTunnels(parts, floorY, cx, cz, lit, levelIdx) {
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

        const wallRibH = wallH - 0.25;
        const wallRibMidY = pitBottom + 0.012 + wallRibH / 2;
        for (const pz of [-9, -4.5, 0, 4.5, 9]) {
            // Stop wall ribs cleanly below ceiling ribs (zero concrete corner overlap!)
            parts.tunnelConcrete.push(
                new THREE.BoxGeometry(0.22, wallRibH, 0.34, 1, 2, 1).translate(side * (TRACK_WALL_X - 0.132), wallRibMidY, pz),
                new THREE.BoxGeometry(trackW - 0.024, 0.22, 0.28).translate(trackCenterX, roofY - 0.122, pz),
            );
        }
        // Hang tunnel ceiling light strips cleanly BETWEEN concrete ribs (zero rib intersection!)
        for (const lz of [-6.75, -2.25, 2.25, 6.75]) {
            parts.plinth.push(new THREE.BoxGeometry(0.22, 0.05, 2.4).translate(trackCenterX, roofY - 0.04, lz));
            parts[lit ? 'lightPanel' : 'soffitPlain'].push(
                new THREE.PlaneGeometry(0.12, 2.2).rotateX(Math.PI / 2).translate(trackCenterX, roofY - 0.076, lz),
            );
        }

        const facing = side > 0 ? '-x' : '+x';
        [-8.7, -2.9, 2.9, 8.7].forEach((az, idx) => {
            const uvRect = adUvs[Math.abs(cx * 3 + cz * 5 + idx + levelIdx * 2 + (side > 0 ? 1 : 0)) % adUvs.length];
            // Mount backlit billboards cleanly proud of the 0.22 m tunnel ribs (zero rib clipping or wall Z-fighting!)
            parts.brushedStainless.push(
                new THREE.BoxGeometry(0.08, 1.94, 3.86).translate(side * (TRACK_WALL_X - 0.28), floorY + 1.32, az),
            );
            parts.trackAds.push(createVerticalQuad(side * (TRACK_WALL_X - 0.332), floorY + 1.32, az, 3.74, 1.8, facing, uvRect));
        });
    }
}

function addHeadwallRecessedDoorAlcove(parts, floorY, endSign, wallZ, inwardFacing, lit) {
    const recessHalfW = 1.08;
    const recessH = 2.66;
    const recessDepth = 0.68;
    const recessBackZ = wallZ + endSign * recessDepth;
    const recessMidZ = wallZ + endSign * (recessDepth / 2);
    const doorFaceZ = recessBackZ - endSign * 0.015;
    const wingW = PLATFORM_HALF_WIDTH - recessHalfW;

    // 1080p-exact warm-grey 22 mm mosaic headwall wings, top lintel & 0.68 m recessed double-door alcove sealed up to CEILING_HEIGHT (zero top plenum gap, p_26, p_41b!)
    const headwallH = CEILING_HEIGHT;
    for (const side of [-1, 1]) {
        const wingX = side * (recessHalfW + wingW / 2);
        parts.greyMosaic.push(
            createMosaicBox(wingX, floorY + headwallH / 2, wallZ + endSign * 0.18, wingW, headwallH, 0.36, MOSAIC_TILE),
            createMosaicBox(side * (recessHalfW + 0.12), floorY + headwallH / 2, wallZ + endSign * 0.64, 0.24, headwallH, 0.56, MOSAIC_TILE),
        );
        parts.plinth.push(
            new THREE.BoxGeometry(wingW, 0.15, 0.05).translate(wingX, floorY + 0.075, wallZ - endSign * 0.01),
            new THREE.BoxGeometry(0.04, 0.15, recessDepth).translate(side * (recessHalfW - 0.015), floorY + 0.075, recessMidZ),
        );
    }
    const lintelBotY = floorY + recessH + 0.04;
    const adjLintelH = Math.max(0.05, floorY + headwallH - lintelBotY);
    parts.greyMosaic.push(
        createMosaicBox(0, lintelBotY + adjLintelH / 2, wallZ + endSign * 0.18, recessHalfW * 2, adjLintelH, 0.36, MOSAIC_TILE),
        createMosaicBox(0, floorY + headwallH / 2, recessBackZ + endSign * 0.12, recessHalfW * 2, headwallH, 0.24, MOSAIC_TILE),
    );
    // Recessed terrazzo floor extension, alcove ceiling soffit & centered overhead recessed round downlight (hd_15, p_41b)
    parts.terrazzo.push(createSubdividedPlane(0, floorY, recessMidZ, recessHalfW * 2, recessDepth, true));
    parts.soffitPlain.push(new THREE.BoxGeometry(recessHalfW * 2, 0.04, recessDepth).translate(0, floorY + recessH + 0.02, recessMidZ));
    parts.steel.push(
        new THREE.BoxGeometry(PLATFORM_HALF_WIDTH * 2, 0.05, 0.06).translate(0, floorY + SOFFIT_BOTTOM - 0.025, wallZ - endSign * 0.02),
        new THREE.BoxGeometry(0.03, recessH, 0.03).translate(-recessHalfW, floorY + recessH / 2, wallZ - endSign * 0.008),
        new THREE.BoxGeometry(0.03, recessH, 0.03).translate(recessHalfW, floorY + recessH / 2, wallZ - endSign * 0.008),
        new THREE.BoxGeometry(recessHalfW * 2, 0.03, 0.03).translate(0, floorY + recessH, wallZ - endSign * 0.008),
        new THREE.CylinderGeometry(0.105, 0.105, 0.012, 12).translate(0, floorY + recessH - 0.006, recessMidZ),
    );
    const downlightLens = new THREE.CircleGeometry(0.08, 12).rotateX(Math.PI / 2).translate(0, floorY + recessH - 0.019, recessMidZ);
    parts[lit ? 'lightPanel' : 'soffitPlain'].push(downlightLens);

    // Recessed double brushed-stainless plant-room door + transom + vertical D-handles + kickplates (p_26, p_41b)
    parts.brushedStainless.push(
        new THREE.BoxGeometry(0.95, 2.22, 0.04).translate(-0.49, floorY + 1.11, doorFaceZ - endSign * 0.01),
        new THREE.BoxGeometry(0.95, 2.22, 0.04).translate(0.49, floorY + 1.11, doorFaceZ - endSign * 0.01),
        new THREE.BoxGeometry(1.96, 0.28, 0.04).translate(0, floorY + 2.45, doorFaceZ - endSign * 0.008),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.075, 2.6, 0.08).translate(-1.01, floorY + 1.3, doorFaceZ - endSign * 0.018),
        new THREE.BoxGeometry(0.075, 2.6, 0.08).translate(1.01, floorY + 1.3, doorFaceZ - endSign * 0.018),
        new THREE.BoxGeometry(2.1, 0.065, 0.08).translate(0, floorY + 2.27, doorFaceZ - endSign * 0.018),
        new THREE.BoxGeometry(2.1, 0.055, 0.08).translate(0, floorY + 2.61, doorFaceZ - endSign * 0.018),
        new THREE.BoxGeometry(0.9, 0.22, 0.014).translate(-0.49, floorY + 0.14, doorFaceZ - endSign * 0.039),
        new THREE.BoxGeometry(0.9, 0.22, 0.014).translate(0.49, floorY + 0.14, doorFaceZ - endSign * 0.039),
        new THREE.CylinderGeometry(0.014, 0.014, 0.34, 8).translate(-0.1, floorY + 1.04, doorFaceZ - endSign * 0.055),
        new THREE.CylinderGeometry(0.014, 0.014, 0.34, 8).translate(0.1, floorY + 1.04, doorFaceZ - endSign * 0.055),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(0.022, 2.22, 0.048).translate(0, floorY + 1.11, doorFaceZ - endSign * 0.012),
    );
    // Yellow "小心強風 Beware Strong Wind" (right door) & compact white/red circular prohibition placard (left door, p_26, p_41b)
    parts.platformExtraSigns.push(
        createVerticalQuad(endSign < 0 ? 0.48 : -0.48, floorY + 1.56, doorFaceZ - endSign * 0.04, 0.5, 0.25, inwardFacing, [0.75, 0.875, 1, 1]),
        createVerticalQuad(endSign < 0 ? -0.48 : 0.48, floorY + 1.56, doorFaceZ - endSign * 0.04, 0.22, 0.22, inwardFacing, [0.75, 0.75, 0.875, 0.875]),
    );
}

function addHeadwallBtmSidePanel(parts, side, floorY, endSign, faceZ, inwardFacing) {
    // Flush brushed-stainless B.T.M. side equipment panels tucked behind pillar benches (cleanly clear of floor skirt & backing, p_41b!)
    const dx = side * 2.85;
    const latchX = dx - side * 0.34;
    parts.plinth.push(
        new THREE.BoxGeometry(0.92, 2.1, 0.008).translate(dx, floorY + 1.21, faceZ - endSign * 0.004),
        new THREE.BoxGeometry(0.064, 0.14, 0.008).translate(latchX, floorY + 1.04, faceZ - endSign * 0.054),
    );
    parts.brushedStainless.push(
        new THREE.BoxGeometry(0.92, 2.22, 0.022).translate(dx, floorY + 1.11, faceZ - endSign * 0.03),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.055, 2.23, 0.068).translate(dx - 0.48, floorY + 1.115, faceZ - endSign * 0.024),
        new THREE.BoxGeometry(0.055, 2.23, 0.068).translate(dx + 0.48, floorY + 1.115, faceZ - endSign * 0.024),
        new THREE.BoxGeometry(1.02, 0.055, 0.068).translate(dx, floorY + 2.26, faceZ - endSign * 0.024),
        new THREE.BoxGeometry(0.076, 0.152, 0.008).translate(latchX, floorY + 1.04, faceZ - endSign * 0.046),
        new THREE.BoxGeometry(0.014, 0.095, 0.016).translate(latchX, floorY + 1.04, faceZ - endSign * 0.064),
    );
    parts.platformHdSigns.push(
        createRotatedCircleDecal(dx, floorY + 1.48, faceZ - endSign * 0.05, 0.135, inwardFacing, [0.28125, 0.5625, 0.34375, 0.625], 0),
    );
}

function addHeadwallSideFixtures(ctx, floorY, endSign, wallZ, faceZ, inwardFacing, doorRotY, isUpperL2) {
    const { group, parts, resources } = ctx;
    // Exact 1080p differentiation:
    // - North Headwall L2 (endSign < 0, isUpperL2, p_26): CLEAN warm-grey 22mm mosaic between red pillars + outer fire cabinets
    // - North Headwall L3 (endSign < 0, !isUpperL2, hd_15/hd_18): Wide paired alarm & break-glass boxes + low hazard riser box + outer fire cabinets
    // - South Headwall L2 & L3 (endSign > 0, p_41b/p_42): Paired alarm/break-glass + flush B.T.M. panels + SE white fire-alarm bell + outer fire cabinets
    for (const side of [-1, 1]) {
        if (endSign > 0 || !isUpperL2) {
            const boxX = side * (endSign > 0 ? 1.48 : 2.3);
            const bgX = side * (endSign > 0 ? 1.78 : 2.58);
            parts.steel.push(new THREE.BoxGeometry(0.26, 0.26, 0.045).translate(boxX, floorY + 1.56, faceZ - endSign * 0.015));
            parts.platformHdSigns.push(
                createVerticalQuad(boxX, floorY + 1.56, faceZ - endSign * 0.046, 0.22, 0.22, inwardFacing, [0.46875, 0.65625, 0.5, 0.6875]),
            );
            parts.concourseEnamel.push(
                new THREE.BoxGeometry(0.11, 0.11, 0.038).translate(bgX, floorY + 1.68, faceZ - endSign * 0.018),
            );
        }
        if (endSign > 0) {
            addHeadwallBtmSidePanel(parts, side, floorY, endSign, faceZ, inwardFacing);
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

    // White fire-alarm bell beside SE fire cabinet on South headwall (p_42)
    if (endSign > 0) {
        parts.plinth.push(
            new THREE.CylinderGeometry(0.055, 0.055, 0.016, 10).rotateX(Math.PI / 2).translate(4.25, floorY + 2.28, faceZ - 0.008),
        );
        parts.whiteEnamel.push(
            new THREE.CylinderGeometry(0.088, 0.095, 0.044, 14).rotateX(Math.PI / 2).translate(4.25, floorY + 2.28, faceZ - 0.03),
        );
        parts.steel.push(
            new THREE.CylinderGeometry(0.02, 0.02, 0.016, 8).rotateX(Math.PI / 2).translate(4.25, floorY + 2.28, faceZ - 0.054),
        );
    }

    // Low yellow/black hazard wall riser box on L3 North headwall East wing cleanly clear of headwall floor plinth (p_26)
    if (endSign < 0 && !isUpperL2) {
        const riserZ = wallZ + 0.148;
        parts.stairYellow.push(new THREE.BoxGeometry(0.36, 0.62, 0.22).translate(3.9, floorY + 0.31, riserZ));
        parts.steel.push(new THREE.BoxGeometry(0.38, 0.024, 0.24).translate(3.9, floorY + 0.624, riserZ));
        for (const sy of [0.14, 0.31, 0.48]) {
            parts.plinth.push(new THREE.BoxGeometry(0.376, 0.065, 0.236).translate(3.9, floorY + sy, riserZ));
        }
    }
}

function addHeadwallEndTunnels(parts, floorY, endSign, wallZ, inwardFacing, lit) {
    const trackW = TRACK_WALL_X - PLATFORM_HALF_WIDTH;
    const headerH = 0.65;
    const jambH = TRACK_CEILING_HEIGHT - headerH + 1.09;
    const jambY = floorY + (TRACK_CEILING_HEIGHT - headerH - 1.09) / 2;
    const portalY = floorY + (TRACK_CEILING_HEIGHT - 1.09) / 2;
    const portalH = TRACK_CEILING_HEIGHT + 1.09;
    for (const side of [-1, 1]) {
        const tx = side * ((PLATFORM_HALF_WIDTH + TRACK_WALL_X) / 2);
        parts.tunnelConcrete.push(
            new THREE.BoxGeometry(trackW - 0.024, headerH, 0.4).translate(tx, floorY + TRACK_CEILING_HEIGHT - headerH / 2 - 0.012, wallZ + endSign * 0.2),
            new THREE.BoxGeometry(0.34, jambH - 0.012, 0.4).translate(side * (PLATFORM_HALF_WIDTH + 0.44), jambY - 0.006, wallZ + endSign * 0.2),
            new THREE.BoxGeometry(0.3, jambH - 0.012, 0.4).translate(side * (TRACK_WALL_X - 0.3), jambY - 0.006, wallZ + endSign * 0.2),
        );
        parts.plenum.push(
            createVerticalQuad(tx, portalY - 0.2, wallZ + endSign * 0.42, trackW - 0.4, portalH - 0.4, inwardFacing),
        );
        if (lit) {
            parts.lightPanel.push(new THREE.BoxGeometry(0.18, 0.02, 0.48).translate(side * 3.1, floorY + SOFFIT_BOTTOM - 0.01, wallZ - endSign * 0.85));
        }
    }
}

export function addPlatformEndHeadwall(ctx, floorY, endSign, isUpperL2 = false) {
    const { group, parts, resources, lit } = ctx;
    const wallZ = endSign * END_WALL_Z;
    const inwardFacing = endSign < 0 ? '+z' : '-z';
    const faceZ = wallZ - endSign * 0.015;
    const doorRotY = endSign < 0 ? 0 : Math.PI;

    addHeadwallRecessedDoorAlcove(parts, floorY, endSign, wallZ, inwardFacing, lit);

    // Centered North Headwall directional sign pair neatly clear between the two red pillars + 3 ceiling dome CCTVs (p_26, hd_15)
    const signs = resources.models.hangingSigns || [];
    if (endSign < 0 && signs.length >= 4) {
        const westSign = isUpperL2 ? signs[2] : signs[0];
        const eastSign = isUpperL2 ? signs[3] : signs[1];
        addClonedModel(group, westSign, -0.88, floorY + 2.58, -END_WALL_Z + 1.65, 0);
        addClonedModel(group, eastSign, 0.88, floorY + 2.58, -END_WALL_Z + 1.65, 0);
        if (resources.models.cctv) {
            addClonedModel(group, resources.models.cctv, -2.55, floorY + SOFFIT_BOTTOM, -END_WALL_Z + 2.8, 0);
            addClonedModel(group, resources.models.cctv, -1.42, floorY + SOFFIT_BOTTOM, -END_WALL_Z + 2.2, 0);
            addClonedModel(group, resources.models.cctv, -1.12, floorY + SOFFIT_BOTTOM, -END_WALL_Z + 2.2, 0);
        }
    }

    addHeadwallSideFixtures(ctx, floorY, endSign, wallZ, faceZ, inwardFacing, doorRotY, isUpperL2);
    addHeadwallEndTunnels(parts, floorY, endSign, wallZ, inwardFacing, lit);
}
