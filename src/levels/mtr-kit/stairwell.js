import * as THREE from 'three';
import {
    FLOOR_PITCH,
    MOSAIC_TILE,
    SOFFIT_BOTTOM,
    STAIRWELL_LANDING_END,
    STAIRWELL_LOWER_RUN,
    Y_L1,
    Y_L2,
} from './constants.js';
import {
    addClonedModel,
    addContactShadow,
    addFramedPanel,
    addGreyMosaicPierWithPlinth,
    addHvacLouvreGrille,
    addTwoBarTubularGuardrail,
    createMosaicBox,
    createRotatedCircleDecal,
    createRotatedFloorCircleDecal,
    createVerticalQuad,
} from './geometry.js';
import {
    addEscalatorOuterWallDetails,
    addUpperOpeningBalustrade,
} from './escalator.js';

/**
 * Reusable Hong Kong MTR Granite Staircase, Enclosed Mid-Landing Grey-Mosaic Stairwell,
 * Side-by-Side Open Stair & Twin Brushed-Stainless Wall Handrail Component.
 */


function addHandrailBracket(parts, wallX, railX, ry, bz) {
    parts.steel.push(
        new THREE.CylinderGeometry(0.032, 0.032, 0.014, 8).rotateZ(Math.PI / 2).translate(wallX, ry - 0.048, bz),
        new THREE.CylinderGeometry(0.012, 0.012, 0.088, 6).rotateZ(Math.PI / 2).translate((wallX + railX) / 2, ry - 0.048, bz),
        new THREE.CylinderGeometry(0.011, 0.011, 0.048, 6).translate(railX, ry - 0.024, bz),
    );
}

function evalMidLandingY(s, fromY, rise, run) {
    const midRise = rise / 2;
    if (s <= STAIRWELL_LOWER_RUN) return fromY + (s / STAIRWELL_LOWER_RUN) * midRise;
    if (s < STAIRWELL_LANDING_END) return fromY + midRise;
    const upperRun = Math.max(0.01, run - STAIRWELL_LANDING_END);
    return fromY + midRise + ((s - STAIRWELL_LANDING_END) / upperRun) * (rise - midRise);
}

function addMidLandingHandrailRun(parts, railX, wallX, height, radius, geomSpec) {
    const {
        zStart, zEnd, fromY, toY, dir, run, rise, midY, midRise,
        lowerRun, landingLen, upperRun, lowerLen, upperLen, lowerRotX, upperRotX,
        zLowerMid, zLandStart, zLandMid, zLandEnd, zUpperMid,
    } = geomSpec;
    const elbow = (ey, ez) => new THREE.SphereGeometry(radius * 1.05, 8, 6).translate(railX, ey, ez);

    parts.steel.push(
        new THREE.CylinderGeometry(radius, radius, 0.36, 8).rotateX(Math.PI / 2).translate(railX, fromY + height, zStart - dir * 0.18),
        new THREE.CylinderGeometry(radius, radius, lowerLen, 10).rotateX(lowerRotX).translate(railX, fromY + midRise / 2 + height, zLowerMid),
        new THREE.CylinderGeometry(radius, radius, landingLen, 10).rotateX(Math.PI / 2).translate(railX, midY + height, zLandMid),
        new THREE.CylinderGeometry(radius, radius, upperLen, 10).rotateX(upperRotX).translate(railX, midY + (rise - midRise) / 2 + height, zUpperMid),
        new THREE.CylinderGeometry(radius, radius, 0.36, 8).rotateX(Math.PI / 2).translate(railX, toY + height, zEnd + dir * 0.18),
        elbow(fromY + height, zStart),
        elbow(midY + height, zLandStart),
        elbow(midY + height, zLandEnd),
        elbow(toY + height, zEnd),
    );
    const bracketStops = [0.15, lowerRun * 0.35, lowerRun * 0.7, lowerRun, (lowerRun + STAIRWELL_LANDING_END) / 2, STAIRWELL_LANDING_END, STAIRWELL_LANDING_END + upperRun * 0.33, STAIRWELL_LANDING_END + upperRun * 0.67, run - 0.15];
    for (const s of bracketStops) {
        addHandrailBracket(parts, wallX, railX, evalMidLandingY(s, fromY, rise, run) + height, zStart + dir * s);
    }
}

function addMidLandingHandrails(parts, xMin, xMax, zStart, zEnd, fromY, toY, dir) {
    const run = Math.abs(zEnd - zStart);
    const rise = toY - fromY;
    const midRise = rise / 2;
    const midY = fromY + midRise;
    const lowerRun = STAIRWELL_LOWER_RUN;
    const landingLen = STAIRWELL_LANDING_END - lowerRun;
    const upperRun = Math.max(0.01, run - STAIRWELL_LANDING_END);
    const lowerAngle = Math.atan2(midRise, lowerRun);
    const upperAngle = Math.atan2(rise - midRise, upperRun);
    const geomSpec = {
        zStart,
        zEnd,
        fromY,
        toY,
        dir,
        run,
        rise,
        midY,
        midRise,
        lowerRun,
        landingLen,
        upperRun,
        lowerLen: Math.hypot(midRise, lowerRun),
        upperLen: Math.hypot(rise - midRise, upperRun),
        lowerRotX: Math.PI / 2 - dir * lowerAngle,
        upperRotX: Math.PI / 2 - dir * upperAngle,
        zLowerMid: zStart + dir * (lowerRun / 2),
        zLandStart: zStart + dir * lowerRun,
        zLandMid: zStart + dir * ((lowerRun + STAIRWELL_LANDING_END) / 2),
        zLandEnd: zStart + dir * STAIRWELL_LANDING_END,
        zUpperMid: zStart + dir * (STAIRWELL_LANDING_END + upperRun / 2),
    };

    for (const side of [-1, 1]) {
        const wallX = side < 0 ? xMin + 0.01 : xMax - 0.01;
        const railX = wallX - side * 0.09;
        // Authentic single continuous brushed-stainless wall-mounted tubular handrail per side (exact hd_13, hd_14!)
        addMidLandingHandrailRun(parts, railX, wallX, 0.85, 0.022, geomSpec);
    }
}

function addStairwellLinkHandrails(
    parts,
    xMin,
    xMax,
    zStart,
    zEnd,
    fromY,
    toY,
    dir,
    slopeAngle,
    slopeLen,
    hasMidLanding = false,
    bottomStubLen = 0.36,
) {
    if (hasMidLanding) {
        addMidLandingHandrails(parts, xMin, xMax, zStart, zEnd, fromY, toY, dir);
        return;
    }
    const midY = (fromY + toY) / 2;
    const midZ = (zStart + zEnd) / 2;
    const rise = toY - fromY;
    const run = Math.abs(zEnd - zStart);
    const rotX = Math.PI / 2 - dir * slopeAngle;

    for (const side of [-1, 1]) {
        const wallX = side < 0 ? xMin + 0.01 : xMax - 0.01;
        const railX = wallX - side * 0.09;
        // Authentic single continuous brushed-stainless tubular side handrail (exact p_27!)
        const height = 0.85;
        const radius = 0.022;
        parts.steel.push(
            new THREE.CylinderGeometry(radius, radius, slopeLen, 10).rotateX(rotX).translate(railX, midY + height, midZ),
            new THREE.CylinderGeometry(radius, radius, 0.36, 8).rotateX(Math.PI / 2).translate(railX, toY + height, zEnd + dir * 0.18),
        );
        if (bottomStubLen > 0.02) {
            parts.steel.push(
                new THREE.CylinderGeometry(radius, radius, bottomStubLen, 8)
                    .rotateX(Math.PI / 2)
                    .translate(railX, fromY + height, zStart - dir * (bottomStubLen / 2)),
                new THREE.SphereGeometry(radius * 1.05, 8, 6).translate(railX, fromY + height, zStart - dir * bottomStubLen),
            );
        }
        for (let b = 0; b <= 6; b++) {
            const t = b / 6;
            addHandrailBracket(parts, wallX, railX, fromY + height + t * rise, zStart + dir * t * run);
        }
    }
}

export function addStairFlightSteps(
    parts,
    { xMin, xMax, zStart, fromY, run, rise, dir, steps, centerYellowLine = false, yellowNosingIndices = [], darkTreads = false },
) {
    const width = xMax - xMin;
    const midX = (xMin + xMax) / 2;
    const stepD = run / steps;
    const stepH = rise / steps;
    const yellowSet = new Set(yellowNosingIndices);
    const treadBucket = darkTreads ? parts.stairTreadDark : parts.stairTread;
    const bodyBucket = darkTreads ? parts.stairNosingDark : parts.stairGranite;

    for (let s = 0; s < steps; s++) {
        const yTop = fromY + (s + 1) * stepH;
        const zFront = zStart + dir * s * stepD;
        const zCenter = zFront + dir * (stepD / 2);
        const riserH = Math.min(stepH * 2.2, yTop - fromY);
        bodyBucket.push(
            new THREE.BoxGeometry(width, riserH, stepD + 0.015).translate(midX, yTop - riserH / 2 - 0.004, zCenter),
        );
        const tread = new THREE.PlaneGeometry(width, stepD + 0.01).rotateX(-Math.PI / 2);
        if (dir < 0) {
            const uv = tread.attributes.uv;
            for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
        }
        tread.translate(midX, yTop + 0.002, zCenter);
        treadBucket.push(tread);
        if (yellowSet.has(s)) {
            // Bold safety-yellow ribbed nosing ONLY at top/bottom boundary steps of enclosed flights (exact hd_13 & hd_14!)
            parts.stairYellow.push(
                new THREE.BoxGeometry(width - 0.04, 0.01, 0.056).translate(midX, yTop + 0.005, zFront + dir * 0.028),
            );
        } else {
            // Subtle dark anti-slip nosing strip matching 1080p p_27 open granite steps & hd_14 intermediate steps
            parts.stairNosingDark.push(
                new THREE.BoxGeometry(width - 0.04, 0.007, 0.026).translate(midX, yTop + 0.004, zFront + dir * 0.015),
            );
        }
        if (centerYellowLine) {
            parts.stairYellow.push(
                new THREE.BoxGeometry(0.06, 0.006, stepD + 0.012).translate(midX, yTop + 0.006, zCenter),
                new THREE.BoxGeometry(0.06, stepH + 0.004, 0.007).translate(midX, yTop - stepH / 2, zFront - dir * 0.01),
            );
        }
    }

    const slopeAngle = Math.atan2(rise, run);
    const slopeLen = Math.hypot(rise, run);
    const midZ = zStart + dir * (run / 2);
    const midY = fromY + rise / 2;
    bodyBucket.push(
        new THREE.BoxGeometry(width, 0.28, slopeLen + 0.2).rotateX(-dir * slopeAngle).translate(midX, midY - 0.2, midZ),
    );
}

export function addGraniteStairSteps(parts, link, dir, run, rise) {
    const { fromY, toY, xMin, xMax, zStart, zEnd } = link;
    const width = xMax - xMin;
    const midX = (xMin + xMax) / 2;
    // 26 medium-light speckled salt-and-pepper HK granite steps + subtle dark nosings + bold center vertical yellow divider ONLY (exact 1080p p_27!)
    addStairFlightSteps(parts, {
        xMin,
        xMax,
        zStart,
        fromY,
        run,
        rise,
        dir,
        steps: 26,
        centerYellowLine: true,
        yellowNosingIndices: [],
        darkTreads: false,
    });
    // Dark charcoal tactile blister pads at bottom & top landings (p_27, hd_12)
    parts.tactileCharcoal.push(
        new THREE.PlaneGeometry(width - 0.12, 0.54).rotateX(-Math.PI / 2).translate(midX, fromY + 0.006, zStart - dir * 0.42),
        new THREE.PlaneGeometry(width - 0.12, 0.54).rotateX(-Math.PI / 2).translate(midX, toY + 0.006, zEnd + dir * 0.42),
    );
}

// 1:1 Enclosed stairwell: bright speckled light-granite mid-landing + dark charcoal (or light granite for C2) flight treads with bright yellow nosings at top/bottom steps (hd_04, hd_13, hd_14)
export function addEnclosedStairwellSteps(parts, link, dir, run, rise, darkTreads = true) {
    const { fromY, toY, xMin, xMax, zStart, zEnd } = link;
    const width = xMax - xMin;
    const midX = (xMin + xMax) / 2;
    const lowerRun = STAIRWELL_LOWER_RUN;
    const landingEnd = STAIRWELL_LANDING_END;
    const landingLen = landingEnd - lowerRun;
    const upperRun = Math.max(0.1, run - landingEnd);
    const midRise = rise / 2;
    const midY = fromY + midRise;
    const landingMidZ = zStart + dir * ((lowerRun + landingEnd) / 2);

    // Lower flight: s ∈ [0..3.3 m], 12 steps with bright yellow nosing at top & bottom (hd_04, hd_14)
    addStairFlightSteps(parts, {
        xMin,
        xMax,
        zStart,
        fromY,
        run: lowerRun,
        rise: midRise,
        dir,
        steps: 12,
        centerYellowLine: true,
        yellowNosingIndices: [0, 11],
        darkTreads,
    });

    // Flat bright speckled light-granite mid-landing: s ∈ [3.3..4.7 m], y = fromY + 2.3 m (exact hd_13 & hd_14!)
    parts.stairGranite.push(
        new THREE.BoxGeometry(width, 0.32, landingLen + 0.08).translate(midX, midY - 0.16, landingMidZ),
    );
    const landingTop = new THREE.PlaneGeometry(width, landingLen + 0.04).rotateX(-Math.PI / 2);
    const uv = landingTop.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        // Sample purely inside the light speckled granite area (v ∈ [0.15..0.92]) so NO dark nosing bar appears across the landing
        uv.setXY(i, uv.getX(i) * 1.4, 0.15 + uv.getY(i) * 0.77);
    }
    landingTop.translate(midX, midY + 0.002, landingMidZ);
    parts.stairTread.push(landingTop);

    // 1080p-exact dark charcoal rubber blister tactile pads at BOTH mid-landing ends + bright yellow front lip + center yellow divider (hd_13, hd_14)
    parts.tactileCharcoal.push(
        new THREE.BoxGeometry(width - 0.08, 0.008, 0.34).translate(midX, midY + 0.004, zStart + dir * (lowerRun + 0.22)),
        new THREE.BoxGeometry(width - 0.08, 0.008, 0.34).translate(midX, midY + 0.004, zStart + dir * (landingEnd - 0.22)),
    );
    parts.stairYellow.push(
        new THREE.BoxGeometry(0.06, 0.008, Math.max(0.08, landingLen - 0.78)).translate(midX, midY + 0.004, landingMidZ),
        // Prominent bright yellow edge warning strip right at the top landing step lip looking down (exact hd_13 & hd_14!)
        new THREE.BoxGeometry(width - 0.04, 0.01, 0.065).translate(midX, midY + 0.005, zStart + dir * (lowerRun + 0.03)),
    );
    // Yellow circular directional floor arrows rotated +PI/4 to cancel baked 45-degree icon tilt (circular geometry = zero diamond corners, hd_14)
    const upFloorRot = dir > 0 ? (-3 * Math.PI) / 4 : Math.PI / 4;
    const downFloorRot = dir > 0 ? Math.PI / 4 : (-3 * Math.PI) / 4;
    const upX = midX + dir * width * 0.24;
    const downX = midX - dir * width * 0.24;
    parts.platformHdSigns.push(
        createRotatedFloorCircleDecal(upX, midY + 0.006, landingMidZ, 0.155, [0.5, 0.5, 0.625, 0.625], upFloorRot),
        createRotatedFloorCircleDecal(downX, midY + 0.006, landingMidZ, 0.155, [0.5, 0.5, 0.625, 0.625], downFloorRot),
    );

    // Upper flight: s ∈ [4.7..8.0 m], 12 steps rising fromY + 2.3 m -> toY (hd_04, hd_13, hd_14)
    addStairFlightSteps(parts, {
        xMin,
        xMax,
        zStart: zStart + dir * landingEnd,
        fromY: midY,
        run: upperRun,
        rise: rise - midRise,
        dir,
        steps: 12,
        centerYellowLine: true,
        yellowNosingIndices: [0, 11],
        darkTreads,
    });

    // Bottom & top landing dark charcoal rubber blister tactile pads + top yellow step warning edge (hd_12, hd_13, hd_14)
    parts.tactileCharcoal.push(
        new THREE.PlaneGeometry(width - 0.08, 0.54).rotateX(-Math.PI / 2).translate(midX, fromY + 0.006, zStart - dir * 0.44),
        new THREE.PlaneGeometry(width - 0.08, 0.54).rotateX(-Math.PI / 2).translate(midX, toY + 0.006, zEnd + dir * 0.44),
    );
    parts.stairYellow.push(
        new THREE.BoxGeometry(width - 0.04, 0.01, 0.065).translate(midX, toY + 0.006, zEnd + dir * 0.04),
    );
}

// Stepped & sloped 22 mm grey-mosaic & brushed-stainless balustrade parapet (Frame 08 side-by-side bank)
export function addSlopedGreyMosaicParapet(
    parts,
    bx,
    fromY,
    toY,
    zStart,
    zEnd,
    dir,
    slopeAngle,
    slopeLen,
    widthX = 0.22,
    omitBottomCap = false,
    stopAtToY = false,
) {
    const run = Math.abs(zEnd - zStart);
    const rise = toY - fromY;
    const midZ = (zStart + zEnd) / 2;
    const rotX = -dir * slopeAngle;

    // Stepped 22 mm grey-mosaic under-wall sealing beneath the rising parapet cleanly down to fromY
    const segs = 4;
    const segRun = run / segs;
    for (let i = 0; i < segs; i++) {
        const segMidZ = zStart + dir * (i + 0.5) * segRun;
        const topH = Math.min(SOFFIT_BOTTOM, ((i + 0.5) / segs) * rise + 0.72);
        parts.greyMosaic.push(createMosaicBox(bx, fromY + topH / 2, segMidZ, widthX, topH, segRun + 0.04, MOSAIC_TILE));
    }
    parts.plinth.push(new THREE.BoxGeometry(widthX + 0.03, 0.12, run + 0.3).translate(bx, fromY + 0.06, midZ));

    // When stacked directly below an upper enclosed stairwell (stair_north_l3_l2), clamp sloped fascia & coping cleanly below toY (Y_L2) to prevent Z-fighting!
    const effFrac = stopAtToY ? Math.max(0.2, (rise - 0.96) / Math.max(0.1, rise)) : 1;
    const effRun = run * effFrac;
    const effRise = rise * effFrac;
    const effMidY = fromY + effRise / 2;
    const effMidZ = zStart + dir * (effRun / 2);
    const effSlopeLen = stopAtToY ? Math.hypot(effRise, effRun) : slopeLen + 0.2;
    const copingLen = stopAtToY ? effSlopeLen : slopeLen + 0.24;

    parts.greyMosaic.push(
        new THREE.BoxGeometry(widthX, 0.68, effSlopeLen).rotateX(rotX).translate(bx, effMidY + 0.56, effMidZ),
    );
    parts.steel.push(
        new THREE.BoxGeometry(widthX + 0.04, 0.045, copingLen).rotateX(rotX).translate(bx, effMidY + 0.92, effMidZ),
    );
    if (!stopAtToY) {
        parts.steel.push(new THREE.BoxGeometry(widthX + 0.04, 0.045, 0.52).translate(bx, toY + 0.92, zEnd + dir * 0.24));
    }
    if (!omitBottomCap) {
        parts.steel.push(new THREE.BoxGeometry(widthX + 0.04, 0.045, 0.52).translate(bx, fromY + 0.92, zStart - dir * 0.24));
    }
    addContactShadow(parts, bx, midZ, widthX + 0.1, run + 0.4, 0.22, fromY);
}

// Authentic Zone 1 L2 South descending stair mouth (lz = +7.5..+8.5): dark acoustic ceiling + 4 fluorescent bars + black-inlay blister frame (hd_12-hd_14)
function addNorthStairL2SouthMouth(parts, link, dir) {
    const { toY, xMin, xMax, zEnd } = link;
    const width = xMax - xMin;
    const midX = (xMin + xMax) / 2;
    const ceilY = toY + SOFFIT_BOTTOM;

    parts.baffleDark.push(new THREE.BoxGeometry(width + 0.08, 0.06, 1.04).translate(midX, ceilY - 0.01, zEnd + dir * 0.5));
    for (let i = 0; i < 4; i++) {
        const barZ = zEnd + dir * (0.16 + i * 0.22);
        parts.ceilingGroove.push(new THREE.BoxGeometry(width - 0.28, 0.022, 0.088).translate(midX, ceilY - 0.038, barZ));
        parts.lightPanel.push(new THREE.BoxGeometry(width - 0.34, 0.016, 0.052).translate(midX, ceilY - 0.048, barZ));
    }
    // Black-inlay recessed floor frame around the L2 dark charcoal blister tactile pad + yellow top-step warning edge
    parts.plinth.push(new THREE.BoxGeometry(width + 0.02, 0.005, 0.68).translate(midX, toY + 0.003, zEnd + dir * 0.42));
    parts.stairYellow.push(new THREE.BoxGeometry(width - 0.04, 0.01, 0.06).translate(midX, toY + 0.006, zEnd + dir * 0.04));
}

export function addOpenStairEntrancePier(parts, fromY, _xMin, _xMax, _zStart, dir, isEastStair) {
    // Massive 1.715 x 1.15 m bullnose grey-mosaic structural pier spanning X[+2.06, +3.775] flush with East soffit beam (hd_16, p_27)
    const pierX = isEastStair ? 2.9175 : -2.9175;
    const pierW = 1.715;
    const pierD = 1.15;
    const pierZ = -0.35;
    const pierFrontEdgeZ = pierZ - dir * (pierD / 2);
    addGreyMosaicPierWithPlinth(parts, pierX, pierZ, fromY, pierW, pierD);
    // Continuous 22 mm grey-mosaic overhead structural lintel with smooth warm-beige soffit underside (exact 1080p hd_16 — eliminates mosaic underside moiré!)
    parts.greyMosaic.push(
        createMosaicBox(-0.04, fromY + 2.84, pierZ, 4.16, 0.32, 0.96, MOSAIC_TILE),
    );
    parts.soffit.push(
        new THREE.BoxGeometry(4.14, 0.012, 0.94).translate(-0.04, fromY + 2.676, pierZ),
    );
    addFramedPanel(
        parts,
        pierX,
        fromY + 1.56,
        pierFrontEdgeZ,
        0.54,
        1.04,
        dir > 0 ? '-z' : '+z',
        [0.75, 0.75, 0.875, 1],
        0.022,
        0.02,
        'platformHdSigns',
    );
}

export function addCompactGreenExitCube(parts, x, y, z, approachDir = 0) {
    const uv = [0.4375, 0.65625, 0.46875, 0.6875];
    parts.plinth.push(
        new THREE.BoxGeometry(0.46, 0.46, 0.15).translate(x, y, z),
        new THREE.CylinderGeometry(0.014, 0.014, 0.28, 6).translate(x - 0.14, y + 0.34, z),
        new THREE.CylinderGeometry(0.014, 0.014, 0.28, 6).translate(x + 0.14, y + 0.34, z),
    );
    if (approachDir <= 0) {
        parts.platformHdSigns.push(createVerticalQuad(x, y, z + 0.078, 0.4, 0.4, '+z', uv));
    }
    if (approachDir >= 0) {
        parts.platformHdSigns.push(createVerticalQuad(x, y, z - 0.078, 0.4, 0.4, '-z', uv));
    }
}

function addOpenStairSignsAndRailings(group, parts, resources, link, midX, dir) {
    const { fromY, toY, zStart, zEnd, pairedSide = null } = link;
    // Sleek brushed-stainless 2-bar guardrails cleanly flanking the adjacent 2016 escalator mouth clear of z=-2.95 cross-tactile (hd_16)
    if (pairedSide === 'east') {
        addTwoBarTubularGuardrail(parts, -1.98, zStart - dir * 0.25, zStart - dir * 1.45, fromY);
        addTwoBarTubularGuardrail(parts, -0.1, zStart - dir * 0.25, zStart - dir * 1.45, fromY);
    }
    // Authentic compact square green 出 EXIT cube centered over Zone 1 open granite stair (hd_16, P13!)
    addCompactGreenExitCube(parts, midX, fromY + 2.56, zStart - dir * 0.72);
    const extra = resources.models.hangingSignsExtra || {};
    const lowerSign = extra.lowerStairCompact || extra.lowerPlatform;
    if (toY < Y_L1 - 0.1 && lowerSign) {
        addClonedModel(group, lowerSign, midX, toY + 2.58, zEnd + dir * 0.95, dir > 0 ? Math.PI : 0);
    }
}

// Authentic Mong Kok side-by-side Open Granite Staircase beside an ascending escalator (hd_16 / hd_17 / hd_12)
export function buildOpenStairwellLink(ctx, link) {
    const { group, parts, resources } = ctx;
    const { fromY, toY, xMin, xMax, zStart, zEnd, pairedSide = null, stackedBelow = false } = link;
    const dir = Math.sign(zEnd - zStart) || 1;
    const run = Math.abs(zEnd - zStart);
    const rise = toY - fromY;
    const width = xMax - xMin;
    const midX = (xMin + xMax) / 2;
    const slopeAngle = Math.atan2(rise, run);
    const slopeLen = Math.hypot(rise, run);
    const isEastStair = pairedSide === 'east';

    addGraniteStairSteps(parts, link, dir, run, rise);

    const outerX = isEastStair ? xMax + 0.16 : xMin - 0.16;
    addSlopedGreyMosaicParapet(parts, outerX, fromY, toY, zStart, zEnd, dir, slopeAngle, slopeLen, 0.22, true, stackedBelow);
    addOpenStairEntrancePier(parts, fromY, xMin, xMax, zStart, dir, isEastStair);

    // Sleek brushed-stainless & grey-mosaic center divider separating open staircase from adjacent ascending escalator + slope-aligned arrows (hd_16)
    const centerX = pairedSide ? 0 : xMax + 0.16;
    addSlopedGreyMosaicParapet(parts, centerX, fromY, toY, zStart, zEnd, dir, slopeAngle, slopeLen, 0.22, false, stackedBelow);
    const innerSign = isEastStair ? 1 : -1;
    const centerFace = isEastStair ? '+x' : '-x';
    const outerFace = isEastStair ? '-x' : '+x';
    const leftRoll = dir > 0 ? -slopeAngle - Math.PI / 4 : slopeAngle - Math.PI / 4;
    const rightRoll = dir > 0 ? slopeAngle - Math.PI / 4 : -slopeAngle - Math.PI / 4;
    for (const frac of [0.28, 0.68]) {
        const az = zStart + dir * (frac * run);
        const ay = fromY + frac * rise + 0.56;
        parts.platformHdSigns.push(
            createRotatedCircleDecal(centerX + innerSign * 0.12, ay, az, 0.115, centerFace, [0.5, 0.5, 0.625, 0.625], centerFace === '+x' ? leftRoll : rightRoll),
            createRotatedCircleDecal(outerX - innerSign * 0.12, ay, az, 0.115, outerFace, [0.5, 0.5, 0.625, 0.625], outerFace === '+x' ? leftRoll : rightRoll),
        );
    }

    if (stackedBelow) {
        if (Math.abs(toY - Y_L2) < 0.1) {
            addNorthStairL2SouthMouth(parts, link, dir);
        }
    } else {
        addUpperOpeningBalustrade(parts, xMin, xMax, zStart, zEnd, toY, pairedSide);
    }
    // Authentic L3 Car 1 open granite stair has ONLY left & right side wall-mounted handrails — ZERO center dividing handrail (exact 1080p p_27!)
    addStairwellLinkHandrails(parts, xMin, xMax, zStart, zEnd, fromY, toY, dir, slopeAngle, slopeLen, false, 0.08);
    addOpenStairSignsAndRailings(group, parts, resources, link, midX, dir);
    addContactShadow(parts, midX, zStart - dir * 0.4, width, 1, 0.24, fromY);
    addContactShadow(parts, midX, zEnd + dir * 0.4, width, 1, 0.24, toY);
}

function addStairwellCeilingTunnel(parts, midX, xMax, width, midZ, zStart, dir, run, fromY, toY) {
    const soffitStartY = fromY + 3;
    const soffitEndY = toY + 3;
    const soffitRise = soffitEndY - soffitStartY;
    const soffitAngle = Math.atan2(soffitRise, run);
    const soffitLen = Math.hypot(soffitRise, run);
    const soffitMidY = (soffitStartY + soffitEndY) / 2;

    const ceilSlab = new THREE.PlaneGeometry(width + 0.12, soffitLen + 0.24, 4, 12);
    ceilSlab.rotateX(Math.PI / 2 - dir * soffitAngle);
    ceilSlab.translate(midX, soffitMidY, midZ);
    parts.stairCeiling.push(ceilSlab);

    parts.plinth.push(
        new THREE.CylinderGeometry(0.032, 0.032, soffitLen + 0.1, 8)
            .rotateX(Math.PI / 2 - dir * soffitAngle)
            .translate(xMax - 0.11, soffitMidY - 0.06, midZ),
    );

    const cageRot = -dir * soffitAngle;
    for (let i = 0; i < 5; i++) {
        const frac = (i + 0.5) / 5;
        const lz = zStart + dir * (frac * run);
        const ly = soffitStartY + frac * soffitRise;
        parts.steel.push(new THREE.BoxGeometry(1.36, 0.024, 0.22).rotateX(cageRot).translate(midX, ly + 0.008, lz));
        parts.ceilingGroove.push(new THREE.BoxGeometry(1.28, 0.036, 0.16).rotateX(cageRot).translate(midX, ly + 0.002, lz));
        parts.lightPanel.push(new THREE.BoxGeometry(1.18, 0.02, 0.11).rotateX(cageRot).translate(midX, ly - 0.014, lz));
    }
}

function addStairwellHangingSigns(group, parts, resources, link, midX, dir) {
    const { fromY, toY, zStart, zEnd } = link;
    const models = resources.models || {};
    const signs = models.hangingSigns || [];
    const extra = models.hangingSignsExtra || {};
    if (link.id === 'stair_c2_l2_l1') {
        // Zone 3B Exit C2 North mouth: authentic compact square green 出 EXIT cube facing approaching riders only (hd_04)
        addCompactGreenExitCube(parts, midX, fromY + 2.56, zStart - dir * 0.72, dir);
    } else if (signs.length >= 5) {
        // Pure [出 EXIT] [stair] overhead sign (no escalator icon on stairwells)
        const exitStairSign =
            models.platformSigns?.exitStairOnly ||
            extra.exitStairOnly ||
            models.platformSigns?.exitEscStair ||
            extra.exitEscStair ||
            signs[4];
        const signZ = zStart - dir * 0.7;
        addClonedModel(group, exitStairSign, midX, fromY + 2.58, signZ, dir > 0 ? 0 : Math.PI);
        // Ensure descending riders exiting the stairwell see the platform direction sign rather than backwards [出 EXIT]
        const descFacing = dir > 0 ? '+z' : '-z';
        const descFaceZ = signZ + dir * 0.056;
        if (Math.abs(fromY - Y_L2) < 0.1) {
            parts.platformExtraSigns.push(createVerticalQuad(midX, fromY + 2.58, descFaceZ, 1.126, 0.354, descFacing, [0, 0.25, 0.5, 0.5]));
        } else {
            parts.platformHdSigns.push(createVerticalQuad(midX, fromY + 2.58, descFaceZ, 1.126, 0.354, descFacing, [0.5, 0, 1, 0.25]));
        }
    }
    const lowerSign = extra.lowerStairCompact || extra.lowerPlatform;
    if (toY < Y_L1 - 0.1 && lowerSign) {
        addClonedModel(group, lowerSign, midX, toY + 2.58, zEnd + dir * 0.85, dir > 0 ? Math.PI : 0);
    }
}

// Zone 3B stair_c2_l2_l1 East entrance: stepped grey-mosaic parapet framing light granite treads + full-height main East wall with L2 AED (hd_04)
function addC2StairSteppedEastWall(parts, wx, fromY, toY, zStart, zEnd, dir, totalWallH, withAed, withLowerTransferBoard) {
    const mouthZ0 = zStart - dir * 0.2;
    const pierEnd = zStart + dir * 0.4;
    const stepMid1 = zStart + dir * 0.8;
    const stepMid2 = zStart + dir * 1.6;
    const stepEnd = zStart + dir * 2;
    const fullEnd = zEnd + dir * 0.2;
    const stepLen = 0.8;
    const upperBandH = totalWallH - SOFFIT_BOTTOM;

    // Clean inner mosaic cheek behind Zone 3B East framing pier (zStart-0.2..zStart+0.4, X[+1.99,+2.11]) with zero coping overlap
    const pierZoneLen = Math.abs(pierEnd - mouthZ0);
    const pierZoneMid = (mouthZ0 + pierEnd) / 2;
    parts.greyMosaic.push(createMosaicBox(wx - 0.06, fromY + totalWallH / 2, pierZoneMid, 0.12, totalWallH, pierZoneLen, MOSAIC_TILE));

    for (const [sz, sh] of [[stepMid1, 1.05], [stepMid2, 1.85]]) {
        parts.greyMosaic.push(createMosaicBox(wx, fromY + sh / 2, sz, 0.24, sh, stepLen, MOSAIC_TILE));
        parts.steel.push(new THREE.BoxGeometry(0.28, 0.045, stepLen + 0.02).translate(wx, fromY + sh + 0.022, sz));
    }
    const stepTotalLen = Math.abs(stepEnd - pierEnd);
    const stepMid = (pierEnd + stepEnd) / 2;
    parts.plinth.push(
        new THREE.BoxGeometry(0.025, 0.14, stepTotalLen).translate(wx + 0.125, fromY + 0.07, stepMid),
        new THREE.BoxGeometry(0.025, 0.14, stepTotalLen).translate(wx + 0.125, toY + 0.07, stepMid),
    );
    // Keep L1 upper enclosure wall continuous above the stepped L2 entrance
    parts.greyMosaic.push(createMosaicBox(wx, fromY + SOFFIT_BOTTOM + upperBandH / 2, stepMid, 0.24, upperBandH, stepTotalLen, MOSAIC_TILE));

    const mainLen = Math.abs(fullEnd - stepEnd);
    const mainMidZ = (stepEnd + fullEnd) / 2;
    parts.greyMosaic.push(createMosaicBox(wx, fromY + totalWallH / 2, mainMidZ, 0.24, totalWallH, mainLen, MOSAIC_TILE));
    parts.plinth.push(
        new THREE.BoxGeometry(0.025, 0.14, mainLen).translate(wx + 0.125, fromY + 0.07, mainMidZ),
        new THREE.BoxGeometry(0.025, 0.14, mainLen).translate(wx + 0.125, toY + 0.07, mainMidZ),
    );
    addEscalatorOuterWallDetails(parts, wx, '+x', fromY, mainMidZ, Math.max(3.2, mainLen - 0.2), withAed, withLowerTransferBoard);
}

// Zone 3B stair_c2_l2_l1 South rear underside (lz = +1.5, facing +Z): sealed grey-mosaic bulkhead + square aluminium HVAC louvre grille (p_14)
function addC2StairSouthRearWall(parts, backCenterX, backSpanX, fromY, zEnd, dir) {
    const rearZ = zEnd + dir * 0.18;
    const faceZ = rearZ + dir * 0.135;
    const facing = dir > 0 ? '+z' : '-z';
    parts.greyMosaic.push(createMosaicBox(backCenterX, fromY + SOFFIT_BOTTOM / 2, rearZ, backSpanX, SOFFIT_BOTTOM, 0.24, MOSAIC_TILE));
    parts.plinth.push(new THREE.BoxGeometry(backSpanX, 0.14, 0.025).translate(backCenterX, fromY + 0.07, faceZ));
    addHvacLouvreGrille(parts, backCenterX, fromY + 2.36, faceZ + dir * 0.012, 0.56, 0.56, facing);
    addContactShadow(parts, backCenterX, rearZ + dir * 0.22, backSpanX, 0.28, 0.08, fromY);
}

// 1:1 Enclosed 22 mm grey-mosaic stairwell box with continuous 8.0 m sloped dark-concrete ceiling tunnel,
// 5 recessed horizontal fluorescent tube cages, upper-right conduit pipe, slope-aligned circular yellow arrows & outer aisle signage (hd_04 / hd_12 / hd_14)
export function buildStairwellLink(ctx, link) {
    const { group, parts, resources } = ctx;
    const { fromY, toY, xMin, xMax, zStart, zEnd, pairedSide = null, cz = 0 } = link;
    const dir = Math.sign(zEnd - zStart) || 1;
    const run = Math.abs(zEnd - zStart);
    const rise = toY - fromY;
    const width = xMax - xMin;
    const midX = (xMin + xMax) / 2;
    const midZ = (zStart + zEnd) / 2;
    const slopeAngle = Math.atan2(rise, run);
    const slopeLen = Math.hypot(rise, run);
    const totalWallH = FLOOR_PITCH + SOFFIT_BOTTOM;
    const isC2Stair = link.id === 'stair_c2_l2_l1';
    const isL2LowerTransferZone = Math.abs(fromY - Y_L2) < 0.1 && cz === 1;

    addEnclosedStairwellSteps(parts, link, dir, run, rise, !isC2Stair);

    // Seamless full-height 22 mm grey-mosaic stairwell enclosure walls + outer platform signage & corner guards
    const leftWallX = pairedSide === 'east' ? 0 : xMin - 0.16;
    const rightWallX = pairedSide === 'west' ? 0 : xMax + 0.16;
    for (const [side, wx] of [[-1, leftWallX], [1, rightWallX]]) {
        const isZone3bEastL2Wall = cz === 1 && Math.abs(fromY - Y_L2) < 0.1 && side > 0 && wx > 0.3;
        if (isC2Stair && isZone3bEastL2Wall) {
            addC2StairSteppedEastWall(parts, wx, fromY, toY, zStart, zEnd, dir, totalWallH, true, isL2LowerTransferZone);
            continue;
        }
        parts.greyMosaic.push(createMosaicBox(wx, fromY + totalWallH / 2, midZ, 0.24, totalWallH, run + 0.4, MOSAIC_TILE));
        parts.plinth.push(
            new THREE.BoxGeometry(0.025, 0.14, run + 0.4).translate(wx + side * 0.125, fromY + 0.07, midZ),
            new THREE.BoxGeometry(0.025, 0.14, run + 0.4).translate(wx + side * 0.125, toY + 0.07, midZ),
        );
        if (Math.abs(wx) > 0.3) {
            const outerFacing = side < 0 ? '-x' : '+x';
            addEscalatorOuterWallDetails(parts, wx, outerFacing, fromY, midZ, run + 0.2, isZone3bEastL2Wall, isL2LowerTransferZone);
            if (toY < Y_L1 - 0.1) {
                addEscalatorOuterWallDetails(parts, wx, outerFacing, toY, midZ, run + 0.2, false, false);
            }
        }
    }
    // Slope-aligned circular yellow directional arrows on BOTH inner grey-mosaic stairwell walls at mid-landing height (hd_14)
    const landingMidZ = zStart + dir * ((STAIRWELL_LOWER_RUN + STAIRWELL_LANDING_END) / 2);
    const midY = fromY + rise / 2;
    const leftRoll = dir > 0 ? -slopeAngle - Math.PI / 4 : slopeAngle - Math.PI / 4;
    const rightRoll = dir > 0 ? slopeAngle - Math.PI / 4 : -slopeAngle - Math.PI / 4;
    parts.platformHdSigns.push(
        createRotatedCircleDecal(leftWallX + 0.132, midY + 1.48, landingMidZ, 0.125, '+x', [0.5, 0.5, 0.625, 0.625], leftRoll),
        createRotatedCircleDecal(rightWallX - 0.132, midY + 1.48, landingMidZ, 0.125, '-x', [0.5, 0.5, 0.625, 0.625], rightRoll),
    );

    // Solid upper-floor back enclosure wall sealing the rear of the stairwell shaft + upper entry portal lintel
    const backZ = zStart - dir * 0.16;
    const backSpanX = rightWallX - leftWallX + 0.24;
    const backCenterX = (leftWallX + rightWallX) / 2;
    parts.greyMosaic.push(
        createMosaicBox(backCenterX, toY + SOFFIT_BOTTOM / 2, backZ, backSpanX, SOFFIT_BOTTOM, 0.24, MOSAIC_TILE),
        createMosaicBox(midX, toY + 2.95, zEnd + dir * 0.08, width + 0.08, 0.14, 0.24, MOSAIC_TILE),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(backSpanX, 0.14, 0.025).translate(backCenterX, toY + 0.07, backZ - dir * 0.125),
    );
    addContactShadow(parts, backCenterX, midZ, backSpanX + 0.08, run + 0.48, 0.24, toY);

    if (isC2Stair) {
        addC2StairSouthRearWall(parts, backCenterX, backSpanX, fromY, zEnd, dir);
    }

    addStairwellCeilingTunnel(parts, midX, xMax, width, midZ, zStart, dir, run, fromY, toY);
    addStairwellLinkHandrails(parts, xMin, xMax, zStart, zEnd, fromY, toY, dir, slopeAngle, slopeLen, true);
    addStairwellHangingSigns(group, parts, resources, link, midX, dir);
}
