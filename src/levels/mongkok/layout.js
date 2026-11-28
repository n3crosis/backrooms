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

    // Zone 2 — Car 1-3 North-Mid Inverted-V (∧) (cz = -3..-2, North of Lift)
    // Left leg: DIRECT L3 -> L1 EXPRESS ESCALATOR (Esc #3, 9.20 m rise / 16.0 m run, UP-South /, passing straight through L2 w/ parapet — f_07_22)
    {
        id: 'esc_nmid_express_l3_l1',
        cz: -2,
        fromY: Y_L3,
        toY: Y_L1,
        xMin: -0.95,
        xMax: 0.95,
        zStart: -16,
        zEnd: 0,
        kind: 'escalator',
        express: true,
    },
    // Right leg: L2 -> L1 Escalator (Esc #4, UP-North \), world z = -38.0 -> -46.0
    {
        id: 'esc_nmid_south_l2_l1',
        cz: -2,
        fromY: Y_L2,
        toY: Y_L1,
        xMin: -0.95,
        xMax: 0.95,
        zStart: 10,
        zEnd: 2,
        kind: 'escalator',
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
    // West: Stair #3 (UP-South /, world +17.5 -> +25.5); East: 2017 Esc #7 (UP-North \, world +31.5 -> +23.5)
    {
        id: 'stair_c2_l2_l1',
        cz: 1,
        fromY: Y_L2,
        toY: Y_L1,
        xMin: -1.95,
        xMax: -0.25,
        zStart: -6.5,
        zEnd: 1.5,
        kind: 'stairwell',
    },
    {
        id: 'esc_c2_2017_l2_l1',
        cz: 1,
        fromY: Y_L2,
        toY: Y_L1,
        xMin: 0.25,
        xMax: 1.95,
        zStart: 7.5,
        zEnd: -0.5,
        kind: 'escalator',
    },

    // Zone 4 — Car 6-7 South Stacked Inverted-V (∧) under Exit C / C4 (cz = +2)
    // Upper ∧ (L2 -> L1): Esc #8 (/, world +39 -> +47) & Esc #9 (\, world +57 -> +49)
    {
        id: 'esc_south_n_l2_l1',
        cz: 2,
        fromY: Y_L2,
        toY: Y_L1,
        xMin: -0.95,
        xMax: 0.95,
        zStart: -9,
        zEnd: -1,
        kind: 'escalator',
        stackedAbove: true,
    },
    {
        id: 'esc_south_s_l2_l1',
        cz: 2,
        fromY: Y_L2,
        toY: Y_L1,
        xMin: -0.95,
        xMax: 0.95,
        zStart: 9,
        zEnd: 1,
        kind: 'escalator',
        stackedAbove: true,
    },
    // Lower ∧ (L3 -> L2, VERTICALLY STACKED directly below Upper ∧): Esc #10 (/, world +39 -> +47) & Esc #11 (\, world +57 -> +49)
    {
        id: 'esc_south_n_l3_l2',
        cz: 2,
        fromY: Y_L3,
        toY: Y_L2,
        xMin: -0.95,
        xMax: 0.95,
        zStart: -9,
        zEnd: -1,
        kind: 'escalator',
        stackedBelow: true,
    },
    {
        id: 'esc_south_s_l3_l2',
        cz: 2,
        fromY: Y_L3,
        toY: Y_L2,
        xMin: -0.95,
        xMax: 0.95,
        zStart: 9,
        zEnd: 1,
        kind: 'escalator',
        stackedBelow: true,
    },
];

export function isExpressLink(link) {
    return Boolean(link.express) || Math.abs((link.toY - link.fromY) - FLOOR_PITCH * 2) < 0.05;
}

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

function addPlatformColumnBlocks(blocks, cz, floorY, floor, h) {
    // Twin rows of rectangular crimson mosaic structural columns at 8.0 m pitch
    // (Skip East column at (+3.3, 0) on L3 cz = -4 where the widened 0.78 m open-stair grey pier fronts Platform 4, matching f_08_06 / u_098)
    for (const pz of PILLAR_Z_POSITIONS) {
        blocks.push(makeBlock(-PILLAR_X, floorY, pz, PILLAR_SIZE_X, h, PILLAR_SIZE_Z, 'pillar', floor));
        if (!(cz === -4 && floorY === Y_L3 && pz === 0)) {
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
    // Central 5.4 x 11.6 m grey-mosaic 3-level through-car lift & utility core at cz = -1:
    // - L2 (Y_L2): lift opens South (+Z, z = +5.845); North face (z = -5.83) is the closed
    //   stainless + sea-green frosted glass bulkhead with 1 centered air cooler (p_19, p_20b).
    // - L3 (Y_L3): lift opens North (-Z, z = -5.845) into the open waiting hall flanked by
    //   2 portable air coolers against the North faces of the z = -8 columns (p_31, p_32, hd_21);
    //   South face (z = +5.83) is the closed rear core bulkhead (p_34b).
    // No station_kiosk exists on L2 or L3.
    blocks.push(makeBlock(0, floorY, 0, 5.4, h, 11.6, 'grey_core', floor));
    if (floorY === Y_L2) {
        blocks.push(makeBlock(0, floorY, -6.32, 0.84, 1.12, 0.52, 'air_cooler', floor));
    } else {
        blocks.push(
            makeBlock(-PILLAR_X, floorY, -8.88, 0.84, 1.12, 0.52, 'air_cooler', floor),
            makeBlock(PILLAR_X, floorY, -8.88, 0.84, 1.12, 0.52, 'air_cooler', floor),
        );
    }

    // Flanking crimson columns at z = ±8; inward benches sit only on the closed-bulkhead end
    // (z = -8 on L2 matching p_20b; z = +8 on L3 matching p_34b) so the open lift vestibules
    // (L2 South z = +5.85..+9.5 and L3 North z = -9.5..-5.85) stay completely clear.
    const closedEndPz = floorY === Y_L2 ? -8 : 8;
    for (const pz of [-8, 8]) {
        blocks.push(
            makeBlock(-PILLAR_X, floorY, pz, PILLAR_SIZE_X, h, PILLAR_SIZE_Z, 'pillar', floor),
            makeBlock(PILLAR_X, floorY, pz, PILLAR_SIZE_X, h, PILLAR_SIZE_Z, 'pillar', floor),
        );
        if (pz === closedEndPz) {
            blocks.push(
                makeBlock(-benchX, floorY, pz, 0.44, 0.45, 1, 'bench', floor),
                makeBlock(benchX, floorY, pz, 0.44, 0.45, 1, 'bench', floor),
            );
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
        makeBlock(-2.65, floorY, -1.25, 0.84, 1.12, 0.52, 'air_cooler', floor),
        makeBlock(PILLAR_X - PILLAR_SIZE_X / 2 - 0.14, floorY, -1.5, 0.14, 1, 1.85, 'railing', floor),
        // Exact hd_27 L3 grey-mosaic utility bulkhead + portable air cooler beside Express Esc #5
        makeBlock(-0.98, floorY, 7.82, 1.88, h, 2.65, 'utility_bulkhead', floor),
        makeBlock(-1.52, floorY, 9.48, 0.84, 1.12, 0.52, 'air_cooler', floor),
    );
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

    if (cz === -1) {
        addStationCoreDeckBlocks(blocks, floorY, floor, h);
        return;
    }

    addPlatformColumnBlocks(blocks, cz, floorY, floor, h);

    if (cz === 0 && floorY === Y_L3) {
        addHeroL3Blocks(blocks, floorY, floor, h);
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
        if (!isPointNearAnyLinkOnFloor(cz, bz, floorY, 1.5) && (bz === 0 || Math.abs(cz) <= 2)) {
            blocks.push(
                makeBlock(-benchX, floorY, bz, 0.44, 0.45, 1, 'bench', floor),
                makeBlock(benchX, floorY, bz, 0.44, 0.45, 1, 'bench', floor),
            );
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

    // L3 lower ascending half (s ∈ [0 .. 8 m]) — both sides enclosed on L3
    addClippedBlock(blocks, cz, leftX, Y_L3, wzStart, wzMid, sideThick, 1.85, 'escalator_balustrade');
    addClippedBlock(blocks, cz, rightX, Y_L3, wzStart, wzMid, sideThick, 1.85, 'escalator_balustrade');

    // L2 pass-through U-shaped 1.05 m grey-mosaic floor well parapet (s ∈ [1.4 .. 8.8 m])
    const wzNose = wzStart + dir * 1.4;
    const wzPassEnd = wzStart + dir * (halfRun + 0.8);
    addClippedBlock(blocks, cz, leftX, Y_L2, wzNose, wzPassEnd, sideThick, 1.25, 'escalator_parapet');
    addClippedBlock(blocks, cz, rightX, Y_L2, wzNose, wzPassEnd, sideThick, 1.25, 'escalator_parapet');
    addClippedBlock(blocks, cz, capX, Y_L2, wzNose - 0.12, wzNose + 0.12, capW, 1.25, 'escalator_parapet');

    // L2 upper rising half (s ∈ [8.0 .. 16.0 m]) + under-belly rear bulkhead below L1 comb-plate (clear of rider at y = 9.08 m)
    if (link.pairedSide !== 'east') {
        addClippedBlock(blocks, cz, leftX, Y_L2, wzMid, wzEnd, sideThick, 1.85, 'escalator_balustrade');
        addClippedBlock(blocks, cz, leftX, Y_L1, wzMid, wzEnd, sideThick, 1.25, 'escalator_parapet');
    }
    if (link.pairedSide !== 'west') {
        addClippedBlock(blocks, cz, rightX, Y_L2, wzMid, wzEnd, sideThick, 1.85, 'escalator_balustrade');
        addClippedBlock(blocks, cz, rightX, Y_L1, wzMid, wzEnd, sideThick, 1.25, 'escalator_parapet');
    }
    const wzRear = wzEnd - dir * 0.2;
    addClippedBlock(blocks, cz, capX, Y_L2, wzRear - 0.12, wzRear + 0.12, capW, SOFFIT_BOTTOM, 'escalator_balustrade');
    // L1 back parapet closing rear edge of L1 opening (s = 8.0 m; rider is 4.6 m below at L2 plane)
    const wzL1Back = wzMid - dir * 0.16;
    addClippedBlock(blocks, cz, capX, Y_L1, wzL1Back - 0.12, wzL1Back + 0.12, capW, 1.25, 'escalator_parapet');
}

function addStandardLinkBlocks(blocks, link, cz) {
    const sideThick = 0.24;
    const { wzStart, wzEnd, dir } = getLinkWorldZ(link);
    const leftX = link.xMin - 0.16;
    const rightX = link.xMax + 0.16;
    const isEnclosedStair = link.kind === 'stairwell';
    const isStair = isEnclosedStair || link.kind === 'open_stair';
    const lowerHeight = isEnclosedStair ? CEILING_HEIGHT : 1.85;
    const upperHeight = isEnclosedStair ? CEILING_HEIGHT : 1.25;
    const lowerKind = isStair ? 'stair_wall' : 'escalator_balustrade';
    const upperKind = isStair ? 'stair_parapet' : 'escalator_parapet';
    // Stacked-above flights trim lower side walls 0.2 m short of zEnd so L3->L2 riders exit freely at zEnd
    const lowerEnd = link.stackedAbove ? wzEnd - dir * 0.2 : wzEnd;

    if (link.pairedSide !== 'east') {
        addClippedBlock(blocks, cz, leftX, link.fromY, wzStart, lowerEnd, sideThick, lowerHeight, lowerKind);
        if (!link.stackedBelow) {
            addClippedBlock(blocks, cz, leftX, link.toY, wzStart, wzEnd, sideThick, upperHeight, upperKind);
        }
    }
    if (link.pairedSide !== 'west') {
        addClippedBlock(blocks, cz, rightX, link.fromY, wzStart, lowerEnd, sideThick, lowerHeight, lowerKind);
        if (!link.stackedBelow) {
            addClippedBlock(blocks, cz, rightX, link.toY, wzStart, wzEnd, sideThick, upperHeight, upperKind);
        }
    }
    if (isEnclosedStair && !link.stackedBelow) {
        const midX = (link.xMin + link.xMax) / 2;
        const width = link.xMax - link.xMin;
        const backZ = wzStart - dir * 0.16;
        addClippedBlock(blocks, cz, midX, link.toY, backZ - 0.12, backZ + 0.12, width + 0.44, CEILING_HEIGHT, 'stair_wall');
    }
    if (link.pairedSide === 'west') {
        addClippedBlock(blocks, cz, 0, link.fromY, wzStart, lowerEnd, sideThick, 1.85, 'stair_parapet');
        if (!link.stackedBelow) {
            addClippedBlock(blocks, cz, 0, link.toY, wzStart, wzEnd, sideThick, 1.15, 'stair_parapet');
        }
    }
    if (link.kind === 'open_stair') {
        const pierX = link.pairedSide === 'east' ? link.xMax + 0.45 : link.xMin - 0.45;
        const pierZ = wzStart - dir * 0.15;
        addClippedBlock(blocks, cz, pierX, link.fromY, pierZ - 0.31, pierZ + 0.31, 0.78, SOFFIT_BOTTOM, 'stair_pier');
    }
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
            makeBlock(-9.6, Y_L1, -6.6, 2.4, 3, 4.6, 'public_toilets', 'L1'),
            makeBlock(-shopX, Y_L1, 6.8, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
            makeBlock(shopX, Y_L1, 6.8, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
        );
        return;
    }

    if (archetype === 'station_north_gates') {
        addFareGateBankBlocks(blocks, -6);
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
        for (const sz of [-6, 6]) {
            blocks.push(
                makeBlock(-shopX, Y_L1, sz, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
                makeBlock(shopX, Y_L1, sz, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
            );
        }
        return;
    }

    if (archetype === 'station_south_gates') {
        addFareGateBankBlocks(blocks, 9.6, { westCsc: true });
        blocks.push(
            makeBlock(-7.8, Y_L1, 9.6, 3.6, 2.65, 2.1, 'customer_service', 'L1'),
            makeBlock(7.6, Y_L1, 5.2, 0.76, 1.88, 0.4, 'station_kiosk', 'L1'),
            makeBlock(-shopX, Y_L1, -6, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
            makeBlock(shopX, Y_L1, -6, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
            makeBlock(shopX, Y_L1, 5.6, 0.7, 1.85, 4.4, 'shopfront_bank', 'L1'),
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

    addPlatformDeckBlocks(blocks, cz, Y_L3);
    addPlatformDeckBlocks(blocks, cz, Y_L2);
    addConcourseDeckBlocks(blocks, cz, archetype);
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
