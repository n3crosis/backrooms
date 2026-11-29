import * as THREE from 'three';
import {
    CONCOURSE_CEILING_OFFSET,
    ESCALATOR_POSTER_UVS,
    EXIT_HALF_Z,
    EXIT_RAMP_RISE,
    EXIT_RAMP_RUN,
    EXIT_RAMP_START_X,
    EXIT_SHUTTER_X,
    HALF_CHUNK,
    MOSAIC_TILE,
    TERRAZZO_TILE,
    Y_L1,
} from './constants.js';
import {
    addClonedModel,
    addFramedPanel,
    addTactileRunClipped,
    addTerrazzoBorderBand,
    createChamferedPillar,
    createMosaicBox,
    createSubdividedPlane,
    createVerticalQuad,
} from './geometry.js';

/**
 * Reusable Hong Kong MTR Street Exit Subway Tunnel Component:
 * Sloped stairs, subway escalator lanes, crimson traffic dividers,
 * twin brushed-stainless wall handrails, and recessed fluorescent ceiling tubes.
 */

function addExitSubwayHandrails(parts, dirX, midZ, hasEscalator = false) {
    const slopeAngle = Math.atan2(EXIT_RAMP_RISE, EXIT_RAMP_RUN);
    const slopeLen = Math.hypot(EXIT_RAMP_RISE, EXIT_RAMP_RUN);
    const midX = dirX * (EXIT_RAMP_START_X + EXIT_RAMP_RUN / 2);
    const midY = Y_L1 + EXIT_RAMP_RISE / 2;
    const rotZ = -dirX * (Math.PI / 2 - slopeAngle);
    const sides = hasEscalator ? [-1] : [-1, 1];

    for (const side of sides) {
        const wallZ = midZ + side * (EXIT_HALF_Z - 0.01);
        const railZ = wallZ - side * 0.09;
        for (const [height, radius] of [[0.85, 0.021], [0.65, 0.018]]) {
            parts.steel.push(
                new THREE.CylinderGeometry(radius, radius, slopeLen, 10).rotateZ(rotZ).translate(midX, midY + height, railZ),
                new THREE.CylinderGeometry(radius, radius, 0.4, 8).rotateZ(Math.PI / 2).translate(dirX * (EXIT_RAMP_START_X - 0.2), Y_L1 + height, railZ),
                new THREE.CylinderGeometry(radius, radius, 0.4, 8).rotateZ(Math.PI / 2).translate(dirX * (EXIT_RAMP_START_X + EXIT_RAMP_RUN + 0.2), Y_L1 + EXIT_RAMP_RISE + height, railZ),
            );
            for (let b = 0; b <= 5; b++) {
                const t = b / 5;
                const bx = dirX * (EXIT_RAMP_START_X + t * EXIT_RAMP_RUN);
                const ry = Y_L1 + height + t * EXIT_RAMP_RISE;
                parts.steel.push(
                    new THREE.CylinderGeometry(0.032, 0.032, 0.014, 8).rotateX(Math.PI / 2).translate(bx, ry - 0.048, wallZ),
                    new THREE.CylinderGeometry(0.012, 0.012, 0.088, 6).rotateX(Math.PI / 2).translate(bx, ry - 0.048, (wallZ + railZ) / 2),
                    new THREE.CylinderGeometry(0.011, 0.011, 0.048, 6).translate(bx, ry - 0.024, railZ),
                );
            }
        }
    }
}

// 22 mm ruby-crimson mosaic sloped divider parapet separating Exit stairs from street escalator (c14, c20)
function addExitSubwayRedDivider(parts, dirX, dividerZ) {
    const slopeAngle = Math.atan2(EXIT_RAMP_RISE, EXIT_RAMP_RUN);
    const slopeLen = Math.hypot(EXIT_RAMP_RISE, EXIT_RAMP_RUN);
    const midX = dirX * (EXIT_RAMP_START_X + EXIT_RAMP_RUN / 2);
    const midY = Y_L1 + EXIT_RAMP_RISE / 2;
    const rotZ = dirX * slopeAngle;

    parts.redMosaic.push(
        new THREE.BoxGeometry(slopeLen + 0.28, 0.86, 0.18).rotateZ(rotZ).translate(midX, midY + 0.48, dividerZ),
        createMosaicBox(dirX * (EXIT_RAMP_START_X - 0.12), Y_L1 + 0.46, dividerZ, 0.34, 0.92, 0.18, MOSAIC_TILE),
    );
    parts.steel.push(
        new THREE.BoxGeometry(slopeLen + 0.32, 0.04, 0.22).rotateZ(rotZ).translate(midX, midY + 0.92, dividerZ),
        new THREE.CylinderGeometry(0.022, 0.022, slopeLen + 0.24, 8)
            .rotateZ(-dirX * (Math.PI / 2 - slopeAngle))
            .translate(midX, midY + 1.04, dividerZ),
    );
}

function addExitSubwayEscalatorLane(parts, dirX, zEscMin, zEscMax) {
    const escW = zEscMax - zEscMin;
    const escMidZ = (zEscMin + zEscMax) / 2;
    const flightW = Math.max(0.86, escW - 0.34);
    const steps = 16;
    const stepRun = EXIT_RAMP_RUN / steps;
    const stepRise = EXIT_RAMP_RISE / steps;
    const slopeAngle = Math.atan2(EXIT_RAMP_RISE, EXIT_RAMP_RUN);
    const slopeLen = Math.hypot(EXIT_RAMP_RISE, EXIT_RAMP_RUN);
    const midX = dirX * (EXIT_RAMP_START_X + EXIT_RAMP_RUN / 2);
    const midY = Y_L1 + EXIT_RAMP_RISE / 2;
    const rotZ = dirX * slopeAngle;

    for (let s = 0; s < steps; s++) {
        const xFront = dirX * (EXIT_RAMP_START_X + s * stepRun);
        const xMid = xFront + dirX * (stepRun / 2);
        const yTop = Y_L1 + (s + 1) * stepRise;
        parts.escalatorStep.push(
            new THREE.BoxGeometry(stepRun + 0.015, 0.036, flightW).translate(xMid, yTop - 0.018, escMidZ),
        );
        parts.stairNosingDark.push(
            new THREE.BoxGeometry(0.028, stepRise + 0.01, flightW - 0.01).translate(xFront + dirX * 0.014, yTop - stepRise / 2 - 0.01, escMidZ),
        );
        parts.stairYellow.push(
            new THREE.BoxGeometry(stepRun, 0.008, 0.028).translate(xMid, yTop + 0.003, escMidZ - flightW / 2 + 0.02),
            new THREE.BoxGeometry(stepRun, 0.008, 0.028).translate(xMid, yTop + 0.003, escMidZ + flightW / 2 - 0.02),
            new THREE.BoxGeometry(0.026, 0.008, flightW - 0.05).translate(xFront + dirX * 0.022, yTop + 0.003, escMidZ),
        );
    }

    // Truss underbody & steel comb plates
    parts.steel.push(
        new THREE.BoxGeometry(slopeLen + 0.3, 0.38, escW - 0.04).rotateZ(rotZ).translate(midX, midY - 0.24, escMidZ),
        new THREE.BoxGeometry(0.76, 0.018, escW - 0.06).translate(dirX * (EXIT_RAMP_START_X - 0.38), Y_L1 + 0.009, escMidZ),
    );
    parts.stairYellow.push(
        new THREE.BoxGeometry(0.11, 0.02, escW - 0.32).translate(dirX * (EXIT_RAMP_START_X - 0.05), Y_L1 + 0.012, escMidZ),
    );

    // Authentic solid brushed-stainless opaque balustrades (NO glass, c14 & c20), black rubber handrails & white/green comb LEDs
    for (const bz of [zEscMin + 0.09, zEscMax - 0.09]) {
        parts.steel.push(
            new THREE.BoxGeometry(slopeLen + 0.36, 0.32, 0.16).rotateZ(rotZ).translate(midX, midY + 0.14, bz),
            new THREE.BoxGeometry(slopeLen, 0.54, 0.042).rotateZ(rotZ).translate(midX, midY + 0.56, bz),
            new THREE.BoxGeometry(0.68, 0.16, 0.18).translate(dirX * (EXIT_RAMP_START_X - 0.3), Y_L1 + 0.44, bz),
            new THREE.BoxGeometry(0.62, 0.16, 0.18).translate(dirX * (EXIT_RAMP_START_X + EXIT_RAMP_RUN + 0.26), Y_L1 + EXIT_RAMP_RISE + 0.44, bz),
        );
        parts.handrailBlack.push(
            new THREE.BoxGeometry(slopeLen + 0.2, 0.06, 0.075).rotateZ(rotZ).translate(midX, midY + 0.88, bz),
            new THREE.BoxGeometry(0.72, 0.06, 0.075).translate(dirX * (EXIT_RAMP_START_X - 0.34), Y_L1 + 0.86, bz),
            new THREE.BoxGeometry(0.66, 0.06, 0.075).translate(dirX * (EXIT_RAMP_START_X + EXIT_RAMP_RUN + 0.3), Y_L1 + EXIT_RAMP_RISE + 0.86, bz),
            new THREE.CylinderGeometry(0.17, 0.17, 0.072, 10).rotateX(Math.PI / 2).translate(dirX * (EXIT_RAMP_START_X - 0.68), Y_L1 + 0.7, bz),
        );
        parts.lightPanel.push(
            new THREE.BoxGeometry(0.48, 0.026, 0.19).translate(dirX * (EXIT_RAMP_START_X - 0.24), Y_L1 + 0.16, bz),
        );
    }

    // Backlit portrait MTR posters ascending along the outer escalator mosaic wall (c15-c18)
    for (let p = 0; p < 3; p++) {
        const frac = 0.22 + p * 0.28;
        const px = dirX * (EXIT_RAMP_START_X + frac * EXIT_RAMP_RUN);
        const py = Y_L1 + frac * EXIT_RAMP_RISE + 1.52;
        addFramedPanel(parts, px, py, EXIT_HALF_Z - 0.02, 0.78, 1.06, '-z', ESCALATOR_POSTER_UVS[p], 0.022, 0.024, 'escalatorPosters');
    }
}

function addExitSubwayStairs(parts, dirX, widthZ, midZ, hasEscalator = false) {
    // Matches layout.js groundHeightAt: climbs +2.0 m from outwardX = 4.0 to 10.0 (12 granite steps + landing to 10.55)
    // When paired with a street escalator (Exits B–E, c14/c20), a 22 mm red-mosaic divider separates stairs from escalator.
    const stairZMin = midZ - widthZ / 2;
    const stairZMax = hasEscalator ? midZ + 0.48 : midZ + widthZ / 2;
    const stairW = stairZMax - stairZMin;
    const stairMidZ = (stairZMin + stairZMax) / 2;
    const steps = 12;
    const stepRun = EXIT_RAMP_RUN / steps;
    const stepRise = EXIT_RAMP_RISE / steps;
    for (let s = 0; s < steps; s++) {
        const xFront = dirX * (EXIT_RAMP_START_X + s * stepRun);
        const xMid = xFront + dirX * (stepRun / 2);
        const yTop = Y_L1 + (s + 1) * stepRise;
        parts.stairGranite.push(
            new THREE.BoxGeometry(stepRun + 0.015, yTop - Y_L1, stairW).translate(xMid, (Y_L1 + yTop) / 2, stairMidZ),
        );
        parts.stairTread.push(
            new THREE.PlaneGeometry(stepRun + 0.01, stairW).rotateX(-Math.PI / 2).translate(xMid, yTop + 0.002, stairMidZ),
        );
        parts.stairNosingDark.push(
            new THREE.BoxGeometry(0.032, 0.008, stairW - 0.08).translate(xFront + dirX * 0.02, yTop + 0.004, stairMidZ),
        );
        // Yellow dashed center keep-left stripe + top/bottom high-contrast yellow nosings (c10, c16, c20)
        if (s % 2 === 0) {
            parts.stairYellow.push(new THREE.BoxGeometry(stepRun * 0.72, 0.006, 0.06).translate(xMid, yTop + 0.005, stairMidZ));
        }
        if (s === 0 || s === steps - 1) {
            parts.stairYellow.push(new THREE.BoxGeometry(0.044, 0.01, stairW - 0.08).translate(xFront + dirX * 0.022, yTop + 0.006, stairMidZ));
        }
    }
    if (hasEscalator) {
        addExitSubwayRedDivider(parts, dirX, midZ + 0.58);
        addExitSubwayEscalatorLane(parts, dirX, midZ + 0.68, midZ + widthZ / 2 - 0.04);
    }
    // Upper street-level landing & authentic dark-charcoal tactile warning pad at stair foot (c10, c16, c20)
    const landLen = EXIT_SHUTTER_X - (EXIT_RAMP_START_X + EXIT_RAMP_RUN);
    const landX = dirX * (EXIT_RAMP_START_X + EXIT_RAMP_RUN + landLen / 2);
    parts.stairGranite.push(
        new THREE.BoxGeometry(landLen + 0.05, EXIT_RAMP_RISE, widthZ).translate(landX, Y_L1 + EXIT_RAMP_RISE / 2, midZ),
    );
    parts.stairTread.push(
        new THREE.PlaneGeometry(landLen + 0.02, widthZ).rotateX(-Math.PI / 2).translate(landX, Y_L1 + EXIT_RAMP_RISE + 0.002, midZ),
    );
    parts.stairNosingDark.push(
        new THREE.PlaneGeometry(0.6, stairW - 0.12).rotateX(-Math.PI / 2).translate(dirX * (EXIT_RAMP_START_X - 0.45), Y_L1 + 0.006, stairMidZ),
    );
    addExitSubwayHandrails(parts, dirX, midZ, hasEscalator);
}

function addExitSubwayStairCeilingTubes(parts, dirX, stairCeilX, stairCeilLen, widthZ, midZ, wallH, lit) {
    const ceilY = Y_L1 + wallH;
    const tubeMatKey = lit ? 'lightPanel' : 'soffitPlain';

    // Continuous dark-charcoal slatted soffit overhead with crisp ceiling-flush transverse fluorescent tube rows (c14)
    parts.stairCeiling.push(createSubdividedPlane(stairCeilX, ceilY, midZ, stairCeilLen + 0.16, widthZ + 0.16, false, 2));
    for (const offsetZ of [-1.85, 1.85]) {
        parts.steel.push(new THREE.BoxGeometry(stairCeilLen - 0.35, 0.032, 0.16).translate(stairCeilX, ceilY - 0.016, midZ + offsetZ));
    }
    for (const stepFrac of [0.14, 0.38, 0.62, 0.86]) {
        const tx = dirX * (EXIT_RAMP_START_X + stepFrac * EXIT_RAMP_RUN);
        parts.steel.push(new THREE.BoxGeometry(0.24, 0.024, widthZ - 0.56).translate(tx, ceilY - 0.012, midZ));
        parts.ceilingGroove.push(new THREE.BoxGeometry(0.18, 0.032, widthZ - 0.62).translate(tx, ceilY - 0.016, midZ));
        parts[tubeMatKey].push(new THREE.BoxGeometry(0.11, 0.022, widthZ - 0.7).translate(tx, ceilY - 0.028, midZ));
    }
}

// Brushed pewter linear plank flat subway ceiling with twin red painted longitudinal trim strips & circular downlights (c12)
function addExitSubwayFlatCeiling(parts, flatMidX, flatLen, widthZ, midZ, xEntry, dirX, lit, concourseTubeInstances) {
    const ceilY = Y_L1 + CONCOURSE_CEILING_OFFSET;
    parts.pewterBeam.push(createSubdividedPlane(flatMidX, ceilY, midZ, flatLen, widthZ, false, 2));
    for (const redZ of [-1.52, 1.52]) {
        parts.concourseEnamel.push(new THREE.BoxGeometry(flatLen, 0.026, 0.14).translate(flatMidX, ceilY - 0.012, midZ + redZ));
    }
    for (let i = 0; i < 4; i++) {
        const lx = xEntry + dirX * (2.2 + i * 3.8);
        parts.steel.push(new THREE.BoxGeometry(2.5, 0.01, 0.42).translate(lx, ceilY - 0.005, midZ));
        parts.ceilingGroove.push(new THREE.BoxGeometry(2.44, 0.02, 0.36).translate(lx, ceilY - 0.01, midZ));
        concourseTubeInstances.push(
            { x: lx, y: ceilY - 0.022, z: midZ - 0.1, sx: 2.4 / 0.075, sz: 0.075 / 2.4, powered: lit },
            { x: lx, y: ceilY - 0.022, z: midZ + 0.1, sx: 2.4 / 0.075, sz: 0.075 / 2.4, powered: lit },
        );
        for (const dz of [-1.05, 1.05]) {
            parts.steel.push(new THREE.CylinderGeometry(0.088, 0.088, 0.012, 10).translate(lx, ceilY - 0.005, midZ + dz));
            const disc = new THREE.CircleGeometry(0.066, 10).rotateX(Math.PI / 2).translate(lx, ceilY - 0.012, midZ + dz);
            parts[lit ? 'lightPanel' : 'soffitPlain'].push(disc);
        }
    }
}

export function buildExitSubwayChunk(ctx) {
    const { group, parts, cx, cz, archetype, lit, resources, concourseTubeInstances } = ctx;
    const { models } = resources;
    const dirX = cx < 0 ? -1 : 1;
    const zMin = -EXIT_HALF_Z;
    const zMax = EXIT_HALF_Z;
    const widthZ = EXIT_HALF_Z * 2;
    const midZ = 0;

    // Flat subway corridor from station edge (-dirX * 12) to stair foot (dirX * 4.0) = 16.0 m
    const xEntry = -dirX * HALF_CHUNK;
    const xStairStart = dirX * EXIT_RAMP_START_X;
    const flatLen = HALF_CHUNK + EXIT_RAMP_START_X;
    const flatMidX = (xEntry + xStairStart) / 2;
    const totalLen = HALF_CHUNK + EXIT_SHUTTER_X;
    const totalMidX = (xEntry + dirX * EXIT_SHUTTER_X) / 2;
    const wallH = CONCOURSE_CEILING_OFFSET + EXIT_RAMP_RISE + 0.1;

    parts.terrazzo.push(createSubdividedPlane(flatMidX, Y_L1, midZ, flatLen, widthZ, true, TERRAZZO_TILE));
    const flatXMin = Math.min(xEntry, xStairStart);
    const flatXMax = Math.max(xEntry, xStairStart);
    addTerrazzoBorderBand(parts, flatXMin, flatXMax, zMin + 0.24, zMin + 0.62, Y_L1, [], 'terrazzoRoseBorder');
    addTerrazzoBorderBand(parts, flatXMin, flatXMax, zMax - 0.62, zMax - 0.24, Y_L1, [], 'terrazzoRoseBorder');

    addExitSubwayFlatCeiling(parts, flatMidX, flatLen, widthZ, midZ, xEntry, dirX, lit, concourseTubeInstances);
    // Watertight 22 mm ruby-crimson glass-mosaic vertical header bulkhead sealing the 2.1 m ceiling step (c14)
    const dropH = wallH - CONCOURSE_CEILING_OFFSET;
    const bulkheadX = dirX * (EXIT_RAMP_START_X - 0.12);
    parts.redMosaic.push(
        createMosaicBox(bulkheadX, Y_L1 + CONCOURSE_CEILING_OFFSET + dropH / 2, midZ, 0.24, dropH + 0.08, widthZ + 0.36, MOSAIC_TILE),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.28, 0.045, widthZ + 0.04).translate(bulkheadX, Y_L1 + CONCOURSE_CEILING_OFFSET, midZ),
    );

    const stairCeilLen = EXIT_SHUTTER_X - EXIT_RAMP_START_X;
    const stairCeilX = dirX * (EXIT_RAMP_START_X + stairCeilLen / 2);
    addExitSubwayStairCeilingTubes(parts, dirX, stairCeilX, stairCeilLen, widthZ, midZ, wallH, lit);

    addTactileRunClipped(parts, midZ, flatXMin + 0.4, flatXMax - 0.8, Y_L1, false, [], 'tactileCharcoal');

    // Authentic Mong Kok 22 mm ruby-crimson glass mosaic exit subway walls + rounded bullnose portal piers (c10-c22)
    const pierX = dirX * (EXIT_RAMP_START_X - 0.18);
    for (const [wz, zSign] of [[zMin, -1], [zMax, 1]]) {
        parts.redMosaic.push(
            createMosaicBox(totalMidX, Y_L1 + wallH / 2, wz + zSign * 0.16, totalLen + 0.4, wallH, 0.32, MOSAIC_TILE),
            createChamferedPillar(pierX, wz + zSign * 0.14, 0.34, 0.34, wallH - 0.14, MOSAIC_TILE, Y_L1 + 0.14, 0.065, 2),
        );
        parts.plinth.push(
            new THREE.BoxGeometry(flatLen, 0.14, 0.04).translate(flatMidX, Y_L1 + 0.07, wz - zSign * 0.01),
            createChamferedPillar(pierX, wz + zSign * 0.14, 0.36, 0.36, 0.14, 1, Y_L1, 0.07, 1, true),
        );
    }
    parts.redMosaic.push(createMosaicBox(dirX * (EXIT_SHUTTER_X + 0.2), Y_L1 + wallH / 2, midZ, 0.4, wallH, widthZ + 0.64, MOSAIC_TILE));

    addExitSubwayStairs(parts, dirX, widthZ, midZ, archetype !== 'exit_a');

    const adUvs = [
        [0, 0.5, 0.5, 1],
        [0.5, 0.5, 1, 1],
        [0, 0, 0.5, 0.5],
        [0.5, 0, 1, 0.5],
    ];
    for (let i = 0; i < 4; i++) {
        const lx = xEntry + dirX * (2.2 + i * 3.8);
        const uvA = adUvs[(i + Math.abs(cz)) % adUvs.length];
        const uvB = adUvs[(i + 2 + Math.abs(cz)) % adUvs.length];
        parts.plinth.push(
            new THREE.BoxGeometry(2.04, 1.48, 0.08).translate(lx, Y_L1 + 1.54, zMin + 0.04),
            new THREE.BoxGeometry(2.04, 1.48, 0.08).translate(lx, Y_L1 + 1.54, zMax - 0.04),
        );
        parts.trackAds.push(
            createVerticalQuad(lx, Y_L1 + 1.54, zMin + 0.09, 1.9, 1.34, '+z', uvA),
            createVerticalQuad(lx, Y_L1 + 1.54, zMax - 0.09, 1.9, 1.34, '-z', uvB),
        );
    }

    // Exit B concourse-arrival "✕ 不准等候 No waiting ✕" fascia (c22)
    if (archetype === 'exit_b') {
        addFramedPanel(parts, xEntry + dirX * 1.4, Y_L1 + 2.52, zMin + 0.03, 2, 0.5, '+z', [0, 0.125, 0.5, 0.25], 0.02, 0.022, 'concourseSignsL1');
    }

    const exitId = archetype.slice(-1).toUpperCase();
    const exitSign = models.exitSigns?.[exitId] || models.hangingSigns?.[5];
    const signRot = dirX > 0 ? -Math.PI / 2 : Math.PI / 2;
    if (exitSign) {
        addClonedModel(group, exitSign, xEntry + dirX * 2.4, Y_L1 + 2.58, midZ, signRot);
        addClonedModel(group, exitSign, dirX * (EXIT_RAMP_START_X - 1.4), Y_L1 + 2.58, midZ, signRot);
    }
    addClonedModel(group, models.exitPortal, dirX * (EXIT_SHUTTER_X - 0.04), Y_L1 + EXIT_RAMP_RISE, midZ, signRot);
}

