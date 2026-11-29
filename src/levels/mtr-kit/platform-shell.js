import * as THREE from 'three';
import { CHUNK_SIZE } from '../../constants.js';
import {
    END_WALL_Z,
    FLOOR_PITCH,
    HALF_CHUNK,
    MOSAIC_TILE,
    PILLAR_X,
    PLATFORM_HALF_WIDTH,
    PSD_BAY_WIDTH,
    PSD_BAYS_PER_CHUNK,
    PSD_END_PIER_LEN,
    SOFFIT_BOTTOM,
    TRACK_CEILING_HEIGHT,
    TRACK_CENTER_OFFSET,
    TRACK_WALL_X,
    TRANSVERSE_BAR_Z,
} from './constants.js';
import {
    addClonedModel,
    addFloorAccessHatch,
    addTactileRunClipped,
    createFloorDecalQuad,
    createMosaicBox,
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

function addPlatformTactileNetwork(parts, cz, floorY, isUpperL2, archetype, blocked, station) {
    const { stationMinCz, stationMaxCz } = station;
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
    if (cz === stationMinCz || cz === stationMaxCz) {
        const endZ = (cz === stationMinCz ? -1 : 1) * (END_WALL_Z - 1.85);
        for (const side of [-1, 1]) {
            parts.tactileCharcoal.push(
                new THREE.BoxGeometry(0.32, 0.008, 0.32).translate(side * (PLATFORM_HALF_WIDTH - 1.44), floorY + 0.006, endZ),
            );
        }
    }
}

export function addPlatformFloorDetails(parts, cz, floorY, isUpperL2, zMin, zMax, floorOpenings, archetype, links, station) {
    addPlatformEdgeStrips(parts, cz, floorY, zMin, zMax);

    const blocked = [...floorOpenings, ...collectAscendingLinkRects(links, floorY)];
    if (archetype === 'station_core') {
        blocked.push({ xMin: -2.85, xMax: 2.85, zMin: -5.95, zMax: 5.95 });
    }
    addPlatformTactileNetwork(parts, cz, floorY, isUpperL2, archetype, blocked, station);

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
function addOpeningWellThroat(parts, openings, lowerCeilY, upperFloorY, hooks = {}) {
    const topY = upperFloorY - 0.014;
    const h = topY - lowerCeilY;
    if (h < 0.1 || !openings || openings.length === 0) return;
    const midY = lowerCeilY + h / 2;
    const thick = 0.14;
    for (const o of openings) {
        const w = o.xMax - o.xMin;
        const l = o.zMax - o.zMin;
        const mx = (o.xMin + o.xMax) / 2;
        const mz = (o.zMin + o.zMax) / 2;
        const hasWestMate = openings.some((other) => other !== o && Math.abs(other.xMax - o.xMin) < 0.25 && other.zMax > o.zMin && other.zMin < o.zMax);
        const hasEastMate = openings.some((other) => other !== o && Math.abs(other.xMin - o.xMax) < 0.25 && other.zMax > o.zMin && other.zMin < o.zMax);
        if (!hasWestMate) {
            parts.greyMosaic.push(createMosaicBox(o.xMin - thick / 2, midY, mz, thick, h, l, MOSAIC_TILE));
            parts.steel.push(new THREE.BoxGeometry(0.04, 0.04, l + 0.04).translate(o.xMin, lowerCeilY + 0.02, mz));
        }
        if (!hasEastMate) {
            parts.greyMosaic.push(createMosaicBox(o.xMax + thick / 2, midY, mz, thick, h, l, MOSAIC_TILE));
            parts.steel.push(new THREE.BoxGeometry(0.04, 0.04, l + 0.04).translate(o.xMax, lowerCeilY + 0.02, mz));
        }
        const isLikeWaterWell = hooks.omitSouthWellThroat ? hooks.omitSouthWellThroat(o) : false;
        parts.greyMosaic.push(createMosaicBox(mx, midY, o.zMin - thick / 2, w + thick * 2, h, thick, MOSAIC_TILE));
        parts.steel.push(new THREE.BoxGeometry(w + 0.04, 0.04, 0.04).translate(mx, lowerCeilY + 0.02, o.zMin));
        if (!isLikeWaterWell) {
            parts.greyMosaic.push(createMosaicBox(mx, midY, o.zMax + thick / 2, w + thick * 2, h, thick, MOSAIC_TILE));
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

export function addPlatformTransverseCeiling(ctx, floorY, zMin, zMax, ceilOpenings) {
    const { parts, cz, lit, transverseBarInstances } = ctx;
    const sideY = floorY + SOFFIT_BOTTOM + 0.02;
    const centerY = floorY + SOFFIT_BOTTOM + 0.02;
    const zLen = zMax - zMin;
    const zMid = (zMin + zMax) / 2;
    const extraCenter = ctx.station?.hooks?.getCenterCeilingExtraOpenings?.(cz, floorY) || [];
    const centerOpenings = extraCenter.length > 0 ? [...ceilOpenings, ...extraCenter] : ceilOpenings;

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

    addOpeningWellThroat(parts, ceilOpenings, floorY + SOFFIT_BOTTOM, floorY + FLOOR_PITCH, ctx.station?.hooks);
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

export function addPsdEndPiers(parts, cz, floorY, zMin, zMax, lit, station) {
    const { stationMinCz, stationMaxCz } = station;
    const pierZ = (PSD_BAY_WIDTH * PSD_BAYS_PER_CHUNK) / 2 + PSD_END_PIER_LEN / 2;
    let headwallEndSign = 0;
    if (cz === stationMinCz) headwallEndSign = -1;
    else if (cz === stationMaxCz) headwallEndSign = 1;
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

export function addTrackTunnels(parts, floorY, cx, cz, _lit, levelIdx) {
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

export function addPlatformEndHeadwall(ctx, floorY, endSign, isUpperL2 = false) {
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
