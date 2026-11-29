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
    addClonedModel,
    addContactShadow,
    addEscalatorSilverLightbox,
    addFramedPanel,
    addGiantMapWithPelmet,
    addGreyMosaicPierWithPlinth,
    addHvacLouvreGrille,
    addPillarWithPlinth,
    addTwoBarTubularGuardrail,
    createMosaicBox,
    createRotatedCircleDecal,
    createVerticalQuad,
} from '../mtr-kit/index.js';

/**
 * Mong Kok Station (旺角站) Unique Architectural Landmarks:
 * - Liao Yibai "Like Water" (《上善若水》) enclosed grey-mosaic shaft, 2x3 dark-bronze soffit & L2 West core (cz=0)
 * - L3 Direct Express Esc #5 full-depth smooth painted concrete core, North/South service doors, Street Map & East grey pier (cz=0)
 * - L2 cz=+1 Car 7-1 open-top bullnose grey-mosaic half-wall twin-bench alcove (hd_06)
 * - Zone 1 North L3 rear under-belly seal & L2 South mouth piers/guardrails (cz=-4)
 * - Zone 2 North-Mid grounded B.C.F. door, sealed L2 apex room & L3 East core w/ CAUTION door + Street Map (cz=-3/-2)
 * - Zone 3B Exit C2 & Zone 4 side-by-side scissor structural grey piers, Fire/BTM walls, SE pier route board & L3 core (cz=+1/+2/+3)
 */

function addFlushFireCabinet(parts, wallX, floorY, zFire, facing) {
    const sign = facing === '+x' ? 1 : -1;
    parts.brushedStainless.push(new THREE.BoxGeometry(0.044, 1.38, 0.96).translate(wallX + sign * 0.008, floorY + 0.84, zFire));
    parts.steel.push(
        new THREE.BoxGeometry(0.056, 0.028, 1).translate(wallX + sign * 0.01, floorY + 1.542, zFire),
        new THREE.BoxGeometry(0.056, 0.028, 1).translate(wallX + sign * 0.01, floorY + 0.138, zFire),
        new THREE.BoxGeometry(0.056, 1.42, 0.028).translate(wallX + sign * 0.01, floorY + 0.84, zFire - 0.488),
        new THREE.BoxGeometry(0.056, 1.42, 0.028).translate(wallX + sign * 0.01, floorY + 0.84, zFire + 0.488),
    );
    parts.platformHdSigns.push(
        createVerticalQuad(wallX + sign * 0.036, floorY + 0.84, zFire, 0.92, 1.34, facing, [0.375, 0.625, 0.4375, 0.71875]),
        createVerticalQuad(wallX + sign * 0.022, floorY + 2.34, zFire, 0.64, 0.2, facing, [0.5, 0.70996, 0.625, 0.74707]),
    );
}

function addRecessedSideBtmDoor(parts, wallX, floorY, zDoor, facing, zHazard = null) {
    const sign = facing === '+x' ? 1 : -1;
    const h = 2.14;
    const w = 0.92;
    // Grounded flush recessed stainless B.T.M. plant door (p_06, p_11, p_17) — zero floating gap, zero neon brick!
    parts.plinth.push(new THREE.BoxGeometry(0.024, h + 0.04, w + 0.06).translate(wallX + sign * 0.004, floorY + h / 2 + 0.01, zDoor));
    parts.brushedStainless.push(new THREE.BoxGeometry(0.032, h - 0.02, w - 0.02).translate(wallX + sign * 0.014, floorY + h / 2, zDoor));
    parts.steel.push(
        new THREE.BoxGeometry(0.046, 0.048, w + 0.08).translate(wallX + sign * 0.016, floorY + h + 0.014, zDoor),
        new THREE.BoxGeometry(0.046, h + 0.03, 0.048).translate(wallX + sign * 0.016, floorY + h / 2 + 0.01, zDoor - w / 2 - 0.02),
        new THREE.BoxGeometry(0.046, h + 0.03, 0.048).translate(wallX + sign * 0.016, floorY + h / 2 + 0.01, zDoor + w / 2 + 0.02),
        // D-pull handle & brushed bottom kickplate
        new THREE.BoxGeometry(0.038, 0.16, 0.024).translate(wallX + sign * 0.038, floorY + 1.02, zDoor + 0.34),
        new THREE.BoxGeometry(0.014, 0.2, w - 0.06).translate(wallX + sign * 0.034, floorY + 0.11, zDoor),
    );
    parts.platformHdSigns.push(
        createVerticalQuad(wallX + sign * 0.036, floorY + 1.48, zDoor, 0.32, 0.32, facing, [0.25, 0.5, 0.375, 0.625]),
    );
    if (zHazard !== null) {
        parts.steel.push(new THREE.BoxGeometry(0.036, 0.24, 0.24).translate(wallX + sign * 0.018, floorY + 1.92, zHazard));
        parts.platformHdSigns.push(
            createVerticalQuad(wallX + sign * 0.04, floorY + 1.92, zHazard, 0.22, 0.22, facing, [0.46875, 0.65625, 0.5, 0.6875]),
        );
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

function addRecessedDoubleDoorZ(parts, centerX, floorY, faceZ, facing, { width = 1.44, height = 2.12, withBcfDecals = false, withCardReader = false } = {}) {
    const sign = facing === '+z' ? 1 : -1;
    const leafW = width / 2 - 0.014;
    // Grounded flush recessed double-leaf brushed-stainless equipment door (hd_11, hd_19, u_144)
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
    if (withBcfDecals) {
        // 3 individual decals from platformExtraSigns (zero giant grey box!) + textured 3014 plaque above lintel (hd_11)
        const leftLeafX = centerX - sign * (width * 0.24);
        const rightLeafX = centerX + sign * (width * 0.24);
        parts.platformExtraSigns.push(
            createVerticalQuad(leftLeafX, floorY + 1.62, faceZ + sign * 0.036, 0.34, 0.34, facing, [0.25, 0.875, 0.375, 1]),
            createVerticalQuad(rightLeafX, floorY + 1.62, faceZ + sign * 0.036, 0.34, 0.34, facing, [0.375, 0.875, 0.5, 1]),
            createRotatedCircleDecal(leftLeafX, floorY + 1.18, faceZ + sign * 0.036, 0.155, facing, [0.25, 0.75, 0.375, 0.875]),
            createVerticalQuad(centerX + 0.36, floorY + 2.4, faceZ + sign * 0.016, 0.22, 0.11, facing, [0.375, 0.8125, 0.5, 0.875]),
        );
        // Compact white fire call point cleanly between door header (2.16) and 3014 plaque (2.40)
        parts.whiteEnamel.push(new THREE.BoxGeometry(0.11, 0.11, 0.024).translate(centerX + 0.36, floorY + 2.25, faceZ + sign * 0.014));
        parts.concourseEnamel.push(new THREE.BoxGeometry(0.044, 0.044, 0.01).translate(centerX + 0.36, floorY + 2.25, faceZ + sign * 0.028));
        return;
    }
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
        // Lever handle, top door closer & bottom stainless kickplate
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

// Iconic L2 Car 7-1 open-top 1.08 m bullnose grey-mosaic half-wall twin-bench alcove (hd_06, relocated to cz=+1 South, lz=+8.8)
export function addL2HalfWallBenchAlcove(parts, floorY, benchPlacements) {
    const wallX = 0;
    const wallZ = 8.8;
    const wallLen = 2.66;
    const pierSize = 1.02;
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
        parts.signMongKok.push(
            createVerticalQuad(wallX + pierSize / 2 + 0.015, floorY + 2.16, pz, 0.82, 0.41, '+x'),
            createVerticalQuad(wallX - pierSize / 2 - 0.015, floorY + 2.16, pz, 0.82, 0.41, '-x'),
        );
    }
    benchPlacements.push([wallX + 0.36, floorY, wallZ - 0.62, Math.PI / 2], [wallX + 0.36, floorY, wallZ + 0.62, Math.PI / 2]);
    addContactShadow(parts, wallX + 0.38, wallZ, 0.48, 2.35, 0.24, floorY);
}

// Zone 1 Car 1 North (cz = -4): L3 rear under-belly seal + low stainless barrier (p_30/hd_20) & L2 South mouth piers + twin guardrails
function addZone1StructuralPiers(parts, floorY, isUpperL2) {
    if (isUpperL2) {
        addGreyMosaicPierWithPlinth(parts, -2.6, 8.05, floorY, 1.1, 1.1);
        addGreyMosaicPierWithPlinth(parts, 2.6, 8.05, floorY, 1.1, 1.1);
        addTwoBarTubularGuardrail(parts, -2, 7.55, 8.85, floorY);
        addTwoBarTubularGuardrail(parts, -0.1, 7.55, 8.85, floorY);
        return;
    }
    // L3 rear under-belly seal closing hollow underside behind ascending 2016 esc & open granite stair at lz = +7.5
    parts.greyMosaic.push(createMosaicBox(0, floorY + 1.3, 7.5, 4.22, 2.6, 0.24, MOSAIC_TILE));
    parts.plinth.push(new THREE.BoxGeometry(4.24, 0.14, 0.026).translate(0, floorY + 0.07, 7.63));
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

// Zone 2 North-Mid (cz = -3/-2): L2 non-overlapping B.C.F. bulkhead + sealed apex machine room; L3 East core w/ CAUTION door & Street Map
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
        addContactShadow(parts, 2.14, -5, 1.82, 11, 0.28, floorY);
        // Recessed North double stainless CAUTION door + security card reader facing cz = -3 alcove (hd_19)
        addRecessedDoubleDoorZ(parts, 1.99, floorY, -10.5, '-z', { width: 1.32, height: 2.12, withCardReader: true });
        // Continuous East (+x) grey-mosaic wall carrying 旺角 Mong Kok, overhead "?" cube & Giant Illuminated Street Map w/ pelmet (p_29)
        parts.signMongKok.push(
            createVerticalQuad(3.065, floorY + 2.08, -7.6, 2.3, 1.15, '+x'),
            createVerticalQuad(3.065, floorY + 2.08, -1, 2.1, 1.05, '+x'),
        );
        addHelpPointCube(parts, 3.56, floorY + 2.66, -6);
        addGiantMapWithPelmet(parts, 3.055, floorY + 1.54, -3.8, 1.72, 1.1, '+x');
        return;
    }

    if (cz === -3) {
        const frontZ = 11.2; // world z = -60.8 (only 1.8 m behind the -62.6 parapet bullnose, exact hd_11!)
        const bx = 2.24;
        parts.greyMosaic.push(createMosaicBox(bx, Y_L2 + SOFFIT_BOTTOM / 2, 11.6, 2.02, SOFFIT_BOTTOM, 0.8, MOSAIC_TILE));
        parts.plinth.push(new THREE.BoxGeometry(2.06, 0.14, 0.82).translate(bx, Y_L2 + 0.07, 11.6));
        parts.steel.push(new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(3.25, Y_L2 + SOFFIT_BOTTOM / 2, frontZ));
        // Grounded recessed stainless double B.C.F. / 安全帽 / 小心碰頭 door + textured 3014 plate (hd_11)
        addRecessedDoubleDoorZ(parts, 2.15, Y_L2, frontZ, '-z', { width: 1.44, height: 2.12, withBcfDecals: true });
        // Non-overlapping West (-X) foreground bullnose grey-mosaic framing pier (X[-3.05, -1.23], p_23, hd_11)
        addGreyMosaicPierWithPlinth(parts, -2.14, 11.6, Y_L2, 1.82, 0.8, SOFFIT_BOTTOM, 0.055);
        // Authentic dark architectural bronze recessed horizontal-slat soffit + bright transverse fluorescent bar (hd_11!)
        parts.baffleDark.push(new THREE.BoxGeometry(2.3, 0.1, 0.8).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.03, 11.6));
        parts.plinth.push(new THREE.BoxGeometry(2.26, 0.018, 0.03).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.082, 11.24));
        parts.lightPanel.push(new THREE.BoxGeometry(1.78, 0.02, 0.12).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.088, 11.62));
        return;
    }

    if (cz === -2) {
        // Continuation of East B.C.F. core (X[+1.23, +3.25], lz[-12.0, -7.2]) + West framing piers (X[-3.05, -1.23]) + dark bronze chute soffit
        parts.greyMosaic.push(createMosaicBox(2.24, Y_L2 + SOFFIT_BOTTOM / 2, -9.6, 2.02, SOFFIT_BOTTOM, 4.8, MOSAIC_TILE));
        parts.plinth.push(new THREE.BoxGeometry(2.06, 0.14, 4.82).translate(2.24, Y_L2 + 0.07, -9.6));
        parts.steel.push(new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(3.25, Y_L2 + SOFFIT_BOTTOM / 2, -7.2));
        parts.signMongKok.push(createVerticalQuad(3.265, Y_L2 + 2.08, -9.6, 2.05, 1.02, '+x'));
        addGreyMosaicPierWithPlinth(parts, -2.14, -11.6, Y_L2, 1.82, 0.8, SOFFIT_BOTTOM, 0.055);
        addGreyMosaicPierWithPlinth(parts, -2.14, -7.9, Y_L2, 1.82, 1.4, SOFFIT_BOTTOM, 0.068);
        parts.baffleDark.push(new THREE.BoxGeometry(2.3, 0.1, 4.6).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.03, -9.7));
        for (const lz of [-11.3, -10.1, -8.9]) {
            parts.plinth.push(new THREE.BoxGeometry(2.24, 0.018, 0.03).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.082, lz));
        }
        for (const lz of [-10.7, -8.4]) {
            parts.lightPanel.push(new THREE.BoxGeometry(1.78, 0.02, 0.12).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.088, lz));
        }
        // Sealed L2 apex machine room closing dead gap between Express #3 & esc_nmid_south_l2_l1 (X[-1.23, +1.23], lz[-0.08, +2.2], NO duplicate B.C.F. door!)
        parts.greyMosaic.push(createMosaicBox(0, Y_L2 + SOFFIT_BOTTOM / 2, 1.06, 2.46, SOFFIT_BOTTOM, 2.28, MOSAIC_TILE));
        parts.plinth.push(new THREE.BoxGeometry(2.5, 0.14, 2.3).translate(0, Y_L2 + 0.07, 1.06));
        addHvacLouvreGrille(parts, 1.23, Y_L2 + 2.42, 1.06, 0.64, 0.34, '+x');
        addHvacLouvreGrille(parts, -1.23, Y_L2 + 2.42, 1.06, 0.64, 0.34, '-x');
    }
}

// Zone 3 Central L2 (cz = 0): Sealed North rear bulkhead across West shaft, flush West core w/ p_17 Fire/BTM/machine door, non-overlapping piers & twin guardrails
function addCentralExpressL2Landmarks(parts, floorY) {
    // Flush West core wall (X[-2.75, -2.08], lz[-6.5, +1.85]) meeting Like Water West wall cleanly with zero z-fighting
    parts.greyMosaic.push(createMosaicBox(-2.415, floorY + SOFFIT_BOTTOM / 2, -2.325, 0.67, SOFFIT_BOTTOM, 8.35, MOSAIC_TILE));
    parts.plinth.push(new THREE.BoxGeometry(0.7, 0.14, 8.38).translate(-2.415, floorY + 0.07, -2.325));
    parts.steel.push(new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-2.75, floorY + SOFFIT_BOTTOM / 2, -6.5));
    addContactShadow(parts, -2.415, -2.325, 0.67, 8.35, 0.24, floorY);

    // Authentic p_17 West core wall hardware facing Platform 1 (-x, x = -2.75)
    addFlushFireCabinet(parts, -2.75, floorY, -0.65, '-x');
    addRecessedSideBtmDoor(parts, -2.75, floorY, -2.35, '-x', -1.62);
    parts.signMongKok.push(createVerticalQuad(-2.765, floorY + 2.08, -3.85, 1.8, 0.9, '-x'));
    addRecessedSideDoubleDoor(parts, -2.75, floorY, -5.4, '-x', 1.12, 2.12);

    // Sealed North rear mosaic bulkhead closing West shaft flush with Express #5 rear wall at z = -6.30 (NO B.C.F. door!)
    parts.greyMosaic.push(createMosaicBox(-1.125, floorY + SOFFIT_BOTTOM / 2, -6.3, 2.01, SOFFIT_BOTTOM, 0.24, MOSAIC_TILE));
    parts.plinth.push(new THREE.BoxGeometry(2.04, 0.14, 0.026).translate(-1.125, floorY + 0.07, -6.43));
    addHvacLouvreGrille(parts, -1, floorY + 2.48, -6.42, 0.58, 0.34, '-z');

    // Non-overlapping twin bullnose grey-mosaic landing piers (X[-2.95, -2.05] & X[+2.13, +3.05], lz[+1.85, +2.85])
    addGreyMosaicPierWithPlinth(parts, -2.5, 2.35, floorY, 0.9, 1);
    addGreyMosaicPierWithPlinth(parts, 2.59, 2.35, floorY, 0.92, 1);
    // Subtle brushed-stainless trim post kissing West escalator balustrade + twin 2-bar guardrails (hd_03)
    parts.brushedStainless.push(new THREE.BoxGeometry(0.08, 1.24, 0.1).translate(-1.89, floorY + 0.62, 1.82));
    addTwoBarTubularGuardrail(parts, -1.92, 2.42, 3.6, floorY);
    addTwoBarTubularGuardrail(parts, -0.16, 2.42, 3.6, floorY);
}

// Zone 3B Exit C2 L2 (cz = +1): Swapped East stair & West esc non-overlapping piers, overhead lintel, guardrails & West P1 crowd railing (p_13/p_14)
function addZone3BStructuralPiers(parts, floorY) {
    addGreyMosaicPierWithPlinth(parts, 2.58, -6.6, floorY, 0.94, 1);
    addGreyMosaicPierWithPlinth(parts, -2.58, 5, floorY, 0.94, 1);
    addGreyMosaicPierWithPlinth(parts, 0.34, 5, floorY, 0.92, 1);
    parts.greyMosaic.push(createMosaicBox(-1.12, floorY + 2.84, 5, 2.06, 0.32, 0.88, MOSAIC_TILE));
    addTwoBarTubularGuardrail(parts, -2.04, 5.05, 6.15, floorY);
    addTwoBarTubularGuardrail(parts, -0.14, 5.05, 6.15, floorY);
    // West Platform 1 tubular crowd railing beside Car 7-1 alcove & South approach (p_13 / p_14 / hd_06)
    addTwoBarTubularGuardrail(parts, -2.95, 8.65, 11.2, floorY);
    parts.signMongKok.push(
        createVerticalQuad(3.065, floorY + 2.04, -6.6, 0.72, 0.36, '+x'),
        createVerticalQuad(-3.065, floorY + 2.04, 5, 0.72, 0.36, '-x'),
    );
}

// Zone 4 South side-by-side scissor framing piers, full E/W L2 Fire/BTM walls, SE pier ↙ ② route map & L3 full-width core (p_06, p_09, p_11, p_38, p_39, u_144)
function addZone4StructuralPiers(parts, floorY, isUpperL2) {
    if (isUpperL2) {
        for (const sz of [-9.375, 9.375]) {
            addGreyMosaicPierWithPlinth(parts, -2.605, sz, floorY, 1.15, 1.15);
            addGreyMosaicPierWithPlinth(parts, 2.605, sz, floorY, 1.15, 1.15);
            // Continuous 22 mm grey-mosaic overhead structural lintel tying shifted piers across BOTH escalator lanes (p_09)
            parts.greyMosaic.push(createMosaicBox(0, floorY + 2.83, sz, 4.06, 0.34, 0.96, MOSAIC_TILE));
        }
        // Dedicated ↙ ② 往中環 to Central vertical route diagram on SE pier (+2.605, +9.95, +z) ONLY (exact p_09!)
        addFramedPanel(parts, 2.605, floorY + 1.56, 9.95, 0.6, 1.32, '+z', [0.75, 0, 1, 1], 0.022, 0.02, 'pillarPanelsL2');

        // Dress East (+x, x = +2.03) full-height Zone 4 L2 outer walls with authentic p_06/p_11 Fire Cabinets, B.T.M. doors & 旺角 calligraphy
        addFlushFireCabinet(parts, 2.03, floorY, 5.2, '+x');
        addRecessedSideBtmDoor(parts, 2.03, floorY, 3.5, '+x', 4.18);
        parts.signMongKok.push(createVerticalQuad(2.045, floorY + 2.08, 7.2, 1.85, 0.92, '+x'));
        addFlushFireCabinet(parts, 2.03, floorY, -5.2, '+x');
        addRecessedSideBtmDoor(parts, 2.03, floorY, -3.5, '+x', -4.18);
        parts.signMongKok.push(createVerticalQuad(2.045, floorY + 2.08, -7.2, 1.85, 0.92, '+x'));

        // Dress West (-x, x = -2.035) clear bays between escalator maps/ads with authentic p_06/p_11 Fire Cabinet & B.T.M. door
        addFlushFireCabinet(parts, -2.035, floorY, 6.68, '-x');
        addRecessedSideBtmDoor(parts, -2.035, floorY, -3.95, '-x', -3.26);
        return;
    }

    // L3 Zone 4 shifted non-overlapping East framing piers (X[+2.03, +3.15]) & North overhead lintel (p_38)
    addGreyMosaicPierWithPlinth(parts, 2.59, -9.35, floorY, 1.12, 1.15);
    addGreyMosaicPierWithPlinth(parts, 2.59, 1.45, floorY, 1.12, 1.1);
    parts.greyMosaic.push(
        createMosaicBox(1.015, floorY + 2.84, -9.35, 2.03, 0.32, 0.92, MOSAIC_TILE),
        // Full-width West grey-mosaic core (X[-3.05, 0]) split cleanly around lz ∈ [-1.5, +1.5] open cross-passage
        createMosaicBox(-1.525, floorY + SOFFIT_BOTTOM / 2, -5.325, 3.05, SOFFIT_BOTTOM, 7.65, MOSAIC_TILE),
        createMosaicBox(-1.525, floorY + SOFFIT_BOTTOM / 2, 5.265, 3.05, SOFFIT_BOTTOM, 7.53, MOSAIC_TILE),
        // South rear bulkhead seal at lz = +9.15 (X[-3.05, +2.03], sy = 3.0) closing L3 under-belly cleanly
        createMosaicBox(-0.51, floorY + SOFFIT_BOTTOM / 2, 9.15, 5.08, SOFFIT_BOTTOM, 0.24, MOSAIC_TILE),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(3.08, 0.14, 7.68).translate(-1.525, floorY + 0.07, -5.325),
        new THREE.BoxGeometry(3.08, 0.14, 7.56).translate(-1.525, floorY + 0.07, 5.265),
        new THREE.BoxGeometry(5.12, 0.14, 0.26).translate(-0.51, floorY + 0.07, 9.15),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-3.05, floorY + SOFFIT_BOTTOM / 2, 9.27),
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(2.03, floorY + SOFFIT_BOTTOM / 2, 9.27),
    );
    addContactShadow(parts, -1.525, -5.325, 3.05, 7.65, 0.24, floorY);
    addContactShadow(parts, -1.525, 5.265, 3.05, 7.53, 0.24, floorY);

    // West (-x, x = -3.05) p_39 Fire Cabinet + 旺角 calligraphy + HVAC louvre
    addFlushFireCabinet(parts, -3.05, floorY, 3.8, '-x');
    parts.signMongKok.push(
        createVerticalQuad(-3.065, floorY + 2.08, 6.6, 2.1, 1.05, '-x'),
        createVerticalQuad(-3.065, floorY + 2.08, -5.3, 2.2, 1.1, '-x'),
    );
    addHvacLouvreGrille(parts, -3.05, floorY + 2.48, -2.8, 0.58, 0.34, '-x');

    // South (+z, z = 9.27) u_144 double stainless CAUTION door + subtle East under-belly HVAC louvre
    addRecessedDoubleDoorZ(parts, -1.55, floorY, 9.27, '+z', { width: 1.3, height: 2.12 });
    addHvacLouvreGrille(parts, 0.95, floorY + 2.42, 9.27, 0.58, 0.34, '+z');

    // Sleek 2-bar brushed-stainless crowd guardrails flanking L3 Zone 4 escalator mouths (p_38) + West crowd rail into cz = +3 (hd_24)
    addTwoBarTubularGuardrail(parts, 1.92, -10.55, -9.5, floorY);
    addTwoBarTubularGuardrail(parts, 0.04, -10.55, -9.5, floorY);
    addTwoBarTubularGuardrail(parts, 1.92, 0.45, 1.45, floorY);
    addTwoBarTubularGuardrail(parts, 0.04, 0.45, 1.45, floorY);
    addTwoBarTubularGuardrail(parts, -3.05, 9.5, 12, floorY);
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
        // Zone 4 West crowd rail continuation (hd_24) + relocated East chrome railing (hd_26 / p_43)
        addTwoBarTubularGuardrail(parts, -3.05, -12, -8.8, floorY);
        addTwoBarTubularGuardrail(parts, 2.685, -10.505, -8.655, floorY);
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
    // Deep Express chute descending wall lightboxes visible on left of P01 (hd_01) & cleanly below L2 parapet lip in P02 (hd_03)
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
    // Trapezoidal brushed-stainless anti-slide bumper blocks along shared central deck (x = 0) of Zone 3 twin escalators (hd_01)
    for (let k = 0; k < 4; k++) {
        const t = 0.18 + k * 0.22;
        const bz = 1.5 - t * 8;
        const by = Y_L2 + t * FLOOR_PITCH + 0.64;
        parts.steel.push(new THREE.BoxGeometry(0.11, 0.095, 0.18).rotateX(twinSlope).translate(0, by, bz));
    }
}

// 1080p-exact L3 Express #5 full-depth smooth-concrete + grey-mosaic core (p_34b North door, p_35 West Street Map, hd_27 South door/cooler) & flush East pier
export function addCentralExpressLandmarks(ctx, link, dir) {
    const { group, parts, resources } = ctx;
    const { zStart } = link;

    addLikeWaterShaftLandmarks(ctx);

    // 1. Sealed North smooth-concrete bulkhead across West core & Express #5 under-belly (X[-3.05, +2.01], lz[+1.38, +1.62], p_34b)
    parts.smoothConcreteGrey.push(new THREE.BoxGeometry(5.06, SOFFIT_BOTTOM, 0.24).translate(-0.52, Y_L3 + SOFFIT_BOTTOM / 2, 1.5));
    parts.plinth.push(new THREE.BoxGeometry(5.1, 0.14, 0.026).translate(-0.52, Y_L3 + 0.07, 1.37));
    parts.steel.push(
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-3.05, Y_L3 + SOFFIT_BOTTOM / 2, 1.38),
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(2.01, Y_L3 + SOFFIT_BOTTOM / 2, 1.38),
    );
    addSingleConcreteServiceDoorZ(parts, -1.1, Y_L3, 1.38, '-z');
    addHvacLouvreGrille(parts, -1.1, Y_L3 + 2.52, 1.38, 0.52, 0.34, '-z');

    // 2. Full-depth West smooth-concrete core body (X[-3.05, 0], lz[+1.62, +9.15]) + authentic 22 mm grey-mosaic West cheek wall (p_35, p_46)
    const utilMidX = -1.525;
    const utilW = 3.05;
    const utilD = 7.53;
    const utilZ = 5.385;
    const utilFrontZ = 9.15;
    parts.smoothConcreteGrey.push(new THREE.BoxGeometry(utilW, SOFFIT_BOTTOM, utilD).translate(utilMidX, Y_L3 + SOFFIT_BOTTOM / 2, utilZ));
    parts.greyMosaic.push(createMosaicBox(-3.04, Y_L3 + SOFFIT_BOTTOM / 2, 5.265, 0.06, SOFFIT_BOTTOM, 7.77, MOSAIC_TILE));
    parts.plinth.push(new THREE.BoxGeometry(utilW + 0.04, 0.14, utilD + 0.04).translate(utilMidX, Y_L3 + 0.07, utilZ));
    parts.steel.push(
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-3.05, Y_L3 + SOFFIT_BOTTOM / 2, utilFrontZ),
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(0, Y_L3 + SOFFIT_BOTTOM / 2, utilFrontZ),
    );
    addContactShadow(parts, utilMidX, utilZ, utilW, utilD, 0.24, Y_L3);

    // West (-x, x = -3.07) grey-mosaic wall carrying 旺角 Mong Kok + Giant Illuminated Street Map w/ pelmet (p_35)
    parts.signMongKok.push(createVerticalQuad(-3.08, Y_L3 + 2.08, 3.2, 2.2, 1.1, '-x'));
    addGiantMapWithPelmet(parts, -3.07, Y_L3 + 1.54, 6.2, 1.72, 1.1, '-x');

    // 3. South (+z, z = 9.15) smooth painted concrete face w/ single stainless door, sensor box & portable air cooler (hd_27)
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
    // 1080p-exact hd_27: compact green-left [出 EXIT] box cleanly below baffles over Express Esc #5 throat + swapped flanking 直上大堂 signs (hd_27, p_46!)
    // At L1 (c58), Express #5 is UP-only and displays ONLY its overhead red ✕ status box (no DOWN platform sign!).
    if (extra.exitWideLeft) {
        const s = addClonedModel(group, extra.exitWideLeft, midX, fromY + 2.5, zStart + 0.35, 0, true);
        if (s) s.scale.set(0.76, 0.76, 0.85);
    }
    addClonedModel(group, extra.expressConcourse || signs[4], 3.72, fromY + 2.58, zStart - 0.6, 0);
    addClonedModel(group, extra.expressConcourseMirrored || extra.expressConcourse || signs[4], -3.72, fromY + 2.58, zStart - 0.6, 0);
}
