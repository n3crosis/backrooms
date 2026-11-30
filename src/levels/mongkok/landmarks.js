import * as THREE from 'three';
import {
    CONCOURSE_CEILING_OFFSET,
    ESCALATOR_POSTER_UVS,
    FLOOR_PITCH,
    MOSAIC_TILE,
    SOFFIT_BOTTOM,
    Y_L1,
    Y_L2,
    Y_L3,
    add3DHazardStrobeBox,
    addClonedModel,
    addContactShadow,
    addEscalatorSilverLightbox,
    addFramedPanel,
    addGiantMapWithPelmet,
    addGreyMosaicPierWithPlinth,
    addHvacLouvreGrille,
    addPillarWithPlinth,
    addTwoBarTubularGuardrail,
    addVerticalPicketGuardrail,
    addWallAedCabinet,
    createMosaicBox,
    createRotatedCircleDecal,
    createVerticalQuad,
} from '../mtr-kit/index.js';

/**
 * Mong Kok Station (旺角站) Unique Architectural Landmarks:
 * - Liao Yibai "Like Water" (《上善若水》) enclosed grey-mosaic shaft, 2x3 dark-bronze soffit & L2 West core w/ recessed bench+AED alcove (cz=0)
 * - L3 Direct Express Esc #5 full-depth smooth painted concrete + grey-mosaic core, North mesh grille/prohibition stickers, Street Map & East grey pier (cz=0)
 * - L2 cz=+2 Car 7-1 open-top bullnose grey-mosaic half-wall twin-bench alcove (hd_06)
 * - Zone 1 North L3 matte-dark steel under-belly seal & L2 South mouth piers/switches (cz=-4)
 * - Zone 2 North-Mid elevated B.C.F. hatch, concrete chute cheeks, flush L2 West wall & L3 East core w/ CAUTION door + Street Map (cz=-3/-2)
 * - Zone 3B Exit C2 & Zone 4 side-by-side scissor structural grey piers, Fire/BTM walls, transfer boards, SE pier poster & L3 core (cz=+1/+2/+3)
 */

function addWallExpansionSeams(parts, wallX, floorY, zPositions, facing, height = SOFFIT_BOTTOM) {
    const sign = facing === '+x' ? 1 : -1;
    const h = height - 0.14;
    for (const sz of zPositions) {
        parts.plinth.push(new THREE.BoxGeometry(0.008, h, 0.012).translate(wallX + sign * 0.003, floorY + 0.14 + h / 2, sz));
    }
}

function addLowWallSocketPlate(parts, wallX, floorY, zPos, facing) {
    const sign = facing === '+x' ? 1 : -1;
    const y = floorY + 0.35;
    parts.brushedStainless.push(new THREE.BoxGeometry(0.014, 0.11, 0.16).translate(wallX + sign * 0.007, y, zPos));
    parts.plinth.push(
        new THREE.BoxGeometry(0.006, 0.032, 0.032).translate(wallX + sign * 0.015, y, zPos - 0.036),
        new THREE.BoxGeometry(0.006, 0.032, 0.032).translate(wallX + sign * 0.015, y, zPos + 0.036),
    );
}

function addFloorHazardTapeStrip(parts, rx, zStart, zEnd, floorY) {
    const zMin = Math.min(zStart, zEnd);
    const zMax = Math.max(zStart, zEnd);
    const segLen = 0.25;
    let idx = 0;
    for (let z = zMin; z < zMax - 0.02; z += segLen) {
        const len = Math.min(segLen, zMax - z);
        const bucket = idx % 2 === 0 ? parts.stairYellow : parts.plinth;
        bucket.push(new THREE.BoxGeometry(0.14, 0.004, len).translate(rx, floorY + 0.005, z + len / 2));
        idx++;
    }
}

function addCurvedTwoBarGuardrail(parts, rx, zA, zB, floorY) {
    const zMin = Math.min(zA, zB);
    const zMax = Math.max(zA, zB);
    const len = zMax - zMin;
    const midZ = (zMin + zMax) / 2;
    const rBend = Math.min(0.11, len * 0.25);
    const topY = floorY + 0.96;
    const postH = 0.96 - rBend;
    parts.brushedStainless.push(
        new THREE.CylinderGeometry(0.02, 0.02, Math.max(0.04, len - rBend * 2), 8).rotateX(Math.PI / 2).translate(rx, topY, midZ),
        new THREE.CylinderGeometry(0.018, 0.018, len, 8).rotateX(Math.PI / 2).translate(rx, floorY + 0.52, midZ),
        new THREE.TorusGeometry(rBend, 0.02, 6, 6, Math.PI / 2).rotateY(Math.PI / 2).translate(rx, topY - rBend, zMin + rBend),
        new THREE.TorusGeometry(rBend, 0.02, 6, 6, Math.PI / 2).rotateY(-Math.PI / 2).translate(rx, topY - rBend, zMax - rBend),
    );
    for (const pz of [zMin, zMax]) {
        parts.brushedStainless.push(
            new THREE.CylinderGeometry(0.02, 0.02, postH, 8).translate(rx, floorY + postH / 2, pz),
            new THREE.CylinderGeometry(0.048, 0.052, 0.016, 10).translate(rx, floorY + 0.008, pz),
        );
    }
}

function addFlushFireCabinet(parts, wallX, floorY, zFire, facing, { height = 1.38, signY = 2.34, withBreakGlass = false } = {}) {
    const sign = facing === '+x' ? 1 : -1;
    const baseBottom = 0.18;
    const midY = floorY + baseBottom + height / 2;
    const topY = floorY + baseBottom + height;
    parts.brushedStainless.push(new THREE.BoxGeometry(0.024, height, 0.96).translate(wallX + sign * 0.018, midY, zFire));
    parts.steel.push(
        new THREE.BoxGeometry(0.056, 0.028, 1.004).translate(wallX + sign * 0.01, topY + 0.014, zFire),
        new THREE.BoxGeometry(0.056, 0.028, 1.004).translate(wallX + sign * 0.01, floorY + baseBottom - 0.014, zFire),
        new THREE.BoxGeometry(0.056, height, 0.028).translate(wallX + sign * 0.01, midY, zFire - 0.488),
        new THREE.BoxGeometry(0.056, height, 0.028).translate(wallX + sign * 0.01, midY, zFire + 0.488),
    );
    parts.platformHdSigns.push(
        createVerticalQuad(wallX + sign * 0.039, midY, zFire, 0.92, height - 0.04, facing, [0.375, 0.625, 0.4375, 0.71875]),
        createVerticalQuad(wallX + sign * 0.022, floorY + signY, zFire, 0.64, 0.2, facing, [0.5, 0.70996, 0.625, 0.74707]),
    );
    if (withBreakGlass) {
        parts.concourseEnamel.push(new THREE.BoxGeometry(0.04, 0.11, 0.11).translate(wallX + sign * 0.024, floorY + 1.32, zFire + 0.62));
        parts.whiteEnamel.push(new THREE.BoxGeometry(0.008, 0.052, 0.052).translate(wallX + sign * 0.05, floorY + 1.32, zFire + 0.62));
    }
}

// Separate recessed brushed-stainless alarm compartment with 3D red break-glass & green button (p_17)
function addRecessedAlarmCompartment(parts, wallX, floorY, zPos, facing) {
    const sign = facing === '+x' ? 1 : -1;
    const cy = floorY + 1.38;
    parts.plinth.push(new THREE.BoxGeometry(0.008, 0.62, 0.24).translate(wallX + sign * 0.004, cy, zPos));
    parts.brushedStainless.push(new THREE.BoxGeometry(0.016, 0.62, 0.24).translate(wallX + sign * 0.024, cy, zPos));
    parts.steel.push(
        new THREE.BoxGeometry(0.036, 0.024, 0.288).translate(wallX + sign * 0.018, cy + 0.322, zPos),
        new THREE.BoxGeometry(0.036, 0.024, 0.288).translate(wallX + sign * 0.018, cy - 0.322, zPos),
        new THREE.BoxGeometry(0.036, 0.62, 0.024).translate(wallX + sign * 0.018, cy, zPos - 0.132),
        new THREE.BoxGeometry(0.036, 0.62, 0.024).translate(wallX + sign * 0.018, cy, zPos + 0.132),
    );
    // 3D red break-glass alarm box (top) + 3D green release button (bottom)
    parts.concourseEnamel.push(new THREE.BoxGeometry(0.042, 0.108, 0.108).translate(wallX + sign * 0.054, floorY + 1.54, zPos));
    parts.whiteEnamel.push(new THREE.BoxGeometry(0.008, 0.054, 0.054).translate(wallX + sign * 0.08, floorY + 1.54, zPos));
    parts.ktlLineGreen.push(new THREE.BoxGeometry(0.038, 0.09, 0.09).translate(wallX + sign * 0.052, floorY + 1.24, zPos));
    parts.whiteEnamel.push(new THREE.BoxGeometry(0.008, 0.038, 0.038).translate(wallX + sign * 0.076, floorY + 1.24, zPos));
}

function addRecessedSideBtmDoor(parts, wallX, floorY, zDoor, facing, zHazard = null) {
    const sign = facing === '+x' ? 1 : -1;
    const h = 2.14;
    const w = 0.92;
    // Grounded flush recessed stainless B.T.M. plant door cleanly clear of wall plinth (p_06, p_11, p_17)
    parts.plinth.push(new THREE.BoxGeometry(0.008, h - 0.14, w).translate(wallX + sign * 0.004, floorY + 0.15 + (h - 0.14) / 2, zDoor));
    parts.brushedStainless.push(new THREE.BoxGeometry(0.02, h - 0.02, w - 0.02).translate(wallX + sign * 0.026, floorY + h / 2, zDoor));
    parts.steel.push(
        new THREE.BoxGeometry(0.048, 0.048, w + 0.096).translate(wallX + sign * 0.024, floorY + h + 0.024, zDoor),
        new THREE.BoxGeometry(0.048, h, 0.048).translate(wallX + sign * 0.024, floorY + h / 2, zDoor - w / 2 - 0.024),
        new THREE.BoxGeometry(0.048, h, 0.048).translate(wallX + sign * 0.024, floorY + h / 2, zDoor + w / 2 + 0.024),
        new THREE.BoxGeometry(0.034, 0.16, 0.024).translate(wallX + sign * 0.055, floorY + 1.02, zDoor + 0.34),
        new THREE.BoxGeometry(0.012, 0.2, w - 0.06).translate(wallX + sign * 0.044, floorY + 0.11, zDoor),
    );
    parts.platformHdSigns.push(
        createVerticalQuad(wallX + sign * 0.045, floorY + 1.48, zDoor, 0.32, 0.32, facing, [0.25, 0.5, 0.375, 0.625]),
    );
    if (zHazard !== null) {
        add3DHazardStrobeBox(parts, wallX, floorY, zHazard, facing, 1.9);
        const zReader = zDoor + Math.sign(zHazard - zDoor) * (w / 2 + 0.12);
        parts.plinth.push(new THREE.BoxGeometry(0.026, 0.14, 0.08).translate(wallX + sign * 0.014, floorY + 1.24, zReader));
    }
}

function addRecessedSideDoubleDoor(parts, wallX, floorY, zDoor, facing, width = 1.12, height = 2.12) {
    const sign = facing === '+x' ? 1 : -1;
    const leafW = width / 2 - 0.014;
    parts.plinth.push(new THREE.BoxGeometry(0.008, height - 0.14, width).translate(wallX + sign * 0.004, floorY + 0.15 + (height - 0.14) / 2, zDoor));
    parts.brushedStainless.push(
        new THREE.BoxGeometry(0.02, height - 0.02, leafW).translate(wallX + sign * 0.026, floorY + height / 2, zDoor - width / 4 - 0.003),
        new THREE.BoxGeometry(0.02, height - 0.02, leafW).translate(wallX + sign * 0.026, floorY + height / 2, zDoor + width / 4 + 0.003),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.048, 0.048, width + 0.096).translate(wallX + sign * 0.024, floorY + height + 0.024, zDoor),
        new THREE.BoxGeometry(0.048, height, 0.048).translate(wallX + sign * 0.024, floorY + height / 2, zDoor - width / 2 - 0.024),
        new THREE.BoxGeometry(0.048, height, 0.048).translate(wallX + sign * 0.024, floorY + height / 2, zDoor + width / 2 + 0.024),
        new THREE.BoxGeometry(0.034, 0.16, 0.022).translate(wallX + sign * 0.055, floorY + 1.04, zDoor - 0.08),
        new THREE.BoxGeometry(0.034, 0.16, 0.022).translate(wallX + sign * 0.055, floorY + 1.04, zDoor + 0.08),
        new THREE.BoxGeometry(0.012, 0.2, width - 0.06).translate(wallX + sign * 0.044, floorY + 0.11, zDoor),
    );
}

// Elevated recessed stainless double-panel B.C.F. access hatch (y = 1.02..2.06 m, exact p_24b / hd_11)
function addBcfElevatedHatchZ(parts, centerX, floorY, faceZ, facing) {
    const sign = facing === '+z' ? 1 : -1;
    const width = 1.44;
    const yBot = 1.02;
    const yTop = 2.06;
    const h = yTop - yBot;
    const midY = floorY + (yBot + yTop) / 2;
    const leafW = width / 2 - 0.014;

    parts.plinth.push(
        new THREE.BoxGeometry(width, h, 0.008).translate(centerX, midY, faceZ + sign * 0.004),
        new THREE.BoxGeometry(0.016, h, 0.024).translate(centerX, midY, faceZ + sign * 0.028),
    );
    parts.brushedStainless.push(
        new THREE.BoxGeometry(leafW, h - 0.02, 0.02).translate(centerX - width / 4 - 0.003, midY, faceZ + sign * 0.026),
        new THREE.BoxGeometry(leafW, h - 0.02, 0.02).translate(centerX + width / 4 + 0.003, midY, faceZ + sign * 0.026),
    );
    parts.steel.push(
        new THREE.BoxGeometry(width + 0.072, 0.036, 0.044).translate(centerX, floorY + yTop + 0.018, faceZ + sign * 0.022),
        new THREE.BoxGeometry(width + 0.072, 0.036, 0.044).translate(centerX, floorY + yBot - 0.018, faceZ + sign * 0.022),
        new THREE.BoxGeometry(0.036, h, 0.044).translate(centerX - width / 2 - 0.018, midY, faceZ + sign * 0.022),
        new THREE.BoxGeometry(0.036, h, 0.044).translate(centerX + width / 2 + 0.018, midY, faceZ + sign * 0.022),
        new THREE.BoxGeometry(0.02, 0.14, 0.03).translate(centerX - 0.07, floorY + 1.38, faceZ + sign * 0.052),
        new THREE.BoxGeometry(0.02, 0.14, 0.03).translate(centerX + 0.07, floorY + 1.38, faceZ + sign * 0.052),
    );

    const leftLeafX = centerX - sign * (width * 0.25);
    const rightLeafX = centerX + sign * (width * 0.25);
    parts.platformExtraSigns.push(
        // Wide 0.48 x 0.24 m 安全帽 & 小心碰頭 decals near top (y = 1.84) + circular B.C.F. at y = 1.48 cleanly 9 mm proud of leaves
        createVerticalQuad(leftLeafX, floorY + 1.84, faceZ + sign * 0.045, 0.48, 0.24, facing, [0.25, 0.875, 0.375, 1]),
        createVerticalQuad(rightLeafX, floorY + 1.84, faceZ + sign * 0.045, 0.48, 0.24, facing, [0.375, 0.875, 0.5, 1]),
        createRotatedCircleDecal(leftLeafX, floorY + 1.48, faceZ + sign * 0.045, 0.145, facing, [0.25, 0.75, 0.375, 0.875]),
        // Compact 0.11 x 0.055 m 3014 plaque at y = 2.38 above lintel
        createVerticalQuad(centerX + 0.36, floorY + 2.38, faceZ + sign * 0.014, 0.11, 0.055, facing, [0.375, 0.8125, 0.5, 0.875]),
    );
    // White/red fire call point at y = 2.24 cleanly between hatch top (2.08) and 3014 plaque (2.38)
    parts.whiteEnamel.push(new THREE.BoxGeometry(0.095, 0.095, 0.022).translate(centerX + 0.36, floorY + 2.24, faceZ + sign * 0.012));
    parts.concourseEnamel.push(new THREE.BoxGeometry(0.038, 0.038, 0.01).translate(centerX + 0.36, floorY + 2.24, faceZ + sign * 0.028));
}

function addRecessedDoubleDoorZ(parts, centerX, floorY, faceZ, facing, { width = 1.44, height = 2.12, withCardReader = false } = {}) {
    const sign = facing === '+z' ? 1 : -1;
    const leafW = width / 2 - 0.014;
    // Grounded flush recessed double-leaf brushed-stainless equipment door cleanly clear of floor skirt plinth (hd_19, u_144)
    parts.plinth.push(new THREE.BoxGeometry(width, height - 0.14, 0.008).translate(centerX, floorY + 0.15 + (height - 0.14) / 2, faceZ + sign * 0.004));
    parts.brushedStainless.push(
        new THREE.BoxGeometry(leafW, height - 0.02, 0.02).translate(centerX - width / 4 - 0.003, floorY + height / 2, faceZ + sign * 0.026),
        new THREE.BoxGeometry(leafW, height - 0.02, 0.02).translate(centerX + width / 4 + 0.003, floorY + height / 2, faceZ + sign * 0.026),
    );
    parts.steel.push(
        new THREE.BoxGeometry(width + 0.096, 0.048, 0.048).translate(centerX, floorY + height + 0.024, faceZ + sign * 0.024),
        new THREE.BoxGeometry(0.048, height, 0.048).translate(centerX - width / 2 - 0.024, floorY + height / 2, faceZ + sign * 0.024),
        new THREE.BoxGeometry(0.048, height, 0.048).translate(centerX + width / 2 + 0.024, floorY + height / 2, faceZ + sign * 0.024),
        new THREE.BoxGeometry(0.024, 0.18, 0.036).translate(centerX - 0.08, floorY + 1.04, faceZ + sign * 0.055),
        new THREE.BoxGeometry(0.024, 0.18, 0.036).translate(centerX + 0.08, floorY + 1.04, faceZ + sign * 0.055),
        new THREE.BoxGeometry(width - 0.06, 0.2, 0.012).translate(centerX, floorY + 0.11, faceZ + sign * 0.044),
    );
    // Yellow CAUTION notice plaque (platformExtraSigns [0.375, 0.75, 0.5, 0.8125], 2:1)
    parts.platformExtraSigns.push(
        createVerticalQuad(centerX - sign * (width * 0.24), floorY + 1.54, faceZ + sign * 0.045, 0.36, 0.18, facing, [0.375, 0.75, 0.5, 0.8125]),
    );
    if (withCardReader) {
        const readerX = centerX + width / 2 + 0.16;
        parts.steel.push(new THREE.BoxGeometry(0.1, 0.16, 0.016).translate(readerX, floorY + 1.24, faceZ + sign * 0.01));
        parts.plinth.push(new THREE.BoxGeometry(0.068, 0.11, 0.018).translate(readerX, floorY + 1.24, faceZ + sign * 0.027));
    }
}

function addSingleConcreteServiceDoorZ(parts, doorX, floorY, faceZ, facing) {
    const sign = facing === '+z' ? 1 : -1;
    const w = 0.9;
    const h = 2.15;
    parts.plinth.push(new THREE.BoxGeometry(w, h - 0.14, 0.008).translate(doorX, floorY + 0.15 + (h - 0.14) / 2, faceZ + sign * 0.004));
    parts.brushedStainless.push(new THREE.BoxGeometry(w, h, 0.024).translate(doorX, floorY + h / 2, faceZ + sign * 0.028));
    parts.steel.push(
        new THREE.BoxGeometry(w + 0.12, 0.06, 0.075).translate(doorX, floorY + h + 0.03, faceZ + sign * 0.0375),
        new THREE.BoxGeometry(0.06, h - 0.14, 0.075).translate(doorX - w / 2 - 0.03, floorY + 0.14 + (h - 0.14) / 2, faceZ + sign * 0.0375),
        new THREE.BoxGeometry(0.06, h - 0.14, 0.075).translate(doorX + w / 2 + 0.03, floorY + 0.14 + (h - 0.14) / 2, faceZ + sign * 0.0375),
        new THREE.BoxGeometry(0.11, 0.024, 0.044).translate(doorX + sign * 0.36, floorY + 1.02, faceZ + sign * 0.062),
        new THREE.BoxGeometry(0.24, 0.045, 0.044).translate(doorX + sign * 0.2, floorY + 2.06, faceZ + sign * 0.062),
        new THREE.BoxGeometry(w - 0.02, 0.22, 0.012).translate(doorX, floorY + 0.14, faceZ + sign * 0.048),
    );
}

function addHelpPointCube(parts, x, y, z) {
    const uv = [0.25, 0.625, 0.375, 0.75];
    parts.plinth.push(
        new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6).translate(x, y + 0.22, z),
        new THREE.BoxGeometry(0.28, 0.28, 0.08).translate(x, y, z),
    );
    parts.platformHdSigns.push(
        createVerticalQuad(x, y, z + 0.048, 0.25, 0.25, '+z', uv),
        createVerticalQuad(x, y, z - 0.048, 0.25, 0.25, '-z', uv),
    );
}

// Iconic L2 Zone 4 open-top 1.08 m bullnose grey-mosaic half-wall twin-bench alcoves tucked flush inside East & West pier lines:
// - East (t_09 / hd_06): z ∈ [-8.8, -5.4] directly South of NE pier beside rising esc_south_n_l2_l1
// - West (w_17 / l2_27): z ∈ [+5.4, +8.8] directly North of SW pier beside descending esc_south_s_l2_l1
export function addL2HalfWallBenchAlcove(parts, floorY, benchPlacements) {
    const configs = [
        { side: 1, wallX: 2.05, wallZ: -7.1, benchX: 2.45, rotY: Math.PI / 2 },
        { side: -1, wallX: -2.05, wallZ: 7.1, benchX: -2.45, rotY: -Math.PI / 2 },
    ];
    const wallLen = 3.38;
    const wallThick = 0.36;
    const halfWallH = 0.9; // + 0.172 m rounded bullnose radius = 1.072 m total height

    for (const cfg of configs) {
        parts.greyMosaic.push(
            createMosaicBox(cfg.wallX, floorY + halfWallH / 2, cfg.wallZ, wallThick, halfWallH, wallLen, MOSAIC_TILE),
            new THREE.CylinderGeometry(0.172, 0.172, wallLen - 0.016, 12).rotateX(Math.PI / 2).translate(cfg.wallX, floorY + halfWallH, cfg.wallZ),
        );
        parts.plinth.push(new THREE.BoxGeometry(wallThick + 0.024, 0.14, wallLen - 0.04).translate(cfg.wallX, floorY + 0.07, cfg.wallZ));
        benchPlacements.push(
            [cfg.benchX, floorY, cfg.wallZ - 0.65, cfg.rotY],
            [cfg.benchX, floorY, cfg.wallZ + 0.65, cfg.rotY],
        );
        addContactShadow(parts, cfg.benchX, cfg.wallZ, 0.5, 2.5, 0.24, floorY);
    }
}

// Zone 1 Car 1 North (cz = -4): solid L3 East rear core & matte-dark steel under-belly seal (p_28/p_30) + solid L2 flush outer cheeks & piers (p_25/hd_12)
function addZone1StructuralPiers(parts, floorY, isUpperL2) {
    if (isUpperL2) {
        // Solid flush 1.08 m outer cheeks + South mouth piers (X[±2.07, ±3.15], z ∈ [0.0, +7.50]): flush with ±2.07 throat & plinth on outer/end faces ONLY!
        for (const side of [-1, 1]) {
            const cx = side * 2.61;
            const faceX = side * 3.15;
            const facing = side > 0 ? '+x' : '-x';
            parts.greyMosaic.push(createMosaicBox(cx, floorY + SOFFIT_BOTTOM / 2, 3.75, 1.08, SOFFIT_BOTTOM, 7.5, MOSAIC_TILE));
            parts.plinth.push(
                new THREE.BoxGeometry(0.026, 0.14, 7.54).translate(faceX + side * 0.013, floorY + 0.07, 3.75),
                new THREE.BoxGeometry(1.08, 0.14, 0.026).translate(cx, floorY + 0.07, -0.013),
                new THREE.BoxGeometry(1.08, 0.14, 0.026).translate(cx, floorY + 0.07, 7.513),
            );
            addWallExpansionSeams(parts, faceX, floorY, [1.5, 4.5, 6.4], facing);
            parts.signMongKok.push(createVerticalQuad(faceX + side * 0.015, floorY + 2.04, 3.2, 1.12, 0.56, facing));
            addContactShadow(parts, cx + side * 0.12, 3.75, 0.84, 7.5, 0.24, floorY);
        }
        // 2 tiny flush switch cover plates on West pier South (+Z, z = +7.50) face (p_25)
        for (const sx of [-2.72, -2.48]) {
            parts.steel.push(new THREE.BoxGeometry(0.085, 0.085, 0.01).translate(sx, floorY + 1.38, 7.505));
            parts.pewterBeam.push(new THREE.BoxGeometry(0.022, 0.026, 0.012).translate(sx, floorY + 1.38, 7.512));
        }
        addTwoBarTubularGuardrail(parts, -2, 7.55, 8.85, floorY);
        addTwoBarTubularGuardrail(parts, -0.1, 7.55, 8.85, floorY);
        return;
    }
    // L3 solid East rear enclosure behind massive open-stair pier (X[+2.01, +3.05], lz[+0.22, +7.50], p_28) — plinth on exposed outer/South faces ONLY!
    parts.greyMosaic.push(createMosaicBox(2.53, floorY + SOFFIT_BOTTOM / 2, 3.86, 1.04, SOFFIT_BOTTOM, 7.28, MOSAIC_TILE));
    parts.plinth.push(
        new THREE.BoxGeometry(0.026, 0.14, 7.3).translate(3.063, floorY + 0.07, 3.86),
        new THREE.BoxGeometry(1.04, 0.14, 0.026).translate(2.53, floorY + 0.07, 7.513),
    );
    addWallExpansionSeams(parts, 3.05, floorY, [2.2, 5.2], '+x');
    parts.signMongKok.push(createVerticalQuad(3.065, floorY + 2.04, 3.8, 1.12, 0.56, '+x'));
    addContactShadow(parts, 2.53, 3.86, 1.04, 7.28, 0.24, floorY);

    // L3 rear under-belly cladding at lz ∈ [+6.9, +7.6] in authentic matte architectural pewter steel + upper fascia cleanly above plinth & clear of East core (p_30 / hd_20)
    parts.pewterBeam.push(
        new THREE.BoxGeometry(4, 2.41, 0.7).translate(0, floorY + 0.14 + 2.41 / 2, 7.25),
        new THREE.BoxGeometry(4, SOFFIT_BOTTOM - 2.55 + 0.02, 0.28).translate(0, floorY + 2.55 + (SOFFIT_BOTTOM - 2.55 + 0.02) / 2, 7.46),
    );
    parts.plinth.push(new THREE.BoxGeometry(4.02, 0.14, 0.026).translate(0, floorY + 0.07, 7.613));
    for (const seamX of [-1.05, 0, 1.05]) {
        parts.plinth.push(new THREE.BoxGeometry(0.014, SOFFIT_BOTTOM - 0.14, 0.01).translate(seamX, floorY + 0.14 + (SOFFIT_BOTTOM - 0.14) / 2, 7.604));
    }
    parts.steel.push(
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-2.01, floorY + SOFFIT_BOTTOM / 2, 7.6),
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(2.01, floorY + SOFFIT_BOTTOM / 2, 7.6),
    );
    addContactShadow(parts, 0, 7.72, 4.2, 0.34, 0.1, floorY);
    // Low brushed-stainless tubular headroom protection barrier across rear face (p_30 / hd_20)
    parts.brushedStainless.push(
        new THREE.CylinderGeometry(0.02, 0.02, 4.1, 8).rotateZ(Math.PI / 2).translate(0, floorY + 0.96, 7.72),
        new THREE.CylinderGeometry(0.018, 0.018, 4.1, 8).rotateZ(Math.PI / 2).translate(0, floorY + 0.52, 7.72),
    );
    for (const px of [-2.02, 0, 2.02]) {
        parts.brushedStainless.push(
            new THREE.CylinderGeometry(0.02, 0.02, 0.96, 8).translate(px, floorY + 0.48, 7.72),
            new THREE.CylinderGeometry(0.048, 0.052, 0.016, 10).translate(px, floorY + 0.008, 7.72),
        );
    }
}

// Zone 2 North-Mid (cz = -3/-2): solid L3 E/W Express cores, L2 elevated B.C.F. hatch, smooth concrete chute cheeks & solid L2 E/W core walls (l1_04, l1_11, hd_11, l2pre_25, l2_05)
function addNorthMidExpressFramingWalls(parts, cz, floorY, isUpperL2) {
    if (!isUpperL2) {
        if (cz === -3) {
            // Solid L3 West Express flank (X[-3.05, -1.92], lz[+8.0, +12.0]) — plinth cleanly South of (-3.3, +8.0) column plinth!
            parts.greyMosaic.push(createMosaicBox(-2.485, floorY + SOFFIT_BOTTOM / 2, 10, 1.13, SOFFIT_BOTTOM, 4, MOSAIC_TILE));
            parts.plinth.push(new THREE.BoxGeometry(0.026, 0.14, 3.38).translate(-3.063, floorY + 0.07, 10.31));
            addContactShadow(parts, -2.485, 10, 1.13, 4, 0.24, floorY);
            return;
        }
        if (cz !== -2) return;
        // L3 Zone 2 East Core (X[+0.12, +3.05], lz[-10.5, +0.5]) + solid West Express continuation (X[-3.05, -1.92], lz[-12.0, -8.0])
        parts.greyMosaic.push(
            createMosaicBox(1.585, floorY + SOFFIT_BOTTOM / 2, -5, 2.93, SOFFIT_BOTTOM, 11, MOSAIC_TILE),
            createMosaicBox(-2.485, floorY + SOFFIT_BOTTOM / 2, -10, 1.13, SOFFIT_BOTTOM, 4, MOSAIC_TILE),
        );
        parts.plinth.push(
            new THREE.BoxGeometry(2.97, 0.14, 11.04).translate(1.585, floorY + 0.07, -5),
            new THREE.BoxGeometry(0.026, 0.14, 3.38).translate(-3.063, floorY + 0.07, -10.31),
        );
        parts.steel.push(
            new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(3.05, floorY + SOFFIT_BOTTOM / 2, -10.5),
            new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(3.05, floorY + SOFFIT_BOTTOM / 2, 0.5),
            new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(0.12, floorY + SOFFIT_BOTTOM / 2, 0.5),
        );
        addWallExpansionSeams(parts, 3.05, floorY, [-8.8, -6.2, -1.8], '+x');
        addWallExpansionSeams(parts, 0.12, floorY, [-6.4, -3.8, -1.2], '-x');
        addWallExpansionSeams(parts, -3.05, floorY, [-10], '-x');
        addContactShadow(parts, 1.585, -5, 2.93, 11, 0.28, floorY);
        addContactShadow(parts, -2.485, -10, 1.13, 4, 0.24, floorY);
        // Recessed North double stainless CAUTION door + security card reader + small centered white strobe box above lintel (hd_19)
        addRecessedDoubleDoorZ(parts, 1.99, floorY, -10.5, '-z', { width: 1.32, height: 2.12, withCardReader: true });
        parts.whiteEnamel.push(new THREE.BoxGeometry(0.14, 0.11, 0.055).translate(1.99, floorY + 2.38, -10.528));
        parts.lightPanel.push(new THREE.BoxGeometry(0.07, 0.05, 0.012).translate(1.99, floorY + 2.38, -10.558));
        // Continuous East (+x) grey-mosaic wall carrying compact 旺角 Mong Kok, overhead "?" cube & Giant Street Map w/ white vent (p_29)
        parts.signMongKok.push(
            createVerticalQuad(3.065, floorY + 2.04, -7.6, 1.12, 0.56, '+x'),
            createVerticalQuad(3.065, floorY + 2.04, -1, 1.12, 0.56, '+x'),
            createVerticalQuad(0.105, floorY + 2.04, -3.8, 1.12, 0.56, '-x'),
            createVerticalQuad(-3.065, floorY + 2.04, -10, 1.12, 0.56, '-x'),
        );
        addHelpPointCube(parts, 3.56, floorY + 2.66, -6);
        addGiantMapWithPelmet(parts, 3.055, floorY + 1.54, -3.8, 1.72, 1.1, '+x', true);
        return;
    }

    if (cz === -3) {
        const frontZ = 11.2; // world z = -60.8 (exact hd_11)
        const bx = 1.685; // X[+0.12, +3.25] directly East of West-lane Express #3 (X[-1.80, -0.10])!
        parts.greyMosaic.push(createMosaicBox(bx, Y_L2 + SOFFIT_BOTTOM / 2, 11.6, 3.13, SOFFIT_BOTTOM, 0.8, MOSAIC_TILE));
        parts.plinth.push(
            new THREE.BoxGeometry(0.026, 0.14, 0.82).translate(3.263, Y_L2 + 0.07, 11.6),
            new THREE.BoxGeometry(3.15, 0.14, 0.026).translate(bx, Y_L2 + 0.07, frontZ - 0.013),
        );
        parts.steel.push(new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(3.25, Y_L2 + SOFFIT_BOTTOM / 2, frontZ));
        // Elevated recessed stainless double-panel B.C.F. access hatch directly left (+X) of Express #3 mouth (p_24b / hd_11)
        addBcfElevatedHatchZ(parts, 1.35, Y_L2, frontZ, '-z');
        // Slim West (-X) foreground bullnose grey-mosaic framing pier (X[-3.05, -1.92], p_23, hd_10, l2_05)
        addGreyMosaicPierWithPlinth(parts, -2.485, 11.6, Y_L2, 1.13, 0.8, SOFFIT_BOTTOM, 0.055, true);
        addContactShadow(parts, -2.68, 11.55, 0.96, 0.9, 0.14, Y_L2);
        // Smooth painted architectural grey concrete lining BOTH East (X = +0.106) & West (X = -1.906) chute cheeks inside front piers (8 mm clear of mosaic, hd_10, hd_11)
        parts.smoothConcreteGrey.push(
            new THREE.BoxGeometry(0.012, SOFFIT_BOTTOM, 0.8).translate(0.106, Y_L2 + SOFFIT_BOTTOM / 2, 11.6),
            new THREE.BoxGeometry(0.012, SOFFIT_BOTTOM, 0.72).translate(-1.906, Y_L2 + SOFFIT_BOTTOM / 2, 11.6),
        );
        // Recessed architectural charcoal-pewter chute soffit flush inside L2 ceiling cutout (p_24b / hd_11, ZERO dangling black slab!)
        parts.pewterBeam.push(new THREE.BoxGeometry(2.04, 0.04, 0.8).translate(-0.9, Y_L2 + SOFFIT_BOTTOM + 0.04, 11.6));
        parts.plinth.push(new THREE.BoxGeometry(2.02, 0.018, 0.03).translate(-0.9, Y_L2 + SOFFIT_BOTTOM + 0.014, 11.24));
        parts.lightPanel.push(new THREE.BoxGeometry(1.48, 0.02, 0.12).translate(-0.9, Y_L2 + SOFFIT_BOTTOM + 0.01, 11.6));
        parts.whiteEnamel.push(
            new THREE.CylinderGeometry(0.06, 0.068, 0.032, 12).translate(-0.9, Y_L2 + SOFFIT_BOTTOM + 0.002, 11.35),
        );
        return;
    }

    if (cz === -2) {
        // East B.C.F. core (X[+0.12, +3.25], lz[-12.0, -6.0]) + solid East flank enclosing esc_nmid_south_l2_l1 (X[+1.92, +2.85], lz[-6.0, +2.0])
        // + West front pier (lz[-12.0, -11.2]) + open cross-view bay (lz[-11.2, -8.5], l2_05/hd_11!) + solid West core wall (X[-2.85, -1.92], lz[-8.5, +2.0])
        // + flush solid West South core fill (X[-1.92, -0.12], lz[+0.01, +2.0]) eliminating any dead-end corridor beside esc_nmid_south_l2_l1!
        parts.greyMosaic.push(
            createMosaicBox(1.685, Y_L2 + SOFFIT_BOTTOM / 2, -9, 3.13, SOFFIT_BOTTOM, 6, MOSAIC_TILE),
            createMosaicBox(2.385, Y_L2 + SOFFIT_BOTTOM / 2, -2, 0.93, SOFFIT_BOTTOM, 8, MOSAIC_TILE),
            createMosaicBox(-2.385, Y_L2 + SOFFIT_BOTTOM / 2, -3.25, 0.93, SOFFIT_BOTTOM, 10.5, MOSAIC_TILE),
            // Shared center divider wall (X[-0.08, +0.12], lz[-8.0, +2.0] tucked 4 cm behind Express #3 -0.12 concrete liner) + flush solid West South core block (lz[+0.01, +2.0])
            createMosaicBox(0.02, Y_L2 + SOFFIT_BOTTOM / 2, -3, 0.2, SOFFIT_BOTTOM, 10, MOSAIC_TILE),
            createMosaicBox(-1.02, Y_L2 + SOFFIT_BOTTOM / 2, 1.005, 1.8, SOFFIT_BOTTOM, 1.99, MOSAIC_TILE),
        );
        parts.plinth.push(
            new THREE.BoxGeometry(0.026, 0.14, 6.02).translate(3.263, Y_L2 + 0.07, -9),
            new THREE.BoxGeometry(0.97, 0.14, 8.04).translate(2.385, Y_L2 + 0.07, -2),
            new THREE.BoxGeometry(0.026, 0.14, 10.54).translate(-2.863, Y_L2 + 0.07, -3.25),
            new THREE.BoxGeometry(0.95, 0.14, 0.026).translate(-2.385, Y_L2 + 0.07, -8.513),
            new THREE.BoxGeometry(0.026, 0.14, 7.98).translate(0.133, Y_L2 + 0.07, -1.99),
            new THREE.BoxGeometry(2.98, 0.14, 0.028).translate(-1.365, Y_L2 + 0.07, 2.012),
        );
        parts.steel.push(
            new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(3.25, Y_L2 + SOFFIT_BOTTOM / 2, -6),
            new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(2.85, Y_L2 + SOFFIT_BOTTOM / 2, 2),
            new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-2.85, Y_L2 + SOFFIT_BOTTOM / 2, -8.5),
            new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-2.85, Y_L2 + SOFFIT_BOTTOM / 2, 2),
            new THREE.BoxGeometry(0.024, SOFFIT_BOTTOM, 0.024).translate(0.12, Y_L2 + SOFFIT_BOTTOM / 2, 1.98),
        );
        addWallExpansionSeams(parts, 3.25, Y_L2, [-10.5, -7.8], '+x');
        addWallExpansionSeams(parts, 2.85, Y_L2, [-4.2, -1.6, 0.8], '+x');
        addWallExpansionSeams(parts, -2.85, Y_L2, [-6.5, -3.8, -0.8], '-x');
        parts.signMongKok.push(
            createVerticalQuad(3.265, Y_L2 + 2.04, -9, 1.12, 0.56, '+x'),
            createVerticalQuad(2.865, Y_L2 + 2.04, -2, 1.12, 0.56, '+x'),
            createVerticalQuad(-2.865, Y_L2 + 2.04, -5.2, 1.12, 0.56, '-x'),
        );
        addFramedPanel(parts, 2.85, Y_L2 + 1.44, 0.4, 1.08, 1.08, '+x', [0, 0, 1, 1], 0.026, 0.022, 'stationLayoutMap');
        // Authentic l2pre_25 West solid wall hardware: recessed B.T.M. door + 3D Hazard Strobe + compact 旺角
        addRecessedSideBtmDoor(parts, -2.85, Y_L2, -2.6, '-x');
        add3DHazardStrobeBox(parts, -2.85, Y_L2, -3.5, '-x', 1.88);
        // Clean flush South mechanical room face directly beside esc_nmid_south_l2_l1 (ZERO dead-end wall pocket!)
        addRecessedDoubleDoorZ(parts, -1.42, Y_L2, 2, '+z', { width: 1.24, height: 2.12 });
        addHvacLouvreGrille(parts, -1.42, Y_L2 + 2.52, 2.012, 0.58, 0.34, '+z');
        addContactShadow(parts, 2.385, -2, 0.93, 8, 0.24, Y_L2);
        addContactShadow(parts, -2.505, -3.25, 0.69, 10.5, 0.24, Y_L2);
        addContactShadow(parts, -1.02, 1.005, 1.8, 1.99, 0.24, Y_L2);

        // West front pier continuation (lz[-12.0, -11.2]) with compact 旺角 framing the open l2_05 / hd_11 cross-view bay
        addGreyMosaicPierWithPlinth(parts, -2.485, -11.6, Y_L2, 1.13, 0.8, SOFFIT_BOTTOM, 0.055, true);
        addContactShadow(parts, -2.68, -11.55, 0.96, 0.9, 0.14, Y_L2);
        parts.signMongKok.push(createVerticalQuad(-3.065, Y_L2 + 2.04, -11.6, 0.68, 0.34, '-x'));
        // Smooth concrete lining on East B.C.F. chute wall (lz[-12.0, -7.2]) & West front pier ONLY (8 mm clear of mosaic, leaving lz[-11.2, -8.5] genuinely open!)
        parts.smoothConcreteGrey.push(
            new THREE.BoxGeometry(0.012, SOFFIT_BOTTOM, 4.8).translate(0.106, Y_L2 + SOFFIT_BOTTOM / 2, -9.6),
            new THREE.BoxGeometry(0.012, SOFFIT_BOTTOM, 0.8).translate(-1.906, Y_L2 + SOFFIT_BOTTOM / 2, -11.6),
        );
        // Recessed architectural charcoal-pewter chute soffit stopping FLUSH at L1 opening lip (lz ∈ [-12.0, -8.20], ZERO overhang or Z-fighting!)
        parts.pewterBeam.push(new THREE.BoxGeometry(2.04, 0.04, 3.8).translate(-0.9, Y_L2 + SOFFIT_BOTTOM + 0.04, -10.1));
        for (const lz of [-11.3, -10.3, -9.2, -8.3]) {
            parts.plinth.push(new THREE.BoxGeometry(2.02, 0.018, 0.03).translate(-0.9, Y_L2 + SOFFIT_BOTTOM + 0.014, lz));
        }
        parts.lightPanel.push(new THREE.BoxGeometry(1.48, 0.02, 0.12).translate(-0.9, Y_L2 + SOFFIT_BOTTOM + 0.01, -9.8));
    }
}

// Zone 3 Central L2 (cz = 0): West p_17 core + solid East core flank, recessed bench+AED alcove (p_16), shifted piers & curved West guardrail (hd_03)
function addCentralExpressL2Landmarks(parts, floorY) {
    // 1. Solid inner backing of West core (X[-2.60, -2.02], lz[-6.5, -0.5]) + outer 15 cm grey-mosaic skin (X[-2.75, -2.60]) split cleanly around recessed plant door jambs
    parts.greyMosaic.push(
        createMosaicBox(-2.31, floorY + SOFFIT_BOTTOM / 2, -3.5, 0.58, SOFFIT_BOTTOM, 6, MOSAIC_TILE),
        createMosaicBox(-2.675, floorY + SOFFIT_BOTTOM / 2, -6.385, 0.15, SOFFIT_BOTTOM, 0.23, MOSAIC_TILE),
        createMosaicBox(-2.675, floorY + SOFFIT_BOTTOM / 2, -4.45, 0.15, SOFFIT_BOTTOM, 1.16, MOSAIC_TILE),
        createMosaicBox(-2.675, floorY + SOFFIT_BOTTOM / 2, -1.665, 0.15, SOFFIT_BOTTOM, 2.33, MOSAIC_TILE),
        // Lintel headers over the two 15 cm recessed plant doors (z = -5.65 & z = -3.35)
        createMosaicBox(-2.675, floorY + 2.59, -5.65, 0.15, 0.82, 1.24, MOSAIC_TILE),
        createMosaicBox(-2.675, floorY + 2.59, -3.35, 0.15, 0.82, 1.04, MOSAIC_TILE),
        // Solid flush East Express core flank (X[+2.02, +3.01], lz[-6.5, +0.9]) clear of Express #5 concrete liner!
        createMosaicBox(2.515, floorY + SOFFIT_BOTTOM / 2, -2.8, 0.99, SOFFIT_BOTTOM, 7.4, MOSAIC_TILE),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(0.18, 0.14, 0.25).translate(-2.675, floorY + 0.07, -6.385),
        new THREE.BoxGeometry(0.18, 0.14, 1.18).translate(-2.675, floorY + 0.07, -4.45),
        new THREE.BoxGeometry(0.18, 0.14, 2.35).translate(-2.675, floorY + 0.07, -1.665),
        new THREE.BoxGeometry(0.026, 0.14, 7.42).translate(3.023, floorY + 0.07, -2.8),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-2.75, floorY + SOFFIT_BOTTOM / 2, -6.5),
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-2.75, floorY + SOFFIT_BOTTOM / 2, -0.5),
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(3.01, floorY + SOFFIT_BOTTOM / 2, -6.5),
    );
    addWallExpansionSeams(parts, -2.75, floorY, [-3.95, -2.75, -0.85], '-x');
    addWallExpansionSeams(parts, 3.01, floorY, [-4.8, -2.2, 0.2], '+x');
    parts.signMongKok.push(createVerticalQuad(3.025, floorY + 2.04, -3.5, 1.12, 0.56, '+x'));
    addContactShadow(parts, -2.36, -3.5, 0.78, 6, 0.24, floorY);
    addContactShadow(parts, 2.61, -2.8, 0.8, 7.4, 0.24, floorY);

    // Authentic p_17 West core wall hardware facing Platform 1 (-x, x = -2.75 / recessed doors at x = -2.60)
    addFlushFireCabinet(parts, -2.75, floorY, -1.45, '-x', { height: 1.1, signY: 2.26 });
    addRecessedAlarmCompartment(parts, -2.75, floorY, -2.1, '-x');
    add3DHazardStrobeBox(parts, -2.75, floorY, -2.55, '-x', 1.88);
    addRecessedSideBtmDoor(parts, -2.6, floorY, -3.35, '-x');
    parts.signMongKok.push(createVerticalQuad(-2.765, floorY + 2.04, -4.5, 1.12, 0.56, '-x'));
    addRecessedSideDoubleDoor(parts, -2.6, floorY, -5.65, '-x', 1.12, 2.12);

    // 2. Recessed West bench + green AED wall alcove (lz ∈ [-0.5, +1.05], p_16; bench placed by addCentralExpressLandmarks!)
    parts.greyMosaic.push(createMosaicBox(-2.24, floorY + SOFFIT_BOTTOM / 2, 0.275, 0.44, SOFFIT_BOTTOM, 1.55, MOSAIC_TILE));
    parts.plinth.push(new THREE.BoxGeometry(0.026, 0.14, 1.56).translate(-2.473, floorY + 0.07, 0.275));
    addWallAedCabinet(parts, -2.46, floorY + 1.56, 0.35, '-x');
    parts.steel.push(new THREE.CylinderGeometry(0.085, 0.085, 0.012, 10).translate(-2.68, floorY + SOFFIT_BOTTOM - 0.006, 0.35));
    parts.lightPanel.push(new THREE.CircleGeometry(0.064, 10).rotateX(Math.PI / 2).translate(-2.68, floorY + SOFFIT_BOTTOM - 0.019, 0.35));

    // 3. Solid North rear mosaic bulkhead closing BOTH shafts cleanly inside X[-1.88, +1.88], z ∈ [-6.48, -5.90] (zero flank/concrete overlap!)
    parts.greyMosaic.push(createMosaicBox(0, floorY + SOFFIT_BOTTOM / 2, -6.19, 3.76, SOFFIT_BOTTOM, 0.58, MOSAIC_TILE));
    parts.plinth.push(new THREE.BoxGeometry(3.78, 0.14, 0.026).translate(0, floorY + 0.07, -6.495));
    addHvacLouvreGrille(parts, -1, floorY + 2.48, -6.485, 0.58, 0.34, '-z');
    addHvacLouvreGrille(parts, 1, floorY + 2.48, -6.485, 0.58, 0.34, '-z');

    // 4. Shifted non-overlapping twin bullnose grey-mosaic landing piers (-2.50, +1.55) & (+2.59, +1.40) + West pier compact 旺角 (p_16)
    addGreyMosaicPierWithPlinth(parts, -2.5, 1.55, floorY, 0.9, 1);
    addGreyMosaicPierWithPlinth(parts, 2.59, 1.4, floorY, 0.92, 1, SOFFIT_BOTTOM, 0.068, true);
    addContactShadow(parts, 2.75, 1.4, 0.88, 1.15, 0.14, floorY);
    parts.signMongKok.push(createVerticalQuad(-2.965, floorY + 2.04, 1.55, 0.78, 0.39, '-x'));
    // Subtle brushed-stainless trim post kissing West escalator balustrade + curved West guardrail ONLY (no fake East guardrail, hd_03 / p_16)
    parts.brushedStainless.push(new THREE.BoxGeometry(0.08, 1.24, 0.1).translate(-1.89, floorY + 0.62, 1.82));
    addCurvedTwoBarGuardrail(parts, -1.92, 2.1, 3.45, floorY);
}

// Zone 3B Exit C2 L2 (cz = +1): solid West escalator cheek, flush shared center spine (zero Z-fighting!), flanking rails & vertical-picket crowd railing (p_13/p_14)
function addZone3BStructuralPiers(parts, floorY) {
    // Solid West cheek (X[-2.85, -1.99], lz[-3.0, +4.4]) & continuous flush shared center spine (X[-0.22, +0.22], lz[-3.0, +4.4])
    parts.greyMosaic.push(
        createMosaicBox(-2.42, floorY + SOFFIT_BOTTOM / 2, 0.7, 0.86, SOFFIT_BOTTOM, 7.4, MOSAIC_TILE),
        createMosaicBox(0, floorY + SOFFIT_BOTTOM / 2, 0.7, 0.44, SOFFIT_BOTTOM, 7.4, MOSAIC_TILE),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(0.9, 0.14, 7.42).translate(-2.42, floorY + 0.07, 0.7),
        new THREE.BoxGeometry(0.46, 0.14, 7.42).translate(0, floorY + 0.07, 0.7),
    );
    addWallExpansionSeams(parts, -2.85, floorY, [-1.5, 1, 3.2], '-x');
    parts.signMongKok.push(createVerticalQuad(-2.865, floorY + 2.04, 0.7, 1.12, 0.56, '-x'));
    addContactShadow(parts, -2.42, 0.7, 0.86, 7.4, 0.24, floorY);
    addContactShadow(parts, 0, 0.7, 0.44, 7.4, 0.2, floorY);

    addTwoBarTubularGuardrail(parts, -2.04, 5.05, 6.15, floorY);
    addTwoBarTubularGuardrail(parts, -0.14, 5.05, 6.15, floorY);
    // West Platform 1 vertical-picket chrome crowd railing with walkthrough gap [+10.05..+10.55] (p_13 / hd_08)
    addVerticalPicketGuardrail(parts, -2.95, 8.65, -2.95, 10.05, floorY);
    addVerticalPicketGuardrail(parts, -2.95, 10.55, -2.95, 11.6, floorY);
}

// Zone 4 L2 (cz = +2): 4 corner piers, solid monolithic 1.31 m E/W core flanks (ZERO thin 0.24 m walls!), Fire/BTM walls flush at ±3.18, North/South mouths (t_03, t_09, w_05, w_24)
function addZone4L2StructuralPiers(parts, floorY) {
    for (const sz of [-9.375, 9.375]) {
        addGreyMosaicPierWithPlinth(parts, -2.605, sz, floorY, 1.15, 1.15);
        addGreyMosaicPierWithPlinth(parts, 2.605, sz, floorY, 1.15, 1.15);
    }
    // NE pier East (+x) face carries compact 旺角 Mong Kok framing the hd_06 twin-bench alcove (t_09)
    parts.signMongKok.push(
        createVerticalQuad(3.195, floorY + 2.04, -9.375, 0.76, 0.38, '+x'),
        createVerticalQuad(-3.195, floorY + 2.04, 9.375, 0.76, 0.38, '-x'),
    );
    // Solid monolithic East & West core flanks (X[±1.87, ±3.18], 1.31 m thick, flush with NE/NW/SE/SW piers & L3->L2 arrival cutouts ±6.10!)
    parts.greyMosaic.push(
        createMosaicBox(2.525, floorY + SOFFIT_BOTTOM / 2, 0.35, 1.31, SOFFIT_BOTTOM, 11.5, MOSAIC_TILE),
        createMosaicBox(-2.525, floorY + SOFFIT_BOTTOM / 2, -0.35, 1.31, SOFFIT_BOTTOM, 11.5, MOSAIC_TILE),
        // Full-span North & South overhead mosaic lintel fascias resting squarely on BOTH piers (ZERO cantilevered floating end, t_03 & w_05!)
        createMosaicBox(0, floorY + 2.88, -9.375, 4.06, 0.24, 0.48, MOSAIC_TILE),
        createMosaicBox(0, floorY + 2.83, 9.375, 4.06, 0.34, 0.96, MOSAIC_TILE),
        // Low center bullnose divider parapet separating East & West lanes across L2 North/South arrival bays
        createMosaicBox(0, floorY + 0.52, -7.75, 0.24, 1.04, 3.3, MOSAIC_TILE),
        createMosaicBox(0, floorY + 0.52, 7.75, 0.24, 1.04, 3.3, MOSAIC_TILE),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(0.026, 0.14, 11.54).translate(3.193, floorY + 0.07, 0.35),
        new THREE.BoxGeometry(1.31, 0.14, 0.026).translate(2.525, floorY + 0.07, -5.413),
        new THREE.BoxGeometry(1.31, 0.14, 0.026).translate(2.525, floorY + 0.07, 6.113),
        new THREE.BoxGeometry(0.026, 0.14, 11.54).translate(-3.193, floorY + 0.07, -0.35),
        new THREE.BoxGeometry(1.31, 0.14, 0.026).translate(-2.525, floorY + 0.07, -6.113),
        new THREE.BoxGeometry(1.31, 0.14, 0.026).translate(-2.525, floorY + 0.07, 5.413),
        new THREE.BoxGeometry(0.26, 0.14, 3.18).translate(0, floorY + 0.07, -7.79),
        new THREE.BoxGeometry(0.26, 0.14, 3.18).translate(0, floorY + 0.07, 7.79),
    );
    addContactShadow(parts, 2.655, 0.35, 1.05, 11.5, 0.26, floorY);
    addContactShadow(parts, -2.655, -0.35, 1.05, 11.5, 0.26, floorY);

    // Zone 4 North pier North (-z) faces: ↙ ②/④ on NE pier & ↘ ②/④ on NW pier (t_03)
    addFramedPanel(parts, 2.605, floorY + 1.56, -9.95, 0.48, 0.96, '-z', [0.875, 0.75, 1, 1], 0.022, 0.02, 'platformHdSigns');
    addFramedPanel(parts, -2.605, floorY + 1.56, -9.95, 0.48, 0.96, '-z', [0.5, 0, 0.75, 1], 0.022, 0.02, 'pillarPanelsL2');
    // Vertical-picket chrome guardrails flanking East UP escalator mouth + short guide return keeping West esc_south_n_l3_l2 exit 1.30 m wide open (t_03)
    addVerticalPicketGuardrail(parts, 1.92, -10.75, 1.92, -9.55, floorY);
    addVerticalPicketGuardrail(parts, 0.02, -10.75, 0.02, -9.55, floorY);
    addVerticalPicketGuardrail(parts, -0.62, -9.9, -0.05, -9.9, floorY);

    // Zone 4 South (lz = +9.375, w_05): SE pier ↙ ② route map, silver-framed inner West poster & West flank guardrail
    addFramedPanel(parts, 2.605, floorY + 1.56, 9.95, 0.6, 1.32, '+z', [0.75, 0, 1, 1], 0.022, 0.02, 'pillarPanelsL2');
    addEscalatorSilverLightbox(parts, 2.03, floorY + 1.56, 9.4, 0.64, 0.92, '-x', ESCALATOR_POSTER_UVS[0]);
    addVerticalPicketGuardrail(parts, -1.92, 9.5, -1.92, 10.65, floorY);

    // Zone 4 East solid core wall (+3.18): Fire Cabinet (-3.6) + 3D Hazard Strobe (-2.6) + B.T.M. door (-1.9) + clean compact 旺角 bays (+1.2, +4.4) + low socket (l2_14, l2_18)
    addFlushFireCabinet(parts, 3.18, floorY, -3.6, '+x');
    add3DHazardStrobeBox(parts, 3.18, floorY, -2.6, '+x', 1.88);
    addRecessedSideBtmDoor(parts, 3.18, floorY, -1.9, '+x');
    addWallExpansionSeams(parts, 3.18, floorY, [-4.8, -0.6, 2.4, 5.2], '+x');
    parts.signMongKok.push(
        createVerticalQuad(3.195, floorY + 2.04, 1.2, 1.12, 0.56, '+x'),
        createVerticalQuad(3.195, floorY + 2.04, 4.4, 1.12, 0.56, '+x'),
    );
    addLowWallSocketPlate(parts, 3.18, floorY, 3.2, '+x');

    // Zone 4 West solid core wall (-3.18): South cluster Fire Cabinet (+3.8) + compact 旺角 (+2.5) + 3D Hazard Strobe (+1.8) + B.T.M. door (+1.1, w_24); clean North bays + 旺角 (-3.2, w_28)
    addFlushFireCabinet(parts, -3.18, floorY, 3.8, '-x');
    add3DHazardStrobeBox(parts, -3.18, floorY, 1.8, '-x', 1.88);
    addRecessedSideBtmDoor(parts, -3.18, floorY, 1.1, '-x');
    addWallExpansionSeams(parts, -3.18, floorY, [-5, -2.2, 0.1, 4.8], '-x');
    parts.signMongKok.push(
        createVerticalQuad(-3.195, floorY + 2.04, 2.5, 1.12, 0.56, '-x'),
        createVerticalQuad(-3.195, floorY + 2.04, -3.2, 1.12, 0.56, '-x'),
    );
}

// Zone 4 L3 (cz = +2): ONE solid monolithic core z ∈ [-5.4, +5.4] housing non-facing scissor X escalators (n_04, n_13, n_16, n_20, s_16):
// - East (+X) esc_south_s_l3_l2 arrives DOWN-North at z = -5.0 under RED ✕ (n_04); SE solid wall + ↑①/③ + CAUTION door at z = +5.4 (s_16)
// - West (-X) esc_south_n_l3_l2 departs UP-North at z = +5.0 under green 出 EXIT (s_16); NW solid wall + CAUTION door at z = -5.4 (l3_10/n_13)
// - Continuous unbroken West P2 wall (X=-3.05, z∈[-5.4,+5.0]) & East P4 wall (X=+3.05, z∈[-5.0,+5.4]) — ZERO middle tunnel, ZERO thin walls!
function addZone4StructuralPiers(parts, floorY, isUpperL2, ctx = null) {
    if (isUpperL2) {
        addZone4L2StructuralPiers(parts, floorY);
        return;
    }

    parts.greyMosaic.push(
        // Solid monolithic West & East core flanks (1.18 m thick!)
        createMosaicBox(-2.46, floorY + SOFFIT_BOTTOM / 2, -0.2, 1.18, SOFFIT_BOTTOM, 10.4, MOSAIC_TILE),
        createMosaicBox(2.46, floorY + SOFFIT_BOTTOM / 2, 0.2, 1.18, SOFFIT_BOTTOM, 10.4, MOSAIC_TILE),
        // Solid monolithic NW & SE rear under-belly core volumes (2.20 m deep x 2.55 m tall, safely below riders at y >= 3.43 m!)
        createMosaicBox(-0.91, floorY + 1.275, -4.3, 1.92, 2.55, 2.2, MOSAIC_TILE),
        createMosaicBox(0.91, floorY + 1.275, 4.3, 1.92, 2.55, 2.2, MOSAIC_TILE),
        // Upper mosaic closure fascia + soffit cap sealing y ∈ [2.55..3.04] flush to ±6.15 ceiling opening lip (eliminates hollow cavity above CAUTION doors, 1.3m below riders!)
        createMosaicBox(-0.91, floorY + 2.795, -5.28, 1.92, 0.49, 0.24, MOSAIC_TILE),
        createMosaicBox(0.91, floorY + 2.795, 5.28, 1.92, 0.49, 0.24, MOSAIC_TILE),
    );
    parts.soffit.push(
        new THREE.BoxGeometry(1.92, 0.08, 0.9).translate(-0.91, floorY + SOFFIT_BOTTOM + 0.04, -5.75),
        new THREE.BoxGeometry(1.92, 0.08, 0.9).translate(0.91, floorY + SOFFIT_BOTTOM + 0.04, 5.75),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(1.22, 0.14, 10.44).translate(-2.46, floorY + 0.07, -0.2),
        new THREE.BoxGeometry(1.22, 0.14, 10.44).translate(2.46, floorY + 0.07, 0.2),
        new THREE.BoxGeometry(1.8, 0.14, 2.22).translate(-0.94, floorY + 0.07, -4.3),
        new THREE.BoxGeometry(1.8, 0.14, 2.22).translate(0.94, floorY + 0.07, 4.3),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-3.05, floorY + SOFFIT_BOTTOM / 2, -5.4),
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-3.05, floorY + SOFFIT_BOTTOM / 2, 5),
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(3.05, floorY + SOFFIT_BOTTOM / 2, -5),
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(3.05, floorY + SOFFIT_BOTTOM / 2, 5.4),
    );
    addWallExpansionSeams(parts, -3.05, floorY, [-3.8, -1.2, 1.6, 3.8], '-x');
    addWallExpansionSeams(parts, 3.05, floorY, [-3.2, -0.4, 2.2, 4.4], '+x');
    addContactShadow(parts, -2.46, -0.2, 1.18, 10.4, 0.24, floorY);
    addContactShadow(parts, 2.46, 0.2, 1.18, 10.4, 0.24, floorY);

    // Unbroken West P2 wall (-x, x = -3.05, n_13 / n_16 / n_20 / l3_13): 旺角 + recessed B.T.M. + 3D Hazard Strobe + 旺角 + Fire Cabinet
    addRecessedSideBtmDoor(parts, -3.05, floorY, -2.4, '-x');
    add3DHazardStrobeBox(parts, -3.05, floorY, -1.65, '-x', 1.88);
    addFlushFireCabinet(parts, -3.05, floorY, 3.2, '-x', { height: 1.3, signY: 2.5, withBreakGlass: true });
    parts.signMongKok.push(
        createVerticalQuad(-3.065, floorY + 2.04, -3.8, 1.12, 0.56, '-x'),
        createVerticalQuad(-3.065, floorY + 2.04, 0.6, 1.12, 0.56, '-x'),
        createVerticalQuad(3.065, floorY + 2.04, -1.8, 1.12, 0.56, '+x'),
        createVerticalQuad(3.065, floorY + 2.04, 2.6, 1.12, 0.56, '+x'),
    );

    // North-West face (-z, z = -5.4, l3_10 / n_13): recessed double stainless CAUTION door + small strobe
    addRecessedDoubleDoorZ(parts, -1.25, floorY, -5.4, '-z', { width: 1.3, height: 2.12 });
    // South-East face (+z, z = +5.4, s_16 / l3_22): ↑ ①/③ transfer board on inner cheek + recessed double stainless CAUTION door
    addFramedPanel(parts, 0.56, floorY + 1.56, 5.4, 0.54, 1.04, '+z', [0.75, 0.75, 0.875, 1], 0.022, 0.02, 'platformHdSigns');
    addRecessedDoubleDoorZ(parts, 1.92, floorY, 5.4, '+z', { width: 1.24, height: 2.12 });

    // South-West vertical-picket crowd guardrail + hazard tape (s_16) & North-East tubular chrome rail (n_04)
    addVerticalPicketGuardrail(parts, -1.92, 5.1, -1.92, 7.6, floorY);
    addFloorHazardTapeStrip(parts, -1.92, 5.1, 7.6, floorY);
    addTwoBarTubularGuardrail(parts, 1.92, -7.6, -5.1, floorY);

    // Portable evaporative air cooler tucked beside SW crimson column (-2.35, +8.0) per s_16
    if (ctx?.group && ctx?.resources?.models?.airCooler) {
        addClonedModel(ctx.group, ctx.resources.models.airCooler, -2.35, floorY, 8, 0);
        addContactShadow(parts, -2.35, 8, 0.82, 0.54, 0.24, floorY);
    }
}

export function addPlatformZoneStructuralPiers(parts, cz, floorY, isUpperL2, ctx = null) {
    if (cz === -4) {
        addZone1StructuralPiers(parts, floorY, isUpperL2);
        return;
    }
    if (cz === -3 || cz === -2) {
        addNorthMidExpressFramingWalls(parts, cz, floorY, isUpperL2);
        return;
    }
    if (cz === 0 && isUpperL2) {
        addCentralExpressL2Landmarks(parts, floorY);
        return;
    }
    if (cz === 1 && isUpperL2) {
        addZone3BStructuralPiers(parts, floorY);
        return;
    }
    if (cz === 2) {
        addZone4StructuralPiers(parts, floorY, isUpperL2, ctx);
        return;
    }
    if (cz === 3 && !isUpperL2) {
        // East 2-bar chrome rail South of pz = -8 (p_43 / hd_26)
        addTwoBarTubularGuardrail(parts, 2.685, -7.45, -5.8, floorY);
    }
}

// 1080p-exact Liao Yibai "Like Water" (上善若水) enclosed grey-mosaic shaft, 2x3 dark-bronze soffit, L1 crimson corner piers & deep Express ads (hd_01, hd_03)
export function addLikeWaterShaftLandmarks(ctx) {
    const { group, parts, resources } = ctx;
    const fasciaZ = 1.48; // Front face z=1.36 cleanly conceals L1 slab lip at z=1.50
    const fasciaBottomY = Y_L2 + 3.45; // 8.05 m (3.45 m headroom + reveals recessed 2x3 dark-bronze fluorescent soffit directly below Like Water, hd_01!)
    const fasciaTopY = Y_L1 + 1.02; // 10.22 m (20 mm clear beneath L1 stainless top handrail base!)
    const fasciaH = fasciaTopY - fasciaBottomY;
    const upperShaftBotY = Y_L2 + SOFFIT_BOTTOM + 0.012; // Start shaft side walls cleanly ABOVE L2 ceiling/soffit collars (zero Z-fighting!)
    const upperShaftH = fasciaTopY - upperShaftBotY;

    // 1. Enclosed 22 mm grey-mosaic shaft back wall (butting cleanly between ±1.89 side walls!) + upper flanking shaft side walls (hd_01)
    parts.greyMosaic.push(
        createMosaicBox(0, fasciaBottomY + fasciaH / 2, fasciaZ, 3.78, fasciaH, 0.24, MOSAIC_TILE),
        createMosaicBox(-2.01, upperShaftBotY + upperShaftH / 2, -2.5, 0.24, upperShaftH, 8.2, MOSAIC_TILE),
        createMosaicBox(2.01, upperShaftBotY + upperShaftH / 2, -2.5, 0.24, upperShaftH, 8.2, MOSAIC_TILE),
    );
    // Flanking crimson-mosaic L1 corner piers framing top-left & top-right of the enclosed Like Water shaft (clear of x = ±3.6 L1 paid spines!)
    for (const side of [-1, 1]) {
        addPillarWithPlinth(parts, side * 2.38, 1.88, Y_L1, 0.62, 0.62, CONCOURSE_CEILING_OFFSET, true);
        addContactShadow(parts, side * 2.52, 2.02, 0.56, 0.56, 0.14, Y_L1);
    }
    if (resources.models.starburstRelief) {
        // Bold ~2:1 liquid-chrome starburst plaque centered with balanced olive-pewter grey-mosaic margins (hd_01)
        const art = addClonedModel(group, resources.models.starburstRelief, 0, (fasciaBottomY + fasciaTopY) / 2 - 0.08, fasciaZ - 0.14, Math.PI, true);
        if (art) art.scale.set(1.22, 0.86, 1.15);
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
        createMosaicBox(-1.96, cheekMidY, soffitZ, 0.14, cheekH, soffitLen, MOSAIC_TILE),
        createMosaicBox(1.96, cheekMidY, soffitZ, 0.14, cheekH, soffitLen, MOSAIC_TILE),
    );
    parts.plinth.push(new THREE.BoxGeometry(0.032, 0.02, soffitLen).translate(0, fasciaBottomY - 0.002, soffitZ));
    for (let r = 0; r < 5; r++) {
        const ribZ = fasciaZ + 0.18 + r * 0.36;
        parts.plinth.push(new THREE.BoxGeometry(3.84, 0.018, 0.028).translate(0, fasciaBottomY - 0.002, ribZ));
    }
    // Center the 2 rows of 3 light bars cleanly BETWEEN transverse ribs (+0.18, +0.54, +0.90, +1.26)
    for (const rowZ of [fasciaZ + 0.36, fasciaZ + 1.08]) {
        for (const colX of [-1.2, 0, 1.2]) {
            parts.lightPanel.push(new THREE.BoxGeometry(1.04, 0.022, 0.095).translate(colX, fasciaBottomY - 0.006, rowZ));
        }
    }

    // 3. Stepped eye-level silver-framed portrait lightboxes cleanly spaced above handrails on BOTH shaft walls + deep L2->L3 Express chute wall (hd_01 & hd_03!)
    const upperWallStops = [
        [-4.2, 9.17, 0],
        [-2.7, 8.3, 1],
        [-1.2, 7.44, 2],
        [0.3, 6.67, 3],
    ];
    for (const [pz, py, idx] of upperWallStops) {
        addEscalatorSilverLightbox(parts, -1.885, py, pz, 0.64, 0.64, '+x', ESCALATOR_POSTER_UVS[idx]);
        addEscalatorSilverLightbox(parts, 1.885, py, pz, 0.64, 0.64, '-x', ESCALATOR_POSTER_UVS[(idx + 2) % 4]);
    }
    const deepExpressStops = [
        [3.2, 5.15, 2],
        [4.7, 4.28, 0],
        [6.2, 3.42, 1],
        [7.7, 2.58, 3],
    ];
    for (const [pz, py, idx] of deepExpressStops) {
        addEscalatorSilverLightbox(parts, 1.885, py, pz, 0.82, 0.82, '-x', ESCALATOR_POSTER_UVS[idx]);
    }

    // 4. Swept brushed-stainless outer deck fairing bridging esc_central_west_l2_l1 left balustrade flush into Express parapet (zero stainless overlap, hd_03!)
    const twinSlope = Math.atan2(FLOOR_PITCH, 8);
    const twinSlopeLen = Math.hypot(FLOOR_PITCH, 8);
    parts.brushedStainless.push(
        new THREE.BoxGeometry(0.22, 0.12, twinSlopeLen).rotateX(twinSlope).translate(-0.12, Y_L2 + FLOOR_PITCH / 2 + 0.56, -2.5),
        new THREE.BoxGeometry(0.196, 0.52, 0.84).translate(-0.12, Y_L2 + 0.56, 1.79),
    );
    for (let k = 0; k < 4; k++) {
        const t = 0.18 + k * 0.22;
        const bz = 1.5 - t * 8;
        const by = Y_L2 + t * FLOOR_PITCH + 0.64;
        parts.steel.push(new THREE.BoxGeometry(0.11, 0.095, 0.18).rotateX(twinSlope).translate(0, by, bz));
    }
}

function addNorthDoorMeshGrille(parts, cx, floorY, faceZ) {
    const gy = floorY + 2.48;
    parts.ceilingGroove.push(new THREE.BoxGeometry(0.3, 0.3, 0.008).translate(cx, gy, faceZ - 0.004));
    parts.perforatedSteel.push(new THREE.BoxGeometry(0.32, 0.32, 0.01).translate(cx, gy, faceZ - 0.02));
    parts.steel.push(
        new THREE.BoxGeometry(0.36, 0.02, 0.024).translate(cx, gy + 0.17, faceZ - 0.014),
        new THREE.BoxGeometry(0.36, 0.02, 0.024).translate(cx, gy - 0.17, faceZ - 0.014),
        new THREE.BoxGeometry(0.02, 0.32, 0.024).translate(cx - 0.17, gy, faceZ - 0.014),
        new THREE.BoxGeometry(0.02, 0.32, 0.024).translate(cx + 0.17, gy, faceZ - 0.014),
    );
    // Centered red status indicator directly above mesh grille (p_34b)
    parts.plinth.push(new THREE.BoxGeometry(0.056, 0.056, 0.018).translate(cx, floorY + 2.74, faceZ - 0.012));
    parts.escalatorRedLed.push(new THREE.BoxGeometry(0.032, 0.032, 0.012).translate(cx, floorY + 2.74, faceZ - 0.028));
}

// 1080p-exact L3 Express #5 full-depth smooth-concrete + grey-mosaic core (p_34b, p_35, p_46, hd_27) & L2 recessed West bench (p_16)
export function addCentralExpressLandmarks(ctx, link, dir) {
    const { group, parts, resources } = ctx;
    const { zStart } = link;

    addLikeWaterShaftLandmarks(ctx);

    // Place L2 recessed West bench inside the p_16 bench+AED alcove (lz ∈ [-0.5, +1.05])
    if (resources.models.bench) {
        addClonedModel(group, resources.models.bench, -2.68, Y_L2, 0.35, -Math.PI / 2);
        addContactShadow(parts, -2.68, 0.35, 0.48, 1.06, 0.22, Y_L2);
    }

    // 1. Sealed North smooth-concrete bulkhead across West core, Express #5 & East flank (X[-3.05, +3.05], lz[+1.38, +1.62], p_34b)
    parts.smoothConcreteGrey.push(new THREE.BoxGeometry(6.1, SOFFIT_BOTTOM, 0.24).translate(0, Y_L3 + SOFFIT_BOTTOM / 2, 1.5));
    parts.plinth.push(new THREE.BoxGeometry(6.14, 0.14, 0.026).translate(0, Y_L3 + 0.07, 1.37));
    parts.steel.push(
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-3.05, Y_L3 + SOFFIT_BOTTOM / 2, 1.38),
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(3.05, Y_L3 + SOFFIT_BOTTOM / 2, 1.38),
    );
    addSingleConcreteServiceDoorZ(parts, -1.1, Y_L3, 1.38, '-z');
    addNorthDoorMeshGrille(parts, -1.1, Y_L3, 1.38);
    // Twin white square 請勿吸煙 / 請勿飲食 prohibition stickers West of North door (x = -2.25, y = 1.48, p_34b)
    parts.platformExtraSigns.push(
        createVerticalQuad(-2.25, Y_L3 + 1.48, 1.368, 0.28, 0.28, '-z', [0.875, 0.75, 1, 0.875]),
    );

    // 2. Full-depth West core body (inset 10 mm from floor/soffit & outer mosaic skins) + solid East Express flank (lz[+1.63, +7.63])
    const utilMidX = -1.525;
    const utilW = 3.05;
    const utilFrontZ = 9.15;
    parts.smoothConcreteGrey.push(new THREE.BoxGeometry(utilW - 0.048, SOFFIT_BOTTOM - 0.024, 7.45).translate(utilMidX + 0.024, Y_L3 + SOFFIT_BOTTOM / 2, 5.355));
    parts.greyMosaic.push(
        createMosaicBox(-3.04, Y_L3 + SOFFIT_BOTTOM / 2, 5.36, 0.06, SOFFIT_BOTTOM, 7.46, MOSAIC_TILE),
        createMosaicBox(utilMidX, Y_L3 + SOFFIT_BOTTOM / 2, utilFrontZ - 0.03, utilW + 0.02, SOFFIT_BOTTOM, 0.06, MOSAIC_TILE),
        createMosaicBox(2.53, Y_L3 + SOFFIT_BOTTOM / 2, 4.63, 1.04, SOFFIT_BOTTOM, 6, MOSAIC_TILE),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(0.026, 0.14, 7.52).translate(-3.083, Y_L3 + 0.07, 5.39),
        new THREE.BoxGeometry(utilW + 0.04, 0.14, 0.026).translate(utilMidX, Y_L3 + 0.07, utilFrontZ + 0.013),
        new THREE.BoxGeometry(1.08, 0.14, 5.96).translate(2.53, Y_L3 + 0.07, 4.6),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-3.05, Y_L3 + SOFFIT_BOTTOM / 2, utilFrontZ),
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(0, Y_L3 + SOFFIT_BOTTOM / 2, utilFrontZ),
    );
    addWallExpansionSeams(parts, -3.07, Y_L3, [2.2, 4.6, 7.6], '-x');
    addWallExpansionSeams(parts, 3.05, Y_L3, [3.2, 5.8], '+x');
    addContactShadow(parts, utilMidX, 5.385, utilW, 7.53, 0.24, Y_L3);
    addContactShadow(parts, 2.53, 4.625, 1.04, 6.01, 0.24, Y_L3);

    // West (-x, x = -3.07) grey-mosaic wall carrying compact 旺角, low socket plate & Giant Street Map w/ clean grey mosaic below (p_35 / p_47)
    parts.signMongKok.push(
        createVerticalQuad(-3.08, Y_L3 + 2.04, 3.2, 1.12, 0.56, '-x'),
        createVerticalQuad(3.065, Y_L3 + 2.04, 4.6, 1.12, 0.56, '+x'),
    );
    addWallAedCabinet(parts, 3.05, Y_L3 + 1.46, 2.6, '+x');
    addLowWallSocketPlate(parts, -3.07, Y_L3, 3.2, '-x');
    addGiantMapWithPelmet(parts, -3.07, Y_L3 + 1.54, 6.2, 1.72, 1.1, '-x', false);

    // 3. South (+z, z = 9.15) 22 mm grey-mosaic face w/ single stainless door, sensor box & portable air cooler (p_46 / hd_27)
    addSingleConcreteServiceDoorZ(parts, -0.8, Y_L3, utilFrontZ, '+z');
    parts.whiteEnamel.push(new THREE.BoxGeometry(0.11, 0.09, 0.04).translate(-0.8, Y_L3 + 2.86, utilFrontZ + 0.014));
    addClonedModel(group, resources.models.airCooler, -2.35, Y_L3, 9.48, 0);
    addContactShadow(parts, -2.35, 9.48, 0.82, 0.54, 0.26, Y_L3);
    addTwoBarTubularGuardrail(parts, 0.06, zStart - dir * 0.15, zStart - dir * 1.15, Y_L3);

    // 4. Shifted non-overlapping East bullnose grey-mosaic structural pier directly beside Express Esc #5 (X[+2.01, +3.15], lz[+7.625, +8.975], hd_27!)
    addGreyMosaicPierWithPlinth(parts, 2.58, 8.3, Y_L3, 1.14, 1.35);
}

export function addCentralExpressEscalatorSigns(group, models, link, midX) {
    const signs = models.hangingSigns || [];
    const extra = models.hangingSignsExtra || {};
    const { fromY, zStart } = link;
    // 1080p-exact hd_27 / p_35 / p_46: crisp 1024x512 [出 EXIT | esc] box over Express Esc #5 throat + flanking 直上大堂 signs at +4.10 & -4.45
    const throatExit = extra.exitEscOnly || extra.exitUpArrow || extra.exitEscStair || signs[4];
    if (throatExit) {
        const s = addClonedModel(group, throatExit, midX, fromY + 2.5, zStart + 0.35, 0, true);
        if (s) s.scale.set(0.76, 0.76, 0.85);
    }
    addClonedModel(group, extra.expressConcourse || signs[4], 4.1, fromY + 2.58, zStart - 0.6, 0);
    addClonedModel(
        group,
        extra.expressConcourseDual || extra.expressConcourseMirrored || extra.expressConcourse || signs[4],
        -4.45,
        fromY + 2.58,
        zStart - 0.6,
        0,
    );
}
