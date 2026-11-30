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
            new THREE.BoxGeometry(width, riserH, stepD + 0.015).translate(midX, yTop - riserH / 2 - 0.01, zCenter),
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
                new THREE.BoxGeometry(width - 0.04, 0.01, 0.056).translate(midX, yTop + 0.007, zFront + dir * 0.028),
            );
        } else {
            // Subtle dark anti-slip nosing strip matching 1080p p_27 open granite steps & hd_14 intermediate steps
            parts.stairNosingDark.push(
                new THREE.BoxGeometry(width - 0.04, 0.007, 0.026).translate(midX, yTop + 0.006, zFront + dir * 0.015),
            );
        }
        if (centerYellowLine) {
            parts.stairYellow.push(
                new THREE.BoxGeometry(0.06, 0.006, stepD + 0.012).translate(midX, yTop + 0.007, zCenter),
                new THREE.BoxGeometry(0.06, stepH + 0.004, 0.007).translate(midX, yTop - stepH / 2, zFront - dir * 0.016),
            );
        }
    }

    const slopeAngle = Math.atan2(rise, run);
    const slopeLen = Math.hypot(rise, run);
    const midZ = zStart + dir * (run / 2);
    const midY = fromY + rise / 2;
    bodyBucket.push(
        new THREE.BoxGeometry(width - 0.024, 0.28, slopeLen + 0.2).rotateX(-dir * slopeAngle).translate(midX, midY - 0.2, midZ),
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
        new THREE.PlaneGeometry(width - 0.12, 0.54).rotateX(-Math.PI / 2).translate(midX, fromY + 0.007, zStart - dir * 0.42),
        new THREE.PlaneGeometry(width - 0.12, 0.54).rotateX(-Math.PI / 2).translate(midX, toY + 0.007, zEnd + dir * 0.42),
    );
}

// 1:1 Enclosed stairwell: bright speckled light-granite mid-landing + dark charcoal (or clean light granite for C2) flight treads (hd_04, hd_13, hd_14)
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

    // Lower flight: s ∈ [0..3.3 m], 12 steps (Zone 3B C2 uses uniform speckled granite steps w/ thin dark-grey nosings & NO bright yellow lines, hd_04!)
    addStairFlightSteps(parts, {
        xMin,
        xMax,
        zStart,
        fromY,
        run: lowerRun,
        rise: midRise,
        dir,
        steps: 12,
        centerYellowLine: darkTreads,
        yellowNosingIndices: darkTreads ? [0, 11] : [],
        darkTreads,
    });

    // Flat bright speckled light-granite mid-landing: s ∈ [3.3..4.7 m], y = fromY + 2.3 m (cleanly trimmed clear of adjacent flight steps!)
    parts.stairGranite.push(
        new THREE.BoxGeometry(width - 0.04, 0.32, landingLen - 0.02).translate(midX, midY - 0.172, landingMidZ),
    );
    const landingTop = new THREE.PlaneGeometry(width, landingLen - 0.02).rotateX(-Math.PI / 2);
    const uv = landingTop.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        // Sample purely inside the light speckled granite area (v ∈ [0.15..0.92]) so NO dark nosing bar appears across the landing
        uv.setXY(i, uv.getX(i) * 1.4, 0.15 + uv.getY(i) * 0.77);
    }
    landingTop.translate(midX, midY + 0.002, landingMidZ);
    parts.stairTread.push(landingTop);

    // Dark charcoal rubber blister tactile pads at BOTH mid-landing ends
    parts.tactileCharcoal.push(
        new THREE.BoxGeometry(width - 0.08, 0.008, 0.34).translate(midX, midY + 0.006, zStart + dir * (lowerRun + 0.22)),
        new THREE.BoxGeometry(width - 0.08, 0.008, 0.34).translate(midX, midY + 0.006, zStart + dir * (landingEnd - 0.22)),
    );
    if (darkTreads) {
        parts.stairYellow.push(
            new THREE.BoxGeometry(0.06, 0.008, Math.max(0.08, landingLen - 0.78)).translate(midX, midY + 0.006, landingMidZ),
            // Prominent bright yellow edge warning strip right at the top landing step lip looking down (exact hd_13 & hd_14!)
            new THREE.BoxGeometry(width - 0.04, 0.01, 0.065).translate(midX, midY + 0.007, zStart + dir * (lowerRun + 0.03)),
        );
    }
    // Yellow circular directional floor arrows rotated +PI/4 to cancel baked 45-degree icon tilt (circular geometry = zero diamond corners, hd_14)
    const upFloorRot = dir > 0 ? (-3 * Math.PI) / 4 : Math.PI / 4;
    const downFloorRot = dir > 0 ? Math.PI / 4 : (-3 * Math.PI) / 4;
    const upX = midX + dir * width * 0.24;
    const downX = midX - dir * width * 0.24;
    parts.platformHdSigns.push(
        createRotatedFloorCircleDecal(upX, midY + 0.009, landingMidZ, 0.155, [0.5, 0.5, 0.625, 0.625], upFloorRot),
        createRotatedFloorCircleDecal(downX, midY + 0.009, landingMidZ, 0.155, [0.5, 0.5, 0.625, 0.625], downFloorRot),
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
        centerYellowLine: darkTreads,
        yellowNosingIndices: darkTreads ? [0, 11] : [],
        darkTreads,
    });

    // Bottom & top landing dark charcoal rubber blister tactile pads + top yellow step warning edge (dark-tread stairs only)
    const padW = darkTreads ? width - 0.08 : width - 0.16;
    parts.tactileCharcoal.push(
        new THREE.PlaneGeometry(padW, 0.54).rotateX(-Math.PI / 2).translate(midX, fromY + 0.007, zStart - dir * 0.44),
        new THREE.PlaneGeometry(padW, 0.54).rotateX(-Math.PI / 2).translate(midX, toY + 0.007, zEnd + dir * 0.44),
    );
    if (darkTreads) {
        parts.stairYellow.push(
            new THREE.BoxGeometry(width - 0.04, 0.01, 0.065).translate(midX, toY + 0.007, zEnd + dir * 0.04),
        );
    }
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

    // Stepped 22 mm grey-mosaic under-wall sealing beneath the rising parapet cleanly down to fromY (zero segment overlap!)
    const segs = 4;
    const segRun = run / segs;
    for (let i = 0; i < segs; i++) {
        const segMidZ = zStart + dir * (i + 0.5) * segRun;
        const topH = Math.min(SOFFIT_BOTTOM, ((i + 0.5) / segs) * rise + 0.72);
        parts.greyMosaic.push(createMosaicBox(bx, fromY + topH / 2, segMidZ, widthX, topH, segRun, MOSAIC_TILE));
    }
    parts.plinth.push(new THREE.BoxGeometry(widthX + 0.03, 0.12, stopAtToY ? run - 0.04 : run + 0.3).translate(bx, fromY + 0.06, midZ));

    // When stacked directly below an upper enclosed stairwell (stair_north_l3_l2), clamp sloped fascia & coping cleanly below toY (Y_L2) to prevent Z-fighting!
    const effFrac = stopAtToY ? Math.max(0.2, (rise - 0.96) / Math.max(0.1, rise)) : 1;
    const effRun = run * effFrac;
    const effRise = rise * effFrac;
    const effMidY = fromY + effRise / 2;
    const effMidZ = zStart + dir * (effRun / 2);
    const effSlopeLen = stopAtToY ? Math.hypot(effRise, effRun) : slopeLen + 0.2;
    const copingLen = stopAtToY ? effSlopeLen : slopeLen + 0.24;

    parts.greyMosaic.push(
        new THREE.BoxGeometry(widthX - 0.024, 0.68, effSlopeLen).rotateX(rotX).translate(bx, effMidY + 0.56, effMidZ),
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

function addDoubleLineBlackTerrazzoFrame(parts, midX, padZ, floorY, innerW, innerD) {
    const y = floorY + 0.003;
    for (const [halfW, halfD, lineW] of [[innerW / 2, innerD / 2, 0.02], [innerW / 2 + 0.06, innerD / 2 + 0.06, 0.024]]) {
        parts.plinth.push(
            new THREE.BoxGeometry(halfW * 2 + lineW, 0.004, lineW).translate(midX, y, padZ - halfD),
            new THREE.BoxGeometry(halfW * 2 + lineW, 0.004, lineW).translate(midX, y, padZ + halfD),
            new THREE.BoxGeometry(lineW, 0.004, halfD * 2 - lineW).translate(midX - halfW, y, padZ),
            new THREE.BoxGeometry(lineW, 0.004, halfD * 2 - lineW).translate(midX + halfW, y, padZ),
        );
    }
}

// Authentic Zone 1 L2 South descending stair tunnel (p_25, hd_12):
// Warm-champagne slats stay untouched outside on L2; sloped dark-charcoal segmented soffit + 4 widely-spaced fluorescent bars sit INSIDE tunnel (lz < +7.5)
function addNorthStairL2SouthMouth(parts, link, dir, slopeAngle) {
    const { fromY, toY, xMin, xMax, zStart, zEnd } = link;
    const width = xMax - xMin;
    const midX = (xMin + xMax) / 2;

    // 1. Sloped dark-charcoal segmented ceiling soffit + 4 transverse white fluorescent light bars descending flush to L3 ceiling lip (hd_12, ZERO hanging wall!)
    const z0 = zStart + dir * 1.08;
    const z1 = zEnd - dir * 0.08;
    const y0 = fromY + SOFFIT_BOTTOM + 0.02;
    const y1 = toY + SOFFIT_BOTTOM - 0.04;
    const tunnelRun = Math.abs(z1 - z0);
    const tunnelRise = y1 - y0;
    const tunnelAngle = Math.atan2(tunnelRise, tunnelRun);
    const tunnelLen = Math.hypot(tunnelRise, tunnelRun);
    const tunnelMidZ = (z0 + z1) / 2;
    const tunnelMidY = (y0 + y1) / 2;
    const tunnelRot = -dir * tunnelAngle;
    const ceilW = width + 0.22;

    parts.baffleDark.push(
        new THREE.BoxGeometry(ceilW, 0.06, tunnelLen, 1, 1, 8).rotateX(tunnelRot).translate(midX, tunnelMidY, tunnelMidZ),
    );
    for (let i = 1; i <= 7; i++) {
        const t = i / 8;
        const ribZ = z0 + dir * (t * tunnelRun);
        const ribY = y0 + t * tunnelRise - 0.032;
        parts.plinth.push(new THREE.BoxGeometry(ceilW, 0.016, 0.026).rotateX(tunnelRot).translate(midX, ribY, ribZ));
    }
    for (const t of [0.22, 0.45, 0.68, 0.89]) {
        const barZ = z0 + dir * (t * tunnelRun);
        const barY = y0 + t * tunnelRise - 0.036;
        parts.ceilingGroove.push(new THREE.BoxGeometry(width - 0.3, 0.024, 0.14).rotateX(tunnelRot).translate(midX, barY, barZ));
        parts.lightPanel.push(new THREE.BoxGeometry(width - 0.38, 0.018, 0.085).rotateX(tunnelRot).translate(midX, barY - 0.012, barZ));
    }

    // 2. Crisp double-line black terrazzo inlay frame around L2 stair tactile pad + yellow top-step warning edge
    addDoubleLineBlackTerrazzoFrame(parts, midX, zEnd + dir * 0.42, toY, width - 0.04, 0.6);
    parts.stairYellow.push(new THREE.BoxGeometry(width - 0.04, 0.01, 0.06).translate(midX, toY + 0.005, zEnd + dir * 0.04));

    // 3. Small yellow circular down-arrow decals: top stair lip (x = +1.4, lz = +7.6) & high on inner right (-x) stair wall (hd_12)
    const downFloorRot = dir > 0 ? Math.PI / 4 : (-3 * Math.PI) / 4;
    const downWallRoll = dir > 0 ? slopeAngle + (3 * Math.PI) / 4 : -slopeAngle - (5 * Math.PI) / 4;
    parts.platformHdSigns.push(
        createRotatedFloorCircleDecal(1.4, toY + 0.016, zEnd + dir * 0.1, 0.115, [0.5, 0.5, 0.625, 0.625], downFloorRot),
        createRotatedCircleDecal(xMax + 0.03, toY + 1.65, zEnd - dir * 0.75, 0.115, '-x', [0.5, 0.5, 0.625, 0.625], downWallRoll),
    );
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
        parts.platformHdSigns.push(createVerticalQuad(x, y, z + 0.083, 0.4, 0.4, '+z', uv));
    }
    if (approachDir >= 0) {
        parts.platformHdSigns.push(createVerticalQuad(x, y, z - 0.083, 0.4, 0.4, '-z', uv));
    }
}

function addOpenStairSignsAndRailings(group, parts, resources, link, midX, dir) {
    const { fromY, toY, zStart, zEnd, pairedSide = null } = link;
    // Shortened ~0.5 m center barrier (x = -0.1) + compact L-shaped West barrier tying cleanly into West red column (hd_16)
    if (pairedSide === 'east') {
        const zNear = zStart - dir * 0.25;
        const zFar = zStart - dir * 0.75;
        addTwoBarTubularGuardrail(parts, -0.1, zNear, zFar, fromY);
        addTwoBarTubularGuardrail(parts, -1.98, zNear, zFar, fromY);
        // Transverse return leg tying West guardrail cleanly back into West red column face (x = -2.185..-2.48)
        const legX0 = -1.98;
        const legX1 = -2.42;
        const legMidX = (legX0 + legX1) / 2;
        const legLen = Math.abs(legX1 - legX0);
        parts.brushedStainless.push(
            new THREE.CylinderGeometry(0.02, 0.02, legLen, 8).rotateZ(Math.PI / 2).translate(legMidX, fromY + 0.96, zNear),
            new THREE.CylinderGeometry(0.018, 0.018, legLen, 8).rotateZ(Math.PI / 2).translate(legMidX, fromY + 0.52, zNear),
            new THREE.CylinderGeometry(0.02, 0.02, 0.96, 8).translate(legX1, fromY + 0.48, zNear),
            new THREE.CylinderGeometry(0.048, 0.052, 0.016, 10).translate(legX1, fromY + 0.008, zNear),
        );
    }
    // Single-sided compact square green 出 EXIT cube facing approaching riders only (blank matte charcoal back in p_26!)
    addCompactGreenExitCube(parts, midX, fromY + 2.56, zStart - dir * 0.72, dir);
    const extra = resources.models.hangingSignsExtra || {};
    const lowerSign = extra.lowerStairCompact || extra.lowerPlatform;
    if (toY < Y_L1 - 0.1 && lowerSign) {
        // Anchored cleanly into solid L2 slatted ceiling outside stair_north_l2_l1 opening (p_25, hd_12)
        addClonedModel(group, lowerSign, midX, toY + 2.58, zEnd + dir * 0.45, dir > 0 ? Math.PI : 0);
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
    if (!stackedBelow) {
        addSlopedGreyMosaicParapet(parts, outerX, fromY, toY, zStart, zEnd, dir, slopeAngle, slopeLen, 0.22, true, stackedBelow);
    }
    addOpenStairEntrancePier(parts, fromY, xMin, xMax, zStart, dir, isEastStair);

    // Sleek brushed-stainless & grey-mosaic center divider separating open staircase from adjacent ascending escalator + 3 slope-aligned arrows (hd_16, hd_17)
    const centerX = pairedSide ? 0 : xMax + 0.16;
    if (stackedBelow) {
        const splitZ = zStart + dir * 1.08;
        const noseRun = Math.abs(splitZ - zStart);
        const noseRise = (noseRun / run) * rise;
        addSlopedGreyMosaicParapet(
            parts,
            centerX,
            fromY,
            fromY + noseRise,
            zStart,
            splitZ,
            dir,
            slopeAngle,
            Math.hypot(noseRise, noseRun),
            0.22,
            false,
            true,
        );
        const wallZEnd = zEnd - dir * 0.05;
        const wallLen = Math.abs(wallZEnd - splitZ);
        const wallMidZ = (splitZ + wallZEnd) / 2;
        parts.greyMosaic.push(createMosaicBox(centerX, fromY + rise / 2, wallMidZ, 0.22, rise, wallLen, MOSAIC_TILE));
        parts.plinth.push(new THREE.BoxGeometry(0.24, 0.12, wallLen - 0.04).translate(centerX, fromY + 0.06, wallMidZ));
    } else {
        addSlopedGreyMosaicParapet(parts, centerX, fromY, toY, zStart, zEnd, dir, slopeAngle, slopeLen, 0.22, false, stackedBelow);
    }
    const innerSign = isEastStair ? 1 : -1;
    const centerFace = isEastStair ? '+x' : '-x';
    const outerFace = isEastStair ? '-x' : '+x';
    const leftRoll = dir > 0 ? -slopeAngle - Math.PI / 4 : slopeAngle - Math.PI / 4;
    const rightRoll = dir > 0 ? slopeAngle - Math.PI / 4 : -slopeAngle - Math.PI / 4;
    for (const frac of [0.1, 0.4, 0.72]) {
        const az = zStart + dir * (frac * run);
        const ay = fromY + frac * rise + 0.56;
        parts.platformHdSigns.push(
            createRotatedCircleDecal(centerX + innerSign * 0.12, ay, az, 0.115, centerFace, [0.5, 0.5, 0.625, 0.625], centerFace === '+x' ? leftRoll : rightRoll),
        );
    }
    for (const frac of [0.28, 0.68]) {
        const az = zStart + dir * (frac * run);
        const ay = fromY + frac * rise + 0.56;
        parts.platformHdSigns.push(
            createRotatedCircleDecal(outerX - innerSign * 0.132, ay, az, 0.115, outerFace, [0.5, 0.5, 0.625, 0.625], outerFace === '+x' ? leftRoll : rightRoll),
        );
    }

    if (stackedBelow) {
        if (Math.abs(toY - Y_L2) < 0.1) {
            addNorthStairL2SouthMouth(parts, link, dir, slopeAngle);
        }
    } else {
        addUpperOpeningBalustrade(parts, xMin, xMax, zStart, zEnd, toY, pairedSide);
    }
    // Authentic L3 Car 1 open granite stair has ONLY left & right side wall-mounted handrails — ZERO center dividing handrail (exact 1080p p_27!)
    addStairwellLinkHandrails(parts, xMin, xMax, zStart, zEnd, fromY, toY, dir, slopeAngle, slopeLen, false, 0.08);
    addOpenStairSignsAndRailings(group, parts, resources, link, midX, dir);
    addContactShadow(parts, midX, zStart - dir * 0.4, width, 1, 0.24, fromY);
    addContactShadow(parts, midX, zEnd + dir * 0.72, width, 0.68, 0.12, toY);
}

function addStairwellCeilingTunnel(parts, midX, xMax, width, midZ, zStart, dir, run, fromY, toY, isC2Stair = false) {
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

    const condStartFrac = isC2Stair ? 0.36 : 0;
    const condLen = soffitLen * (1 - condStartFrac) + (isC2Stair ? 0 : 0.1);
    const condCenterFrac = (1 + condStartFrac) / 2;
    const condZ = zStart + dir * (condCenterFrac * run);
    const condY = soffitStartY + condCenterFrac * soffitRise - 0.06;
    parts.plinth.push(
        new THREE.CylinderGeometry(0.032, 0.032, condLen, 8)
            .rotateX(Math.PI / 2 - dir * soffitAngle)
            .translate(xMax - 0.11, condY, condZ),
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
        // Pure [出 EXIT] [stair] overhead sign (supports dual-sided exitStairDual when provided by resources.js)
        const exitStairSign =
            extra.exitStairDual ||
            models.platformSigns?.exitStairOnly ||
            extra.exitStairOnly ||
            models.platformSigns?.exitEscStair ||
            extra.exitEscStair ||
            signs[4];
        const signZ = zStart - dir * 0.7;
        addClonedModel(group, exitStairSign, midX, fromY + 2.58, signZ, dir > 0 ? 0 : Math.PI);
        if (!extra.exitStairDual) {
            // Ensure descending riders exiting the stairwell see the platform direction sign rather than backwards [出 EXIT]
            const descFacing = dir > 0 ? '+z' : '-z';
            const descFaceZ = signZ + dir * 0.056;
            if (Math.abs(fromY - Y_L2) < 0.1) {
                parts.platformExtraSigns.push(createVerticalQuad(midX, fromY + 2.58, descFaceZ, 1.126, 0.354, descFacing, [0, 0.25, 0.5, 0.5]));
            } else {
                parts.platformHdSigns.push(createVerticalQuad(midX, fromY + 2.58, descFaceZ, 1.126, 0.354, descFacing, [0.5, 0, 1, 0.25]));
            }
        }
    }
    const lowerSign = extra.lowerStairCompact || extra.lowerPlatform;
    if (toY < Y_L1 - 0.1 && lowerSign) {
        addClonedModel(group, lowerSign, midX, toY + 2.58, zEnd + dir * 0.85, dir > 0 ? Math.PI : 0);
    }
}

function pushSlopedWallQuad(buf, pts, norm, uvs) {
    const base = buf.pos.length / 3;
    for (let i = 0; i < 4; i++) {
        buf.pos.push(pts[i][0], pts[i][1], pts[i][2]);
        buf.norm.push(norm[0], norm[1], norm[2]);
        buf.uv.push(uvs[i][0], uvs[i][1]);
    }
    buf.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

// Exact smooth-sloped 22 mm grey-mosaic trapezoid parapet prism (zero stair-stepping, hd_04)
function createSlopedMosaicWall(wx, rawZ0, rawZ1, yBase, rawTop0, rawTop1, thick = 0.24, tileScale = MOSAIC_TILE) {
    const swap = rawZ0 > rawZ1;
    const z0 = swap ? rawZ1 : rawZ0;
    const z1 = swap ? rawZ0 : rawZ1;
    const y0 = swap ? rawTop1 : rawTop0;
    const y1 = swap ? rawTop0 : rawTop1;
    const x0 = wx - thick / 2;
    const x1 = wx + thick / 2;
    const dz = z1 - z0;
    const dy = y1 - y0;
    const topLen = Math.hypot(dz, dy) || 1;
    const buf = { pos: [], norm: [], uv: [], idx: [] };

    pushSlopedWallQuad(
        buf,
        [[x1, yBase, z1], [x1, yBase, z0], [x1, y0, z0], [x1, y1, z1]],
        [1, 0, 0],
        [[z1 / tileScale, yBase / tileScale], [z0 / tileScale, yBase / tileScale], [z0 / tileScale, y0 / tileScale], [z1 / tileScale, y1 / tileScale]],
    );
    pushSlopedWallQuad(
        buf,
        [[x0, yBase, z0], [x0, yBase, z1], [x0, y1, z1], [x0, y0, z0]],
        [-1, 0, 0],
        [[z0 / tileScale, yBase / tileScale], [z1 / tileScale, yBase / tileScale], [z1 / tileScale, y1 / tileScale], [z0 / tileScale, y0 / tileScale]],
    );
    pushSlopedWallQuad(
        buf,
        [[x1, yBase, z0], [x0, yBase, z0], [x0, y0, z0], [x1, y0, z0]],
        [0, 0, -1],
        [[x1 / tileScale, yBase / tileScale], [x0 / tileScale, yBase / tileScale], [x0 / tileScale, y0 / tileScale], [x1 / tileScale, y0 / tileScale]],
    );
    pushSlopedWallQuad(
        buf,
        [[x0, yBase, z1], [x1, yBase, z1], [x1, y1, z1], [x0, y1, z1]],
        [0, 0, 1],
        [[x0 / tileScale, yBase / tileScale], [x1 / tileScale, yBase / tileScale], [x1 / tileScale, y1 / tileScale], [x0 / tileScale, y1 / tileScale]],
    );
    pushSlopedWallQuad(
        buf,
        [[x0, y0, z0], [x0, y1, z1], [x1, y1, z1], [x1, y0, z0]],
        [0, dz / topLen, -dy / topLen],
        [[x0 / tileScale, z0 / tileScale], [x0 / tileScale, z1 / tileScale], [x1 / tileScale, z1 / tileScale], [x1 / tileScale, z0 / tileScale]],
    );

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(buf.norm, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
    geom.setIndex(buf.idx);
    return geom;
}

// Recessed brushed-stainless vertical Help Line intercom box on Zone 3B C2 East mosaic wall (x = +2.85, lz = -2.8, p_02)
function addRecessedHelpLineIntercom(parts, faceX, floorY, zPos) {
    const cy = floorY + 1.42;
    parts.plinth.push(new THREE.BoxGeometry(0.008, 0.52, 0.18).translate(faceX + 0.004, cy, zPos));
    parts.brushedStainless.push(new THREE.BoxGeometry(0.016, 0.52, 0.18).translate(faceX + 0.016, cy, zPos));
    parts.steel.push(
        new THREE.BoxGeometry(0.028, 0.022, 0.224).translate(faceX + 0.014, cy + 0.271, zPos),
        new THREE.BoxGeometry(0.028, 0.022, 0.224).translate(faceX + 0.014, cy - 0.271, zPos),
        new THREE.BoxGeometry(0.028, 0.52, 0.022).translate(faceX + 0.014, cy, zPos - 0.101),
        new THREE.BoxGeometry(0.028, 0.52, 0.022).translate(faceX + 0.014, cy, zPos + 0.101),
    );
    for (let i = 0; i < 4; i++) {
        parts.ceilingGroove.push(
            new THREE.BoxGeometry(0.008, 0.012, 0.11).translate(faceX + 0.028, cy + 0.04 - i * 0.026, zPos),
        );
    }
    parts.concourseEnamel.push(
        new THREE.CylinderGeometry(0.018, 0.018, 0.016, 10).rotateZ(Math.PI / 2).translate(faceX + 0.032, cy - 0.13, zPos),
    );
    parts.platformHdSigns.push(
        createVerticalQuad(faceX + 0.032, cy + 0.16, zPos, 0.13, 0.13, '+x', [0.25, 0.625, 0.375, 0.75]),
    );
}

// Zone 3B stair_c2_l2_l1 East entrance: solid monolithic 0.86 m core cheek (X[+1.99, +2.85] matching West cheek symmetrically, ZERO thin exposed wafer wall!) + sloped entrance bullnose parapet + Help Line intercom (hd_04, p_02)
function addC2StairSteppedEastWall(parts, wx, fromY, toY, zStart, zEnd, dir, totalWallH) {
    const slopeStartZ = zStart - dir * 0.18;
    const slopeEndZ = zStart + dir * 2.75;
    const fullEnd = zEnd + dir * 0.2;
    const upperBandBot = SOFFIT_BOTTOM + 0.14;
    const upperBandH = totalWallH - upperBandBot;
    const startH = 0.96;
    const endH = SOFFIT_BOTTOM - 0.12;
    const slopeRun = Math.abs(slopeEndZ - slopeStartZ);
    const slopeRise = endH - startH;
    const slopeAngle = Math.atan2(slopeRise, slopeRun);
    const slopeLen = Math.hypot(slopeRise, slopeRun);
    const slopeMidZ = (slopeStartZ + slopeEndZ) / 2;
    const slopeMidY = fromY + (startH + endH) / 2;

    // 1. Smooth sloped bullnose 22 mm grey-mosaic entrance parapet rising into the solid 0.86 m East core cheek (hd_04)
    parts.greyMosaic.push(
        createSlopedMosaicWall(wx, slopeStartZ, slopeEndZ, fromY, fromY + startH, fromY + endH, 0.24, MOSAIC_TILE),
        new THREE.CylinderGeometry(0.112, 0.112, slopeLen, 10).rotateX(Math.PI / 2 - dir * slopeAngle).translate(wx, slopeMidY, slopeMidZ),
        new THREE.CylinderGeometry(0.112, 0.112, startH, 10).translate(wx, fromY + startH / 2, slopeStartZ),
        new THREE.SphereGeometry(0.112, 10, 8).translate(wx, fromY + startH, slopeStartZ),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(0.025, 0.14, slopeRun + 0.12).translate(wx + 0.125, fromY + 0.07, slopeMidZ),
        new THREE.BoxGeometry(0.025, 0.14, slopeRun).translate(wx + 0.125, toY + 0.07, slopeMidZ),
    );
    // Keep L1 upper enclosure wall continuous above the sloped L2 entrance (cleanly above L2 soffit!)
    parts.greyMosaic.push(createMosaicBox(wx, fromY + upperBandBot + upperBandH / 2, slopeMidZ, 0.24, upperBandH, slopeRun, MOSAIC_TILE));

    // 2. Solid monolithic 0.86 m East core cheek on L2 (X[+1.99, +2.85], matching West cheek X[-2.85, -1.99]!) + L1 stairwell continuation wall
    const mainLen = Math.abs(fullEnd - slopeEndZ);
    const mainMidZ = (slopeEndZ + fullEnd) / 2;
    const cheekCenterX = 2.42;
    const cheekW = 0.86;
    const faceX = 2.85;
    parts.greyMosaic.push(
        createMosaicBox(cheekCenterX, fromY + SOFFIT_BOTTOM / 2, mainMidZ, cheekW, SOFFIT_BOTTOM, mainLen, MOSAIC_TILE),
        createMosaicBox(wx, fromY + upperBandBot + upperBandH / 2, mainMidZ, 0.24, upperBandH, mainLen, MOSAIC_TILE),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(cheekW + 0.04, 0.14, mainLen + 0.02).translate(cheekCenterX, fromY + 0.07, mainMidZ),
        new THREE.BoxGeometry(0.025, 0.14, mainLen).translate(wx + 0.125, toY + 0.07, mainMidZ),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(faceX, fromY + SOFFIT_BOTTOM / 2, slopeEndZ),
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(faceX, fromY + SOFFIT_BOTTOM / 2, fullEnd),
    );
    for (const seamZ of [-2.4, -0.2]) {
        parts.plinth.push(
            new THREE.BoxGeometry(0.008, SOFFIT_BOTTOM - 0.14, 0.012).translate(faceX + 0.002, fromY + 0.14 + (SOFFIT_BOTTOM - 0.14) / 2, seamZ),
        );
    }
    addContactShadow(parts, cheekCenterX, mainMidZ, cheekW, mainLen, 0.24, fromY);
    addRecessedHelpLineIntercom(parts, faceX, fromY, -2.8);
    parts.signMongKok.push(createVerticalQuad(faceX + 0.012, fromY + 2.04, -0.8, 1.05, 0.55, '+x'));
}

// Zone 3B stair_c2_l2_l1 South rear underside (lz = +1.5, facing +Z):
// Vertical grey-mosaic bulkhead + square HVAC louvre beneath sloped smooth-grey concrete overhang soffit (p_13, p_14)
function addC2StairSouthRearWall(parts, backCenterX, backSpanX, fromY, zEnd, dir) {
    const rearZ = zEnd + dir * 0.18;
    const faceZ = rearZ + dir * 0.135;
    const facing = dir > 0 ? '+z' : '-z';
    const bulkH = 2.38;

    parts.greyMosaic.push(createMosaicBox(backCenterX, fromY + bulkH / 2, rearZ, backSpanX, bulkH, 0.24, MOSAIC_TILE));
    parts.plinth.push(new THREE.BoxGeometry(backSpanX, 0.14, 0.025).translate(backCenterX, fromY + 0.07, faceZ));
    parts.steel.push(
        new THREE.BoxGeometry(0.036, bulkH, 0.036).translate(backCenterX - backSpanX / 2, fromY + bulkH / 2, faceZ),
        new THREE.BoxGeometry(0.036, bulkH, 0.036).translate(backCenterX + backSpanX / 2, fromY + bulkH / 2, faceZ),
    );
    addHvacLouvreGrille(parts, backCenterX, fromY + 1.96, faceZ + dir * 0.012, 0.56, 0.56, facing);
    addContactShadow(parts, backCenterX, rearZ + dir * 0.22, backSpanX, 0.28, 0.08, fromY);

    // Sloped smooth-grey concrete overhang soffit rising cleanly from bulkhead top (2.38 m) up to L2 ceiling (3.02 m)
    const ovRun = 0.88;
    const ovRise = SOFFIT_BOTTOM - bulkH + 0.04;
    const ovAngle = Math.atan2(ovRise, ovRun);
    const ovLen = Math.hypot(ovRise, ovRun);
    const ovMidZ = rearZ + dir * (0.12 + ovRun / 2);
    const ovMidY = fromY + bulkH + ovRise / 2;
    parts.smoothConcreteGrey.push(
        new THREE.BoxGeometry(backSpanX, 0.08, ovLen).rotateX(-dir * ovAngle).translate(backCenterX, ovMidY, ovMidZ),
        new THREE.BoxGeometry(backSpanX, ovRise, 0.24).translate(backCenterX, ovMidY, rearZ),
    );
}

function addStairwellEnclosureWallSide(parts, link, side, wx, dir, run, midZ, totalWallH, isC2Stair) {
    const { fromY, toY, zStart, zEnd, cz = 0 } = link;
    if (isC2Stair && cz === 1 && Math.abs(fromY - Y_L2) < 0.1 && side > 0 && wx > 0.3) {
        addC2StairSteppedEastWall(parts, wx, fromY, toY, zStart, zEnd, dir, totalWallH);
        return;
    }
    if (cz === -4 && Math.abs(fromY - Y_L2) < 0.1 && side > 0) {
        // Solid 1.08 m Zone 1 L2 East cheek spans X[+2.07, +3.15]; keep L1 East stairwell wall flush inside service_wall at X=+2.25 (zero overlap!)
        const plenumBot = fromY + SOFFIT_BOTTOM + 0.02;
        const plenumH = FLOOR_PITCH - SOFFIT_BOTTOM - 0.035;
        parts.greyMosaic.push(
            createMosaicBox(2.13, plenumBot + plenumH / 2, 3.75, 0.12, plenumH, 7.5, MOSAIC_TILE),
            createMosaicBox(2.13, toY + SOFFIT_BOTTOM / 2, midZ, 0.24, SOFFIT_BOTTOM, run + 0.4, MOSAIC_TILE),
        );
        return;
    }
    const isStackedCenterWall = Boolean(link.stackedAbove) && side < 0 && Math.abs(wx) < 0.1;
    const wallThick = (isC2Stair && side < 0) || isStackedCenterWall ? 0.22 : 0.24;
    const plinthX = wx + side * (wallThick / 2 + 0.005);
    parts.greyMosaic.push(createMosaicBox(wx, fromY + totalWallH / 2, midZ, wallThick, totalWallH, run + 0.4, MOSAIC_TILE));
    if (!isStackedCenterWall) {
        if (!(isC2Stair && side < 0)) {
            parts.plinth.push(new THREE.BoxGeometry(0.025, 0.14, run + 0.4).translate(plinthX, fromY + 0.07, midZ));
        }
        parts.plinth.push(new THREE.BoxGeometry(0.025, 0.14, run + 0.4).translate(plinthX, toY + 0.07, midZ));
    }
    if (Math.abs(wx) > 0.3) {
        const outerFacing = side < 0 ? '-x' : '+x';
        addEscalatorOuterWallDetails(parts, wx, outerFacing, fromY, midZ, run + 0.2, false, false);
        if (toY < Y_L1 - 0.1) {
            addEscalatorOuterWallDetails(parts, wx, outerFacing, toY, midZ, run + 0.2, false, false);
        }
    }
}

function addStairwellEnclosureWalls(parts, link, leftWallX, rightWallX, dir, run, midZ, totalWallH, isC2Stair) {
    addStairwellEnclosureWallSide(parts, link, -1, leftWallX, dir, run, midZ, totalWallH, isC2Stair);
    addStairwellEnclosureWallSide(parts, link, 1, rightWallX, dir, run, midZ, totalWallH, isC2Stair);
}

// 1:1 Enclosed 22 mm grey-mosaic stairwell box with continuous 8.0 m sloped dark-concrete ceiling tunnel,
// 5 recessed horizontal fluorescent tube cages, upper-right conduit pipe, slope-aligned circular yellow arrows & outer aisle signage (hd_04 / hd_12 / hd_14)
export function buildStairwellLink(ctx, link) {
    const { group, parts, resources } = ctx;
    const { fromY, toY, xMin, xMax, zStart, zEnd, pairedSide = null } = link;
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

    addEnclosedStairwellSteps(parts, link, dir, run, rise, !isC2Stair);

    // Seamless full-height 22 mm grey-mosaic stairwell enclosure walls + outer platform signage & corner guards
    let leftWallX = isC2Stair ? 0.13 : xMin - 0.16;
    if (pairedSide === 'east') leftWallX = 0;
    const rightWallX = pairedSide === 'west' ? 0 : xMax + 0.16;
    addStairwellEnclosureWalls(parts, link, leftWallX, rightWallX, dir, run, midZ, totalWallH, isC2Stair);
    // Slope-aligned circular yellow directional arrows on BOTH inner grey-mosaic stairwell walls at mid-landing height (hd_14)
    const landingMidZ = zStart + dir * ((STAIRWELL_LOWER_RUN + STAIRWELL_LANDING_END) / 2);
    const midY = fromY + rise / 2;
    const leftRoll = dir > 0 ? -slopeAngle - Math.PI / 4 : slopeAngle - Math.PI / 4;
    const rightRoll = dir > 0 ? slopeAngle - Math.PI / 4 : -slopeAngle - Math.PI / 4;
    parts.platformHdSigns.push(
        createRotatedCircleDecal(leftWallX + 0.132, midY + 1.48, landingMidZ, 0.125, '+x', [0.5, 0.5, 0.625, 0.625], leftRoll),
        createRotatedCircleDecal(rightWallX - 0.132, midY + 1.48, landingMidZ, 0.125, '-x', [0.5, 0.5, 0.625, 0.625], rightRoll),
    );

    // Solid upper-floor back enclosure wall cleanly fitted BETWEEN left & right enclosure walls + upper entry portal lintel clear of L1 ceiling trim
    const backZ = zStart - dir * 0.16;
    const backSpanX = Math.max(0.2, rightWallX - leftWallX - 0.24);
    const backCenterX = (leftWallX + rightWallX) / 2;
    parts.greyMosaic.push(
        createMosaicBox(backCenterX, toY + SOFFIT_BOTTOM / 2, backZ, backSpanX, SOFFIT_BOTTOM, 0.24, MOSAIC_TILE),
        createMosaicBox(midX, toY + 2.91, zEnd + dir * 0.08, width + 0.08, 0.14, 0.24, MOSAIC_TILE),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(backSpanX, 0.14, 0.025).translate(backCenterX, toY + 0.07, backZ - dir * 0.125),
    );
    addContactShadow(parts, backCenterX, backZ - dir * 0.24, backSpanX, 0.28, 0.08, toY);

    if (isC2Stair) {
        addC2StairSouthRearWall(parts, backCenterX, rightWallX - leftWallX + 0.24, fromY, zEnd, dir);
    }

    addStairwellCeilingTunnel(parts, midX, xMax, width, midZ, zStart, dir, run, fromY, toY, isC2Stair);
    addStairwellLinkHandrails(parts, xMin, xMax, zStart, zEnd, fromY, toY, dir, slopeAngle, slopeLen, true);
    addStairwellHangingSigns(group, parts, resources, link, midX, dir);
}
