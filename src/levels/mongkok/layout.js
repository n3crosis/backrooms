import { CHUNK_SIZE } from '../../constants.js';
import {
    CEILING_HEIGHT,
    CONCOURSE_HALF_WIDTH,
    EXIT_HALF_Z,
    EXIT_RAMP_RISE,
    EXIT_RAMP_RUN,
    EXIT_RAMP_START_X,
    FLOOR_PITCH,
    HALF_CHUNK,
    PILLAR_SIZE_X,
    PILLAR_SIZE_Z,
    PILLAR_X,
    PILLAR_Z_POSITIONS,
    PLATFORM_HALF_WIDTH,
    SOFFIT_BOTTOM,
    STAIRWELL_LANDING_END,
    STAIRWELL_LOWER_RUN,
    Y_L1,
    Y_L2,
    Y_L3,
    isExpressLink,
} from '../mtr-kit/constants.js';

export {
    HALF_CHUNK,
    PILLAR_SIZE_X,
    PILLAR_SIZE_Z,
    PILLAR_X,
    PILLAR_Z_POSITIONS,
    PLATFORM_HALF_WIDTH,
    SOFFIT_BOTTOM,
    STAIRWELL_LANDING_END,
    STAIRWELL_LOWER_RUN,
    Y_L1,
    Y_L2,
    Y_L3,
    isExpressLink,
} from '../mtr-kit/constants.js';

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
 * - L1 (Y_L1 = 9.2 m): Full 21.60 m Concourse with ONE unified central longitudinal Paid Area
 *   (cz = -4 South through cz = +3 North, enclosing all 10 L1 escalator/stair landings,
 *   the rotated 3-level Lift, and NW Paid Public Toilets) flanked by continuous East & West
 *   Unpaid Corridors, 8 perimeter fare-gate banks (49 gates), 2 curved East CSCs, freestanding
 *   NE Ticket+AVM Island, and 4 unpaid retail/bank clusters.
 * - L1 Street Exit Subways (cx = ±1 at y = Y_L1 = 9.2 m): Exits A, B, C, D, E1, and E2.
 */

export const STATION_MIN_CZ = -4;
export const STATION_MAX_CZ = 4;

// Single source of truth for all 5 grounded, collided MTR platform waste bins (L2 & L3).
export const PLATFORM_BINS = [
    { id: 'l2_lift_cyl', cz: -1, floor: 'L2', floorY: Y_L2, kind: 'cylinder', x: -2.52, z: 6.18, sx: 0.36, sy: 0.86, sz: 0.36, rotY: 0 },
    { id: 'l2_south_rect', cz: 3, floor: 'L2', floorY: Y_L2, kind: 'rect', x: -2.6, z: -8, sx: 0.36, sy: 0.82, sz: 0.58, facing: '+x' },
    { id: 'l3_nmid_cyl', cz: -3, floor: 'L3', floorY: Y_L3, kind: 'cylinder', x: 2.62, z: 8.55, sx: 0.36, sy: 0.86, sz: 0.36, rotY: 0 },
    { id: 'l3_lift_rect', cz: -1, floor: 'L3', floorY: Y_L3, kind: 'rect', x: -2.62, z: -6.02, sx: 0.56, sy: 0.82, sz: 0.36, facing: '-z' },
    { id: 'l3_south_rect', cz: 3, floor: 'L3', floorY: Y_L3, kind: 'rect', x: -2.6, z: -8, sx: 0.36, sy: 0.82, sz: 0.58, facing: '+x' },
];

const HEADWALL_CENTER_Z = 10.75; // Inner face at ±10.55 m (5 cm safety margin behind visual ±10.5 m wall)
const HEADWALL_THICKNESS = 0.4;
const EXIT_SHUTTER_OUTWARD_X = 10.75;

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
    ['-1,4', 'exit_e'],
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
            { side: -1, zMin: -EXIT_HALF_Z, zMax: EXIT_HALF_Z, id: 'E1', exitLetter: 'E', label: 'Exit E1 — Grand Plaza / Nathan Rd' },
            {
                side: 1,
                zMin: -EXIT_HALF_Z,
                zMax: EXIT_HALF_Z,
                id: 'E2',
                exitLetter: 'E',
                label: 'Exit E2 — Bank Centre / Nelson St / Sneakers St',
            },
        ],
    ],
]);

// All walkable inter-level escalators, open granite staircase & enclosed stairwells across the 216 m station spine,
// mapped 1:1 to the official October 2025 MTR Mong Kok Station layout (`mok.pdf`), HK Rail Wiki, and 13:18 walkthrough video:
// - Paid-area 3-level Passenger Lift: 1 (station_core cz = -1, Car 4 Door 2 NB / Car 5 Door 4 SB, through-car: L2 South-facing / L3 North-facing)
// - Paid-area Staircases: 3 (Car 1 North vertically stacked L3<->L2 open_stair #1 & L2<->L1 stairwell #2 + Car 5-6 Exit C2 L2<->L1 stairwell #3)
// - Paid-area Escalator lanes: 11 across 11 single-lane flights — including BOTH iconic direct 2-storey L3 -> L1 express escalators
//   (Zone 2 North-Mid Express #3 & Zone 3 Center East Express #5 / OTIS #6 passing straight through L2 inside 1.05 m grey-mosaic parapets!),
//   Car 1 North stacked 2016 escalators #1 & #2, Zone 2 right leg #4, Zone 3 West #6, Zone 3B Exit C2 2017 #7, and Zone 4 South stacked ∧ #8-#11.
// Every 1-storey link has an exact 8.0 m run for 4.60 m rise (29.9° HKRS slope); direct L3->L1 express links have 16.0 m run for 9.20 m rise.
export const VERTICAL_LINKS = [
    // Zone 1 — Car 1 North End (cz = -4): Vertically stacked paired 2016 Escalator (West) + Staircase (East), UP-South (/)
    // Lower L3 <-> L2 pair (2016 Esc #1 + Stair #1, matching f_08_06 / u_098 & f_07_28): world z = -96.5 -> -88.5
    {
        id: 'esc_north_2016_l3_l2',
        cz: -4,
        fromY: Y_L3,
        toY: Y_L2,
        xMin: -1.95,
        xMax: -0.15,
        zStart: -0.5,
        zEnd: 7.5,
        kind: 'escalator',
        pairedSide: 'west',
        openOuterBalustrade: true,
        stackedBelow: true,
    },
    {
        id: 'stair_north_l3_l2',
        cz: -4,
        fromY: Y_L3,
        toY: Y_L2,
        xMin: 0.15,
        xMax: 1.95,
        zStart: -0.5,
        zEnd: 7.5,
        kind: 'open_stair',
        pairedSide: 'east',
        stackedBelow: true,
    },
    // Upper L2 <-> L1 pair vertically stacked directly above (2016 Esc #2 + Stair #2): world z = -96.5 -> -88.5
    {
        id: 'esc_north_2016_l2_l1',
        cz: -4,
        fromY: Y_L2,
        toY: Y_L1,
        xMin: -1.95,
        xMax: -0.15,
        zStart: -0.5,
        zEnd: 7.5,
        kind: 'escalator',
        pairedSide: 'west',
        stackedAbove: true,
    },
    {
        id: 'stair_north_l2_l1',
        cz: -4,
        fromY: Y_L2,
        toY: Y_L1,
        xMin: 0.15,
        xMax: 1.95,
        zStart: -0.5,
        zEnd: 7.5,
        kind: 'stairwell',
        pairedSide: 'east',
        stackedAbove: true,
    },

    // Zone 2 — Car 1-3 North-Mid Non-Facing Side-by-Side Scissor X (cz = -3..-2, North of Lift, verified vs l1_04, l1_09, l1_11, hd_11):
    // West lane: DIRECT L3 -> L1 EXPRESS ESCALATOR (Esc #3, 9.20 m rise / 16.0 m run, UP-South /, exiting SOUTH at L1 z = 0 under [④/②])
    {
        id: 'esc_nmid_express_l3_l1',
        cz: -2,
        fromY: Y_L3,
        toY: Y_L1,
        xMin: -1.8,
        xMax: -0.1,
        zStart: -16,
        zEnd: 0,
        kind: 'escalator',
        pairedSide: 'west',
        express: true,
    },
    // East lane: L2 -> L1 Escalator (Esc #4, 4.60 m rise / 8.0 m run, UP-North \, exiting NORTH at L1 z = -6 under RED ✕ — ZERO facing!)
    {
        id: 'esc_nmid_south_l2_l1',
        cz: -2,
        fromY: Y_L2,
        toY: Y_L1,
        xMin: 0.1,
        xMax: 1.8,
        zStart: 2,
        zEnd: -6,
        kind: 'escalator',
        pairedSide: 'east',
    },

    // Zone 3 — Car 4-5 Central Twin Parallel \ Bank (cz = 0, immediately South of Lift, under Like Water sculpture)
    // West lane: L2 -> L1 Escalator (Esc #6, UP-North \), world z = +1.5 -> -6.5 (lands on L2 beside Express well — f_03_18)
    {
        id: 'esc_central_west_l2_l1',
        cz: 0,
        fromY: Y_L2,
        toY: Y_L1,
        xMin: -1.85,
        xMax: -0.15,
        zStart: 1.5,
        zEnd: -6.5,
        kind: 'escalator',
        pairedSide: 'west',
    },
    // East lane: DIRECT L3 -> L1 EXPRESS ESCALATOR (Esc #5 / OTIS #6, 9.20 m rise / 16.0 m run, UP-North \, passing straight past L2!)
    {
        id: 'esc_central_express_l3_l1',
        cz: 0,
        fromY: Y_L3,
        toY: Y_L1,
        xMin: 0.15,
        xMax: 1.85,
        zStart: 9.5,
        zEnd: -6.5,
        kind: 'escalator',
        pairedSide: 'east',
        express: true,
    },

    // Zone 3B — Car 5-6 Under Exit C2 / L2 AED (cz = +1): Lateral scissor L2 -> L1 pair (L3 directly below is wide open!)
    // East: Stair #3 (UP-South /, world +17.5 -> +25.5); West: 2017 Esc #7 (UP-North \, world +29.0 -> +21.0)
    {
        id: 'stair_c2_l2_l1',
        cz: 1,
        fromY: Y_L2,
        toY: Y_L1,
        xMin: 0.25,
        xMax: 1.95,
        zStart: -6.5,
        zEnd: 1.5,
        kind: 'stairwell',
    },
    {
        id: 'esc_c2_2017_l2_l1',
        cz: 1,
        fromY: Y_L2,
        toY: Y_L1,
        xMin: -1.95,
        xMax: -0.25,
        zStart: 5,
        zEnd: -3,
        kind: 'escalator',
    },

    // Zone 4 — Car 6-7 South Stacked ∧ (L2->L1) over Scissor X (L3<->L2) under Exit C / C4 (cz = +2, t_03, w_05, n_04, s_16):
    // Upper L2->L1 ∧: East UP-South (-9.5 -> -1.5), West DOWN-South (+9.5 -> +1.5)
    // Lower L3<->L2 X (ZERO facing escalators!): West UP-North (+5.0 -> -6.0), East DOWN-North (-5.0 -> +6.0)
    {
        id: 'esc_south_n_l2_l1',
        cz: 2,
        fromY: Y_L2,
        toY: Y_L1,
        xMin: 0.1,
        xMax: 1.75,
        zStart: -9.5,
        zEnd: -1.5,
        kind: 'escalator',
        pairedSide: 'east',
    },
    {
        id: 'esc_south_s_l2_l1',
        cz: 2,
        fromY: Y_L2,
        toY: Y_L1,
        xMin: -1.75,
        xMax: -0.1,
        zStart: 9.5,
        zEnd: 1.5,
        kind: 'escalator',
        pairedSide: 'west',
    },
    {
        id: 'esc_south_n_l3_l2',
        cz: 2,
        fromY: Y_L3,
        toY: Y_L2,
        xMin: -1.75,
        xMax: -0.1,
        zStart: 5,
        zEnd: -6,
        kind: 'escalator',
        pairedSide: 'west',
    },
    {
        id: 'esc_south_s_l3_l2',
        cz: 2,
        fromY: Y_L3,
        toY: Y_L2,
        xMin: 0.1,
        xMax: 1.75,
        zStart: -5,
        zEnd: 6,
        kind: 'escalator',
        pairedSide: 'east',
    },
];

export function getLinkWorldZ(link) {
    const base = link.cz * CHUNK_SIZE;
    const wzStart = base + link.zStart;
    const wzEnd = base + link.zEnd;
    return {
        wzStart,
        wzEnd,
        wzMin: Math.min(wzStart, wzEnd),
        wzMax: Math.max(wzStart, wzEnd),
        dir: Math.sign(wzEnd - wzStart) || 1,
        run: Math.abs(wzEnd - wzStart),
    };
}

function getLinkOpeningWorldSpan(link, floorY) {
    const { wzStart, wzEnd, dir, run } = getLinkWorldZ(link);
    if (isExpressLink(link)) {
        if (Math.abs(floorY - Y_L2) < 0.05) {
            // Pass-through floor well cutout in L2 slab (s ∈ [1.4 m .. 9.0 m] from L3 foot)
            const a = wzStart + dir * 1.4;
            const b = wzStart + dir * 9;
            return [Math.min(a, b) - 0.15, Math.max(a, b) + 0.15];
        }
        if (Math.abs(floorY - Y_L1) < 0.05) {
            // Upper arrival well in L1 slab (upper half s ∈ [8.0 m .. run] from L2 plane to L1)
            const a = wzStart + dir * (run / 2);
            return [Math.min(a, wzEnd) - 0.15, Math.max(a, wzEnd) + 0.15];
        }
        return null;
    }
    if (Math.abs(link.toY - floorY) > 0.05) return null;
    if (link.stackedBelow) {
        // Vertically stacked beneath a co-aligned upper flight: preserve 1.2 m solid landing at zStart on L2
        const a = wzStart + dir * 1.2;
        return [Math.min(a, wzEnd) - 0.12, Math.max(a, wzEnd) + 0.15];
    }
    if (link.cz === 2 && Math.abs(floorY - Y_L2) < 0.05) {
        // Zone 4 lower scissor escalators (11.0 m run): lower 1.45 m stays under L2 slab (rider y <= 0.54 m, >= 2.46 m clear headroom!)
        const a = wzStart + dir * 1.45;
        return [Math.min(a, wzEnd) - 0.15, Math.max(a, wzEnd) + 0.15];
    }
    return [Math.min(wzStart, wzEnd) - 0.15, Math.max(wzStart, wzEnd) + 0.15];
}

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
    const chunkBaseZ = cz * CHUNK_SIZE;
    const openings = [];
    for (const link of VERTICAL_LINKS) {
        const span = getLinkOpeningWorldSpan(link, floorY);
        if (!span) continue;
        const lzMin = Math.max(-HALF_CHUNK, span[0] - chunkBaseZ);
        const lzMax = Math.min(HALF_CHUNK, span[1] - chunkBaseZ);
        if (lzMax - lzMin <= 0.05) continue;
        const expressPassThroughL2 = isExpressLink(link) && Math.abs(floorY - Y_L2) < 0.05;
        openings.push({
            id: link.id,
            kind: link.kind,
            express: isExpressLink(link),
            pairedSide: expressPassThroughL2 ? null : (link.pairedSide ?? null),
            xMin: link.pairedSide === 'east' ? 0 : link.xMin - 0.12,
            xMax: link.pairedSide === 'west' ? 0 : link.xMax + 0.12,
            zMin: lzMin,
            zMax: lzMax,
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

function isL2ReplacedByStructuralPier(cz, _side, pz) {
    if (cz === -4 || cz === 0) return pz !== (cz === -4 ? -8 : 8);
    if (cz === -3) return pz === 8;
    if (cz === -2) return pz !== 8;
    if (cz === 1) return pz === 0;
    return cz === 2;
}

export function isReplacedByStructuralPier(cz, side, pz, floorY) {
    if (floorY === Y_L2) {
        return isL2ReplacedByStructuralPier(cz, side, pz);
    }
    if (cz === -4) return side > 0 && pz === 0;
    if (cz === -2) return side > 0 && (pz === -8 || pz === 0);
    if (cz === 0) return pz === 8;
    // Zone 4 L3 core spans z ∈ [-5.4, +5.4], preserving authentic crimson columns at pz = -8 (n_04) & pz = +8 (s_16)
    return cz === 2 && pz === 0;
}

function addPlatformColumnBlocks(blocks, cz, floorY, floor, h) {
    // Twin rows of rectangular crimson mosaic structural columns at 8.0 m pitch,
    // replacing columns that merge into massive grey-mosaic vertical-zone structural piers.
    for (const pz of PILLAR_Z_POSITIONS) {
        if (!isReplacedByStructuralPier(cz, -1, pz, floorY)) {
            if (cz === -4 && floorY === Y_L3 && pz === 0) {
                // Zone 1 Car 1 North crimson column extends inward flush to 2016 escalator cheek (hd_16)
                blocks.push(makeBlock(-2.98, floorY, pz, 1.59, h, PILLAR_SIZE_Z, 'pillar', floor));
            } else {
                blocks.push(makeBlock(-PILLAR_X, floorY, pz, PILLAR_SIZE_X, h, PILLAR_SIZE_Z, 'pillar', floor));
            }
        }
        if (!isReplacedByStructuralPier(cz, 1, pz, floorY)) {
            blocks.push(makeBlock(PILLAR_X, floorY, pz, PILLAR_SIZE_X, h, PILLAR_SIZE_Z, 'pillar', floor));
        }
    }
}

export function isPointNearAnyLinkOnFloor(cz, localZ, floorY, margin = 1.5) {
    const worldZ = cz * CHUNK_SIZE + localZ;
    return VERTICAL_LINKS.some((link) => {
        if (floorY < link.fromY - 0.1 || floorY > link.toY + 0.1) return false;
        const { wzMin, wzMax } = getLinkWorldZ(link);
        return worldZ >= wzMin - margin && worldZ <= wzMax + margin;
    });
}

function addStationCoreDeckBlocks(blocks, floorY, floor, h) {
    const benchX = PILLAR_X - PILLAR_SIZE_X / 2 - 0.22;
    // Slim 4.10 m grey-mosaic 3-level through-car lift core at cz = -1 (matching L1_LIFT_SHAFT.sx = 4.1):
    // - L2 (Y_L2): 4.10 x 11.6 m (lz ∈ [-5.80, +5.80]); lift opens South (+Z), North face hosts 1 centered cooler (0, -6.32).
    // - L3 (Y_L3): compact 4.10 x 6.0 m (lz ∈ [-5.80, +0.20]) + flush West grey-mosaic flank niche (X[-3.05, -2.05], lz[-5.80, +0.20]);
    //   lift opens North (-Z) flanked by 2 coolers at (±3.3, -8.88), South rear wall is glazed (hd_23/p_33) opening the rear hall.
    // No station_kiosk exists on L2 or L3.
    if (floorY === Y_L2) {
        blocks.push(
            makeBlock(0, floorY, 0, 4.1, h, 11.6, 'grey_core', floor),
            makeBlock(0, floorY, -6.32, 0.84, 1.12, 0.52, 'air_cooler', floor),
        );
    } else {
        blocks.push(
            makeBlock(0, floorY, -2.8, 4.1, h, 6, 'grey_core', floor),
            makeBlock(-2.55, floorY, -2.8, 1, h, 6, 'grey_core', floor),
            makeBlock(-PILLAR_X, floorY, -8.88, 0.84, 1.12, 0.52, 'air_cooler', floor),
            makeBlock(PILLAR_X, floorY, -8.88, 0.84, 1.12, 0.52, 'air_cooler', floor),
        );
    }

    // Flanking crimson columns at z = ±8; inward benches sit only on the closed-bulkhead end
    // (z = -8 on L2 both sides per p_20b; z = +8 on L3 East side ONLY per hd_23) so the open lift vestibules
    // (L2 South z = +5.85..+9.5 and L3 North z = -9.5..-5.85) stay completely clear.
    const closedEndPz = floorY === Y_L2 ? -8 : 8;
    for (const pz of [-8, 8]) {
        blocks.push(
            makeBlock(-PILLAR_X, floorY, pz, PILLAR_SIZE_X, h, PILLAR_SIZE_Z, 'pillar', floor),
            makeBlock(PILLAR_X, floorY, pz, PILLAR_SIZE_X, h, PILLAR_SIZE_Z, 'pillar', floor),
        );
        if (pz === closedEndPz) {
            if (floorY === Y_L2) {
                blocks.push(makeBlock(-benchX, floorY, pz, 0.44, 0.45, 1, 'bench', floor));
            }
            blocks.push(makeBlock(benchX, floorY, pz, 0.44, 0.45, 1, 'bench', floor));
        }
    }
}

function addHeroL3Blocks(blocks, floorY, floor, h) {
    // Hero L3 platform furniture (inward column faces, keeping spawn (0, 0, 0), Express Esc #5 & x = ±5 aisles clear)
    const benchX = PILLAR_X - PILLAR_SIZE_X / 2 - 0.22;
    for (const bz of [-8, 0]) {
        blocks.push(
            makeBlock(-benchX, floorY, bz, 0.44, 0.45, 1, 'bench', floor),
            makeBlock(benchX, floorY, bz, 0.44, 0.45, 1, 'bench', floor),
        );
    }
    blocks.push(
        // Full-width Express #5 North concrete bulkhead seal (X[-3.05, +3.05], lz[+1.38, +1.62], y ∈ [0, 3.0])
        makeBlock(0, floorY, 1.5, 6.1, SOFFIT_BOTTOM, 0.24, 'utility_bulkhead', floor),
        // Full-depth West utility core (X[-3.05, 0], lz[+1.62, +9.15]) + solid East Express flank (X[+2.01, +3.05], lz[+1.62, +7.63]) + South cooler + flush East pier
        makeBlock(-1.525, floorY, 5.385, 3.05, h, 7.53, 'utility_bulkhead', floor),
        makeBlock(2.53, floorY, 4.625, 1.04, h, 6.01, 'utility_bulkhead', floor),
        makeBlock(-2.35, floorY, 9.48, 0.84, 1.12, 0.52, 'air_cooler', floor),
        makeBlock(2.58, floorY, 8.3, 1.14, h, 1.35, 'structural_pier', floor),
    );
}

function addZone4PierBlocks(blocks, floorY, floor, h) {
    if (floorY === Y_L2) {
        for (const sx of [-2.605, 2.605]) {
            for (const sz of [-9.375, 9.375]) {
                blocks.push(makeBlock(sx, floorY, sz, 1.15, h, 1.15, 'structural_pier', floor));
            }
        }
        blocks.push(
            // Solid monolithic East & West core flanks (X[±1.87, ±3.18], 1.31 m thick, flush with ±6.10 L3->L2 cutouts — clear of x = ±1.1!)
            makeBlock(2.525, floorY, 0.35, 1.31, h, 11.5, 'grey_core', floor),
            makeBlock(-2.525, floorY, -0.35, 1.31, h, 11.5, 'grey_core', floor),
            // L2 Zone 4 vertical-picket crowd rails at North (t_03 — leaving 1.30 m wide open North exit off esc_south_n_l3_l2!) & South West (w_05)
            makeBlock(1.92, floorY, -10.1, 0.08, 1, 1.2, 'railing', floor),
            makeBlock(-0.335, floorY, -9.9, 0.57, 1, 0.08, 'railing', floor),
            makeBlock(-1.92, floorY, 10.1, 0.08, 1, 1.2, 'railing', floor),
            // Authentic hd_06 (t_09) East recessed twin-bench half-wall alcove directly South of NE pier (z ∈ [-8.8, -5.4])
            makeBlock(2.05, floorY, -7.1, 0.36, 1.08, 3.4, 'half_wall_alcove', floor),
            makeBlock(2.45, floorY, -7.75, 0.48, 0.5, 0.86, 'bench', floor),
            makeBlock(2.45, floorY, -6.45, 0.48, 0.5, 0.86, 'bench', floor),
            // Authentic w_17 / l2_27 West recessed twin-bench half-wall alcove directly North of SW pier (z ∈ [+5.4, +8.8])
            makeBlock(-2.05, floorY, 7.1, 0.36, 1.08, 3.4, 'half_wall_alcove', floor),
            makeBlock(-2.45, floorY, 6.45, 0.48, 0.5, 0.86, 'bench', floor),
            makeBlock(-2.45, floorY, 7.75, 0.48, 0.5, 0.86, 'bench', floor),
        );
        return;
    }
    // Zone 4 L3 (cz = +2): ONE solid monolithic core z ∈ [-5.4, +5.4] enclosing non-facing scissor X escalators (n_04, n_13, s_16):
    // - West core flank X[-3.05, -1.87] (1.18 m thick) + NW under-belly block behind West escalator top (z ∈ [-5.4, -3.2], sy=2.55 < rider 3.43 m)
    // - East core flank X[+1.87, +3.05] (1.18 m thick) + SE under-belly block behind East escalator top (z ∈ [+3.2, +5.4], sy=2.55 < rider 3.43 m)
    // - Crimson columns at pz = ±8 stand open in front of both mouths (n_04, s_16), with SW air cooler + crowd rails!
    blocks.push(
        makeBlock(-2.46, floorY, -0.2, 1.18, h, 10.4, 'grey_core', floor),
        makeBlock(2.46, floorY, 0.2, 1.18, h, 10.4, 'grey_core', floor),
        makeBlock(-0.91, floorY, -4.3, 1.92, 2.55, 2.2, 'grey_core', floor),
        makeBlock(0.91, floorY, 4.3, 1.92, 2.55, 2.2, 'grey_core', floor),
        // Portable evaporative air cooler tucked beside SW crimson column (-3.3, +8.0) per s_16
        makeBlock(-2.35, floorY, 8, 0.84, 1.12, 0.52, 'air_cooler', floor),
        // Vertical-picket West South crowd rail (s_16 / l3_15) & tubular East North rail (n_04)
        makeBlock(-1.92, floorY, 6.35, 0.08, 1, 2.5, 'railing', floor),
        makeBlock(1.92, floorY, -6.35, 0.08, 1, 2.5, 'railing', floor),
    );
}

function addL3ZoneStructuralPierBlocks(blocks, cz, floorY, floor, h) {
    switch (cz) {
        case -4: {
            // Zone 1 L3 solid East rear flank behind open-stair pier (X[+2.01, +3.05], lz[+0.22, +7.50]) + solid rear seal block (lz[+6.9, +7.6], sy=2.55)
            blocks.push(
                makeBlock(2.53, floorY, 3.86, 1.04, h, 7.28, 'grey_core', floor),
                makeBlock(0, floorY, 7.25, 4.22, 2.55, 0.7, 'utility_bulkhead', floor),
            );
            break;
        }
        case -3: {
            // Zone 2 L3 solid West Express flank (X[-3.05, -1.92], lz[+8.0, +12.0])
            blocks.push(makeBlock(-2.485, floorY, 10, 1.13, h, 4, 'grey_core', floor));
            break;
        }
        case -2: {
            // Zone 2 L3 East core (X[+0.12, +3.05], lz[-10.5, +0.5]) + solid West Express flank (X[-3.05, -1.92], lz[-12.0, -8.0]) + rear seal block
            blocks.push(
                makeBlock(1.585, floorY, -5, 2.93, h, 11, 'utility_bulkhead', floor),
                makeBlock(-2.485, floorY, -10, 1.13, h, 4, 'grey_core', floor),
                makeBlock(-0.92, floorY, -8.35, 2.08, SOFFIT_BOTTOM, 0.7, 'utility_bulkhead', floor),
            );
            break;
        }
        case 3: {
            // East 2-bar chrome railing South of pz = -8 (lz ∈ [-7.45, -5.80], hd_26 / p_43)
            blocks.push(makeBlock(2.685, floorY, -6.625, 0.14, 1, 1.65, 'railing', floor));
            break;
        }
        default: {
            break;
        }
    }
}

function addL2ZoneStructuralPierBlocks(blocks, cz, floorY, floor, h) {
    switch (cz) {
        case -4: {
            blocks.push(
                // Zone 1 L2 solid flush outer structural cheeks (X[±2.05, ±3.15], lz[0.0, +6.40] — clear of (2.55, Y_L2, -0.65)!) joining South mouth piers seamlessly
                makeBlock(-2.6, floorY, 3.2, 1.1, h, 6.4, 'grey_core', floor),
                makeBlock(2.6, floorY, 3.2, 1.1, h, 6.4, 'grey_core', floor),
                makeBlock(-2.6, floorY, 6.95, 1.1, h, 1.1, 'structural_pier', floor),
                makeBlock(2.6, floorY, 6.95, 1.1, h, 1.1, 'structural_pier', floor),
                makeBlock(-2, floorY, 8.2, 0.08, 1, 1.3, 'railing', floor),
                makeBlock(-0.1, floorY, 8.2, 0.08, 1, 1.3, 'railing', floor),
            );
            break;
        }
        case -3: {
            blocks.push(
                // East B.C.F. bulkhead (X[+0.12, +3.25]) & slim West framing pier (X[-3.05, -1.92]) framing West-lane Express #3
                makeBlock(1.685, floorY, 11.6, 3.13, h, 0.8, 'utility_bulkhead', floor),
                makeBlock(-2.485, floorY, 11.6, 1.13, h, 0.8, 'structural_pier', floor),
            );
            break;
        }
        case -2: {
            blocks.push(
                // East B.C.F. core (X[+0.12, +3.25], lz[-12.0, -6.0]), solid East flank (X[+1.92, +2.85], lz[-6.0, +2.0]),
                // West front pier (lz[-12.0, -11.2]), open cross-view bay (lz[-11.2, -8.5]), solid West core (X[-2.85, -1.92], lz[-8.5, +2.0]),
                // shared center divider (x=0, lz[-8.0, +2.0]) & flush solid West South core fill (X[-1.92, -0.12], lz[-0.32, +2.0])
                makeBlock(1.685, floorY, -9, 3.13, h, 6, 'utility_bulkhead', floor),
                makeBlock(2.385, floorY, -2, 0.93, h, 8, 'utility_bulkhead', floor),
                makeBlock(-2.485, floorY, -11.6, 1.13, h, 0.8, 'structural_pier', floor),
                makeBlock(-2.385, floorY, -3.25, 0.93, h, 10.5, 'utility_bulkhead', floor),
                makeBlock(0, floorY, -3, 0.24, h, 10, 'grey_core', floor),
                makeBlock(-1.02, floorY, 0.84, 1.8, h, 2.32, 'utility_bulkhead', floor),
            );
            break;
        }
        case 0: {
            blocks.push(
                // Flush solid West core wall (X[-2.75, -1.97], lz[-6.5, -0.5]) + solid East core wall (X[+1.97, +3.01], lz[-6.5, +0.9])
                // + recessed West bench+AED alcove (X[-2.42, -1.97], lz[-0.5, +1.05]) + solid North rear core seal (lz[-6.5, -5.9])
                makeBlock(-2.36, floorY, -3.5, 0.78, h, 6, 'utility_bulkhead', floor),
                makeBlock(2.49, floorY, -2.8, 1.04, h, 7.4, 'utility_bulkhead', floor),
                makeBlock(-2.195, floorY, 0.275, 0.45, h, 1.55, 'utility_bulkhead', floor),
                makeBlock(-2.68, floorY, 0.35, 0.44, 0.45, 1, 'bench', floor),
                makeBlock(0, floorY, -6.2, 4.02, SOFFIT_BOTTOM, 0.6, 'utility_bulkhead', floor),
                makeBlock(-2.5, floorY, 1.55, 0.9, h, 1, 'structural_pier', floor),
                makeBlock(2.59, floorY, 1.4, 0.92, h, 1, 'structural_pier', floor),
                makeBlock(-1.92, floorY, 2.775, 0.08, 1, 1.35, 'railing', floor),
            );
            break;
        }
        case 1: {
            // Zone 3B Exit C2 L2: solid West escalator cheek (X[-2.85, -1.99]), solid East stair cheek (X[+1.99, +2.85]),
            // continuous shared center spine (X[-0.22, +0.22]), sloped stair entrance parapet, BOTH rear bulkheads & West P1 crowd railing (p_14)
            blocks.push(
                makeBlock(-2.42, floorY, 0.7, 0.86, h, 7.4, 'grey_core', floor),
                makeBlock(2.42, floorY, -1.025, 0.86, h, 5.45, 'grey_core', floor),
                makeBlock(2.11, floorY, -5.215, 0.24, 1.6, 2.93, 'stair_parapet', floor),
                makeBlock(0, floorY, 0.7, 0.44, h, 7.4, 'grey_core', floor),
                makeBlock(1.12, floorY, 1.68, 2.24, 2.4, 0.28, 'utility_bulkhead', floor),
                makeBlock(-1.1, floorY, -3.1, 2.24, 2.4, 0.28, 'utility_bulkhead', floor),
                makeBlock(-2.95, floorY, 10.025, 0.08, 1, 2.75, 'railing', floor),
            );
            break;
        }
        default: {
            break;
        }
    }
}

function addPlatformZoneStructuralPierBlocks(blocks, cz, floorY, floor, h) {
    if (cz === 2) {
        addZone4PierBlocks(blocks, floorY, floor, h);
        return;
    }
    if (floorY === Y_L2) {
        addL2ZoneStructuralPierBlocks(blocks, cz, floorY, floor, h);
    } else {
        addL3ZoneStructuralPierBlocks(blocks, cz, floorY, floor, h);
    }
}

function addPlatformBinBlocks(blocks, cz, floorY, floor) {
    for (const bin of PLATFORM_BINS) {
        if (bin.cz === cz && bin.floorY === floorY) {
            blocks.push(makeBlock(bin.x, floorY, bin.z, bin.sx, bin.sy, bin.sz, 'trash_bin', floor));
        }
    }
}

function addPlatformDeckBlocks(blocks, cz, floorY) {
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

    addPlatformBinBlocks(blocks, cz, floorY, floor);

    if (cz === -1) {
        addStationCoreDeckBlocks(blocks, floorY, floor, h);
        return;
    }

    addPlatformColumnBlocks(blocks, cz, floorY, floor, h);

    if (cz === 0 && floorY === Y_L3) {
        addHeroL3Blocks(blocks, floorY, floor, h);
        return;
    }

    addPlatformZoneStructuralPierBlocks(blocks, cz, floorY, floor, h);

    // Standard platform benches on inward column faces clear of any vertical link Z span
    // (L3 North headwall pz=-8 carries inward benches; L2 North headwall stays open per p_26;
    // South headwall cz=+4 pz=+8 carries benches per p_41b; L3 cz=+1 keeps benches at pz=0 ONLY per hd_27/p_38/p_45)
    const benchX = PILLAR_X - PILLAR_SIZE_X / 2 - 0.22;
    for (const bz of [-8, 0, 8]) {
        const allowBenchZ =
            bz === 0 ||
            (Math.abs(cz) <= 2 && !((cz === 1 || cz === 2) && floorY === Y_L3)) ||
            (cz === STATION_MAX_CZ && bz === 8) ||
            (cz === STATION_MIN_CZ && floorY === Y_L3 && bz === -8);
        if (!allowBenchZ || isPointNearAnyLinkOnFloor(cz, bz, floorY, 1.5)) continue;
        if (!isReplacedByStructuralPier(cz, -1, bz, floorY)) {
            blocks.push(makeBlock(-benchX, floorY, bz, 0.44, 0.45, 1, 'bench', floor));
        }
        if (!isReplacedByStructuralPier(cz, 1, bz, floorY)) {
            blocks.push(makeBlock(benchX, floorY, bz, 0.44, 0.45, 1, 'bench', floor));
        }
    }
}

function clipWorldZToChunk(wzA, wzB, cz) {
    const base = cz * CHUNK_SIZE;
    const zMin = Math.max(-HALF_CHUNK, Math.min(wzA, wzB) - base);
    const zMax = Math.min(HALF_CHUNK, Math.max(wzA, wzB) - base);
    if (zMax - zMin <= 0.05) return null;
    return { mid: (zMin + zMax) / 2, len: zMax - zMin };
}

function addClippedBlock(blocks, cz, x, floorY, wzA, wzB, sx, sy, kind) {
    const seg = clipWorldZToChunk(wzA, wzB, cz);
    if (!seg) return;
    blocks.push(makeBlock(x, floorY, seg.mid, sx, sy, seg.len, kind, floorLabelForY(floorY)));
}

function addExpressLinkBlocks(blocks, link, cz) {
    const sideThick = 0.24;
    const { wzStart, wzEnd, dir, run } = getLinkWorldZ(link);
    const halfRun = run / 2;
    const wzMid = wzStart + dir * halfRun;
    const leftX = link.pairedSide === 'east' ? 0 : link.xMin - 0.16;
    const rightX = link.pairedSide === 'west' ? 0 : link.xMax + 0.16;
    const capX = (leftX + rightX) / 2;
    const capW = rightX - leftX + sideThick;
    const isCentralHero = link.id === 'esc_central_express_l3_l1';
    const isNmidExpress = link.id === 'esc_nmid_express_l3_l1';

    // L3 lower ascending half (s ∈ [0 .. 8 m]): skip outer flanks already enclosed by solid L3 monolithic cores
    if (!isNmidExpress && !isCentralHero) {
        addClippedBlock(blocks, cz, leftX, Y_L3, wzStart, wzMid, sideThick, 1.85, 'escalator_balustrade');
    }
    if (!isCentralHero) {
        addClippedBlock(blocks, cz, rightX, Y_L3, wzStart, wzMid, sideThick, 1.85, 'escalator_balustrade');
        const wzL3Rear = wzMid - dir * 0.12;
        addClippedBlock(blocks, cz, capX, Y_L3, wzL3Rear - 0.14, wzL3Rear + 0.14, capW, SOFFIT_BOTTOM, 'escalator_balustrade');
    }

    // L2 pass-through U-shaped 1.05 m grey-mosaic floor well parapet (s ∈ [1.4 .. 8.8 m])
    const wzNose = wzStart + dir * 1.4;
    const wzPassEnd = wzStart + dir * (halfRun + 0.8);
    addClippedBlock(blocks, cz, leftX, Y_L2, wzNose, wzPassEnd, sideThick, 1.25, 'escalator_parapet');
    addClippedBlock(blocks, cz, rightX, Y_L2, wzNose, wzPassEnd, sideThick, 1.25, 'escalator_parapet');
    addClippedBlock(blocks, cz, capX, Y_L2, wzNose - 0.12, wzNose + 0.12, capW, 1.25, 'escalator_parapet');

    // L2 upper rising half (s ∈ [8.0 .. 16.0 m]): outer flanks on both Express shafts are enclosed by solid monolithic L2 cores
    if (link.pairedSide !== 'east') {
        if (!isNmidExpress) {
            addClippedBlock(blocks, cz, leftX, Y_L2, wzMid, wzEnd, sideThick, 1.85, 'escalator_balustrade');
        }
        addClippedBlock(blocks, cz, leftX, Y_L1, wzMid, wzEnd, sideThick, 1.25, 'escalator_parapet');
    }
    if (link.pairedSide !== 'west') {
        if (!isNmidExpress && !isCentralHero) {
            addClippedBlock(blocks, cz, rightX, Y_L2, wzMid, wzEnd, sideThick, 1.85, 'escalator_balustrade');
        }
        addClippedBlock(blocks, cz, rightX, Y_L1, wzMid, wzEnd, sideThick, 1.25, 'escalator_parapet');
    }
    if (!isNmidExpress && !isCentralHero) {
        const wzRear = wzEnd - dir * 0.2;
        addClippedBlock(blocks, cz, capX, Y_L2, wzRear - 0.12, wzRear + 0.12, capW, SOFFIT_BOTTOM, 'escalator_balustrade');
    }
    // L1 back parapet closing rear edge of L1 opening (s = 8.0 m; rider is 4.6 m below at L2 plane)
    const wzL1Back = wzMid - dir * 0.16;
    addClippedBlock(blocks, cz, capX, Y_L1, wzL1Back - 0.12, wzL1Back + 0.12, capW, 1.25, 'escalator_parapet');
    // Shared L1 center bullnose parapet dividing side-by-side Zone 2 Scissor X lanes along x = 0 (cz = -2, lz ∈ [-8, +2])
    if (isNmidExpress) {
        addClippedBlock(blocks, cz, 0, Y_L1, -56, -46, sideThick, 1.25, 'escalator_parapet');
    }
}

function addPairedCenterAndPierBlocks(blocks, link, cz, wzStart, wzEnd, lowerEnd, sideThick) {
    if (link.pairedSide === 'west') {
        addClippedBlock(blocks, cz, 0, link.fromY, wzStart, lowerEnd, sideThick, 1.85, 'stair_parapet');
        if (!link.stackedBelow) {
            addClippedBlock(blocks, cz, 0, link.toY, wzStart, wzEnd, sideThick, 1.15, 'stair_parapet');
        }
    } else if (link.pairedSide === 'east' && link.cz === 2) {
        addClippedBlock(blocks, cz, 0, link.fromY, wzStart, lowerEnd, sideThick, 1.85, 'stair_parapet');
    }
    if (link.kind === 'open_stair') {
        // Widened 1.715 x 1.15 m bullnose grey-mosaic structural pier (X[+2.06, +3.775]) flush to East beam fronting Platform 4 (hd_16)
        const pierX = link.pairedSide === 'east' ? 2.9175 : -2.9175;
        const pierZ = link.cz * CHUNK_SIZE - 0.35;
        addClippedBlock(blocks, cz, pierX, link.fromY, pierZ - 0.575, pierZ + 0.575, 1.715, SOFFIT_BOTTOM, 'stair_pier');
    }
}

function addStandardLinkBackBlock(blocks, link, cz, wzStart, dir, leftX, rightX, sideThick) {
    if (link.stackedBelow) return;
    const isZone4L2 = link.cz === 2 && Math.abs(link.toY - Y_L2) < 0.1;
    const backZ = isZone4L2 ? wzStart + dir * 1.35 : wzStart - dir * 0.16;
    if (link.kind === 'stairwell') {
        const midX = (link.xMin + link.xMax) / 2;
        const width = link.xMax - link.xMin;
        addClippedBlock(blocks, cz, midX, link.toY, backZ - 0.12, backZ + 0.12, width + 0.44, CEILING_HEIGHT, 'stair_wall');
        return;
    }
    if (link.kind === 'escalator' && Math.abs(link.toY - Y_L2) < 0.1) {
        // Back-parapet collider closing the open rear floor edge of L3->L2 escalator cutouts on L2 (prevents fall-through at Zone 4!)
        const backX0 = link.pairedSide === 'east' ? -sideThick / 2 : leftX - sideThick / 2;
        const backX1 = link.pairedSide === 'west' ? sideThick / 2 : rightX + sideThick / 2;
        addClippedBlock(blocks, cz, (backX0 + backX1) / 2, link.toY, backZ - 0.12, backZ + 0.12, backX1 - backX0, 1.25, 'escalator_parapet');
    }
}

const SOLID_CORE_LEFT_IDS = new Set([
    'esc_north_2016_l2_l1',
    'esc_nmid_south_l2_l1',
    'esc_central_west_l2_l1',
    'esc_c2_2017_l2_l1',
]);
const SOLID_CORE_RIGHT_IDS = new Set([
    'stair_north_l3_l2',
    'stair_north_l2_l1',
    'esc_nmid_south_l2_l1',
    'esc_c2_2017_l2_l1',
    'stair_c2_l2_l1',
]);

function addStandardLinkUpperSides(blocks, link, cz, opts) {
    if (link.stackedBelow) return;
    const { leftX, rightX, upperZStart, wzEnd, sideThick, upperHeight, upperKind, isZone4L2Arrival } = opts;
    const isSoloUpperL1 = link.cz === 2 && Math.abs(link.toY - Y_L1) < 0.1;
    if ((link.pairedSide !== 'east' || isSoloUpperL1) && !(isZone4L2Arrival && link.pairedSide === 'west')) {
        addClippedBlock(blocks, cz, leftX, link.toY, upperZStart, wzEnd, sideThick, upperHeight, upperKind);
    }
    if ((link.pairedSide !== 'west' || isSoloUpperL1) && !(isZone4L2Arrival && link.pairedSide === 'east')) {
        addClippedBlock(blocks, cz, rightX, link.toY, upperZStart, wzEnd, sideThick, upperHeight, upperKind);
    }
}

function addStandardLinkBlocks(blocks, link, cz) {
    const sideThick = 0.24;
    const { wzStart, wzEnd, dir } = getLinkWorldZ(link);
    const leftX = link.xMin - 0.16;
    const rightX = link.xMax + 0.16;
    const isEnclosedStair = link.kind === 'stairwell';
    const isStair = isEnclosedStair || link.kind === 'open_stair';
    let lowerHeight = link.openOuterBalustrade ? 1.15 : 1.85;
    if (isEnclosedStair) lowerHeight = CEILING_HEIGHT;
    const upperHeight = isEnclosedStair ? CEILING_HEIGHT : 1.25;
    const isZone4L2Arrival = link.cz === 2 && Math.abs(link.toY - Y_L2) < 0.1;
    let lowerKind = 'escalator_balustrade';
    if (isStair) lowerKind = 'stair_wall';
    else if (link.openOuterBalustrade) lowerKind = 'escalator_parapet';
    const upperKind = isStair ? 'stair_parapet' : 'escalator_parapet';
    // Stacked-above flights trim lower side walls 0.2 m short of zEnd so L3->L2 riders exit freely at zEnd
    const lowerEnd = link.stackedAbove ? wzEnd - dir * 0.2 : wzEnd;
    const skipLowerLeft = link.cz === 2 || SOLID_CORE_LEFT_IDS.has(link.id);
    const skipLowerRight = link.cz === 2 || SOLID_CORE_RIGHT_IDS.has(link.id);
    const upperZStart = isZone4L2Arrival ? wzStart + dir * 1.35 : wzStart;

    if (link.pairedSide !== 'east' && !skipLowerLeft) {
        addClippedBlock(blocks, cz, leftX, link.fromY, wzStart, lowerEnd, sideThick, lowerHeight, lowerKind);
    }
    if (link.pairedSide !== 'west' && !skipLowerRight) {
        addClippedBlock(blocks, cz, rightX, link.fromY, wzStart, lowerEnd, sideThick, lowerHeight, lowerKind);
    }
    addStandardLinkUpperSides(blocks, link, cz, {
        leftX, rightX, upperZStart, wzEnd, sideThick, upperHeight, upperKind, isZone4L2Arrival,
    });
    addStandardLinkBackBlock(blocks, link, cz, wzStart, dir, leftX, rightX, sideThick);
    addPairedCenterAndPierBlocks(blocks, link, cz, isZone4L2Arrival ? upperZStart : wzStart, wzEnd, lowerEnd, sideThick);
}

function addVerticalLinkSideBlocks(blocks, cz) {
    for (const link of VERTICAL_LINKS) {
        if (isExpressLink(link)) {
            addExpressLinkBlocks(blocks, link, cz);
        } else {
            addStandardLinkBlocks(blocks, link, cz);
        }
    }
}

// ============================================================================
// L1 Concourse Topology Descriptors — Official Oct 2025 MTR Mong Kok Layout
// Single source of truth shared by collision geometry (layout.js) & 3D assembly (chunk.js).
// ============================================================================

export const L1_PAID_BOUNDS = {
    xMin: -6,
    xMax: 6,
    worldZMin: -100.2, // cz = -4, local z = -4.2 (North Paid/Unpaid closing partition)
    worldZMax: 66.5, // cz = +3, local z = -5.5 (South Paid/Unpaid closing bank #8)
    northEastIndent: {
        // Hugs Car 1 Stairwell East flank (x = +2.35) so Exit B flows straight South down
        // the NE Unpaid Ticket Hall past the freestanding Ticket+AVM Island into Bank #1 (c24-c34).
        xMax: 2.35,
        worldZMin: -100.2,
        worldZMax: -76, // cz = -3, local z = -4.0 (NE Entry Bank #1)
    },
    eastUnpaidCorridor: { xMin: 6.2, xMax: CONCOURSE_HALF_WIDTH, walkX: 8.4 },
    westUnpaidCorridor: { xMin: -CONCOURSE_HALF_WIDTH, xMax: -6.2, walkX: -8.4 },
    paidSpines: { westX: -3.6, eastX: 3.6 },
};

export function isPointInL1PaidArea(worldX, worldZ) {
    if (worldZ < L1_PAID_BOUNDS.worldZMin || worldZ > L1_PAID_BOUNDS.worldZMax) return false;
    if (worldX < L1_PAID_BOUNDS.xMin) return false;
    if (worldZ < L1_PAID_BOUNDS.northEastIndent.worldZMax) {
        return worldX <= L1_PAID_BOUNDS.northEastIndent.xMax;
    }
    return worldX <= L1_PAID_BOUNDS.xMax;
}

export const L1_PAID_TOILET_BOX = {
    cz: -4,
    x: -4.85,
    z: -2.3,
    sx: 2.1, // x ∈ [-5.90, -3.80], flush inside West Paid wall x = -6.0
    sy: 3,
    sz: 3.5, // z ∈ [-4.05, -0.55], flush inside North Paid partition z = -4.2
    facing: '+x', // Opens EAST directly into North Paid Lobby
    worldZMin: -100.05,
    worldZMax: -96.55,
};

export const L1_LIFT_SHAFT = {
    cz: -1,
    x: 0,
    z: 0,
    sx: 4.1, // x ∈ [-2.05, +2.05] — rotated 90° so translucent mint-glass flanks face ±X
    sy: CEILING_HEIGHT,
    sz: 3.5, // z ∈ [-1.75, +1.75] — semi-glazed lift doors face SOUTH (+Z) & NORTH (-Z) matching L2/L3
    doorFaces: ['+z', '-z'],
    primaryDoorFace: '+z',
};

export const L1_STREET_LIFT_ALCOVE = {
    cz: -4,
    x: -10.35,
    z: -6.6,
    sx: 0.9, // x ∈ [-10.80, -9.90], clear of West Unpaid Corridor (x = -8.4)
    sy: CEILING_HEIGHT,
    sz: 3.2, // z ∈ [-8.2, -5.0], North of Exit A portal (z ∈ [-2.2, +2.2])
    facing: '+x',
    label: 'Exit A Street Lift — Fife St / Nathan Rd',
    postBoxPos: { x: -10.4, z: -4.1 },
};

// Two circular/oval curved yellow-band Customer Service Centres straddling the East Paid/Unpaid boundary (x = +6.0).
export const L1_CSC_BOOTHS = [
    {
        id: 'csc_central_east',
        cz: -1,
        x: 6.1,
        z: -5.5,
        sx: 2.2, // x ∈ [+5.0, +7.2]
        sy: 2.65,
        sz: 2.4, // z ∈ [-6.7, -4.3]
        shape: 'circular',
        label: 'Central-East CSC (beside 3-Level Lift)',
        hasInfoTotem: true,
        totemPos: { x: 5.55, z: -3.6 },
    },
    {
        id: 'csc_argyle_main',
        cz: 1,
        x: 5.6,
        z: 4.5,
        sx: 2.2, // x ∈ [+4.5, +6.7]
        sy: 2.65,
        sz: 3.2, // z ∈ [+2.9, +6.1]
        shape: 'oval',
        label: 'Main South-Central Argyle CSC (beside AED & Exits C/D)',
        hasAed: true,
        aedPos: { x: 6, z: 2.62 },
    },
];

// Freestanding NE Ticket+AVM Island (leaving 1.14 m walk/lean strip behind against red enamel wall)
// plus 3 compact wall banks matching mok_layout_official.png.
export const L1_TICKET_BANKS = [
    {
        id: 'ticket_ne_island',
        cz: -3,
        x: 9.35, // x ∈ [+9.04, +9.66], leaving 1.14 m behind against x = +10.8 wall & clear of x = +8.4
        z: -8.6,
        sx: 0.62,
        sy: 1.85,
        sz: 4.6, // z ∈ [-10.9, -6.3]
        freestanding: true,
        facing: '-x',
        units: ['ticket', 'avm', 'ticket', 'avm', 'ticket'],
    },
    {
        id: 'ticket_west_central',
        cz: 0,
        x: -10.45,
        z: 4.5,
        sx: 0.65,
        sy: 1.85,
        sz: 3.8, // z ∈ [+2.6, +6.4]
        freestanding: false,
        facing: '+x',
        units: ['ticket', 'avm', 'ticket', 'avm'],
    },
    {
        id: 'ticket_argyle_east',
        cz: 2,
        x: 10.45,
        z: -7.6,
        sx: 0.65,
        sy: 1.85,
        sz: 3.8, // z ∈ [-9.5, -5.7], North of Exit D opening
        freestanding: false,
        facing: '-x',
        units: ['ticket', 'avm', 'ticket', 'avm'],
    },
    {
        id: 'ticket_south_e',
        cz: 3,
        x: 10.45,
        z: 1.5,
        sx: 0.65,
        sy: 1.85,
        sz: 3.8, // z ∈ [-0.4, +3.4], in South Unpaid Hall
        freestanding: false,
        facing: '-x',
        units: ['ticket', 'avm', 'ticket', 'avm'],
    },
];

// Four authentic Unpaid-Only shop & banking clusters (ZERO shops inside Paid Area).
export const L1_SHOP_PLACEMENTS = [
    // Cluster 1 — NE Unpaid (cz = -3..-2, +X): BOC/Jetco ATM + 2 East shops (鴻福堂)
    { id: 'atm_boc_ne', cz: -3, side: 1, x: 10.42, z: 1.5, sx: 0.72, sy: 1.85, sz: 3, visualHeight: 2.4, kind: 'atm_boc', tenant: 'boc_jetco', cluster: 'ne_unpaid' },
    { id: 'shop_ne_hung_fook_tong', cz: -2, side: 1, x: 10.42, z: -6.5, sx: 0.72, sy: 1.85, sz: 4.4, visualHeight: 2.55, kind: 'shopfront', tenant: 'hung_fook_tong', cluster: 'ne_unpaid' },
    { id: 'shop_ne_bakery', cz: -2, side: 1, x: 10.42, z: -1.5, sx: 0.72, sy: 1.85, sz: 4.4, visualHeight: 2.55, kind: 'shopfront', tenant: 'kiosk_bakery', cluster: 'ne_unpaid' },

    // Cluster 2 — West Unpaid (cz = -2..-1, -X): 6 recessed West shops (北京同仁堂, POP POP RANGERS, etc.)
    { id: 'shop_w_1', cz: -2, side: -1, x: -10.42, z: -7.5, sx: 0.72, sy: 1.85, sz: 4.2, visualHeight: 2.55, kind: 'shopfront', tenant: 'herbal_pharmacy', cluster: 'west_unpaid' },
    { id: 'shop_w_2', cz: -2, side: -1, x: -10.42, z: -2.5, sx: 0.72, sy: 1.85, sz: 4.2, visualHeight: 2.55, kind: 'shopfront', tenant: 'tong_ren_tang', cluster: 'west_unpaid' },
    { id: 'shop_w_3', cz: -2, side: -1, x: -10.42, z: 2.5, sx: 0.72, sy: 1.85, sz: 4.2, visualHeight: 2.55, kind: 'shopfront', tenant: 'pop_pop_rangers', cluster: 'west_unpaid' },
    { id: 'shop_w_4', cz: -2, side: -1, x: -10.42, z: 7.5, sx: 0.72, sy: 1.85, sz: 4.2, visualHeight: 2.55, kind: 'shopfront', tenant: 'kiosk_cosmetics', cluster: 'west_unpaid' },
    { id: 'shop_w_5', cz: -1, side: -1, x: -10.42, z: -5, sx: 0.72, sy: 1.85, sz: 4.4, visualHeight: 2.55, kind: 'shopfront', tenant: 'kiosk_snacks', cluster: 'west_unpaid' },
    { id: 'shop_w_6', cz: -1, side: -1, x: -10.42, z: 0.5, sx: 0.72, sy: 1.85, sz: 4.4, visualHeight: 2.55, kind: 'shopfront', tenant: 'kiosk_convenience', cluster: 'west_unpaid' },

    // Cluster 3 — Argyle SE Unpaid (cz = +1..+3, +X): Hang Seng 4-bay ATM + 4 SE shops (7-ELEVEN, 美心西餅)
    { id: 'bank_hang_seng', cz: 1, side: 1, x: 10.42, z: 0, sx: 0.72, sy: 1.85, sz: 5.4, visualHeight: 2.55, kind: 'bank_hangseng', tenant: 'hang_seng_bank', cluster: 'argyle_se_unpaid' },
    { id: 'shop_se_711', cz: 1, side: 1, x: 10.42, z: 6.2, sx: 0.72, sy: 1.85, sz: 4.4, visualHeight: 2.55, kind: 'shopfront', tenant: 'seven_eleven', cluster: 'argyle_se_unpaid' },
    { id: 'shop_se_maxims', cz: 2, side: 1, x: 10.42, z: 5.2, sx: 0.72, sy: 1.85, sz: 4, visualHeight: 2.55, kind: 'shopfront', tenant: 'maxims_cakes', cluster: 'argyle_se_unpaid' },
    { id: 'shop_se_3', cz: 2, side: 1, x: 10.42, z: 9.6, sx: 0.72, sy: 1.85, sz: 4, visualHeight: 2.55, kind: 'shopfront', tenant: 'kiosk_herbal', cluster: 'argyle_se_unpaid' },
    { id: 'shop_se_4', cz: 3, side: 1, x: 10.42, z: -7.5, sx: 0.72, sy: 1.85, sz: 4.4, visualHeight: 2.55, kind: 'shopfront', tenant: 'kiosk_retail', cluster: 'argyle_se_unpaid' },

    // Cluster 4 — South Exit E Unpaid (cz = +3..+4, clear of Exit E1 & E2 portals)
    { id: 'shop_e_se_1', cz: 3, side: 1, x: 10.42, z: 7.4, sx: 0.72, sy: 1.85, sz: 4.4, visualHeight: 2.55, kind: 'shopfront', tenant: 'kiosk_bakery', cluster: 'south_e_unpaid' },
    { id: 'shop_e_sw_1', cz: 3, side: -1, x: -10.42, z: 5.5, sx: 0.72, sy: 1.85, sz: 4.4, visualHeight: 2.55, kind: 'shopfront', tenant: 'seven_eleven', cluster: 'south_e_unpaid' },
    { id: 'shop_e_nw', cz: 4, side: -1, x: -10.42, z: -6.8, sx: 0.72, sy: 1.85, sz: 4.4, visualHeight: 2.55, kind: 'shopfront', tenant: 'maxims_cakes', cluster: 'south_e_unpaid' },
    { id: 'shop_e_ne', cz: 4, side: 1, x: 10.42, z: -6.8, sx: 0.72, sy: 1.85, sz: 4.4, visualHeight: 2.55, kind: 'shopfront', tenant: 'kiosk_snacks', cluster: 'south_e_unpaid' },
    { id: 'shop_e_sw_2', cz: 4, side: -1, x: -10.42, z: 6.4, sx: 0.72, sy: 1.85, sz: 4.2, visualHeight: 2.55, kind: 'shopfront', tenant: 'kiosk_retail', cluster: 'south_e_unpaid' },
    { id: 'shop_e_se_2', cz: 4, side: 1, x: 10.42, z: 6.4, sx: 0.72, sy: 1.85, sz: 4.2, visualHeight: 2.55, kind: 'shopfront', tenant: 'kiosk_herbal', cluster: 'south_e_unpaid' },
];

// 8 perimeter C3025 fare-gate banks totaling 49 gates (official Mong Kok spec),
// each with at least one 1.36 m wide accessible lane (>= 1.25 m, smooth for PLAYER_RADIUS = 0.50 m).
export const L1_FARE_GATE_BANKS = [
    {
        id: 'bank_1_ne',
        cz: -3,
        orientation: 'ew',
        axisCoord: -4,
        spanMin: 2.25,
        spanMax: 6.09,
        depth: 1.6,
        wideLanes: [3.65],
        wideClear: 1.36,
        gateCount: 5,
        entryDir: '+z',
        label: 'North-East Entry Bank #1 (c29-c34)',
    },
    {
        id: 'bank_2_mid_east',
        cz: -2,
        orientation: 'ns',
        axisCoord: 6,
        spanMin: 1.5,
        spanMax: 6.3,
        depth: 1.6,
        wideLanes: [3.75],
        wideClear: 1.36,
        gateCount: 4,
        entryDir: '-x',
        label: 'Mid-East Bank #2',
    },
    {
        id: 'bank_3_nw',
        cz: -3,
        orientation: 'ns',
        axisCoord: -6,
        spanMin: -6.6,
        spanMax: 6.6,
        depth: 1.6,
        wideLanes: [0],
        wideClear: 1.36,
        gateCount: 10,
        entryDir: '+x',
        label: 'North-West Long Bank #3',
    },
    {
        id: 'bank_4_central_east',
        cz: 0,
        orientation: 'ns',
        axisCoord: 6,
        spanMin: -5.8,
        spanMax: 1,
        depth: 1.6,
        wideLanes: [-2.4],
        wideClear: 1.36,
        gateCount: 5,
        entryDir: '-x',
        label: 'Central-East Bank #4',
    },
    {
        id: 'bank_5_central_west',
        cz: 0,
        orientation: 'ns',
        axisCoord: -6,
        spanMin: -6,
        spanMax: 0.8,
        depth: 1.6,
        wideLanes: [-2.6],
        wideClear: 1.36,
        gateCount: 6,
        entryDir: '+x',
        label: 'Central-West Bank #5 (c54)',
    },
    {
        id: 'bank_6_argyle_east',
        cz: 2,
        orientation: 'ns',
        axisCoord: 6,
        spanMin: -6,
        spanMax: 0,
        depth: 1.6,
        wideLanes: [-3],
        wideClear: 1.36,
        gateCount: 5,
        entryDir: '-x',
        label: 'Argyle-East Bank #6 (Exit D)',
    },
    {
        id: 'bank_7_argyle_west',
        cz: 2,
        orientation: 'ns',
        axisCoord: -6,
        spanMin: -6,
        spanMax: 0,
        depth: 1.6,
        wideLanes: [-3],
        wideClear: 1.36,
        gateCount: 5,
        entryDir: '+x',
        label: 'Argyle-West Bank #7 (Exit C)',
    },
    {
        id: 'bank_8_south_end',
        cz: 3,
        orientation: 'ew',
        axisCoord: -5.5,
        spanMin: -6.09,
        spanMax: 6.09,
        depth: 1.6,
        wideLanes: [-3.65, 3.65],
        wideClear: 1.36,
        gateCount: 9,
        entryDir: '-z',
        label: 'South-End Closing Bank #8 (Exit E)',
    },
];

// Watertight perimeter barriers connecting all 8 fare-gate banks & 2 East CSC booths:
// East boundary uses perforated brushed-stainless panels (c33-c45); West boundary uses 3-bar tubular railings (c35, c48-c54).
export const L1_BARRIER_SEGMENTS = [
    // cz = -4: North Paid closing partition + NW Paid Toilets West wall + West 3-bar rail + NE Car 1 service core wall
    { cz: -4, orientation: 'ew', xMin: -6.09, xMax: 2.45, zMin: -4.3, zMax: -4.1, height: CEILING_HEIGHT, style: 'solid_partition' },
    { cz: -4, orientation: 'ns', xMin: -6.09, xMax: -5.91, zMin: -4.1, zMax: -0.55, height: CEILING_HEIGHT, style: 'solid_partition' },
    { cz: -4, orientation: 'ns', xMin: -6.09, xMax: -5.91, zMin: -0.55, zMax: 12, height: 1.1, style: 'three_bar_rail' },
    { cz: -4, orientation: 'ns', xMin: 2.25, xMax: 2.45, zMin: -4.1, zMax: 7.5, height: CEILING_HEIGHT, style: 'service_wall' },
    { cz: -4, orientation: 'ns', xMin: 2.25, xMax: 2.45, zMin: 7.5, zMax: 12, height: 1.1, style: 'perforated_steel' },

    // cz = -3: NE indent meeting Bank #1 + East perforated fence + West 3-bar rail flanking Bank #3
    { cz: -3, orientation: 'ns', xMin: 2.25, xMax: 2.45, zMin: -12, zMax: -4.8, height: 1.1, style: 'perforated_steel' },
    { cz: -3, orientation: 'ns', xMin: 5.91, xMax: 6.09, zMin: -3.2, zMax: 12, height: 1.1, style: 'perforated_steel' },
    { cz: -3, orientation: 'ns', xMin: -6.09, xMax: -5.91, zMin: -12, zMax: -6.6, height: 1.1, style: 'three_bar_rail' },
    { cz: -3, orientation: 'ns', xMin: -6.09, xMax: -5.91, zMin: 6.6, zMax: 12, height: 1.1, style: 'three_bar_rail' },

    // cz = -2: West 3-bar rail fronting 6 West shops + East perforated fence flanking Bank #2
    { cz: -2, orientation: 'ns', xMin: -6.09, xMax: -5.91, zMin: -12, zMax: 12, height: 1.1, style: 'three_bar_rail' },
    { cz: -2, orientation: 'ns', xMin: 5.91, xMax: 6.09, zMin: -12, zMax: 1.5, height: 1.1, style: 'perforated_steel' },
    { cz: -2, orientation: 'ns', xMin: 5.91, xMax: 6.09, zMin: 6.3, zMax: 12, height: 1.1, style: 'perforated_steel' },

    // cz = -1: West 3-bar rail + East perforated fence meeting Central-East Circular CSC (z ∈ [-6.7, -4.3])
    { cz: -1, orientation: 'ns', xMin: -6.09, xMax: -5.91, zMin: -12, zMax: 12, height: 1.1, style: 'three_bar_rail' },
    { cz: -1, orientation: 'ns', xMin: 5.91, xMax: 6.09, zMin: -12, zMax: -6.7, height: 1.1, style: 'perforated_steel' },
    { cz: -1, orientation: 'ns', xMin: 5.91, xMax: 6.09, zMin: -4.3, zMax: 12, height: 1.1, style: 'perforated_steel' },

    // cz = 0: West 3-bar rail flanking Bank #5 (c54) + East perforated fence flanking Bank #4
    { cz: 0, orientation: 'ns', xMin: -6.09, xMax: -5.91, zMin: -12, zMax: -6, height: 1.1, style: 'three_bar_rail' },
    { cz: 0, orientation: 'ns', xMin: -6.09, xMax: -5.91, zMin: 0.8, zMax: 12, height: 1.1, style: 'three_bar_rail' },
    { cz: 0, orientation: 'ns', xMin: 5.91, xMax: 6.09, zMin: -12, zMax: -5.8, height: 1.1, style: 'perforated_steel' },
    { cz: 0, orientation: 'ns', xMin: 5.91, xMax: 6.09, zMin: 1, zMax: 12, height: 1.1, style: 'perforated_steel' },

    // cz = +1: West 3-bar rail + East perforated fence meeting Argyle AED pillar (z = 2.62) & Main Oval CSC (z ∈ [+2.9, +6.1])
    { cz: 1, orientation: 'ns', xMin: -6.09, xMax: -5.91, zMin: -12, zMax: 12, height: 1.1, style: 'three_bar_rail' },
    { cz: 1, orientation: 'ns', xMin: 5.91, xMax: 6.09, zMin: -12, zMax: 2.34, height: 1.1, style: 'perforated_steel' },
    { cz: 1, orientation: 'ns', xMin: 5.91, xMax: 6.09, zMin: 6.1, zMax: 12, height: 1.1, style: 'perforated_steel' },

    // cz = +2: West 3-bar rail flanking Bank #7 (Exit C) + East perforated fence flanking Bank #6 (Exit D)
    { cz: 2, orientation: 'ns', xMin: -6.09, xMax: -5.91, zMin: -12, zMax: -6, height: 1.1, style: 'three_bar_rail' },
    { cz: 2, orientation: 'ns', xMin: -6.09, xMax: -5.91, zMin: 0, zMax: 12, height: 1.1, style: 'three_bar_rail' },
    { cz: 2, orientation: 'ns', xMin: 5.91, xMax: 6.09, zMin: -12, zMax: -6, height: 1.1, style: 'perforated_steel' },
    { cz: 2, orientation: 'ns', xMin: 5.91, xMax: 6.09, zMin: 0, zMax: 12, height: 1.1, style: 'perforated_steel' },

    // cz = +3: Paid Area North stub closing cleanly into South-End Bank #8 (z = -5.5, north edge -6.3)
    { cz: 3, orientation: 'ns', xMin: -6.09, xMax: -5.91, zMin: -12, zMax: -6.3, height: 1.1, style: 'three_bar_rail' },
    { cz: 3, orientation: 'ns', xMin: 5.91, xMax: 6.09, zMin: -12, zMax: -6.3, height: 1.1, style: 'perforated_steel' },
];

// Transverse East-West L1 luminaire grid matching the 90°-corrected aluminum slatted concourse ceiling.
export const L1_CEILING_LIGHT_GRID = {
    xBays: [-7.8, -2.6, 2.6, 7.8],
    luminaireZRows: [-10.5, -7.5, -4.5, -1.5, 1.5, 4.5, 7.5, 10.5],
    fixtureZRows: [-9, -3, 3, 9],
    pitchZ: 3,
};

export function getFareGateSolidSegments(bank) {
    const halfClear = bank.wideClear / 2;
    const sortedLanes = [...bank.wideLanes].sort((a, b) => a - b);
    const segments = [];
    let cursor = bank.spanMin;
    for (const laneCenter of sortedLanes) {
        const segEnd = laneCenter - halfClear;
        if (segEnd - cursor > 0.05) {
            segments.push({ min: cursor, max: segEnd, len: segEnd - cursor, mid: (cursor + segEnd) / 2 });
        }
        cursor = laneCenter + halfClear;
    }
    if (bank.spanMax - cursor > 0.05) {
        segments.push({ min: cursor, max: bank.spanMax, len: bank.spanMax - cursor, mid: (cursor + bank.spanMax) / 2 });
    }
    return segments;
}

function addL1FareGateBankBlocks(blocks, cz) {
    const gateHeight = 1.05;
    for (const bank of L1_FARE_GATE_BANKS) {
        if (bank.cz !== cz) continue;
        for (const seg of getFareGateSolidSegments(bank)) {
            if (bank.orientation === 'ew') {
                blocks.push(makeBlock(seg.mid, Y_L1, bank.axisCoord, seg.len, gateHeight, bank.depth, 'fare_gates', 'L1'));
            } else {
                blocks.push(makeBlock(bank.axisCoord, Y_L1, seg.mid, bank.depth, gateHeight, seg.len, 'fare_gates', 'L1'));
            }
        }
    }
}

function addL1BarrierBlocks(blocks, cz) {
    for (const seg of L1_BARRIER_SEGMENTS) {
        if (seg.cz !== cz) continue;
        const cx = (seg.xMin + seg.xMax) / 2;
        const czPos = (seg.zMin + seg.zMax) / 2;
        blocks.push(makeBlock(cx, Y_L1, czPos, seg.xMax - seg.xMin, seg.height, seg.zMax - seg.zMin, 'paid_barrier', 'L1'));
    }
}

function addL1LandmarkBlocks(blocks, cz) {
    if (cz === L1_PAID_TOILET_BOX.cz) {
        const t = L1_PAID_TOILET_BOX;
        blocks.push(makeBlock(t.x, Y_L1, t.z, t.sx, t.sy, t.sz, 'public_toilets', 'L1'));
    }
    if (cz === L1_STREET_LIFT_ALCOVE.cz) {
        const s = L1_STREET_LIFT_ALCOVE;
        blocks.push(makeBlock(s.x, Y_L1, s.z, s.sx, s.sy, s.sz, 'street_lift', 'L1'));
    }
    if (cz === L1_LIFT_SHAFT.cz) {
        const l = L1_LIFT_SHAFT;
        blocks.push(makeBlock(l.x, Y_L1, l.z, l.sx, l.sy, l.sz, 'lift_shaft', 'L1'));
    }
    for (const csc of L1_CSC_BOOTHS) {
        if (csc.cz === cz) {
            blocks.push(makeBlock(csc.x, Y_L1, csc.z, csc.sx, csc.sy, csc.sz, 'customer_service', 'L1'));
            if (csc.hasAed && csc.aedPos) {
                blocks.push(makeBlock(csc.aedPos.x, Y_L1, csc.aedPos.z, 0.36, 1.9, 0.54, 'paid_barrier', 'L1'));
            }
        }
    }
    for (const bank of L1_TICKET_BANKS) {
        if (bank.cz === cz) {
            blocks.push(makeBlock(bank.x, Y_L1, bank.z, bank.sx, bank.sy, bank.sz, 'ticket_bank', 'L1'));
        }
    }
    for (const shop of L1_SHOP_PLACEMENTS) {
        if (shop.cz === cz) {
            blocks.push(makeBlock(shop.x, Y_L1, shop.z, shop.sx, shop.sy, shop.sz, shop.kind, 'L1'));
        }
    }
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

function addConcourseDeckBlocks(blocks, cz) {
    addConcoursePerimeterWalls(blocks, cz);

    // Concourse structural crimson/two-tone column grid at x = ±5.4, z = ±8
    for (const px of [-5.4, 5.4]) {
        for (const pz of [-8, 8]) {
            blocks.push(makeBlock(px, Y_L1, pz, PILLAR_SIZE_X, CEILING_HEIGHT, PILLAR_SIZE_Z, 'pillar', 'L1'));
        }
    }

    addL1BarrierBlocks(blocks, cz);
    addL1FareGateBankBlocks(blocks, cz);
    addL1LandmarkBlocks(blocks, cz);
}

function addExitSubwayBlocks(blocks, cx) {
    const dir = cx; // -1 for West exits (A, C, E1); +1 for East exits (B, D, E2)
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

    addPlatformDeckBlocks(blocks, cz, Y_L3);
    addPlatformDeckBlocks(blocks, cz, Y_L2);
    addConcourseDeckBlocks(blocks, cz);
    addVerticalLinkSideBlocks(blocks, cz);
    return blocks;
}

function addLinkFixtures(fixtures, link, floorY) {
    if (Math.abs(link.fromY - floorY) > 0.01) return;
    const isEnclosedStair = link.kind === 'stairwell';
    const isStair = isEnclosedStair || link.kind === 'open_stair';
    const linkMidX = (link.xMin + link.xMax) / 2;
    let fracs = isExpressLink(link) ? [0.12, 0.32, 0.52, 0.72, 0.9] : [0.22, 0.52, 0.82];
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
        // Through-car lift vestibule opens South (+Z) on L2 and North (-Z) on L3;
        // mirror vestibule downlights & rear bulkhead wash to match each floor's lift portal.
        const liftSign = floorY === Y_L2 ? 1 : -1;
        fixtures.push(
            { x: -3.2, y: floorY + 2.92, z: -3.4, intensity: 0.5, kind: 'core_wash' },
            { x: 3.2, y: floorY + 2.92, z: 3.4, intensity: 0.64, kind: 'core_wash' },
            { x: liftSign * 0.4, y: floorY + 2.92, z: liftSign * 6.6, intensity: 0.92, kind: 'core_wash' },
            { x: liftSign * 2.1, y: floorY + 2.92, z: liftSign * 6.3, intensity: 0.78, kind: 'core_wash' },
            { x: 0, y: floorY + 2.92, z: -liftSign * 6.8, intensity: 0.64, kind: 'core_wash' },
        );
    }
    for (const link of links) {
        addLinkFixtures(fixtures, link, floorY);
    }
}

function addConcourseFixtures(fixtures, cz) {
    // Aligned with transverse East-West aluminum slatted ceiling luminaire rows (3.0 m rhythm, 6.0 m fixture pitch).
    for (const fz of L1_CEILING_LIGHT_GRID.fixtureZRows) {
        for (const fx of L1_CEILING_LIGHT_GRID.xBays) {
            fixtures.push({ x: fx, y: Y_L1 + 2.94, z: fz, intensity: 0.68, kind: 'concourse' });
        }
    }
    for (const opening of getExitOpenings(0, cz)) {
        fixtures.push({ x: opening.side * 11.2, y: Y_L1 + 2.94, z: 0, intensity: 0.76, kind: 'exit_portal' });
    }
}

function addExitSubwayFixtures(fixtures, cx) {
    const dir = cx;
    for (const outwardX of [-9.5, -5, -0.5, 4, 7.5]) {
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
        return { x: 2.07, y: Y_L3 + 1.48, z: -1.2, nx: 1, nz: 0 };
    }
    if (archetype === 'outside') {
        return { x: 0, y: 1.48, z: 0, nx: 0, nz: 1 };
    }
    if (cz === 2) {
        return { x: -3.2, y: Y_L2 + 1.48, z: 0, nx: -1, nz: 0 };
    }
    // Mount on outward face of West platform column (-3.3, 0) facing into the unobstructed x = -5.0 aisle
    const floorY = (cz === -3 || cz === 3) ? Y_L2 : Y_L3;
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

function evalLinkSurfaceY(link, worldZ) {
    const { wzStart, wzEnd } = getLinkWorldZ(link);
    if (link.kind === 'stairwell') {
        return sampleStairwellHeight(link, worldZ - link.cz * CHUNK_SIZE);
    }
    const span = wzEnd - wzStart;
    const t = Math.max(0, Math.min(1, (worldZ - wzStart) / span));
    return link.fromY + t * (link.toY - link.fromY);
}

function sampleVerticalLinkHeight(worldX, worldZ, currentY) {
    let bestY = null;
    let bestDist = Infinity;
    for (const link of VERTICAL_LINKS) {
        const { wzMin, wzMax } = getLinkWorldZ(link);
        if (worldX < link.xMin - 0.15 || worldX > link.xMax + 0.15) continue;
        if (worldZ < wzMin || worldZ > wzMax) continue;
        const surfaceY = evalLinkSurfaceY(link, worldZ);
        const dist = Math.abs(surfaceY - currentY);
        if (dist <= 2.1 && dist < bestDist) {
            bestDist = dist;
            bestY = surfaceY;
        }
    }
    return bestY;
}

// Multi-floor ground height sampler across L3 (0.0 m), L2 (4.6 m), L1 (9.2 m),
// all 14 walkable escalators/stairwells (including direct 9.2 m L3 -> L1 express escalators), and L1 street exit subway stairs.
export function groundHeightAt(worldX, worldZ, currentY = 0) {
    if (!Number.isFinite(worldX) || !Number.isFinite(worldZ)) return 0;
    const safeY = Number.isFinite(currentY) ? currentY : 0;
    const cx = Math.floor((worldX + HALF_CHUNK) / CHUNK_SIZE);
    const cz = Math.floor((worldZ + HALF_CHUNK) / CHUNK_SIZE);
    const localX = worldX - cx * CHUNK_SIZE;

    if (isStationSpine(cx, cz)) {
        const linkHeight = sampleVerticalLinkHeight(worldX, worldZ, safeY);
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
export {PILLAR_SIZE, PLENUM_HEIGHT, SLAB_THICKNESS, STAIR_MAX_HEIGHT, TRACK_WALL_X, TRANSFER_HALF_Z, CEILING_HEIGHT, CONCOURSE_HALF_WIDTH, EXIT_HALF_Z, FLOOR_PITCH} from '../mtr-kit/constants.js';
