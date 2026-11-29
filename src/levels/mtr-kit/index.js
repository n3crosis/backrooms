import { CHUNK_SIZE } from '../../constants.js';
import { createFixtureBakeContext } from '../../lighting.js';
import { createFixtureRecord, createWallRecord } from '../../chunk-kit.js';
import {
    CONCOURSE_HALF_WIDTH,
    HALF_CHUNK,
    MTR_DEFAULT_LIGHT,
    PLATFORM_HALF_WIDTH,
    Y_L1,
    Y_L2,
} from './constants.js';
import {
    addInstancedLuminaireMesh,
    poweredConcourseTubeColor,
    poweredTroughColor,
    splitRectAroundOpenings,
} from './geometry.js';

export * from './constants.js';
export * from './geometry.js';
export * from './escalator.js';
export * from './stairwell.js';
export * from './platform-shell.js';
export * from './platform-furniture.js';
export * from './concourse.js';
export * from './exit-subway.js';

/**
 * Registers dynamic chunk light fixtures and spawns instanced ceiling luminaires
 * for any 3-level Hong Kong MTR station chunk.
 */
export function registerStationChunkFixtures(ctx) {
    const { group, state, cx, cz, resources, station, transverseBarInstances, concourseTubeInstances, concourseLuminaireInstances } = ctx;
    for (const fixture of station.getChunkFixtures(cx, cz)) {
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

function addFloorSlabLightOccluders(walls, nx, nz, station) {
    if (nx !== 0 || nz < station.stationMinCz || nz > station.stationMaxCz) return;
    for (const upperY of [Y_L2, Y_L1]) {
        const openings = (station.getFloorOpenings(nx, nz, upperY) || []).map((o) => ({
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

/**
 * Builds the 3D multi-floor baked fixture lighting context for any Hong Kong MTR station chunk,
 * automatically respecting inter-floor slab occluders around escalator/stair openings.
 */
export function createStationLightingContext(cx, cz, station, lightConfig = MTR_DEFAULT_LIGHT) {
    const panels = [];
    const walls = [];
    for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
            const nx = cx + dx;
            const nz = cz + dz;
            if (station.getChunkArchetype(nx, nz) === 'outside') continue;
            for (const fixture of station.getChunkFixtures(nx, nz)) {
                const record = createFixtureRecord(nx * CHUNK_SIZE + fixture.x, fixture.y, nz * CHUNK_SIZE + fixture.z, fixture.powered);
                record.userData.intensity = fixture.intensity;
                panels.push(record);
            }
            for (const block of station.getCollisionBlocks(nx, nz)) {
                if (block.sy >= 2) {
                    walls.push(createWallRecord(nx, nz, block.x, block.y, block.z, block.sx, block.sy, block.sz));
                }
            }
            addFloorSlabLightOccluders(walls, nx, nz, station);
        }
    }
    return createFixtureBakeContext(panels, walls, lightConfig);
}
