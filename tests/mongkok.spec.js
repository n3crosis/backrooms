import { test, expect } from '@playwright/test';
import * as THREE from 'three';
import { sampleFixtureIrradiance } from '../src/lighting.js';
import {
    FLOOR_PITCH,
    HALF_CHUNK,
    L1_CEILING_LIGHT_GRID,
    L1_CSC_BOOTHS,
    L1_FARE_GATE_BANKS,
    L1_LIFT_SHAFT,
    L1_PAID_BOUNDS,
    L1_PAID_TOILET_BOX,
    L1_SHOP_PLACEMENTS,
    L1_STREET_LIFT_ALCOVE,
    L1_TICKET_BANKS,
    STATION_MAX_CZ,
    STATION_MIN_CZ,
    VERTICAL_LINKS,
    Y_L1,
    Y_L2,
    Y_L3,
    getChunkArchetype,
    getChunkFixtures,
    getCollisionBlocks,
    getExitOpenings,
    getFareGateSolidSegments,
    getFloorOpenings,
    getPhoneSpot,
    groundHeightAt,
    isChunkLit,
    isPointInL1PaidArea,
} from '../src/levels/mongkok/layout.js';
import { createMongKokLightingContext } from '../src/levels/mongkok/chunk.js';

const PLAYER_RADIUS = 0.5;
const EXPECTED_SPINE_ARCHETYPES = [
    [-4, 'station_north_end'],
    [-3, 'station_north_gates'],
    [-2, 'station_north_mid'],
    [-1, 'station_core'],
    [0, 'station_hero'],
    [1, 'station_south_gates'],
    [2, 'station_argyle_hall'],
    [3, 'station_south_mid'],
    [4, 'station_south_end'],
];
const EXIT_CHUNKS = [
    { id: 'A', cx: -1, cz: -4, archetype: 'exit_a' },
    { id: 'B', cx: 1, cz: -4, archetype: 'exit_b' },
    { id: 'C', cx: -1, cz: 2, archetype: 'exit_c' },
    { id: 'D', cx: 1, cz: 2, archetype: 'exit_d' },
    { id: 'E1', cx: -1, cz: 4, archetype: 'exit_e' },
    { id: 'E2', cx: 1, cz: 4, archetype: 'exit_e' },
];

// 3D elevation-aware overlap matching runtime.js (player collision box spans [floorY + 0.075, floorY + 1.725]).
function overlapsAnyBlock3D(blocks, x, floorY, z, radius = PLAYER_RADIUS) {
    const playerMinY = floorY + 0.075;
    const playerMaxY = floorY + 1.725;
    return blocks.some((block) => {
        const blockMinY = block.y - block.sy / 2;
        const blockMaxY = block.y + block.sy / 2;
        return (
            Math.abs(x - block.x) < block.sx / 2 + radius &&
            Math.abs(z - block.z) < block.sz / 2 + radius &&
            playerMinY < blockMaxY &&
            playerMaxY > blockMinY
        );
    });
}

function assertL1CorridorsAndPaidSpines() {
    // Both East (+8.4) & West (-8.4) Unpaid Corridors are smoothly walkable end-to-end across all 9 chunks (cz = -4..+4).
    for (let cz = STATION_MIN_CZ; cz <= STATION_MAX_CZ; cz++) {
        const blocks = getCollisionBlocks(0, cz);
        const zStart = cz === STATION_MIN_CZ ? -9.5 : -11.5;
        const zEnd = cz === STATION_MAX_CZ ? 9.5 : 11.5;
        for (let z = zStart; z <= zEnd + 1e-6; z += 0.5) {
            expect(overlapsAnyBlock3D(blocks, L1_PAID_BOUNDS.westUnpaidCorridor.walkX, Y_L1, z)).toBe(false);
            expect(overlapsAnyBlock3D(blocks, L1_PAID_BOUNDS.eastUnpaidCorridor.walkX, Y_L1, z)).toBe(false);
        }
    }

    // North Unpaid Hall (cz = -4, z = -6.0 clear of z = -8 columns) links Exit A <-> Exit B;
    // South Unpaid Hall (cz = +4, z = 0) links Exit E1 <-> Exit E2.
    const northBlocks = getCollisionBlocks(0, -4);
    const southBlocks = getCollisionBlocks(0, 4);
    for (let x = -9; x <= 9; x += 0.5) {
        expect(overlapsAnyBlock3D(northBlocks, x, Y_L1, -6)).toBe(false);
        expect(overlapsAnyBlock3D(southBlocks, x, Y_L1, 0)).toBe(false);
    }

    // Central Paid Area spines (x = ±3.6) run continuously from cz = -4..+3 (and through Bank #1 & Bank #8 wide lanes).
    for (let cz = -3; cz <= 3; cz++) {
        const blocks = getCollisionBlocks(0, cz);
        for (let z = -11.5; z <= 11.5; z += 0.5) {
            expect(overlapsAnyBlock3D(blocks, L1_PAID_BOUNDS.paidSpines.westX, Y_L1, z)).toBe(false);
            expect(overlapsAnyBlock3D(blocks, L1_PAID_BOUNDS.paidSpines.eastX, Y_L1, z)).toBe(false);
        }
    }
    // Paid NW Toilets lobby & Car 1 North Paid concourse (cz = -4) stay cleanly accessible inside Paid Area.
    for (let z = 0.5; z <= 11.5; z += 0.5) {
        expect(overlapsAnyBlock3D(northBlocks, L1_PAID_BOUNDS.paidSpines.westX, Y_L1, z)).toBe(false);
    }
    expect(overlapsAnyBlock3D(northBlocks, -2.95, Y_L1, -2.3)).toBe(false);
}

function isInsideWideLane(cz, orientation, axisCoord, pos) {
    return L1_FARE_GATE_BANKS.some(
        (b) => b.cz === cz && b.orientation === orientation && Math.abs(b.axisCoord - axisCoord) < 0.2
            && b.wideLanes.some((lane) => Math.abs(pos - lane) <= b.wideClear / 2 + 0.05),
    );
}

function assertSingleFareGateBank(bank) {
    expect(bank.wideClear).toBeGreaterThanOrEqual(1.25);
    expect(bank.wideLanes.length).toBeGreaterThanOrEqual(1);
    const blocks = getCollisionBlocks(0, bank.cz);
    for (const lane of bank.wideLanes) {
        for (const lateral of [-0.1, 0, 0.1]) {
            for (const travel of [-0.8, 0, 0.8]) {
                const px = bank.orientation === 'ew' ? lane + lateral : bank.axisCoord + travel;
                const pz = bank.orientation === 'ew' ? bank.axisCoord + travel : lane + lateral;
                expect(overlapsAnyBlock3D(blocks, px, Y_L1, pz)).toBe(false);
            }
        }
    }
    for (const seg of getFareGateSolidSegments(bank)) {
        const gx = bank.orientation === 'ew' ? seg.mid : bank.axisCoord;
        const gz = bank.orientation === 'ew' ? bank.axisCoord : seg.mid;
        expect(overlapsAnyBlock3D(blocks, gx, Y_L1, gz, 0.05)).toBe(true);
    }
}

function assertL1FareGateBanks() {
    // 8 perimeter fare-gate banks totaling 49 gates (official Mong Kok spec), each with >= 1.25 m wide accessible lane(s).
    const totalGates = L1_FARE_GATE_BANKS.reduce((sum, bank) => sum + bank.gateCount, 0);
    expect(L1_FARE_GATE_BANKS).toHaveLength(8);
    expect(totalGates).toBe(49);
    for (const bank of L1_FARE_GATE_BANKS) {
        assertSingleFareGateBank(bank);
    }
}

function assertChunkSideBarriersWatertight(cz) {
    const blocks = getCollisionBlocks(0, cz);
    const zMin = cz === -4 ? -4 : -11.8;
    const zMax = cz === 3 ? -6.4 : 11.8;
    for (let z = zMin; z <= zMax; z += 0.4) {
        if (!isInsideWideLane(cz, 'ns', -6, z)) {
            expect(overlapsAnyBlock3D(blocks, -6, Y_L1, z, 0.05)).toBe(true);
        }
        const eastX = (cz === -4 || (cz === -3 && z < -4.8)) ? 2.35 : 6;
        const inBank1Depth = cz === -3 && z >= -4.8 && z <= -3.2;
        if (!inBank1Depth && !isInsideWideLane(cz, 'ns', eastX, z)) {
            expect(overlapsAnyBlock3D(blocks, eastX, Y_L1, z, 0.05)).toBe(true);
        }
    }
}

function assertL1PerimeterWatertight() {
    // Watertight perimeter check: every point along the Paid/Unpaid boundary is blocked unless inside a declared wide lane.
    const northBlocks = getCollisionBlocks(0, -4);
    for (let x = -5.8; x <= 2.2; x += 0.4) {
        expect(overlapsAnyBlock3D(northBlocks, x, Y_L1, -4.2, 0.05)).toBe(true);
    }
    const northGateBlocks = getCollisionBlocks(0, -3);
    for (let x = 2.4; x <= 5.8; x += 0.4) {
        if (!isInsideWideLane(-3, 'ew', -4, x)) {
            expect(overlapsAnyBlock3D(northGateBlocks, x, Y_L1, -4, 0.05)).toBe(true);
        }
    }
    const southMidBlocks = getCollisionBlocks(0, 3);
    for (let x = -5.8; x <= 5.8; x += 0.4) {
        if (!isInsideWideLane(3, 'ew', -5.5, x)) {
            expect(overlapsAnyBlock3D(southMidBlocks, x, Y_L1, -5.5, 0.05)).toBe(true);
        }
    }
    for (let cz = -4; cz <= 3; cz++) {
        assertChunkSideBarriersWatertight(cz);
    }
}

const L1_INTERIOR_KINDS = new Set([
    'paid_barrier',
    'fare_gates',
    'public_toilets',
    'street_lift',
    'lift_shaft',
    'customer_service',
    'ticket_bank',
    'shopfront',
    'atm_boc',
    'bank_hangseng',
]);

function assertL1InteriorBlocksDisjoint() {
    for (let cz = STATION_MIN_CZ; cz <= STATION_MAX_CZ; cz++) {
        const l1Blocks = getCollisionBlocks(0, cz).filter((b) => b.floor === 'L1');
        for (const item of l1Blocks) {
            if (!L1_INTERIOR_KINDS.has(item.kind)) continue;
            const overlapsAny = l1Blocks.some((other) => other !== item && blocksOverlap3D(item, other));
            expect(overlapsAny).toBe(false);
        }
    }
}

function assertL1LandmarksAndPaidZones() {
    // EVERY L1 escalator & stair landing (including Zone 1 Car 1 & Zone 4 South cz=+2!) lands strictly inside Paid Area.
    const l1Links = VERTICAL_LINKS.filter((link) => Math.abs(link.toY - Y_L1) < 0.05);
    expect(l1Links).toHaveLength(10);
    for (const link of l1Links) {
        const midX = (link.xMin + link.xMax) / 2;
        const landingWorldZ = link.cz * 24 + link.zEnd;
        expect(isPointInL1PaidArea(midX, landingWorldZ)).toBe(true);
    }

    // Paid Public Toilets sit inside NW Paid Area (cz = -4), NOT Unpaid Hall, while Exit A Street Lift sits in Unpaid NW.
    expect(isPointInL1PaidArea(L1_PAID_TOILET_BOX.x, L1_PAID_TOILET_BOX.cz * 24 + L1_PAID_TOILET_BOX.z)).toBe(true);
    expect(L1_PAID_TOILET_BOX.facing).toBe('+x');
    expect(isPointInL1PaidArea(L1_STREET_LIFT_ALCOVE.x, L1_STREET_LIFT_ALCOVE.cz * 24 + L1_STREET_LIFT_ALCOVE.z)).toBe(false);

    // ZERO shops or ATMs inside Paid Area — all 4 retail/bank clusters sit strictly in Unpaid zones.
    expect(L1_SHOP_PLACEMENTS.length).toBeGreaterThanOrEqual(18);
    for (const shop of L1_SHOP_PLACEMENTS) {
        expect(isPointInL1PaidArea(shop.x, shop.cz * 24 + shop.z)).toBe(false);
    }

    // Rotated L1 Lift Shaft (cz = -1): doors face ±Z matching L2/L3 with unobstructed North/South vestibules.
    expect(L1_LIFT_SHAFT.doorFaces).toEqual(['+z', '-z']);
    const coreBlocks = getCollisionBlocks(0, -1);
    expect(overlapsAnyBlock3D(coreBlocks, 0, Y_L1, 0)).toBe(true);
    expect(overlapsAnyBlock3D(coreBlocks, 0, Y_L1, 2.8)).toBe(false);
    expect(overlapsAnyBlock3D(coreBlocks, 0, Y_L1, -2.8)).toBe(false);

    // TWO curved East CSCs straddling East Paid/Unpaid boundary (Central-East cz=-1 & Main Argyle cz=+1).
    expect(L1_CSC_BOOTHS).toHaveLength(2);
    for (const csc of L1_CSC_BOOTHS) {
        const blocks = getCollisionBlocks(0, csc.cz);
        expect(overlapsAnyBlock3D(blocks, csc.x, Y_L1, csc.z, 0.05)).toBe(true);
    }

    // Freestanding NE Ticket+AVM Island (cz = -3) leaves >= 1.1 m walkable strip behind against East enamel wall (+10.8).
    const neIsland = L1_TICKET_BANKS.find((b) => b.id === 'ticket_ne_island');
    expect(neIsland?.freestanding).toBe(true);
    const northGateBlocks = getCollisionBlocks(0, -3);
    expect(overlapsAnyBlock3D(northGateBlocks, neIsland.x, Y_L1, neIsland.z, 0.05)).toBe(true);
    expect(overlapsAnyBlock3D(northGateBlocks, 8.4, Y_L1, neIsland.z)).toBe(false);
    expect(overlapsAnyBlock3D(northGateBlocks, 10.23, Y_L1, neIsland.z)).toBe(false);

    // No phantom second fare-gate wall in cz = +3 South Unpaid Hall, and ZERO unintended 3D overlaps for all L1 interior fixtures.
    const southMidBlocks = getCollisionBlocks(0, 3);
    expect(overlapsAnyBlock3D(southMidBlocks, 0, Y_L1, 6.5)).toBe(false);
    assertL1InteriorBlocksDisjoint();
}

test('Mong Kok 3-level station spawn point and L3/L2/L1 spine walkability across cz = -4..+4', () => {
    for (const [cz, archetype] of EXPECTED_SPINE_ARCHETYPES) {
        expect(getChunkArchetype(0, cz)).toBe(archetype);
    }
    for (const exit of EXIT_CHUNKS) {
        expect(getChunkArchetype(exit.cx, exit.cz)).toBe(exit.archetype);
    }
    expect(getChunkArchetype(2, 0)).toBe('outside');
    expect(getChunkArchetype(0, 5)).toBe('outside');

    // Player spawn at (0, 0, 0) on L3 is completely unobstructed.
    const originBlocks = getCollisionBlocks(0, 0);
    expect(overlapsAnyBlock3D(originBlocks, 0, Y_L3, 0)).toBe(false);
    expect(groundHeightAt(0, 0, Y_L3)).toBe(Y_L3);

    // Every spine chunk (cz = -4..+4) is walkable along L3 & L2 platform aisles (x = ±5 m).
    for (let cz = STATION_MIN_CZ; cz <= STATION_MAX_CZ; cz++) {
        const blocks = getCollisionBlocks(0, cz);
        for (const z of [-9.5, -6, 0, 6, 9.5]) {
            expect(overlapsAnyBlock3D(blocks, -5, Y_L3, z)).toBe(false);
            expect(overlapsAnyBlock3D(blocks, 5, Y_L3, z)).toBe(false);
            expect(overlapsAnyBlock3D(blocks, -5, Y_L2, z)).toBe(false);
            expect(overlapsAnyBlock3D(blocks, 5, Y_L2, z)).toBe(false);
        }
    }

    // Official Oct 2025 L1 Concourse topology: unified longitudinal Paid Area, East/West unpaid corridors,
    // 8 perimeter fare-gate banks (49 gates), Paid NW Toilets, rotated Lift, 2 East CSCs, freestanding NE Ticket Island.
    assertL1CorridorsAndPaidSpines();
    assertL1FareGateBanks();
    assertL1PerimeterWatertight();
    assertL1LandmarksAndPaidZones();

    // Widened 0.78 m Zone 1 (cz = -4) Car 1 North open-stair entrance pier blocks L3 East (x ∈ [2.01, 2.79], z = -0.65)
    // while keeping L2 at the same spot clear of the pier and East Platform 4/3 aisle (x = +4.4..+5.8) unobstructed (matching f_08_06 / u_098).
    const northBlocks = getCollisionBlocks(0, STATION_MIN_CZ);
    expect(overlapsAnyBlock3D(northBlocks, 2.55, Y_L3, -0.65, 0.1)).toBe(true);
    expect(overlapsAnyBlock3D(northBlocks, 2.55, Y_L2, -0.65, 0.1)).toBe(false);
    for (const eastX of [4.4, 5, 5.8]) {
        expect(overlapsAnyBlock3D(northBlocks, eastX, Y_L3, -0.65)).toBe(false);
        expect(overlapsAnyBlock3D(northBlocks, eastX, Y_L2, -0.65)).toBe(false);
    }

    // Direct L3 -> L1 Express Escalator pass-through U-shaped parapets block L2 players from falling into the L2 floor cutouts.
    const heroBlocks = getCollisionBlocks(0, 0);
    expect(overlapsAnyBlock3D(heroBlocks, 1, Y_L2, 8.1)).toBe(true); // Zone 3 Express Esc #5 South nose parapet on L2
    const northGateBlocks = getCollisionBlocks(0, -3);
    expect(overlapsAnyBlock3D(northGateBlocks, 0, Y_L2, 9.4)).toBe(true); // Zone 2 Express Esc #3 North nose parapet on L2 (world z = -62.6)

    // Zone 4 (cz = +2) South stacked ∧ L2 central cross-landing (z = 0, x = ±1.1) stays open East/West for L3 -> L2 exits.
    const argyleBlocks = getCollisionBlocks(0, 2);
    expect(overlapsAnyBlock3D(argyleBlocks, -1.1, Y_L2, 0)).toBe(false);
    expect(overlapsAnyBlock3D(argyleBlocks, 1.1, Y_L2, 0)).toBe(false);

    // Through-car 3-level lift core (cz = -1): L2 opens South (+Z) / L3 opens North (-Z) with clear vestibules and no invented kiosk.
    assertThroughCarLiftCoreLayout();

    // North and South headwalls seal all three levels at the station ends.
    const southBlocks = getCollisionBlocks(0, STATION_MAX_CZ);
    for (const floorY of [Y_L3, Y_L2, Y_L1]) {
        expect(overlapsAnyBlock3D(northBlocks, 0, floorY, -10.8)).toBe(true);
        expect(overlapsAnyBlock3D(southBlocks, 0, floorY, 10.8)).toBe(true);
    }
});

function blocksOverlap3D(a, b) {
    return (
        Math.abs(a.x - b.x) < (a.sx + b.sx) / 2 - 1e-6 &&
        Math.abs(a.y - b.y) < (a.sy + b.sy) / 2 - 1e-6 &&
        Math.abs(a.z - b.z) < (a.sz + b.sz) / 2 - 1e-6
    );
}

function assertThroughCarLiftCoreLayout() {
    const coreBlocks = getCollisionBlocks(0, -1);
    const platformBlocks = coreBlocks.filter((b) => b.floor !== 'L1');
    expect(platformBlocks.some((b) => b.kind === 'station_kiosk')).toBe(false);

    // L2 South vestibule (z = +5.85..+9.5) and L3 North vestibule (z = -9.5..-5.85) stay completely clear & walkable.
    for (const vx of [-1.8, 0, 1.8]) {
        for (const vz of [6.35, 7.5, 8.5, 9.5]) {
            expect(overlapsAnyBlock3D(coreBlocks, vx, Y_L2, vz)).toBe(false);
            expect(overlapsAnyBlock3D(coreBlocks, vx, Y_L3, -vz)).toBe(false);
        }
    }

    // L2 North bulkhead has 1 centered air cooler at (0, Y_L2, -6.32); L3 North hall has 2 column-flanking coolers at (±3.3, Y_L3, -8.88).
    const l2Coolers = coreBlocks.filter((b) => b.floor === 'L2' && b.kind === 'air_cooler');
    const l3Coolers = coreBlocks.filter((b) => b.floor === 'L3' && b.kind === 'air_cooler');
    expect(l2Coolers).toHaveLength(1);
    expect(l2Coolers[0]).toMatchObject({ x: 0, z: -6.32 });
    expect(l3Coolers).toHaveLength(2);
    expect(l3Coolers.map((c) => c.x).sort((a, b) => a - b)).toEqual([-3.3, 3.3]);
    expect(l3Coolers.every((c) => c.z === -8.88)).toBe(true);

    // None of the cz = -1 L2/L3 air coolers overlap pillars, benches, or the grey lift core.
    for (const cooler of [...l2Coolers, ...l3Coolers]) {
        const overlapsOther = platformBlocks.some((other) => other !== cooler && blocksOverlap3D(cooler, other));
        expect(overlapsOther).toBe(false);
    }

    // Station core Help Point standing spot stays cleanly unobstructed on both L3 and L2.
    const corePhone = getPhoneSpot(0, -1);
    const standX = corePhone.x + corePhone.nx * 1.1;
    const standZ = corePhone.z + corePhone.nz * 1.1;
    expect(overlapsAnyBlock3D(coreBlocks, standX, Y_L3, standZ)).toBe(false);
    expect(overlapsAnyBlock3D(coreBlocks, standX, Y_L2, standZ)).toBe(false);
}

test('3-level vertical circulation smoothly climbs L3 -> L2 -> L1 (and direct L3 -> L1 express!) and opens all 6 L1 Exit Subways (A-E1/E2)', () => {
    expect(VERTICAL_LINKS).toHaveLength(14);
    expect(EXIT_CHUNKS).toHaveLength(6);
    const enclosedStairs = VERTICAL_LINKS.filter((link) => link.kind === 'stairwell');
    const openStairs = VERTICAL_LINKS.filter((link) => link.kind === 'open_stair');
    const escalators = VERTICAL_LINKS.filter((link) => link.kind === 'escalator');
    const expressEscalators = escalators.filter((link) => link.express);
    const totalEscalatorLanes = escalators.reduce((sum, link) => sum + (link.xMax - link.xMin < 2.2 ? 1 : 2), 0);
    // Matches official Oct 2025 MTR Mong Kok layout & HK Rail Wiki paid-area counts: 3 staircases, 11 escalator lanes (2 direct L3->L1 express), 1 3-level lift
    expect(enclosedStairs.length + openStairs.length).toBe(3);
    expect(enclosedStairs).toHaveLength(2);
    expect(openStairs).toHaveLength(1);
    expect(totalEscalatorLanes).toBe(11);
    expect(expressEscalators).toHaveLength(2);

    // Side-by-side Zone 1 (cz = -4) Car 1 North Escalator + Open Stair pair meets seamlessly at x = 0 with zero slab sliver.
    const northL2Openings = getFloorOpenings(0, -4, Y_L2);
    const northWestEsc = northL2Openings.find((opening) => opening.id === 'esc_north_2016_l3_l2');
    const northEastStair = northL2Openings.find((opening) => opening.id === 'stair_north_l3_l2');
    expect(northWestEsc?.xMax).toBe(0);
    expect(northEastStair?.xMin).toBe(0);

    // Both direct L3 -> L1 Express Escalators punch BOTH L2 pass-through floor cutouts AND L1 arrival cutouts.
    expect(getFloorOpenings(0, -3, Y_L2).some((o) => o.id === 'esc_nmid_express_l3_l1')).toBe(true);
    expect(getFloorOpenings(0, -2, Y_L2).some((o) => o.id === 'esc_nmid_express_l3_l1')).toBe(true);
    expect(getFloorOpenings(0, -2, Y_L1).some((o) => o.id === 'esc_nmid_express_l3_l1')).toBe(true);
    expect(getFloorOpenings(0, 0, Y_L2).some((o) => o.id === 'esc_central_express_l3_l1')).toBe(true);
    expect(getFloorOpenings(0, 0, Y_L1).some((o) => o.id === 'esc_central_express_l3_l1')).toBe(true);

    // Enclosed grey-mosaic stairwells use two 3.3 m flights split by a flat 1.4 m mid-landing at +2.3 m,
    // while open_stair and escalator links stay continuous linear slopes.
    for (const stair of enclosedStairs) {
        const dir = Math.sign(stair.zEnd - stair.zStart);
        const midX = (stair.xMin + stair.xMax) / 2;
        const sampleAtS = (s) => groundHeightAt(midX, stair.cz * 24 + stair.zStart + dir * s, stair.fromY + 2.3);
        expect(sampleAtS(1.65)).toBeCloseTo(stair.fromY + 1.15, 5);
        expect(sampleAtS(3.3)).toBeCloseTo(stair.fromY + 2.3, 5);
        expect(sampleAtS(4)).toBeCloseTo(stair.fromY + 2.3, 5);
        expect(sampleAtS(4.7)).toBeCloseTo(stair.fromY + 2.3, 5);
        expect(sampleAtS(6.35)).toBeCloseTo(stair.fromY + 3.45, 5);
    }
    const openStair = openStairs[0];
    const openDir = Math.sign(openStair.zEnd - openStair.zStart);
    expect(groundHeightAt((openStair.xMin + openStair.xMax) / 2, openStair.cz * 24 + openStair.zStart + openDir * 3.3, Y_L3 + 1.9))
        .toBeCloseTo((3.3 / 8) * FLOOR_PITCH, 5);

    // Every 1-storey link climbs smoothly by FLOOR_PITCH (4.6 m) and every direct express link climbs smoothly by 2 * FLOOR_PITCH (9.2 m)
    // across its full world-Z span with zero 3D collider overlap.
    const steps = 32;
    for (const link of VERTICAL_LINKS) {
        const openings = getFloorOpenings(0, link.cz, link.toY);
        expect(openings.some((opening) => opening.id === link.id)).toBe(true);

        const linkMidX = (link.xMin + link.xMax) / 2;
        let currentY = link.fromY;
        const sampled = [];
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const worldZ = link.cz * 24 + link.zStart + t * (link.zEnd - link.zStart);
            const sampleCz = Math.floor((worldZ + HALF_CHUNK) / 24);
            const localZ = worldZ - sampleCz * 24;
            const blocks = getCollisionBlocks(0, sampleCz);
            currentY = groundHeightAt(linkMidX, worldZ, currentY);
            sampled.push(currentY);
            expect(overlapsAnyBlock3D(blocks, linkMidX, currentY, localZ)).toBe(false);
        }
        expect(sampled[0]).toBeCloseTo(link.fromY, 5);
        for (let i = 1; i < sampled.length; i++) {
            expect(sampled[i]).toBeGreaterThanOrEqual(sampled[i - 1] - 1e-6);
        }
        expect(sampled.at(-1)).toBeCloseTo(link.toY, 5);
        const expectedRise = link.express ? FLOOR_PITCH * 2 : FLOOR_PITCH;
        expect(link.toY - link.fromY).toBeCloseTo(expectedRise, 5);
    }

    // All 6 Exit Subways (A, B, C, D, E1, E2) open cleanly on L1 (y = 9.2 m) and climb the street exit ramp.
    for (const exit of EXIT_CHUNKS) {
        const openings = getExitOpenings(0, exit.cz);
        expect(openings.some((opening) => opening.id === exit.id && opening.side === exit.cx)).toBe(true);

        const spineBlocks = getCollisionBlocks(0, exit.cz);
        const exitBlocks = getCollisionBlocks(exit.cx, exit.cz);
        expect(overlapsAnyBlock3D(spineBlocks, exit.cx * (HALF_CHUNK - 0.6), Y_L1, 0)).toBe(false);
        expect(overlapsAnyBlock3D(exitBlocks, -exit.cx * (HALF_CHUNK - 0.6), Y_L1, 0)).toBe(false);
        expect(overlapsAnyBlock3D(exitBlocks, 0, Y_L1, 0)).toBe(false);

        const flatY = groundHeightAt(exit.cx * 24, exit.cz * 24, Y_L1);
        const rampTopY = groundHeightAt(exit.cx * 24 + exit.cx * 10, exit.cz * 24, Y_L1);
        expect(flatY).toBeCloseTo(Y_L1, 5);
        expect(rampTopY).toBeCloseTo(Y_L1 + 2, 5);
    }
});

test('Every Mong Kok station chunk (cz = -4..+4) and exit subway has a reachable Emergency Help Point', () => {
    const problems = [];
    for (let cz = STATION_MIN_CZ; cz <= STATION_MAX_CZ; cz++) {
        const blocks = getCollisionBlocks(0, cz);
        const spot = getPhoneSpot(0, cz);
        const floorY = spot.y - 1.48;
        const standX = spot.x + spot.nx * 1.1;
        const standZ = spot.z + spot.nz * 1.1;
        if (overlapsAnyBlock3D(blocks, standX, floorY, standZ)) {
            problems.push(`blocked spine phone 0,${cz} at (${standX}, ${floorY}, ${standZ})`);
        }
    }
    for (const exit of EXIT_CHUNKS) {
        const blocks = getCollisionBlocks(exit.cx, exit.cz);
        const spot = getPhoneSpot(exit.cx, exit.cz);
        const floorY = spot.y - 1.48;
        const standX = spot.x + spot.nx * 1.1;
        const standZ = spot.z + spot.nz * 1.1;
        if (overlapsAnyBlock3D(blocks, standX, floorY, standZ)) {
            problems.push(`blocked exit ${exit.id} phone ${exit.cx},${exit.cz} at (${standX}, ${floorY}, ${standZ})`);
        }
    }
    expect(problems).toEqual([]);
});

function checkSpineBorderLight(cz, lightAt, mismatches, litByFloor) {
    const here = createMongKokLightingContext(0, cz);
    const south = createMongKokLightingContext(0, cz + 1);
    const borderZ = cz * 24 + HALF_CHUNK;

    for (const floorY of [Y_L3, Y_L2, Y_L1]) {
        for (const offset of [-5, 0, 5]) {
            const southA = lightAt(offset, floorY, borderZ, here);
            const southB = lightAt(offset, floorY, borderZ, south);
            if (southA > 0.1) litByFloor.set(floorY, (litByFloor.get(floorY) ?? 0) + 1);
            if (Math.abs(southA - southB) > 1e-6) {
                mismatches.push(`south 0,${cz} y=${floorY} x=${offset} (${southA} vs ${southB})`);
            }
        }
    }
}

test('3D baked lighting agrees across chunk borders on L3, L2, and L1 plus L1 exit portals', () => {
    const up = new THREE.Vector3(0, 1, 0);
    const sample = new THREE.Vector3();
    const lightAt = (x, y, z, context) => sampleFixtureIrradiance(sample.set(x, y, z), up, context);
    const mismatches = [];
    const litByFloor = new Map([
        [Y_L3, 0],
        [Y_L2, 0],
        [Y_L1, 0],
    ]);

    for (let cz = STATION_MIN_CZ; cz <= STATION_MAX_CZ; cz++) {
        expect(isChunkLit(0, cz)).toBe(true);
        const fixtures = getChunkFixtures(0, cz);
        expect(fixtures.length).toBeGreaterThan(0);
        const concourseFixtures = fixtures.filter((f) => f.kind === 'concourse');
        expect(concourseFixtures).toHaveLength(
            L1_CEILING_LIGHT_GRID.fixtureZRows.length * L1_CEILING_LIGHT_GRID.xBays.length,
        );
        if (cz < STATION_MAX_CZ) {
            checkSpineBorderLight(cz, lightAt, mismatches, litByFloor);
        }
    }

    for (const exit of EXIT_CHUNKS) {
        const spine = createMongKokLightingContext(0, exit.cz);
        const portal = createMongKokLightingContext(exit.cx, exit.cz);
        const borderX = exit.cx * HALF_CHUNK;
        const borderZ = exit.cz * 24;
        const spineLight = lightAt(borderX, Y_L1, borderZ, spine);
        const portalLight = lightAt(borderX, Y_L1, borderZ, portal);
        if (Math.abs(spineLight - portalLight) > 1e-6) {
            mismatches.push(`exit ${exit.id} border (${spineLight} vs ${portalLight})`);
        }
        expect(spineLight).toBeGreaterThan(0.1);
    }

    expect(mismatches).toEqual([]);
    expect(litByFloor.get(Y_L3)).toBeGreaterThan(10);
    expect(litByFloor.get(Y_L2)).toBeGreaterThan(10);
    expect(litByFloor.get(Y_L1)).toBeGreaterThan(10);
});

const browserExports = `
globalThis.mongkokBrowserTest = {
    state: () => ({ chunks: chunks.size, height: camera.position.y, yaw: camera.rotation.y, calls: session.calls.size }),
    move: (x, z) => { camera.position.set(x, camera.position.y, z); velocity.set(0, 0, 0); refreshChunks(true); },
};`;

test('Level 79 launches cleanly in Chromium, rides direct L3 -> L1 express escalator straight past L2, and renders without console errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
    });
    await page.route('**/src/runtime.js*', async (route) => {
        const response = await route.fetch();
        const source = await response.text();
        await route.fulfill({ response, body: `${source}\n${browserExports}` });
    });

    await page.goto('/?quality=low');
    await expect(page.locator('[data-level-id="mongkok"] .level-model')).toHaveText('Built with Antigravity + Blender 4');
    await page.locator('[data-level-id="mongkok"]').click();
    await page.locator('#launch-level').click();
    await expect(page.locator('#resume-game')).toBeVisible({ timeout: 45_000 });
    await page.locator('#resume-game').click();
    await expect(page.locator('#session-overlay')).toBeHidden({ timeout: 15_000 });
    await expect(page.locator('#field-archive')).toHaveText('ARCHIVE 079 / LEVEL 79');
    await expect(page.locator('#field-objective')).toHaveText('Connect three Emergency Help Points');
    await expect.poll(async () => {
        const snapshot = await page.evaluate(() => globalThis.mongkokBrowserTest.state());
        return snapshot.chunks;
    }).toBeGreaterThan(0);

    // Ride Zone 3 Direct L3 -> L1 Express Escalator #5 in chunk (0, 0) (x = +1.0, z = +9.5 -> -6.5, y = 0.0 -> 4.6 -> 9.2 m)
    // and verify the player's eye height smoothly rises straight past L2 all the way onto L1 Concourse (> 10.2 m).
    const expressSteps = [
        [7.5, 2.5],
        [5.5, 3.6],
        [3.5, 4.7],
        [1.5, 5.8],
        [-0.5, 6.9],
        [-2.5, 8],
        [-4.5, 9.1],
        [-6.3, 10.2],
    ];
    for (const [wz, minEyeY] of expressSteps) {
        await page.evaluate((z) => globalThis.mongkokBrowserTest.move(1, z), wz);
        await expect.poll(
            async () => {
                const snapshot = await page.evaluate(() => globalThis.mongkokBrowserTest.state());
                return snapshot.height;
            },
            { timeout: 15_000 },
        ).toBeGreaterThan(minEyeY);
    }

    expect(errors).toEqual([]);
});
