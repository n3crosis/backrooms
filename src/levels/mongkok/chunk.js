import { isPhoneChunk } from '../../world-layout.js';
import { addDebugHelpers, createWallRecord, registerPhone } from '../../chunk-kit.js';
import {
    EXIT_ARCHETYPES,
    MTR_DEFAULT_LIGHT,
    Y_L2,
    Y_L3,
    buildConcourseLevel,
    buildEscalatorLink,
    buildExitSubwayChunk,
    buildOpenStairwellLink,
    buildPlatformLevel,
    buildStairwellLink,
    createMtrParts,
    createStationLightingContext,
    flushChunkModelBatches,
    flushMergedParts,
    registerStationChunkFixtures,
} from '../mtr-kit/index.js';
import {
    L1_BARRIER_SEGMENTS,
    L1_CEILING_LIGHT_GRID,
    L1_CSC_BOOTHS,
    L1_FARE_GATE_BANKS,
    L1_LIFT_SHAFT,
    L1_PAID_TOILET_BOX,
    L1_SHOP_PLACEMENTS,
    L1_STREET_LIFT_ALCOVE,
    L1_TICKET_BANKS,
    PLATFORM_BINS,
    STATION_MAX_CZ,
    STATION_MIN_CZ,
    getChunkArchetype,
    getChunkFixtures,
    getChunkVerticalLinks,
    getCollisionBlocks,
    getExitOpenings,
    getFareGateSolidSegments,
    getFloorOpenings,
    getPhoneSpot,
    isChunkLit,
    isPointNearAnyLinkOnFloor,
    isReplacedByStructuralPier,
} from './layout.js';
import {
    addCentralExpressEscalatorSigns,
    addCentralExpressLandmarks,
    addL2HalfWallBenchAlcove,
    addPlatformZoneStructuralPiers,
} from './landmarks.js';
import { getMongKokResources } from './resources.js';

export const MONGKOK_LIGHT = MTR_DEFAULT_LIGHT;

const DOWN_ESCALATOR_IDS = new Set([
    'esc_nmid_express_l3_l1',
    'esc_central_west_l2_l1',
    'esc_south_s_l2_l1',
    'esc_south_s_l3_l2',
]);

/**
 * Mong Kok Station (旺角站) blueprint descriptor passed into the reusable `mtr-kit` engine.
 * New HK MTR stations (e.g. Prince Edward, Yau Ma Tei, Admiralty) supply their own descriptor
 * and landmark hooks without duplicating any platform, escalator, stairwell, or concourse code.
 */
export const MONGKOK_STATION = {
    id: 'mongkok',
    stationMinCz: STATION_MIN_CZ,
    stationMaxCz: STATION_MAX_CZ,
    platformBins: PLATFORM_BINS,
    getChunkArchetype,
    getChunkFixtures,
    getChunkVerticalLinks,
    getCollisionBlocks,
    getExitOpenings,
    getFareGateSolidSegments,
    getFloorOpenings,
    isPointNearAnyLinkOnFloor,
    isReplacedByStructuralPier,
    l1: {
        barrierSegments: L1_BARRIER_SEGMENTS,
        ceilingLightGrid: L1_CEILING_LIGHT_GRID,
        cscBooths: L1_CSC_BOOTHS,
        fareGateBanks: L1_FARE_GATE_BANKS,
        liftShaft: L1_LIFT_SHAFT,
        paidToiletBox: L1_PAID_TOILET_BOX,
        shopPlacements: L1_SHOP_PLACEMENTS,
        streetLiftAlcove: L1_STREET_LIFT_ALCOVE,
        ticketBanks: L1_TICKET_BANKS,
    },
    hooks: {
        omitSouthWellThroat: (opening) =>
            opening.id === 'esc_central_west_l2_l1' || opening.id === 'esc_central_express_l3_l1',
        getCenterCeilingExtraOpenings: (cz, floorY) => {
            const isL2 = Math.abs(floorY - Y_L2) < 0.1;
            const isL3 = Math.abs(floorY - Y_L3) < 0.1;
            if (cz === 0 && isL2) return [{ xMin: -2.02, xMax: 2.02, zMin: 1.45, zMax: 3.24 }];
            if (cz === -3 && isL2) return [{ xMin: -1.92, xMax: 0.12, zMin: 11.2, zMax: 12 }];
            if (cz === -2 && isL2) return [{ xMin: -1.92, xMax: 0.12, zMin: -12, zMax: -8.15 }];
            if (cz === 2 && isL2) return [{ xMin: 0, xMax: 1.92, zMin: 6.1, zMax: 9.05 }];
            if (cz === 2 && isL3) return [{ xMin: 0, xMax: 1.92, zMin: -6.85, zMax: -4.95 }];
            return [];
        },
        onPlatformZoneStructuralPiers: (parts, cz, floorY, isUpperL2, ctx) => {
            addPlatformZoneStructuralPiers(parts, cz, floorY, isUpperL2, ctx);
        },
        onPlatformAlcoves: (parts, cz, floorY, isUpperL2, benchPlacements) => {
            if (cz === 2 && isUpperL2) {
                addL2HalfWallBenchAlcove(parts, floorY, benchPlacements);
            }
        },
        onExpressEscalatorLandmarks: (ctx, link, dir) => {
            if (link.id === 'esc_central_express_l3_l1') {
                addCentralExpressLandmarks(ctx, link, dir);
            }
        },
        onEscalatorCustomSigns: (ctx, link, midX, dir) => {
            if (link.id === 'esc_central_express_l3_l1') {
                addCentralExpressEscalatorSigns(ctx.group, ctx.resources.models, link, midX, dir);
                return true;
            }
            return false;
        },
        hasOverheadLintel: (link) => link.cz === 2,
        isLowerEscalatorAllow: (link) => !DOWN_ESCALATOR_IDS.has(link.id),
    },
};

export function buildMongKokChunk({ cx, cz, group, state, debugMode, debugNormals, phoneSeed }) {
    const archetype = getChunkArchetype(cx, cz);
    if (archetype === 'outside') return;

    const resources = getMongKokResources();
    const lit = isChunkLit(cx, cz);
    const parts = createMtrParts();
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
        station: MONGKOK_STATION,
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
    registerStationChunkFixtures(ctx);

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

export function createMongKokLightingContext(cx, cz) {
    return createStationLightingContext(cx, cz, MONGKOK_STATION, MONGKOK_LIGHT);
}
