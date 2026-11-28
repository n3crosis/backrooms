import { CHUNK_SIZE } from '../../constants.js';

/**
 * Level 79 (Mong Kok Station / 旺角站) pure 3-level stacked station layout rules (no Three.js),
 * matching the official MTR Mong Kok Station layout map (`mok_layout_official.png`),
 * 1980 ICE Papers 8389/8390 (Argyle Station 22.0 m cut-and-cover box), HKRS 2026,
 * and HK BFA 2008 engineering dimensions.
 *
 * Stacked 3-level cut-and-cover box along Nathan Road (cx = 0, cz ∈ [-4..+4], 9 chunks = 216 m):
 * - L3 (Y_L3 = 0.0 m): Lower Cross-Platform Interchange — Platform 2 (TWL to Central) &
 *   Platform 4 (KTL to Whampoa), 13.50 m clear PSD-to-PSD island platform. Player spawn: (0, 0, 0).
 * - L2 (Y_L2 = 4.6 m): Upper Cross-Platform Interchange — Platform 1 (TWL to Tsuen Wan) &
 *   Platform 3 (KTL to Tiu Keng Leng), 13.50 m clear PSD-to-PSD island platform directly above L3.
 * - L1 (Y_L1 = 9.2 m): Full 21.60 m Concourse spanning North Unpaid (Exits A/B, Public Toilets),
 *   North Paid Concourse, Argyle Street Unpaid Ticket Hall (Exits C/D, Ticket Machines, CSC),
 *   South Paid Concourse, and Exit E Unpaid Concourse.
 * - L1 Street Exit Subways (cx = ±1 at y = Y_L1 = 9.2 m): Exits A, B, C, D, and E.
 */

export const HALF_CHUNK = CHUNK_SIZE / 2; // 12 m
export const FLOOR_PITCH = 4.6; // Exact 4.60 m floor-to-floor vertical pitch (ICE Paper 8390)
export const Y_L3 = 0; // Lower island platform deck (Platforms 2 & 4)
export const Y_L2 = 4.6; // Upper island platform deck (Platforms 1 & 3)
export const Y_L1 = 9.2; // Main concourse deck (Paid / Unpaid Ticket Halls & Street Exits)
export const PLATFORM_HALF_WIDTH = 6.75; // 13.50 m clear PSD-to-PSD island platform
export const TRACK_WALL_X = 11.0; // Exact 22.0 m structural cut-and-cover box inside walls
export const PILLAR_X = 3.3; // 6.60 m c/c platform column rows
export const PILLAR_SIZE_X = 0.95; // Transverse width: 800 mm steel box + crimson mosaic cladding
export const PILLAR_SIZE_Z = 1.15; // Longitudinal length: 1,000 mm steel box + crimson mosaic cladding
export const PILLAR_SIZE = PILLAR_SIZE_X;
export const PILLAR_Z_POSITIONS = [-8, 0, 8]; // 3 bays / 24 m = 8.0 m pitch
export const SOFFIT_BOTTOM = 3.0; // Exact 3.00 m FFL-to-louvre clear headroom (ICE Fig. 11)
export const CEILING_HEIGHT = 3.2; // 200 mm louvre ceiling depth (3.00 -> 3.20 m)
export const PLENUM_HEIGHT = 3.65; // Upper HVAC duct plenum above louvers
export const SLAB_THICKNESS = 1.4; // Structural slab + ceiling service plenum (4.6 - 3.2 = 1.4 m)
export const CONCOURSE_HALF_WIDTH = 10.8; // 21.60 m clear L1 Concourse width
export const STATION_MIN_CZ = -4;
export const STATION_MAX_CZ = 4;
export const STAIR_MAX_HEIGHT = FLOOR_PITCH; // 4.6 m full-floor climb L3 <-> L2
export const STAIRWELL_LOWER_RUN = 3.3; // Lower 12-step enclosed stairwell flight (s ∈ [0..3.3 m], rise 2.3 m)
export const STAIRWELL_LANDING_END = 4.7; // Flat bright-granite mid-landing end (s ∈ [3.3..4.7 m], 1.4 m deep)
export const TRANSFER_HALF_Z = 2.0; // Legacy export; L1 street exit subways are 4.4 m wide (half-width 2.2 m)
export const EXIT_HALF_Z = 2.2;

const HEADWALL_CENTER_Z = 10.75; // Inner face at ±10.55 m (5 cm safety margin behind visual ±10.5 m wall)
const HEADWALL_THICKNESS = 0.4;
const EXIT_SHUTTER_OUTWARD_X = 10.75;
const EXIT_RAMP_START_X = 4.0;
const EXIT_RAMP_RUN = 6.0;
const EXIT_RAMP_RISE = 2.0;

const SPINE_ARCHETYPES = new Map([
    [-4, 'station_north_end'],
    [-3, 'station_north_gates'],
    [-2, 'station_north_mid'],
    [-1, 'station_core'],
    [0, 'station_hero'],
    [1, 'station_south_gates'],
    [2, 'station_argyle_hall'],
    [3, 'station_south_mid'],
    [4, 'station_south_end'],
]);

const EXIT_ARCHETYPES = new Map([
    ['-1,-4', 'exit_a'],
    ['1,-4', 'exit_b'],
    ['-1,2', 'exit_c'],
    ['1,2', 'exit_d'],
    ['1,4', 'exit_e'],
]);

const EXIT_OPENINGS_BY_CZ = new Map([
    [
        -4,
        [
            { side: -1, zMin: -EXIT_HALF_Z, zMax: EXIT_HALF_Z, id: 'A', label: 'Exit A1 / A2 — Fife St / Nathan Rd' },
            { side: 1, zMin: -EXIT_HALF_Z, zMax: EXIT_HALF_Z, id: 'B', label: 'Exit B1–B4 — Mong Kok East / Sai Yeung Choi St S' },
        ],
    ],
    [
        2,
        [
            { side: -1, zMin: -EXIT_HALF_Z, zMax: EXIT_HALF_Z, id: 'C', label: 'Exit C1–C4 — Langham Place / Argyle St' },
            { side: 1, zMin: -EXIT_HALF_Z, zMax: EXIT_HALF_Z, id: 'D', label: 'Exit D1–D3 — Argyle St / Sincere House' },
        ],
    ],
    [
        4,
        [
            { side: 1, zMin: -EXIT_HALF_Z, zMax: EXIT_HALF_Z, id: 'E', label: 'Exit E1–E2 — Bank Centre / Nelson St' },
        ],
    ],
]);

// All walkable inter-level escalators, open granite staircase & enclosed stairwells across the 216 m station spine,
// mapped 1:1 to the official MTR Mong Kok Station 3-level blueprint (mok_layout_official.png) and HK Rail Wiki:
// - Paid-area 3-level Passenger Lift: 1 (station_core cz = -1, Car 3-4 boundary, South-facing lobby)
// - Paid-area Staircases: 3 (Car 1 North stacked L3->L2 & L2->L1 enclosed stairwells + Car 5-6 paired open granite stair)
// - Paid-area Escalator lanes: 11 across 9 escalator banks (Car 2 2016 single L3->L2, Car 2-3 North-Mid inverted-V 1+2 lanes,
//   Car 5 Central twin L2->L1 + paired single L3->L2, Car 6-7 South-Mid stacked inverted-V 1+1 L2->L1 & 1+1 L3->L2)
// - Wide-open Hero Cross-Platform Interchange Hall at cz = 0 (Car 4-5) & open Car 8 South platform at cz = +4.
// Every link has an exact 8.0 m horizontal run for a 4.60 m rise (atan(4.6 / 8.0) = 29.9° HKRS slope)
// and zero vertical overlap on any chunk.
export const VERTICAL_LINKS = [
    // Car 1 North End (cz = -4): Stacked enclosed 26-step mid-landing staircases (Stairs #1 & #2 of 3)
    { id: 'stair_north_l3_l2', cz: -4, fromY: Y_L3, toY: Y_L2, xMin: -1.24, xMax: 1.24, zStart: -8.5, zEnd: -0.5, kind: 'stairwell' },
    { id: 'stair_north_l2_l1', cz: -4, fromY: Y_L2, toY: Y_L1, xMin: -1.24, xMax: 1.24, zStart: 1.5, zEnd: 9.5, kind: 'stairwell' },
    // Car 2 North (cz = -3): 2016 single-lane North L3 -> L2 escalator (Esc lane #1 of 11)
    { id: 'esc_north_2016_l3_l2', cz: -3, fromY: Y_L3, toY: Y_L2, xMin: -0.95, xMax: 0.95, zStart: -4, zEnd: 4, kind: 'escalator' },
    // Car 2-3 North-Mid (cz = -2): Iconic Inverted-V (∧) L2 -> L1 escalator bank (Esc lanes #2 + #3-4 of 11)
    { id: 'esc_nmid_north_l2_l1', cz: -2, fromY: Y_L2, toY: Y_L1, xMin: -0.95, xMax: 0.95, zStart: -9.5, zEnd: -1.5, kind: 'escalator' },
    { id: 'esc_nmid_south_l2_l1', cz: -2, fromY: Y_L2, toY: Y_L1, xMin: -1.55, xMax: 1.55, zStart: 9.5, zEnd: 1.5, kind: 'escalator' },
    // Car 5-6 Central-South (cz = +1): Central twin L2 -> L1 bank (Esc lanes #5-6) + paired Open Stair (#3) & single Escalator (#7) L3 -> L2
    { id: 'esc_central_l2_l1', cz: 1, fromY: Y_L2, toY: Y_L1, xMin: -1.55, xMax: 1.55, zStart: -1.5, zEnd: -9.5, kind: 'escalator' },
    { id: 'stair_central_l3_l2', cz: 1, fromY: Y_L3, toY: Y_L2, xMin: -1.95, xMax: -0.15, zStart: 9.5, zEnd: 1.5, kind: 'open_stair', pairedSide: 'west' },
    { id: 'esc_central_l3_l2', cz: 1, fromY: Y_L3, toY: Y_L2, xMin: 0.15, xMax: 1.95, zStart: 9.5, zEnd: 1.5, kind: 'escalator', pairedSide: 'east' },
    // Car 6-7 South-Mid Upper (cz = +2): South Inverted-V (∧) L2 -> L1 bank under Exit C (Esc lanes #8 & #9 of 11)
    { id: 'esc_south_n_l2_l1', cz: 2, fromY: Y_L2, toY: Y_L1, xMin: -0.95, xMax: 0.95, zStart: -9.5, zEnd: -1.5, kind: 'escalator' },
    { id: 'esc_south_s_l2_l1', cz: 2, fromY: Y_L2, toY: Y_L1, xMin: -0.95, xMax: 0.95, zStart: 9.5, zEnd: 1.5, kind: 'escalator' },
    // Car 7 South-Mid Lower (cz = +3): South Inverted-V (∧) L3 -> L2 bank (Esc lanes #10 & #11 of 11)
    { id: 'esc_south_n_l3_l2', cz: 3, fromY: Y_L3, toY: Y_L2, xMin: -0.95, xMax: 0.95, zStart: -10.5, zEnd: -2.5, kind: 'escalator' },
    { id: 'esc_south_s_l3_l2', cz: 3, fromY: Y_L3, toY: Y_L2, xMin: -0.95, xMax: 0.95, zStart: 7.5, zEnd: -0.5, kind: 'escalator' },
];

// Pure integer hash: identical across JS engines (passes sonarjs/pseudo-random).
export function mongKokNoise(x, z, salt = 0) {
    let hash = Math.imul(x, 0x27d4eb2d) ^ Math.imul(z, 0x165667b1) ^ Math.imul(salt, 0x9e3779b1);
    hash = Math.imul(hash ^ (hash >>> 15), 0x85ebca6b);
    hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
    return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

export function isPlatformColumn(cx) {
    return cx === 0;
}

export function hasEastWestTransfer(cz) {
    return EXIT_OPENINGS_BY_CZ.has(cz);
}

export function getChunkArchetype(cx, cz) {
    if (cx === 0) {
        return SPINE_ARCHETYPES.get(cz) ?? 'outside';
    }
    return EXIT_ARCHETYPES.get(`${cx},${cz}`) ?? 'outside';
}

export function getChunkVerticalLinks(cx, cz) {
    if (cx !== 0) return [];
    return VERTICAL_LINKS.filter((link) => link.cz === cz);
}

export function getFloorOpenings(cx, cz, floorY) {
    if (cx !== 0) return [];
    const openings = [];
    for (const link of VERTICAL_LINKS) {
        if (link.cz !== cz || Math.abs(link.toY - floorY) > 0.01) continue;
        openings.push({
            id: link.id,
            kind: link.kind,
            pairedSide: link.pairedSide ?? null,
            xMin: link.pairedSide === 'east' ? 0 : link.xMin - 0.12,
            xMax: link.pairedSide === 'west' ? 0 : link.xMax + 0.12,
            zMin: Math.min(link.zStart, link.zEnd) - 0.15,
            zMax: Math.max(link.zStart, link.zEnd) + 0.15,
        });
    }
    return openings;
}

export function getExitOpenings(cx, cz) {
    if (cx !== 0) return [];
    const openings = EXIT_OPENINGS_BY_CZ.get(cz);
    return openings ? openings.map((entry) => ({ ...entry })) : [];
}

function isStationSpine(cx, cz) {
    return cx === 0 && cz >= STATION_MIN_CZ && cz <= STATION_MAX_CZ;
}

function isExitArchetype(archetype) {
    return archetype.startsWith('exit_');
}

function floorLabelForY(floorY) {
    if (floorY >= Y_L1 - 0.5) return 'L1';
    if (floorY >= Y_L2 - 0.5) return 'L2';
    return 'L3';
}

// Keep the entire 3-level Mong Kok station and street exit subways lit for authentic MTR legibility.
export function isChunkLit(cx, cz) {
    const archetype = getChunkArchetype(cx, cz);
    if (archetype !== 'outside') return true;
    return mongKokNoise(cx, cz, 313) > 0.22;
}

export function isFixturePowered(cx, cz, fixtureIndex) {
    const archetype = getChunkArchetype(cx, cz);
    if (archetype === 'outside') {
        return mongKokNoise(cx * 31 + fixtureIndex, cz * 17, 901) > 0.88;
    }
    if (isExitArchetype(archetype) || Math.abs(cz) <= 2) return true;
    return mongKokNoise(cx * 19 + fixtureIndex, cz * 23, 507) > 0.06;
}

function makeBlock(x, floorY, z, sx, sy, sz, kind, floor = floorLabelForY(floorY)) {
    return { x, y: floorY + sy / 2, z, sx, sy, sz, kind, floor };
}

function addPlatformColumnBlocks(blocks, cz, floorY, floor, h) {
    // Twin rows of rectangular crimson mosaic structural columns at 8.0 m pitch
    // (Skip West column at (-3.3, +8) on L3 cz = +1 where the widened 0.78 m open-stair grey pier fronts Platform 2, matching u_098)
    for (const pz of PILLAR_Z_POSITIONS) {
        if (!(cz === 1 && floorY === Y_L3 && pz === 8)) {
            blocks.push(makeBlock(-PILLAR_X, floorY, pz, PILLAR_SIZE_X, h, PILLAR_SIZE_Z, 'pillar', floor));
        }
        blocks.push(makeBlock(PILLAR_X, floorY, pz, PILLAR_SIZE_X, h, PILLAR_SIZE_Z, 'pillar', floor));
    }
}

function addPlatformDeckBlocks(blocks, cz, floorY, links) {
    const floor = floorLabelForY(floorY);
    const h = CEILING_HEIGHT;
    const psdThickness = 0.28;
    const psdX = PLATFORM_HALF_WIDTH + 0.14;

    // Continuous full-length Platform Screen Door walls on West & East sides
    blocks.push(
        makeBlock(-psdX, floorY, 0, psdThickness, h, CHUNK_SIZE, 'psd', floor),
        makeBlock(psdX, floorY, 0, psdThickness, h, CHUNK_SIZE, 'psd', floor),
    );

    // North & South structural station headwalls
    if (cz === STATION_MIN_CZ) {
        blocks.push(makeBlock(0, floorY, -HEADWALL_CENTER_Z, PLATFORM_HALF_WIDTH * 2 + 0.6, h, HEADWALL_THICKNESS, 'headwall', floor));
    } else if (cz === STATION_MAX_CZ) {
        blocks.push(makeBlock(0, floorY, HEADWALL_CENTER_Z, PLATFORM_HALF_WIDTH * 2 + 0.6, h, HEADWALL_THICKNESS, 'headwall', floor));
    }

    // Central 5.4 x 11.6 m grey-mosaic 3-level lift & utility core at cz = -1 (South-facing lift door at z = +5.8, North kiosk at z = -6.3)
    if (cz === -1) {
        const benchX = PILLAR_X - PILLAR_SIZE_X / 2 - 0.22;
        const kioskX = floorY === Y_L2 ? 0 : -2.05;
        const kioskZ = floorY === Y_L2 ? -6.28 : -6.55;
        blocks.push(
            makeBlock(0, floorY, 0, 5.4, h, 11.6, 'grey_core', floor),
            makeBlock(kioskX, floorY, kioskZ, 0.76, 1.88, 0.32, 'station_kiosk', floor),
        );
        for (const pz of [-8, 8]) {
            blocks.push(
                makeBlock(-PILLAR_X, floorY, pz, PILLAR_SIZE_X, h, PILLAR_SIZE_Z, 'pillar', floor),
                makeBlock(PILLAR_X, floorY, pz, PILLAR_SIZE_X, h, PILLAR_SIZE_Z, 'pillar', floor),
                makeBlock(-benchX, floorY, pz, 0.44, 0.45, 1, 'bench', floor),
                makeBlock(benchX, floorY, pz, 0.44, 0.45, 1, 'bench', floor),
            );
        }
        return;
    }

    addPlatformColumnBlocks(blocks, cz, floorY, floor, h);

    // Hero L3 platform furniture (inward column faces, keeping spawn (0, 0, 0) & x = ±5 aisles clear)
    if (cz === 0 && floorY === Y_L3) {
        const benchX = PILLAR_X - PILLAR_SIZE_X / 2 - 0.22;
        for (const bz of [-8, 0]) {
            blocks.push(
                makeBlock(-benchX, floorY, bz, 0.44, 0.45, 1, 'bench', floor),
                makeBlock(benchX, floorY, bz, 0.44, 0.45, 1, 'bench', floor),
            );
        }
        blocks.push(
            makeBlock(-2.65, floorY, -1.25, 0.84, 1.12, 0.52, 'air_cooler', floor),
            makeBlock(PILLAR_X - PILLAR_SIZE_X / 2 - 0.14, floorY, 1.5, 0.14, 1, 1.85, 'railing', floor),
        );
        return;
    }

    // L2 station_hero West bullnose column chrome crowd-control railing (u_068 @ 05:35)
    if (cz === 0 && floorY === Y_L2) {
        blocks.push(
            makeBlock(-PILLAR_X - PILLAR_SIZE_X / 2 + 0.14, floorY, 1.5, 0.14, 1, 1.85, 'railing', floor),
        );
    }

    // Standard platform benches on inward column faces clear of any vertical link Z span
    const benchX = PILLAR_X - PILLAR_SIZE_X / 2 - 0.22;
    for (const bz of [-8, 0, 8]) {
        const nearLink = links.some((link) => {
            const zMin = Math.min(link.zStart, link.zEnd) - 1.5;
            const zMax = Math.max(link.zStart, link.zEnd) + 1.5;
            return bz >= zMin && bz <= zMax && (Math.abs(link.fromY - floorY) < 0.1 || Math.abs(link.toY - floorY) < 0.1);
        });
        if (!nearLink && (bz === 0 || Math.abs(cz) <= 2)) {
            blocks.push(
                makeBlock(-benchX, floorY, bz, 0.44, 0.45, 1, 'bench', floor),
                makeBlock(benchX, floorY, bz, 0.44, 0.45, 1, 'bench', floor),
            );
        }
    }
}

function addVerticalLinkSideBlocks(blocks, links) {
    const sideThick = 0.24;
    for (const link of links) {
        const zMid = (link.zStart + link.zEnd) / 2;
        const zLen = Math.abs(link.zEnd - link.zStart);
        const leftX = link.xMin - 0.16;
        const rightX = link.xMax + 0.16;
        const isEnclosedStair = link.kind === 'stairwell';
        const isStair = isEnclosedStair || link.kind === 'open_stair';
        const lowerHeight = isEnclosedStair ? CEILING_HEIGHT : 1.85;
        const upperHeight = isEnclosedStair ? CEILING_HEIGHT : 1.25;
        const lowerKind = isStair ? 'stair_wall' : 'escalator_balustrade';
        const upperKind = isStair ? 'stair_parapet' : 'escalator_parapet';
        const fromFloor = floorLabelForY(link.fromY);
        const toFloor = floorLabelForY(link.toY);

        if (link.pairedSide !== 'east') {
            blocks.push(
                makeBlock(leftX, link.fromY, zMid, sideThick, lowerHeight, zLen, lowerKind, fromFloor),
                makeBlock(leftX, link.toY, zMid, sideThick, upperHeight, zLen, upperKind, toFloor),
            );
        }
        if (link.pairedSide !== 'west') {
            blocks.push(
                makeBlock(rightX, link.fromY, zMid, sideThick, lowerHeight, zLen, lowerKind, fromFloor),
                makeBlock(rightX, link.toY, zMid, sideThick, upperHeight, zLen, upperKind, toFloor),
            );
        }
        if (isEnclosedStair) {
            const dir = Math.sign(link.zEnd - link.zStart) || 1;
            const midX = (link.xMin + link.xMax) / 2;
            const width = link.xMax - link.xMin;
            blocks.push(
                makeBlock(midX, link.toY, link.zStart - dir * 0.16, width + 0.56, CEILING_HEIGHT, 0.24, 'stair_wall', toFloor),
            );
        }
        if (link.pairedSide === 'west') {
            // Single shared brushed-stainless & grey-mosaic center divider between open staircase and adjacent escalator
            blocks.push(
                makeBlock(0, link.fromY, zMid, sideThick, 1.85, zLen, 'stair_parapet', fromFloor),
                makeBlock(0, link.toY, zMid, sideThick, 1.15, zLen, 'stair_parapet', toFloor),
            );
        }
        if (link.kind === 'open_stair') {
            // Widened 0.78 m iconic grey-mosaic entrance pier (u_098); stays east of x = -2.8 so West aisle stays clear
            const dir = Math.sign(link.zEnd - link.zStart) || 1;
            const pierZ = link.zStart - dir * 0.15;
            blocks.push(
                makeBlock(link.xMin - 0.45, link.fromY, pierZ, 0.78, SOFFIT_BOTTOM, 0.62, 'stair_pier', fromFloor),
            );
        }
    }
}

// Continuous Octopus fare gate line across the 21.60 m L1 Concourse with three 1.25 m clear
// wide accessible passages centered at x = -3.8, x = +0.4, and x = +4.6 (smooth for PLAYER_RADIUS = 0.5).
function addFareGateBankBlocks(blocks, gateZ, { westCsc = false } = {}) {
    const gateDepth = 1.6;
    const gateHeight = 1.05;
    if (westCsc) {
        // West glass divider [-10.8, -9.6], CSC occupies [-9.6, -6.0], fare gates span [-6.0, +10.8]
        blocks.push(
            makeBlock(-10.2, Y_L1, gateZ, 1.2, gateHeight, gateDepth, 'fare_gates', 'L1'),
            makeBlock(-5.2125, Y_L1, gateZ, 1.575, gateHeight, gateDepth, 'fare_gates', 'L1'),
        );
    } else {
        blocks.push(
            makeBlock(-7.6125, Y_L1, gateZ, 6.375, gateHeight, gateDepth, 'fare_gates', 'L1'),
        );
    }
    blocks.push(
        makeBlock(-1.7, Y_L1, gateZ, 2.95, gateHeight, gateDepth, 'fare_gates', 'L1'),
        makeBlock(2.5, Y_L1, gateZ, 2.95, gateHeight, gateDepth, 'fare_gates', 'L1'),
        makeBlock(8.0125, Y_L1, gateZ, 5.575, gateHeight, gateDepth, 'fare_gates', 'L1'),
    );
}

function addConcoursePerimeterWalls(blocks, cz) {
    const h = CEILING_HEIGHT;
    const wallThick = 0.4;
    const wallX = CONCOURSE_HALF_WIDTH + 0.2;
    const openings = getExitOpenings(0, cz);

    for (const side of [-1, 1]) {
        const opening = openings.find((entry) => entry.side === side);
        if (!opening) {
            blocks.push(makeBlock(side * wallX, Y_L1, 0, wallThick, h, CHUNK_SIZE, 'concourse_wall', 'L1'));
            continue;
        }
        const northLen = opening.zMin + HALF_CHUNK;
        const northCenter = -HALF_CHUNK + northLen / 2;
        const southLen = HALF_CHUNK - opening.zMax;
        const southCenter = opening.zMax + southLen / 2;
        const portalLen = HALF_CHUNK - CONCOURSE_HALF_WIDTH;
        const portalX = side * (CONCOURSE_HALF_WIDTH + portalLen / 2);

        blocks.push(
            makeBlock(side * wallX, Y_L1, northCenter, wallThick, h, northLen, 'concourse_wall', 'L1'),
            makeBlock(side * wallX, Y_L1, southCenter, wallThick, h, southLen, 'concourse_wall', 'L1'),
            makeBlock(portalX, Y_L1, opening.zMin - 0.16, portalLen, h, 0.32, 'exit_wall', 'L1'),
            makeBlock(portalX, Y_L1, opening.zMax + 0.16, portalLen, h, 0.32, 'exit_wall', 'L1'),
        );
    }

    if (cz === STATION_MIN_CZ) {
        blocks.push(makeBlock(0, Y_L1, -HEADWALL_CENTER_Z, CONCOURSE_HALF_WIDTH * 2 + 0.8, h, HEADWALL_THICKNESS, 'headwall', 'L1'));
    } else if (cz === STATION_MAX_CZ) {
        blocks.push(makeBlock(0, Y_L1, HEADWALL_CENTER_Z, CONCOURSE_HALF_WIDTH * 2 + 0.8, h, HEADWALL_THICKNESS, 'headwall', 'L1'));
    }
}

function addConcourseZoneDetails(blocks, archetype) {
    const shopX = CONCOURSE_HALF_WIDTH - 0.35;
    const ticketX = CONCOURSE_HALF_WIDTH - 0.3;

    if (archetype === 'station_north_end') {
        blocks.push(
            makeBlock(-9.6, Y_L1, -6.6, 2.4, 3.0, 4.6, 'public_toilets', 'L1'),
            makeBlock(-shopX, Y_L1, 6.8, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
            makeBlock(shopX, Y_L1, 6.8, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
        );
        return;
    }

    if (archetype === 'station_north_gates') {
        addFareGateBankBlocks(blocks, -6.0);
        blocks.push(
            makeBlock(ticketX, Y_L1, -9.2, 0.6, 1.85, 3.8, 'ticket_bank', 'L1'),
            makeBlock(-shopX, Y_L1, 4.5, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
            makeBlock(shopX, Y_L1, 4.5, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
        );
        return;
    }

    if (archetype === 'station_core') {
        blocks.push(makeBlock(0, Y_L1, 0, 3.2, CEILING_HEIGHT, 3.6, 'lift_shaft', 'L1'));
    }

    if (archetype === 'station_north_mid' || archetype === 'station_core' || archetype === 'station_hero') {
        for (const sz of [-6.0, 6.0]) {
            blocks.push(
                makeBlock(-shopX, Y_L1, sz, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
                makeBlock(shopX, Y_L1, sz, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
            );
        }
        return;
    }

    if (archetype === 'station_south_gates') {
        addFareGateBankBlocks(blocks, 2.0, { westCsc: true });
        blocks.push(
            makeBlock(-7.8, Y_L1, 2.0, 3.6, 2.65, 2.1, 'customer_service', 'L1'),
            makeBlock(7.6, Y_L1, 6.2, 0.76, 1.88, 0.4, 'station_kiosk', 'L1'),
            makeBlock(-shopX, Y_L1, -6.0, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
            makeBlock(shopX, Y_L1, -6.0, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
            makeBlock(shopX, Y_L1, 7.2, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
        );
        return;
    }

    if (archetype === 'station_argyle_hall') {
        blocks.push(
            makeBlock(ticketX, Y_L1, 6.4, 0.6, 1.85, 4.4, 'ticket_bank', 'L1'),
            makeBlock(4.4, Y_L1, 7.6, 0.76, 1.88, 0.4, 'station_kiosk', 'L1'),
            makeBlock(-shopX, Y_L1, -6.4, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
            makeBlock(-shopX, Y_L1, 6.4, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
            makeBlock(shopX, Y_L1, -6.4, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
        );
        return;
    }

    if (archetype === 'station_south_mid') {
        addFareGateBankBlocks(blocks, -6.5);
        addFareGateBankBlocks(blocks, 6.5);
        blocks.push(
            makeBlock(ticketX, Y_L1, -9.8, 0.6, 1.85, 3.2, 'ticket_bank', 'L1'),
            makeBlock(-shopX, Y_L1, 0, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
            makeBlock(shopX, Y_L1, 0, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
        );
        return;
    }

    if (archetype === 'station_south_end') {
        blocks.push(
            makeBlock(-shopX, Y_L1, -5.5, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
            makeBlock(-shopX, Y_L1, 4.5, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
            makeBlock(shopX, Y_L1, -6.5, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
        );
    }
}

function addConcourseDeckBlocks(blocks, cz, archetype) {
    addConcoursePerimeterWalls(blocks, cz);

    // Concourse structural crimson column grid at x = ±5.4, z = ±8
    for (const px of [-5.4, 5.4]) {
        for (const pz of [-8, 8]) {
            blocks.push(makeBlock(px, Y_L1, pz, PILLAR_SIZE_X, CEILING_HEIGHT, PILLAR_SIZE_Z, 'pillar', 'L1'));
        }
    }

    addConcourseZoneDetails(blocks, archetype);
}

function addExitSubwayBlocks(blocks, cx) {
    const dir = cx; // -1 for West exits (A, C); +1 for East exits (B, D, E)
    const wallHeight = CEILING_HEIGHT + EXIT_RAMP_RISE + 0.2; // Contains player up the +2.0 m street stairs
    const corridorLen = HALF_CHUNK + EXIT_SHUTTER_OUTWARD_X - 0.2; // From station boundary (-dir * 12) to shutter
    const corridorCenterX = -dir * (HALF_CHUNK - corridorLen / 2);

    blocks.push(
        makeBlock(corridorCenterX, Y_L1, -EXIT_HALF_Z - 0.16, corridorLen, wallHeight, 0.32, 'exit_wall', 'L1'),
        makeBlock(corridorCenterX, Y_L1, EXIT_HALF_Z + 0.16, corridorLen, wallHeight, 0.32, 'exit_wall', 'L1'),
        makeBlock(dir * EXIT_SHUTTER_OUTWARD_X, Y_L1, 0, HEADWALL_THICKNESS, wallHeight, EXIT_HALF_Z * 2 + 0.64, 'exit_shutter', 'L1'),
    );
}

export function getCollisionBlocks(cx, cz) {
    const archetype = getChunkArchetype(cx, cz);
    if (archetype === 'outside') return [];

    const blocks = [];
    if (isExitArchetype(archetype)) {
        addExitSubwayBlocks(blocks, cx);
        return blocks;
    }

    const links = getChunkVerticalLinks(cx, cz);
    addPlatformDeckBlocks(blocks, cz, Y_L3, links);
    addPlatformDeckBlocks(blocks, cz, Y_L2, links);
    addConcourseDeckBlocks(blocks, cz, archetype);
    addVerticalLinkSideBlocks(blocks, links);
    return blocks;
}

function addPlatformFloorFixtures(fixtures, cz, floorY, links) {
    const ceilingOpenings = getFloorOpenings(0, cz, floorY + FLOOR_PITCH);
    for (const fz of PILLAR_Z_POSITIONS) {
        const insideOpening = ceilingOpenings.some((opening) => fz >= opening.zMin && fz <= opening.zMax);
        if (!insideOpening) {
            fixtures.push({ x: 0, y: floorY + 3.02, z: fz, intensity: 0.86, kind: 'spine' });
        }
    }
    for (const fz of [-9, -4.5, 0, 4.5, 9]) {
        fixtures.push(
            { x: -5.95, y: floorY + 2.94, z: fz, intensity: 0.9, kind: 'cove' },
            { x: 5.95, y: floorY + 2.94, z: fz, intensity: 0.9, kind: 'cove' },
        );
    }
    if (cz === -1) {
        fixtures.push(
            { x: -3.2, y: floorY + 2.92, z: -3.4, intensity: 0.5, kind: 'core_wash' },
            { x: 3.2, y: floorY + 2.92, z: 3.4, intensity: 0.64, kind: 'core_wash' },
            { x: 0.4, y: floorY + 2.92, z: 6.6, intensity: 0.92, kind: 'core_wash' },
            { x: 2.1, y: floorY + 2.92, z: 6.3, intensity: 0.78, kind: 'core_wash' },
            { x: 0, y: floorY + 2.92, z: -6.8, intensity: 0.64, kind: 'core_wash' },
        );
    }
    for (const link of links) {
        if (Math.abs(link.fromY - floorY) > 0.01) continue;
        const isEnclosedStair = link.kind === 'stairwell';
        const isStair = isEnclosedStair || link.kind === 'open_stair';
        const linkMidX = (link.xMin + link.xMax) / 2;
        let fracs = [0.22, 0.52, 0.82];
        let intensity = 1.08;
        if (isEnclosedStair) {
            fracs = [0.1, 0.3, 0.5, 0.7, 0.9];
            intensity = 0.46;
        } else if (isStair) {
            fracs = [0.15, 0.4, 0.65, 0.88];
            intensity = 0.86;
        }
        for (const frac of fracs) {
            let y = link.fromY + frac * (link.toY - link.fromY) + 2.65;
            if (isEnclosedStair) {
                y = link.fromY + 2.84 + frac * (link.toY - link.fromY - 0.04);
            } else if (isStair) {
                y = link.fromY + 2.75 + frac * (link.toY - link.fromY - 0.6);
            }
            fixtures.push({
                x: linkMidX,
                y,
                z: link.zStart + frac * (link.zEnd - link.zStart),
                intensity,
                kind: link.kind,
            });
        }
    }
}

function addConcourseFixtures(fixtures, cz) {
    for (const fz of [-8, 0, 8]) {
        for (const fx of [-8.4, -2.8, 2.8, 8.4]) {
            fixtures.push({ x: fx, y: Y_L1 + 2.94, z: fz, intensity: 0.84, kind: 'concourse' });
        }
    }
    for (const opening of getExitOpenings(0, cz)) {
        fixtures.push({ x: opening.side * 11.2, y: Y_L1 + 2.94, z: 0, intensity: 0.76, kind: 'exit_portal' });
    }
}

function addExitSubwayFixtures(fixtures, cx) {
    const dir = cx;
    for (const outwardX of [-9.5, -5.0, -0.5, 4.0, 7.5]) {
        const rampRise = outwardX > EXIT_RAMP_START_X
            ? Math.min(1, (outwardX - EXIT_RAMP_START_X) / EXIT_RAMP_RUN) * EXIT_RAMP_RISE
            : 0;
        fixtures.push({
            x: dir * outwardX,
            y: Y_L1 + rampRise + 2.85,
            z: 0,
            intensity: 0.82,
            kind: 'exit_subway',
        });
    }
}

// Ceiling & cove fixture positions across all 3 stacked levels (matches visible luminaires).
export function getChunkFixtures(cx, cz) {
    const archetype = getChunkArchetype(cx, cz);
    if (archetype === 'outside') return [];

    const fixtures = [];
    if (isExitArchetype(archetype)) {
        addExitSubwayFixtures(fixtures, cx);
    } else {
        const links = getChunkVerticalLinks(cx, cz);
        addPlatformFloorFixtures(fixtures, cz, Y_L3, links);
        addPlatformFloorFixtures(fixtures, cz, Y_L2, links);
        addConcourseFixtures(fixtures, cz);
    }

    return fixtures.map((fixture, index) => ({
        ...fixture,
        powered: isFixturePowered(cx, cz, index),
    }));
}

// Guaranteed walkable, unobstructed wall-mounted MTR Emergency Help Point spot per station chunk.
export function getPhoneSpot(cx, cz) {
    const archetype = getChunkArchetype(cx, cz);
    if (isExitArchetype(archetype)) {
        return { x: 0, y: Y_L1 + 1.48, z: -EXIT_HALF_Z + 0.02, nx: 0, nz: 1 };
    }
    if (archetype === 'station_core') {
        return { x: 2.72, y: Y_L3 + 1.48, z: 4.6, nx: 1, nz: 0 };
    }
    if (archetype === 'outside') {
        return { x: 0, y: 1.48, z: 0, nx: 0, nz: 1 };
    }
    // Mount on outward face of West platform column (-3.3, 0) facing into the unobstructed x = -5.0 aisle
    const floorY = (cz === -3 || cz === 2 || cz === 3) ? Y_L2 : Y_L3;
    return { x: -PILLAR_X - PILLAR_SIZE_X / 2 - 0.02, y: floorY + 1.48, z: 0, nx: -1, nz: 0 };
}

function snapToNearestFloor(currentY) {
    if (currentY >= (Y_L1 + Y_L2) / 2) return Y_L1;
    if (currentY >= (Y_L2 + Y_L3) / 2) return Y_L2;
    return Y_L3;
}

function sampleStairwellHeight(link, localZ) {
    const span = link.zEnd - link.zStart;
    const dir = Math.sign(span) || 1;
    const run = Math.abs(span);
    const s = Math.max(0, Math.min(run, (localZ - link.zStart) * dir));
    const rise = link.toY - link.fromY;
    const midRise = rise / 2;
    if (s <= STAIRWELL_LOWER_RUN) {
        return link.fromY + (s / STAIRWELL_LOWER_RUN) * midRise;
    }
    if (s < STAIRWELL_LANDING_END) {
        return link.fromY + midRise;
    }
    const upperRun = Math.max(0.01, run - STAIRWELL_LANDING_END);
    return link.fromY + midRise + ((s - STAIRWELL_LANDING_END) / upperRun) * (rise - midRise);
}

function sampleVerticalLinkHeight(links, localX, localZ, currentY) {
    for (const link of links) {
        const zMin = Math.min(link.zStart, link.zEnd);
        const zMax = Math.max(link.zStart, link.zEnd);
        const inFootprint = localX >= link.xMin - 0.15 && localX <= link.xMax + 0.15 && localZ >= zMin && localZ <= zMax;
        if (!inFootprint) continue;
        if (currentY < link.fromY - 1.1 || currentY > link.toY + 1.1) continue;

        if (link.kind === 'stairwell') {
            return sampleStairwellHeight(link, localZ);
        }
        const span = link.zEnd - link.zStart;
        const t = Math.max(0, Math.min(1, (localZ - link.zStart) / span));
        return link.fromY + t * (link.toY - link.fromY);
    }
    return null;
}

// Multi-floor ground height sampler across L3 (0.0 m), L2 (4.6 m), L1 (9.2 m),
// all 9 walkable escalators/stairwells (30° slope), and L1 street exit subway stairs.
export function groundHeightAt(worldX, worldZ, currentY = 0) {
    if (!Number.isFinite(worldX) || !Number.isFinite(worldZ)) return 0;
    const safeY = Number.isFinite(currentY) ? currentY : 0;
    const cx = Math.floor((worldX + HALF_CHUNK) / CHUNK_SIZE);
    const cz = Math.floor((worldZ + HALF_CHUNK) / CHUNK_SIZE);
    const localX = worldX - cx * CHUNK_SIZE;
    const localZ = worldZ - cz * CHUNK_SIZE;

    if (isStationSpine(cx, cz)) {
        const linkHeight = sampleVerticalLinkHeight(getChunkVerticalLinks(0, cz), localX, localZ, safeY);
        if (linkHeight !== null) return linkHeight;
        return snapToNearestFloor(safeY);
    }

    const archetype = getChunkArchetype(cx, cz);
    if (isExitArchetype(archetype)) {
        const outwardX = localX * cx;
        if (outwardX > EXIT_RAMP_START_X) {
            const t = Math.max(0, Math.min(1, (outwardX - EXIT_RAMP_START_X) / EXIT_RAMP_RUN));
            return Y_L1 + t * EXIT_RAMP_RISE;
        }
        return Y_L1;
    }

    return 0;
}
