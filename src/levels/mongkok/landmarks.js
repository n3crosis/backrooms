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
    const baseBottom = 0.14;
    const midY = floorY + baseBottom + height / 2;
    const topY = floorY + baseBottom + height;
    parts.brushedStainless.push(new THREE.BoxGeometry(0.044, height, 0.96).translate(wallX + sign * 0.008, midY, zFire));
    parts.steel.push(
        new THREE.BoxGeometry(0.056, 0.028, 1).translate(wallX + sign * 0.01, topY + 0.014, zFire),
        new THREE.BoxGeometry(0.056, 0.028, 1).translate(wallX + sign * 0.01, floorY + baseBottom - 0.004, zFire),
        new THREE.BoxGeometry(0.056, height + 0.04, 0.028).translate(wallX + sign * 0.01, midY, zFire - 0.488),
        new THREE.BoxGeometry(0.056, height + 0.04, 0.028).translate(wallX + sign * 0.01, midY, zFire + 0.488),
    );
    parts.platformHdSigns.push(
        createVerticalQuad(wallX + sign * 0.036, midY, zFire, 0.92, height - 0.04, facing, [0.375, 0.625, 0.4375, 0.71875]),
        createVerticalQuad(wallX + sign * 0.022, floorY + signY, zFire, 0.64, 0.2, facing, [0.5, 0.70996, 0.625, 0.74707]),
    );
    if (withBreakGlass) {
        parts.concourseEnamel.push(new THREE.BoxGeometry(0.04, 0.11, 0.11).translate(wallX + sign * 0.024, floorY + 1.32, zFire + 0.62));
        parts.whiteEnamel.push(new THREE.BoxGeometry(0.008, 0.052, 0.052).translate(wallX + sign * 0.046, floorY + 1.32, zFire + 0.62));
    }
}

// Separate recessed brushed-stainless alarm compartment with 3D red break-glass & green button (p_17)
function addRecessedAlarmCompartment(parts, wallX, floorY, zPos, facing) {
    const sign = facing === '+x' ? 1 : -1;
    const cy = floorY + 1.38;
    parts.plinth.push(new THREE.BoxGeometry(0.024, 0.66, 0.28).translate(wallX + sign * 0.004, cy, zPos));
    parts.brushedStainless.push(new THREE.BoxGeometry(0.028, 0.62, 0.24).translate(wallX + sign * 0.01, cy, zPos));
    parts.steel.push(
        new THREE.BoxGeometry(0.036, 0.024, 0.28).translate(wallX + sign * 0.012, cy + 0.32, zPos),
        new THREE.BoxGeometry(0.036, 0.024, 0.28).translate(wallX + sign * 0.012, cy - 0.32, zPos),
        new THREE.BoxGeometry(0.036, 0.66, 0.024).translate(wallX + sign * 0.012, cy, zPos - 0.13),
        new THREE.BoxGeometry(0.036, 0.66, 0.024).translate(wallX + sign * 0.012, cy, zPos + 0.13),
    );
    // 3D red break-glass alarm box (top) + 3D green release button (bottom)
    parts.concourseEnamel.push(new THREE.BoxGeometry(0.042, 0.108, 0.108).translate(wallX + sign * 0.034, floorY + 1.54, zPos));
    parts.whiteEnamel.push(new THREE.BoxGeometry(0.008, 0.054, 0.054).translate(wallX + sign * 0.057, floorY + 1.54, zPos));
    parts.ktlLineGreen.push(new THREE.BoxGeometry(0.038, 0.09, 0.09).translate(wallX + sign * 0.032, floorY + 1.24, zPos));
    parts.whiteEnamel.push(new THREE.BoxGeometry(0.008, 0.038, 0.038).translate(wallX + sign * 0.053, floorY + 1.24, zPos));
}

function addRecessedSideBtmDoor(parts, wallX, floorY, zDoor, facing, zHazard = null) {
    const sign = facing === '+x' ? 1 : -1;
    const h = 2.14;
    const w = 0.92;
    // Grounded flush recessed stainless B.T.M. plant door (p_06, p_11, p_17)
    parts.plinth.push(new THREE.BoxGeometry(0.024, h + 0.04, w + 0.06).translate(wallX + sign * 0.004, floorY + h / 2 + 0.01, zDoor));
    parts.brushedStainless.push(new THREE.BoxGeometry(0.032, h - 0.02, w - 0.02).translate(wallX + sign * 0.014, floorY + h / 2, zDoor));
    parts.steel.push(
        new THREE.BoxGeometry(0.046, 0.048, w + 0.08).translate(wallX + sign * 0.016, floorY + h + 0.014, zDoor),
        new THREE.BoxGeometry(0.046, h + 0.03, 0.048).translate(wallX + sign * 0.016, floorY + h / 2 + 0.01, zDoor - w / 2 - 0.02),
        new THREE.BoxGeometry(0.046, h + 0.03, 0.048).translate(wallX + sign * 0.016, floorY + h / 2 + 0.01, zDoor + w / 2 + 0.02),
        new THREE.BoxGeometry(0.038, 0.16, 0.024).translate(wallX + sign * 0.038, floorY + 1.02, zDoor + 0.34),
        new THREE.BoxGeometry(0.014, 0.2, w - 0.06).translate(wallX + sign * 0.034, floorY + 0.11, zDoor),
    );
    parts.platformHdSigns.push(
        createVerticalQuad(wallX + sign * 0.036, floorY + 1.48, zDoor, 0.32, 0.32, facing, [0.25, 0.5, 0.375, 0.625]),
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
    parts.plinth.push(new THREE.BoxGeometry(0.024, height + 0.04, width + 0.06).translate(wallX + sign * 0.004, floorY + height / 2 + 0.01, zDoor));
    parts.brushedStainless.push(
        new THREE.BoxGeometry(0.032, height - 0.02, leafW).translate(wallX + sign * 0.014, floorY + height / 2, zDoor - width / 4 - 0.003),
        new THREE.BoxGeometry(0.032, height - 0.02, leafW).translate(wallX + sign * 0.014, floorY + height / 2, zDoor + width / 4 + 0.003),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.046, 0.048, width + 0.08).translate(wallX + sign * 0.016, floorY + height + 0.014, zDoor),
        new THREE.BoxGeometry(0.046, height + 0.03, 0.048).translate(wallX + sign * 0.016, floorY + height / 2 + 0.01, zDoor - width / 2 - 0.02),
        new THREE.BoxGeometry(0.046, height + 0.03, 0.048).translate(wallX + sign * 0.016, floorY + height / 2 + 0.01, zDoor + width / 2 + 0.02),
        new THREE.BoxGeometry(0.038, 0.16, 0.022).translate(wallX + sign * 0.038, floorY + 1.04, zDoor - 0.08),
        new THREE.BoxGeometry(0.038, 0.16, 0.022).translate(wallX + sign * 0.038, floorY + 1.04, zDoor + 0.08),
        new THREE.BoxGeometry(0.014, 0.2, width - 0.06).translate(wallX + sign * 0.034, floorY + 0.11, zDoor),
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
        new THREE.BoxGeometry(width + 0.05, h + 0.05, 0.02).translate(centerX, midY, faceZ + sign * 0.004),
        new THREE.BoxGeometry(0.016, h, 0.036).translate(centerX, midY, faceZ + sign * 0.016),
    );
    parts.brushedStainless.push(
        new THREE.BoxGeometry(leafW, h - 0.02, 0.028).translate(centerX - width / 4 - 0.003, midY, faceZ + sign * 0.014),
        new THREE.BoxGeometry(leafW, h - 0.02, 0.028).translate(centerX + width / 4 + 0.003, midY, faceZ + sign * 0.014),
    );
    parts.steel.push(
        new THREE.BoxGeometry(width + 0.07, 0.036, 0.04).translate(centerX, floorY + yTop + 0.012, faceZ + sign * 0.016),
        new THREE.BoxGeometry(width + 0.07, 0.036, 0.04).translate(centerX, floorY + yBot - 0.012, faceZ + sign * 0.016),
        new THREE.BoxGeometry(0.036, h + 0.05, 0.04).translate(centerX - width / 2 - 0.018, midY, faceZ + sign * 0.016),
        new THREE.BoxGeometry(0.036, h + 0.05, 0.04).translate(centerX + width / 2 + 0.018, midY, faceZ + sign * 0.016),
        new THREE.BoxGeometry(0.02, 0.14, 0.036).translate(centerX - 0.07, floorY + 1.38, faceZ + sign * 0.034),
        new THREE.BoxGeometry(0.02, 0.14, 0.036).translate(centerX + 0.07, floorY + 1.38, faceZ + sign * 0.034),
    );

    const leftLeafX = centerX - sign * (width * 0.25);
    const rightLeafX = centerX + sign * (width * 0.25);
    parts.platformExtraSigns.push(
        // Wide 0.48 x 0.24 m 安全帽 & 小心碰頭 decals near top (y = 1.84) + circular B.C.F. at y = 1.48 clearly peeking over 1.05 m parapet
        createVerticalQuad(leftLeafX, floorY + 1.84, faceZ + sign * 0.034, 0.48, 0.24, facing, [0.25, 0.875, 0.375, 1]),
        createVerticalQuad(rightLeafX, floorY + 1.84, faceZ + sign * 0.034, 0.48, 0.24, facing, [0.375, 0.875, 0.5, 1]),
        createRotatedCircleDecal(leftLeafX, floorY + 1.48, faceZ + sign * 0.034, 0.145, facing, [0.25, 0.75, 0.375, 0.875]),
        // Compact 0.11 x 0.055 m 3014 plaque at y = 2.38 above lintel
        createVerticalQuad(centerX + 0.36, floorY + 2.38, faceZ + sign * 0.014, 0.11, 0.055, facing, [0.375, 0.8125, 0.5, 0.875]),
    );
    // White/red fire call point at y = 2.24 cleanly between hatch top (2.08) and 3014 plaque (2.38)
    parts.whiteEnamel.push(new THREE.BoxGeometry(0.095, 0.095, 0.022).translate(centerX + 0.36, floorY + 2.24, faceZ + sign * 0.012));
    parts.concourseEnamel.push(new THREE.BoxGeometry(0.038, 0.038, 0.01).translate(centerX + 0.36, floorY + 2.24, faceZ + sign * 0.025));
}

function addRecessedDoubleDoorZ(parts, centerX, floorY, faceZ, facing, { width = 1.44, height = 2.12, withCardReader = false } = {}) {
    const sign = facing === '+z' ? 1 : -1;
    const leafW = width / 2 - 0.014;
    // Grounded flush recessed double-leaf brushed-stainless equipment door (hd_19, u_144)
    parts.plinth.push(new THREE.BoxGeometry(width + 0.06, height + 0.04, 0.022).translate(centerX, floorY + height / 2 + 0.01, faceZ + sign * 0.004));
    parts.brushedStainless.push(
        new THREE.BoxGeometry(leafW, height - 0.02, 0.032).translate(centerX - width / 4 - 0.003, floorY + height / 2, faceZ + sign * 0.014),
        new THREE.BoxGeometry(leafW, height - 0.02, 0.032).translate(centerX + width / 4 + 0.003, floorY + height / 2, faceZ + sign * 0.014),
    );
    parts.steel.push(
        new THREE.BoxGeometry(width + 0.08, 0.048, 0.046).translate(centerX, floorY + height + 0.014, faceZ + sign * 0.016),
        new THREE.BoxGeometry(0.048, height + 0.03, 0.046).translate(centerX - width / 2 - 0.02, floorY + height / 2 + 0.01, faceZ + sign * 0.016),
        new THREE.BoxGeometry(0.048, height + 0.03, 0.046).translate(centerX + width / 2 + 0.02, floorY + height / 2 + 0.01, faceZ + sign * 0.016),
        new THREE.BoxGeometry(0.024, 0.18, 0.042).translate(centerX - 0.08, floorY + 1.04, faceZ + sign * 0.038),
        new THREE.BoxGeometry(0.024, 0.18, 0.042).translate(centerX + 0.08, floorY + 1.04, faceZ + sign * 0.038),
        new THREE.BoxGeometry(width - 0.06, 0.2, 0.014).translate(centerX, floorY + 0.11, faceZ + sign * 0.034),
    );
    // Yellow CAUTION notice plaque (platformExtraSigns [0.375, 0.75, 0.5, 0.8125], 2:1)
    parts.platformExtraSigns.push(
        createVerticalQuad(centerX - sign * (width * 0.24), floorY + 1.54, faceZ + sign * 0.036, 0.36, 0.18, facing, [0.375, 0.75, 0.5, 0.8125]),
    );
    if (withCardReader) {
        const readerX = centerX + width / 2 + 0.16;
        parts.steel.push(new THREE.BoxGeometry(0.1, 0.16, 0.016).translate(readerX, floorY + 1.24, faceZ + sign * 0.01));
        parts.plinth.push(new THREE.BoxGeometry(0.068, 0.11, 0.024).translate(readerX, floorY + 1.24, faceZ + sign * 0.02));
    }
}

function addSingleConcreteServiceDoorZ(parts, doorX, floorY, faceZ, facing) {
    const sign = facing === '+z' ? 1 : -1;
    const w = 0.9;
    const h = 2.15;
    parts.plinth.push(new THREE.BoxGeometry(w + 0.08, h + 0.07, 0.024).translate(doorX, floorY + h / 2 + 0.015, faceZ + sign * 0.006));
    parts.brushedStainless.push(new THREE.BoxGeometry(w, h, 0.04).translate(doorX, floorY + h / 2, faceZ + sign * 0.018));
    parts.steel.push(
        new THREE.BoxGeometry(w + 0.12, 0.06, 0.075).translate(doorX, floorY + h + 0.04, faceZ + sign * 0.025),
        new THREE.BoxGeometry(0.06, h + 0.07, 0.075).translate(doorX - w / 2 - 0.03, floorY + h / 2 + 0.015, faceZ + sign * 0.025),
        new THREE.BoxGeometry(0.06, h + 0.07, 0.075).translate(doorX + w / 2 + 0.03, floorY + h / 2 + 0.015, faceZ + sign * 0.025),
        new THREE.BoxGeometry(0.11, 0.024, 0.05).translate(doorX + sign * 0.36, floorY + 1.02, faceZ + sign * 0.048),
        new THREE.BoxGeometry(0.24, 0.045, 0.05).translate(doorX + sign * 0.2, floorY + 2.06, faceZ + sign * 0.048),
        new THREE.BoxGeometry(w - 0.02, 0.22, 0.014).translate(doorX, floorY + 0.14, faceZ + sign * 0.04),
    );
}

function addHelpPointCube(parts, x, y, z) {
    const uv = [0.25, 0.625, 0.375, 0.75];
    parts.plinth.push(
        new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6).translate(x, y + 0.22, z),
        new THREE.BoxGeometry(0.28, 0.28, 0.08).translate(x, y, z),
    );
    parts.platformHdSigns.push(
        createVerticalQuad(x, y, z + 0.044, 0.25, 0.25, '+z', uv),
        createVerticalQuad(x, y, z - 0.044, 0.25, 0.25, '-z', uv),
    );
}

// Iconic L2 Car 7-1 open-top 1.08 m bullnose grey-mosaic half-wall twin-bench alcove (hd_06, cz = +2 East pier line x = +2.05, lz = 0)
export function addL2HalfWallBenchAlcove(parts, floorY, benchPlacements) {
    const wallX = 2.05;
    const wallZ = 0;
    const wallLen = 2.66;
    const pierSize = 0.8;
    const wallThick = 0.24;
    const halfWallH = 0.96; // + 0.12 m rounded bullnose radius = 1.08 m total height

    // Open-top bullnose 0.24 m-thick x 1.08 m-tall grey-mosaic half-wall (NO overhead mosaic lintel!)
    parts.greyMosaic.push(
        createMosaicBox(wallX, floorY + halfWallH / 2, wallZ, wallThick, halfWallH, wallLen, MOSAIC_TILE),
        new THREE.CylinderGeometry(wallThick / 2, wallThick / 2, wallLen, 12).rotateX(Math.PI / 2).translate(wallX, floorY + halfWallH, wallZ),
    );
    parts.plinth.push(new THREE.BoxGeometry(wallThick + 0.024, 0.14, wallLen).translate(wallX, floorY + 0.07, wallZ));

    for (const endSign of [-1, 1]) {
        const pz = wallZ + endSign * (wallLen / 2 + pierSize / 2);
        addGreyMosaicPierWithPlinth(parts, wallX, pz, floorY, pierSize, pierSize);
        if (endSign < 0) {
            // Compact 旺角 Mong Kok ONLY on the North (-Z) pier East (+X) face (hd_06)
            parts.signMongKok.push(
                createVerticalQuad(wallX + pierSize / 2 + 0.015, floorY + 2.12, pz, 0.7, 0.35, '+x'),
            );
        }
    }
    benchPlacements.push([wallX + 0.36, floorY, wallZ - 0.62, Math.PI / 2], [wallX + 0.36, floorY, wallZ + 0.62, Math.PI / 2]);
    addContactShadow(parts, wallX + 0.38, wallZ, 0.48, 2.35, 0.24, floorY);
}

// Zone 1 Car 1 North (cz = -4): L3 matte dark brushed/painted steel under-belly seal (p_30/hd_20) & L2 South mouth piers flush at lz = +7.50 (p_25/hd_12)
function addZone1StructuralPiers(parts, floorY, isUpperL2) {
    if (isUpperL2) {
        addGreyMosaicPierWithPlinth(parts, -2.6, 6.95, floorY, 1.1, 1.1);
        addGreyMosaicPierWithPlinth(parts, 2.6, 6.95, floorY, 1.1, 1.1);
        // 2 tiny flush switch cover plates on West pier South (+Z, z = +7.50) face (p_25)
        for (const sx of [-2.72, -2.48]) {
            parts.steel.push(new THREE.BoxGeometry(0.085, 0.085, 0.01).translate(sx, floorY + 1.38, 7.505));
            parts.pewterBeam.push(new THREE.BoxGeometry(0.022, 0.026, 0.012).translate(sx, floorY + 1.38, 7.512));
        }
        addTwoBarTubularGuardrail(parts, -2, 7.55, 8.85, floorY);
        addTwoBarTubularGuardrail(parts, -0.1, 7.55, 8.85, floorY);
        return;
    }
    // L3 rear under-belly cladding at lz = +7.5 in matte dark brushed/painted steel panels (p_30 / hd_20)
    parts.stairNosingDark.push(new THREE.BoxGeometry(4.22, 2.6, 0.24).translate(0, floorY + 1.3, 7.5));
    parts.plinth.push(new THREE.BoxGeometry(4.24, 0.14, 0.026).translate(0, floorY + 0.07, 7.63));
    for (const seamX of [-1.05, 0, 1.05]) {
        parts.plinth.push(new THREE.BoxGeometry(0.014, 2.46, 0.01).translate(seamX, floorY + 1.37, 7.624));
    }
    parts.steel.push(
        new THREE.BoxGeometry(0.036, 2.6, 0.036).translate(-2.11, floorY + 1.3, 7.62),
        new THREE.BoxGeometry(0.036, 2.6, 0.036).translate(2.11, floorY + 1.3, 7.62),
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

// Zone 2 North-Mid (cz = -3/-2): L2 elevated B.C.F. hatch, smooth concrete chute cheeks, flush L2 West wall & L3 East core w/ CAUTION door + Street Map
function addNorthMidExpressFramingWalls(parts, cz, floorY, isUpperL2) {
    if (!isUpperL2) {
        if (cz !== -2) return;
        // L3 Zone 2 East Core (X[+1.23, +3.05], lz[-10.5, +0.5], Z = -58.5..-47.5)
        parts.greyMosaic.push(createMosaicBox(2.14, floorY + SOFFIT_BOTTOM / 2, -5, 1.82, SOFFIT_BOTTOM, 11, MOSAIC_TILE));
        parts.plinth.push(new THREE.BoxGeometry(1.86, 0.14, 11.04).translate(2.14, floorY + 0.07, -5));
        parts.steel.push(
            new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(3.05, floorY + SOFFIT_BOTTOM / 2, -10.5),
            new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(3.05, floorY + SOFFIT_BOTTOM / 2, 0.5),
        );
        addWallExpansionSeams(parts, 3.05, floorY, [-8.8, -6.2, -1.8], '+x');
        addContactShadow(parts, 2.14, -5, 1.82, 11, 0.28, floorY);
        // Recessed North double stainless CAUTION door + security card reader + small centered white strobe box above lintel (hd_19)
        addRecessedDoubleDoorZ(parts, 1.99, floorY, -10.5, '-z', { width: 1.32, height: 2.12, withCardReader: true });
        parts.whiteEnamel.push(new THREE.BoxGeometry(0.14, 0.11, 0.055).translate(1.99, floorY + 2.38, -10.528));
        parts.lightPanel.push(new THREE.BoxGeometry(0.07, 0.05, 0.012).translate(1.99, floorY + 2.38, -10.558));
        // Continuous East (+x) grey-mosaic wall carrying compact 旺角 Mong Kok, overhead "?" cube & Giant Street Map w/ white vent (p_29)
        parts.signMongKok.push(
            createVerticalQuad(3.065, floorY + 2.04, -7.6, 1.12, 0.56, '+x'),
            createVerticalQuad(3.065, floorY + 2.04, -1, 1.12, 0.56, '+x'),
        );
        addHelpPointCube(parts, 3.56, floorY + 2.66, -6);
        addGiantMapWithPelmet(parts, 3.055, floorY + 1.54, -3.8, 1.72, 1.1, '+x', true);
        return;
    }

    if (cz === -3) {
        const frontZ = 11.2; // world z = -60.8 (exact hd_11)
        const bx = 2.24;
        parts.greyMosaic.push(createMosaicBox(bx, Y_L2 + SOFFIT_BOTTOM / 2, 11.6, 2.02, SOFFIT_BOTTOM, 0.8, MOSAIC_TILE));
        parts.plinth.push(new THREE.BoxGeometry(2.06, 0.14, 0.82).translate(bx, Y_L2 + 0.07, 11.6));
        parts.steel.push(new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(3.25, Y_L2 + SOFFIT_BOTTOM / 2, frontZ));
        // Elevated recessed stainless double-panel B.C.F. access hatch (y = 1.02..2.06 m, p_24b / hd_11)
        addBcfElevatedHatchZ(parts, 2.15, Y_L2, frontZ, '-z');
        // Non-overlapping West (-X) foreground bullnose grey-mosaic framing pier (X[-3.05, -1.23], p_23, hd_11)
        addGreyMosaicPierWithPlinth(parts, -2.14, 11.6, Y_L2, 1.82, 0.8, SOFFIT_BOTTOM, 0.055);
        // Smooth painted architectural grey concrete lining BOTH East (X = +1.23) & West (X = -1.23) chute cheeks (hd_10, hd_11, p_24b)
        parts.smoothConcreteGrey.push(
            new THREE.BoxGeometry(0.02, SOFFIT_BOTTOM, 0.8).translate(1.225, Y_L2 + SOFFIT_BOTTOM / 2, 11.6),
            new THREE.BoxGeometry(0.02, SOFFIT_BOTTOM, 0.72).translate(-1.225, Y_L2 + SOFFIT_BOTTOM / 2, 11.6),
        );
        // Dark bronze chute soffit + 1st of ONLY 2 transverse chute light bars (lz = 11.6) + centered round white smoke detector (hd_11)
        parts.baffleDark.push(new THREE.BoxGeometry(2.3, 0.1, 0.8).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.03, 11.6));
        parts.plinth.push(new THREE.BoxGeometry(2.26, 0.018, 0.03).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.082, 11.24));
        parts.lightPanel.push(new THREE.BoxGeometry(1.78, 0.02, 0.12).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.088, 11.6));
        parts.whiteEnamel.push(
            new THREE.CylinderGeometry(0.06, 0.068, 0.032, 12).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.095, 11.35),
        );
        return;
    }

    if (cz === -2) {
        // Continuation of East B.C.F. core (X[+1.23, +3.25], lz[-12.0, -7.2]) + West pier (lz = -11.6) + smooth concrete chute cheeks
        parts.greyMosaic.push(createMosaicBox(2.24, Y_L2 + SOFFIT_BOTTOM / 2, -9.6, 2.02, SOFFIT_BOTTOM, 4.8, MOSAIC_TILE));
        parts.plinth.push(new THREE.BoxGeometry(2.06, 0.14, 4.82).translate(2.24, Y_L2 + 0.07, -9.6));
        parts.steel.push(new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(3.25, Y_L2 + SOFFIT_BOTTOM / 2, -7.2));
        addWallExpansionSeams(parts, 3.25, Y_L2, [-10.8, -8.4], '+x');
        parts.signMongKok.push(createVerticalQuad(3.265, Y_L2 + 2.04, -9.6, 1.12, 0.56, '+x'));
        addGreyMosaicPierWithPlinth(parts, -2.14, -11.6, Y_L2, 1.82, 0.8, SOFFIT_BOTTOM, 0.055);
        parts.smoothConcreteGrey.push(
            new THREE.BoxGeometry(0.02, SOFFIT_BOTTOM, 4.8).translate(1.225, Y_L2 + SOFFIT_BOTTOM / 2, -9.6),
            new THREE.BoxGeometry(0.02, SOFFIT_BOTTOM, 4.8).translate(-1.225, Y_L2 + SOFFIT_BOTTOM / 2, -9.6),
        );
        // Dark bronze chute soffit + 2nd of ONLY 2 transverse chute light bars (lz = -9.8)
        parts.baffleDark.push(new THREE.BoxGeometry(2.3, 0.1, 4.6).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.03, -9.7));
        for (const lz of [-11.3, -10.3, -9.2, -8.2]) {
            parts.plinth.push(new THREE.BoxGeometry(2.24, 0.018, 0.03).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.082, lz));
        }
        parts.lightPanel.push(new THREE.BoxGeometry(1.78, 0.02, 0.12).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.088, -9.8));

        // Flush L2 cz = -2 West grey-mosaic wall (X[-2.85, -1.23], lz ∈ [-8.5, +10.0]) carrying compact 旺角 Mong Kok ONLY (p_21)
        parts.greyMosaic.push(createMosaicBox(-2.04, Y_L2 + SOFFIT_BOTTOM / 2, 0.75, 1.62, SOFFIT_BOTTOM, 18.5, MOSAIC_TILE));
        parts.plinth.push(new THREE.BoxGeometry(1.66, 0.14, 18.54).translate(-2.04, Y_L2 + 0.07, 0.75));
        parts.steel.push(
            new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-2.85, Y_L2 + SOFFIT_BOTTOM / 2, -8.5),
            new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-2.85, Y_L2 + SOFFIT_BOTTOM / 2, 10),
        );
        addWallExpansionSeams(parts, -2.85, Y_L2, [-6, -3, 0, 3, 6], '-x');
        parts.signMongKok.push(
            createVerticalQuad(-2.865, Y_L2 + 2.04, -4.5, 1.12, 0.56, '-x'),
            createVerticalQuad(-2.865, Y_L2 + 2.04, 4.5, 1.12, 0.56, '-x'),
        );
        addContactShadow(parts, -2.04, 0.75, 1.62, 18.5, 0.24, Y_L2);

        // Sealed L2 apex machine room closing dead gap between Express #3 & esc_nmid_south_l2_l1 (X[-1.23, +1.23], lz[-0.08, +2.2])
        parts.greyMosaic.push(createMosaicBox(0, Y_L2 + SOFFIT_BOTTOM / 2, 1.06, 2.46, SOFFIT_BOTTOM, 2.28, MOSAIC_TILE));
        parts.plinth.push(new THREE.BoxGeometry(2.5, 0.14, 2.3).translate(0, Y_L2 + 0.07, 1.06));
        addHvacLouvreGrille(parts, 1.23, Y_L2 + 2.42, 1.06, 0.64, 0.34, '+x');
    }
}

// Zone 3 Central L2 (cz = 0): West p_17 core w/ 15 cm recessed plant doors, recessed bench+AED alcove (p_16), shifted piers & curved West guardrail (hd_03)
function addCentralExpressL2Landmarks(parts, floorY) {
    // 1. Solid inner backing of West core (X[-2.60, -2.08], lz[-6.5, -0.5]) + outer 15 cm grey-mosaic skin (X[-2.75, -2.60]) split cleanly around two 15 cm recessed plant doors
    parts.greyMosaic.push(
        createMosaicBox(-2.34, floorY + SOFFIT_BOTTOM / 2, -3.5, 0.52, SOFFIT_BOTTOM, 6, MOSAIC_TILE),
        createMosaicBox(-2.675, floorY + SOFFIT_BOTTOM / 2, -6.355, 0.15, SOFFIT_BOTTOM, 0.29, MOSAIC_TILE),
        createMosaicBox(-2.675, floorY + SOFFIT_BOTTOM / 2, -4.45, 0.15, SOFFIT_BOTTOM, 1.28, MOSAIC_TILE),
        createMosaicBox(-2.675, floorY + SOFFIT_BOTTOM / 2, -1.695, 0.15, SOFFIT_BOTTOM, 2.39, MOSAIC_TILE),
        // Lintel headers over the two 15 cm recessed plant doors (z = -5.65 & z = -3.35)
        createMosaicBox(-2.675, floorY + 2.58, -5.65, 0.15, 0.84, 1.12, MOSAIC_TILE),
        createMosaicBox(-2.675, floorY + 2.58, -3.35, 0.15, 0.84, 0.92, MOSAIC_TILE),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(0.18, 0.14, 0.31).translate(-2.675, floorY + 0.07, -6.355),
        new THREE.BoxGeometry(0.18, 0.14, 1.3).translate(-2.675, floorY + 0.07, -4.45),
        new THREE.BoxGeometry(0.18, 0.14, 2.41).translate(-2.675, floorY + 0.07, -1.695),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-2.75, floorY + SOFFIT_BOTTOM / 2, -6.5),
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-2.75, floorY + SOFFIT_BOTTOM / 2, -0.5),
    );
    addWallExpansionSeams(parts, -2.75, floorY, [-3.85, -2.85, -0.85], '-x');
    addContactShadow(parts, -2.415, -3.5, 0.67, 6, 0.24, floorY);

    // Authentic p_17 West core wall hardware facing Platform 1 (-x, x = -2.75 / recessed doors at x = -2.60)
    addFlushFireCabinet(parts, -2.75, floorY, -1.45, '-x', { height: 1.1, signY: 2.26 });
    addRecessedAlarmCompartment(parts, -2.75, floorY, -2.1, '-x');
    add3DHazardStrobeBox(parts, -2.75, floorY, -2.55, '-x', 1.88);
    addRecessedSideBtmDoor(parts, -2.6, floorY, -3.35, '-x');
    parts.signMongKok.push(createVerticalQuad(-2.765, floorY + 2.04, -4.5, 1.12, 0.56, '-x'));
    addRecessedSideDoubleDoor(parts, -2.6, floorY, -5.65, '-x', 1.12, 2.12);

    // 2. Recessed West bench + green AED wall alcove (lz ∈ [-0.5, +1.05], p_16; bench placed by addCentralExpressLandmarks!)
    parts.greyMosaic.push(createMosaicBox(-2.27, floorY + SOFFIT_BOTTOM / 2, 0.275, 0.38, SOFFIT_BOTTOM, 1.55, MOSAIC_TILE));
    parts.plinth.push(new THREE.BoxGeometry(0.4, 0.14, 1.56).translate(-2.27, floorY + 0.07, 0.275));
    addWallAedCabinet(parts, -2.46, floorY + 1.56, 0.35, '-x');
    parts.steel.push(new THREE.CylinderGeometry(0.085, 0.085, 0.012, 10).translate(-2.68, floorY + SOFFIT_BOTTOM - 0.004, 0.35));
    parts.lightPanel.push(new THREE.CircleGeometry(0.064, 10).rotateX(Math.PI / 2).translate(-2.68, floorY + SOFFIT_BOTTOM - 0.012, 0.35));

    // 3. Sealed North rear mosaic bulkhead closing West shaft flush with Express #5 rear wall at z = -6.30
    parts.greyMosaic.push(createMosaicBox(-1.125, floorY + SOFFIT_BOTTOM / 2, -6.3, 2.01, SOFFIT_BOTTOM, 0.24, MOSAIC_TILE));
    parts.plinth.push(new THREE.BoxGeometry(2.04, 0.14, 0.026).translate(-1.125, floorY + 0.07, -6.43));
    addHvacLouvreGrille(parts, -1, floorY + 2.48, -6.42, 0.58, 0.34, '-z');

    // 4. Shifted non-overlapping twin bullnose grey-mosaic landing piers (-2.50, +1.55) & (+2.59, +1.40) + West pier compact 旺角 (p_16)
    addGreyMosaicPierWithPlinth(parts, -2.5, 1.55, floorY, 0.9, 1);
    addGreyMosaicPierWithPlinth(parts, 2.59, 1.4, floorY, 0.92, 1);
    parts.signMongKok.push(createVerticalQuad(-2.965, floorY + 2.04, 1.55, 0.78, 0.39, '-x'));
    // Subtle brushed-stainless trim post kissing West escalator balustrade + curved West guardrail ONLY (no fake East guardrail, hd_03 / p_16)
    parts.brushedStainless.push(new THREE.BoxGeometry(0.08, 1.24, 0.1).translate(-1.89, floorY + 0.62, 1.82));
    addCurvedTwoBarGuardrail(parts, -1.92, 2.1, 3.45, floorY);
}

// Zone 3B Exit C2 L2 (cz = +1): clean open mouth (no bulky standalone piers/lintel), flanking rails, 3-bar pillar leaning rail (p_14) & vertical-picket crowd railing w/ gap (p_13/hd_08)
function addZone3BStructuralPiers(parts, floorY) {
    addTwoBarTubularGuardrail(parts, -2.04, 5.05, 6.15, floorY);
    addTwoBarTubularGuardrail(parts, -0.14, 5.05, 6.15, floorY);
    // West Platform 1 vertical-picket chrome crowd railing with walkthrough gap [+10.05..+10.55] (p_13 / hd_08)
    addVerticalPicketGuardrail(parts, -2.95, 8.65, -2.95, 10.05, floorY);
    addVerticalPicketGuardrail(parts, -2.95, 10.55, -2.95, 11.6, floorY);
}

// Zone 4 L2 (cz = +2): North piers w/ transfer boards & vertical-picket guardrails, clean E/W walls (NO duplicate South Fire/BTM), SE pier poster & West flank rail
function addZone4L2StructuralPiers(parts, floorY) {
    for (const sz of [-9.375, 9.375]) {
        addGreyMosaicPierWithPlinth(parts, -2.605, sz, floorY, 1.15, 1.15);
        addGreyMosaicPierWithPlinth(parts, 2.605, sz, floorY, 1.15, 1.15);
    }
    // South overhead lintel spans BOTH lanes (p_09); North overhead lintel spans ONLY East UP lane leaving West RED ✕ lane open (p_04!)
    parts.greyMosaic.push(
        createMosaicBox(1.015, floorY + 2.83, -9.375, 2.03, 0.34, 0.96, MOSAIC_TILE),
        createMosaicBox(0, floorY + 2.83, 9.375, 4.06, 0.34, 0.96, MOSAIC_TILE),
    );
    // Zone 4 North pier North (-z) faces: ↙ ②/④ on NE pier & ↘ ②/④ on NW pier (p_03 / p_04)
    addFramedPanel(parts, 2.605, floorY + 1.56, -9.95, 0.48, 0.96, '-z', [0.875, 0.75, 1, 1], 0.022, 0.02, 'platformHdSigns');
    addFramedPanel(parts, -2.605, floorY + 1.56, -9.95, 0.48, 0.96, '-z', [0.5, 0, 0.75, 1], 0.022, 0.02, 'pillarPanelsL2');
    // Vertical-picket chrome guardrails flanking East UP escalator mouth & spanning across West RED ✕ arrival mouth (p_04)
    addVerticalPicketGuardrail(parts, 1.92, -10.75, 1.92, -9.55, floorY);
    addVerticalPicketGuardrail(parts, 0.02, -10.75, 0.02, -9.55, floorY);
    addVerticalPicketGuardrail(parts, -1.92, -10.95, -0.05, -10.95, floorY);

    // Zone 4 South (lz = +9.375, p_09): SE pier ↙ ② route map, silver-framed inner West poster & West flank guardrail
    addFramedPanel(parts, 2.605, floorY + 1.56, 9.95, 0.6, 1.32, '+z', [0.75, 0, 1, 1], 0.022, 0.02, 'pillarPanelsL2');
    addEscalatorSilverLightbox(parts, 2.03, floorY + 1.56, 9.4, 0.64, 0.92, '-x', ESCALATOR_POSTER_UVS[0]);
    addVerticalPicketGuardrail(parts, -1.92, 9.5, -1.92, 10.65, floorY);

    // Zone 4 East wall (+2.03): ONLY ONE North-end Fire Cabinet (-5.2) + 3D Hazard Strobe (-4.2) + B.T.M. door (-3.5) + clean compact 旺角 bays (+4.2, +7.2) + low socket (hd_07)
    addFlushFireCabinet(parts, 2.03, floorY, -5.2, '+x');
    add3DHazardStrobeBox(parts, 2.03, floorY, -4.2, '+x', 1.88);
    addRecessedSideBtmDoor(parts, 2.03, floorY, -3.5, '+x');
    addWallExpansionSeams(parts, 2.03, floorY, [-6.5, -2.5, 2.8, 5.8, 8.2], '+x');
    parts.signMongKok.push(
        createVerticalQuad(2.045, floorY + 2.04, -7.2, 1.12, 0.56, '+x'),
        createVerticalQuad(2.045, floorY + 2.04, 4.2, 1.12, 0.56, '+x'),
        createVerticalQuad(2.045, floorY + 2.04, 7.2, 1.12, 0.56, '+x'),
    );
    addLowWallSocketPlate(parts, 2.03, floorY, 4.8, '+x');

    // Zone 4 West wall (-2.035): South cluster Fire Cabinet (+6.4) + compact 旺角 (+5.1) + 3D Hazard Strobe (+4.4) + B.T.M. door (+3.7, p_11); clean North bays + compact 旺角 (-4.5, p_12)
    addFlushFireCabinet(parts, -2.035, floorY, 6.4, '-x');
    add3DHazardStrobeBox(parts, -2.035, floorY, 4.4, '-x', 1.88);
    addRecessedSideBtmDoor(parts, -2.035, floorY, 3.7, '-x');
    addWallExpansionSeams(parts, -2.035, floorY, [-7.2, -5.8, -3.1, 2.6, 7.6], '-x');
    parts.signMongKok.push(
        createVerticalQuad(-2.05, floorY + 2.04, 5.1, 1.12, 0.56, '-x'),
        createVerticalQuad(-2.05, floorY + 2.04, -4.5, 1.12, 0.56, '-x'),
    );
}

// Zone 4 L3 (cz = +2): adapted to swapped esc_south_n_l3_l2 (West -1.5 -> -9.5) & esc_south_s_l3_l2 (East +1.5 -> +9.5) (p_38, p_39, hd_24, u_144)
function addZone4StructuralPiers(parts, floorY, isUpperL2) {
    if (isUpperL2) {
        addZone4L2StructuralPiers(parts, floorY);
        return;
    }

    // Keep East pier (+2.59, +1.45) flanking esc_south_s_l3_l2 (p_38)
    addGreyMosaicPierWithPlinth(parts, 2.59, 1.45, floorY, 1.12, 1.1);
    parts.greyMosaic.push(
        // South West full-width grey-mosaic core (X[-3.05, 0], lz ∈ [+1.5, +9.03])
        createMosaicBox(-1.525, floorY + SOFFIT_BOTTOM / 2, 5.265, 3.05, SOFFIT_BOTTOM, 7.53, MOSAIC_TILE),
        // South rear under-belly bulkhead seal (lz = +9.15, sy = 2.6, X[-3.05, +2.03])
        createMosaicBox(-0.51, floorY + 1.3, 9.15, 5.08, 2.6, 0.24, MOSAIC_TILE),
        // North West rear under-belly seal behind ascending esc_south_n_l3_l2 (lz = -9.15, X[-3.05, 0], sy = 2.6)
        createMosaicBox(-1.525, floorY + 1.3, -9.15, 3.05, 2.6, 0.24, MOSAIC_TILE),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(3.08, 0.14, 7.56).translate(-1.525, floorY + 0.07, 5.265),
        new THREE.BoxGeometry(5.12, 0.14, 0.26).translate(-0.51, floorY + 0.07, 9.15),
        new THREE.BoxGeometry(3.08, 0.14, 0.26).translate(-1.525, floorY + 0.07, -9.15),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.036, 2.6, 0.036).translate(-3.05, floorY + 1.3, 9.27),
        new THREE.BoxGeometry(0.036, 2.6, 0.036).translate(2.03, floorY + 1.3, 9.27),
        new THREE.BoxGeometry(0.036, 2.6, 0.036).translate(-3.05, floorY + 1.3, -9.27),
        new THREE.BoxGeometry(0.036, 2.6, 0.036).translate(0, floorY + 1.3, -9.27),
    );
    addWallExpansionSeams(parts, -3.05, floorY, [2.8, 5.4, 8.2], '-x');
    addContactShadow(parts, -1.525, 5.265, 3.05, 7.53, 0.24, floorY);
    addContactShadow(parts, -1.525, -9.35, 3.05, 0.32, 0.08, floorY);

    // West (-x, x = -3.05) p_39: stacked 滅火筒 (y=2.50) + compact 旺角 (y=1.94) + recessed Fire Cabinet w/ red break-glass at lz = +7.2 + North bay compact 旺角
    addFlushFireCabinet(parts, -3.05, floorY, 7.2, '-x', { height: 1.3, signY: 2.5, withBreakGlass: true });
    parts.signMongKok.push(
        createVerticalQuad(-3.065, floorY + 1.94, 7.2, 1.12, 0.56, '-x'),
        createVerticalQuad(-3.065, floorY + 2.04, 3.8, 1.12, 0.56, '-x'),
    );

    // South (+z, z = 9.27) u_144 double stainless CAUTION door + East under-belly HVAC louvre + North West under-belly HVAC louvre
    addRecessedDoubleDoorZ(parts, -1.55, floorY, 9.27, '+z', { width: 1.3, height: 2.12 });
    addHvacLouvreGrille(parts, 0.95, floorY + 2.26, 9.27, 0.58, 0.34, '+z');
    addHvacLouvreGrille(parts, -1.525, floorY + 2.22, -9.27, 0.58, 0.34, '-z');

    // Chrome rails flanking esc_south_s_l3_l2 (p_38) & esc_south_n_l3_l2 lower mouths + vertical-picket West South crowd rail w/ floor hazard tape (hd_24)
    addTwoBarTubularGuardrail(parts, 1.92, 0.45, 1.45, floorY);
    addTwoBarTubularGuardrail(parts, 0.04, 0.45, 1.45, floorY);
    addTwoBarTubularGuardrail(parts, -1.92, -1.45, -0.45, floorY);
    addTwoBarTubularGuardrail(parts, -0.04, -1.45, -0.45, floorY);
    addVerticalPicketGuardrail(parts, -3.05, 9.5, -3.05, 12, floorY);
    addFloorHazardTapeStrip(parts, -3.05, 9.5, 12, floorY);
}

export function addPlatformZoneStructuralPiers(parts, cz, floorY, isUpperL2) {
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
        addZone4StructuralPiers(parts, floorY, isUpperL2);
        return;
    }
    if (cz === 3 && !isUpperL2) {
        // Zone 4 West vertical-picket crowd rail continuation + floor hazard tape (hd_24) + East 2-bar chrome rail South of pz = -8 (p_43 / hd_26)
        addVerticalPicketGuardrail(parts, -3.05, -12, -3.05, -8.8, floorY);
        addFloorHazardTapeStrip(parts, -3.05, -12, -8.8, floorY);
        addTwoBarTubularGuardrail(parts, 2.685, -7.45, -5.8, floorY);
    }
}

// 1080p-exact Liao Yibai "Like Water" (上善若水) enclosed grey-mosaic shaft, 2x3 dark-bronze soffit, L1 crimson corner piers & deep Express ads (hd_01, hd_03)
export function addLikeWaterShaftLandmarks(ctx) {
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
        addPillarWithPlinth(parts, side * 2.38, 1.88, Y_L1, 0.62, 0.62, CONCOURSE_CEILING_OFFSET);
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

    // 3. Stepped eye-level silver-framed portrait lightboxes cleanly spaced down BOTH shaft walls + deep L2->L3 Express chute wall (hd_01 & hd_03!)
    const upperWallStops = [
        [-4.2, 8.45, 0],
        [-2.7, 7.58, 1],
        [-1.2, 6.72, 2],
        [0.3, 5.95, 3],
    ];
    for (const [pz, py, idx] of upperWallStops) {
        addEscalatorSilverLightbox(parts, -1.835, py, pz, 0.64, 0.64, '+x', ESCALATOR_POSTER_UVS[idx]);
        addEscalatorSilverLightbox(parts, 1.835, py, pz, 0.64, 0.64, '-x', ESCALATOR_POSTER_UVS[(idx + 2) % 4]);
    }
    const deepExpressStops = [
        [3.2, 4.65, 2],
        [4.7, 3.78, 0],
        [6.2, 2.92, 1],
        [7.7, 2.08, 3],
    ];
    for (const [pz, py, idx] of deepExpressStops) {
        addEscalatorSilverLightbox(parts, 1.89, py, pz, 0.82, 0.82, '-x', ESCALATOR_POSTER_UVS[idx]);
    }

    // 4. Swept brushed-stainless outer deck fairing bridging esc_central_west_l2_l1 left balustrade flush into Express parapet (hd_03!)
    const twinSlope = Math.atan2(FLOOR_PITCH, 8);
    const twinSlopeLen = Math.hypot(FLOOR_PITCH, 8);
    parts.brushedStainless.push(
        new THREE.BoxGeometry(0.22, 0.12, twinSlopeLen).rotateX(twinSlope).translate(-0.12, Y_L2 + FLOOR_PITCH / 2 + 0.56, -2.5),
        new THREE.BoxGeometry(0.22, 0.52, 0.95).translate(-0.12, Y_L2 + 0.56, 1.82),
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
    parts.ceilingGroove.push(new THREE.BoxGeometry(0.3, 0.3, 0.012).translate(cx, gy, faceZ - 0.008));
    parts.perforatedSteel.push(new THREE.BoxGeometry(0.32, 0.32, 0.018).translate(cx, gy, faceZ - 0.016));
    parts.steel.push(
        new THREE.BoxGeometry(0.36, 0.02, 0.024).translate(cx, gy + 0.17, faceZ - 0.014),
        new THREE.BoxGeometry(0.36, 0.02, 0.024).translate(cx, gy - 0.17, faceZ - 0.014),
        new THREE.BoxGeometry(0.02, 0.36, 0.024).translate(cx - 0.17, gy, faceZ - 0.014),
        new THREE.BoxGeometry(0.02, 0.36, 0.024).translate(cx + 0.17, gy, faceZ - 0.014),
    );
    // Centered red status indicator directly above mesh grille (p_34b)
    parts.plinth.push(new THREE.BoxGeometry(0.056, 0.056, 0.018).translate(cx, floorY + 2.74, faceZ - 0.012));
    parts.escalatorRedLed.push(new THREE.BoxGeometry(0.032, 0.032, 0.012).translate(cx, floorY + 2.74, faceZ - 0.024));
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

    // 1. Sealed North smooth-concrete bulkhead across West core & Express #5 under-belly (X[-3.05, +2.01], lz[+1.38, +1.62], p_34b)
    parts.smoothConcreteGrey.push(new THREE.BoxGeometry(5.06, SOFFIT_BOTTOM, 0.24).translate(-0.52, Y_L3 + SOFFIT_BOTTOM / 2, 1.5));
    parts.plinth.push(new THREE.BoxGeometry(5.1, 0.14, 0.026).translate(-0.52, Y_L3 + 0.07, 1.37));
    parts.steel.push(
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-3.05, Y_L3 + SOFFIT_BOTTOM / 2, 1.38),
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(2.01, Y_L3 + SOFFIT_BOTTOM / 2, 1.38),
    );
    addSingleConcreteServiceDoorZ(parts, -1.1, Y_L3, 1.38, '-z');
    addNorthDoorMeshGrille(parts, -1.1, Y_L3, 1.38);
    // Twin white square 請勿吸煙 / 請勿飲食 prohibition stickers West of North door (x = -2.25, y = 1.48, p_34b)
    parts.platformExtraSigns.push(
        createVerticalQuad(-2.25, Y_L3 + 1.48, 1.368, 0.28, 0.28, '-z', [0.875, 0.75, 1, 0.875]),
    );

    // 2. Full-depth West core body (X[-3.05, 0], lz[+1.62, +9.15]) w/ 22 mm grey-mosaic West cheek (p_35) & 22 mm grey-mosaic South face (p_46)
    const utilMidX = -1.525;
    const utilW = 3.05;
    const utilFrontZ = 9.15;
    parts.smoothConcreteGrey.push(new THREE.BoxGeometry(utilW, SOFFIT_BOTTOM, 7.47).translate(utilMidX, Y_L3 + SOFFIT_BOTTOM / 2, 5.355));
    parts.greyMosaic.push(
        createMosaicBox(-3.04, Y_L3 + SOFFIT_BOTTOM / 2, 5.265, 0.06, SOFFIT_BOTTOM, 7.77, MOSAIC_TILE),
        createMosaicBox(utilMidX, Y_L3 + SOFFIT_BOTTOM / 2, utilFrontZ - 0.03, utilW + 0.02, SOFFIT_BOTTOM, 0.06, MOSAIC_TILE),
    );
    parts.plinth.push(new THREE.BoxGeometry(utilW + 0.04, 0.14, 7.57).translate(utilMidX, Y_L3 + 0.07, 5.385));
    parts.steel.push(
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-3.05, Y_L3 + SOFFIT_BOTTOM / 2, utilFrontZ),
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(0, Y_L3 + SOFFIT_BOTTOM / 2, utilFrontZ),
    );
    addWallExpansionSeams(parts, -3.07, Y_L3, [2.2, 4.6, 7.6], '-x');
    addContactShadow(parts, utilMidX, 5.385, utilW, 7.53, 0.24, Y_L3);

    // West (-x, x = -3.07) grey-mosaic wall carrying compact 旺角, low socket plate & Giant Street Map w/ clean grey mosaic below (withWhiteVent = false, p_35 / p_47)
    parts.signMongKok.push(createVerticalQuad(-3.08, Y_L3 + 2.04, 3.2, 1.12, 0.56, '-x'));
    addLowWallSocketPlate(parts, -3.07, Y_L3, 3.2, '-x');
    addGiantMapWithPelmet(parts, -3.07, Y_L3 + 1.54, 6.2, 1.72, 1.1, '-x', false);

    // 3. South (+z, z = 9.15) 22 mm grey-mosaic face w/ single stainless door, sensor box & portable air cooler (p_46 / hd_27)
    addSingleConcreteServiceDoorZ(parts, -0.8, Y_L3, utilFrontZ, '+z');
    parts.whiteEnamel.push(new THREE.BoxGeometry(0.11, 0.09, 0.04).translate(-0.8, Y_L3 + 2.86, utilFrontZ + 0.014));
    addClonedModel(group, resources.models.airCooler, -2.35, Y_L3, 9.48, 0);
    addContactShadow(parts, -2.35, 9.48, 0.82, 0.54, 0.26, Y_L3);
    addTwoBarTubularGuardrail(parts, 0.06, zStart - dir * 0.15, zStart - dir * 1.15, Y_L3);

    // 4. Shifted non-overlapping East bullnose grey-mosaic structural pier directly beside Express Esc #5 (X[+2.13, +3.15], hd_27!)
    addGreyMosaicPierWithPlinth(parts, 2.64, 8.2, Y_L3, 1.02, 1.15);
}

export function addCentralExpressEscalatorSigns(group, models, link, midX) {
    const signs = models.hangingSigns || [];
    const extra = models.hangingSignsExtra || {};
    const { fromY, zStart } = link;
    // 1080p-exact hd_27 / p_35 / p_46: compact green-left [出 EXIT] box over Express Esc #5 throat + flanking 直上大堂 signs at +4.10 & -4.45
    if (extra.exitWideLeft) {
        const s = addClonedModel(group, extra.exitWideLeft, midX, fromY + 2.5, zStart + 0.35, 0, true);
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
