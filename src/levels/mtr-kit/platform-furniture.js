import * as THREE from 'three';
import {
    CEILING_HEIGHT,
    MOSAIC_TILE,
    PILLAR_SIZE_X,
    PILLAR_SIZE_Z,
    PILLAR_X,
    PILLAR_Z_POSITIONS,
    PLATFORM_HALF_WIDTH,
    PSD_BAY_WIDTH,
    PSD_BAYS_PER_CHUNK,
    SOFFIT_BOTTOM,
    TERRAZZO_TILE,
    TRACK_CENTER_OFFSET,
    Y_L1,
    Y_L2,
    Y_L3,
    getStationZBounds,
} from './constants.js';
import {
    addClonedModel,
    addContactShadow,
    addFramedPanel,
    addGiantMapWithPelmet,
    addInstancedModelGroup,
    addPillarMicroFixtures,
    addPillarWithPlinth,
    addSlottedHorizontalSlab,
    addWallAedCabinet,
    createFloorDecalQuad,
    createMosaicBox,
    createVerticalQuad,
    getPropCullFloor,
    overlapsAnyOpening,
} from './geometry.js';
import {
    addPlatformEndHeadwall,
    addPlatformFloorDetails,
    addPlatformTransverseCeiling,
    addPsdEndPiers,
    addTrackTunnels,
} from './platform-shell.js';

/**
 * Reusable Hong Kong MTR Platform Core, Through-Car 3-Level Lift, Columns,
 * Benches, Gilgen PSD Bays, PID Monitors, Rado Clocks & Wayfinding Component.
 */


// 1080p-exact Mong Kok Through-Car 3-Level Lift Surround: L2 opens SOUTH (+Z, p_19), L3 opens NORTH (-Z, p_31, hd_21)
function addPlatformLiftSurround(parts, floorY, isUpperL2, lit) {
    const liftSign = isUpperL2 ? 1 : -1;
    const faceZ = liftSign * 5.845;
    const facing = isUpperL2 ? '+z' : '-z';
    // Facing the lift doors: Glass+3-stripe flank is ALWAYS on viewer's LEFT; Crimson Priority directory is ALWAYS on viewer's RIGHT!
    const leftX = -liftSign * 1.42;
    const rightX = liftSign * 1.42;
    const priorityUv = isUpperL2 ? [1 / 3, 0, 2 / 3, 1] : [2 / 3, 0, 1, 1];
    const badgeUv = isUpperL2 ? [0.625, 0.5625, 0.75, 0.625] : [0.625, 0.5, 0.75, 0.5625];

    // Full-width pale milky frosted sage-mint glass upper transom spanning doors & both flanks (exact p_18, p_19, p_31!)
    parts.liftFrostedMint.push(
        createVerticalQuad(0, floorY + 2.74, faceZ + liftSign * 0.018, 4.02, 0.56, facing),
    );
    // Left flank: CLEAR glass window showing recessed brushed-stainless lift shaft interior behind it + 3 slim horizontal crimson stripes (exact p_18, p_19, p_31!)
    parts.brushedStainless.push(
        createVerticalQuad(leftX, floorY + 1.28, faceZ - liftSign * 0.008, 1.12, 2.36, facing),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(0.036, 2.32, 0.016).translate(leftX - liftSign * 0.34, floorY + 1.28, faceZ - liftSign * 0.002),
        new THREE.BoxGeometry(0.036, 2.32, 0.016).translate(leftX + liftSign * 0.34, floorY + 1.28, faceZ - liftSign * 0.002),
        new THREE.BoxGeometry(1.06, 0.22, 0.018).translate(leftX, floorY + 0.14, faceZ - liftSign * 0.002),
    );
    parts.psdGlass.push(
        createVerticalQuad(leftX, floorY + 1.28, faceZ + liftSign * 0.022, 1.12, 2.36, facing),
    );
    for (const stripeY of [1.02, 1.09, 1.16]) {
        parts.redMosaic.push(new THREE.BoxGeometry(1.08, 0.026, 0.012).translate(leftX, floorY + stripeY, faceZ + liftSign * 0.028));
    }
    // Right flank: Level-specific crimson "優先使用 Priority" + sleek white L1/L2/L3 directory panel flush beneath y=2.46 transom rail (p_18, p_19, p_31)
    parts.liftPriorityPanel.push(createVerticalQuad(rightX, floorY + 1.28, faceZ + liftSign * 0.018, 1.12, 2.36, facing, priorityUv));
    // Compact brushed-silver 2:1 L2 / L3 plaque centered cleanly directly on upper transom lintel above doors (exact 1:1 on 256x128 SVG!)
    parts.platformHdSigns.push(createVerticalQuad(0, floorY + 2.54, faceZ + liftSign * 0.036, 0.24, 0.12, facing, badgeUv));

    // Brushed-stainless mullions, flush upper transom rail & cylindrical bottom bumper rails
    parts.steel.push(
        new THREE.BoxGeometry(0.044, 2.94, 0.04).translate(-2, floorY + 1.48, faceZ + liftSign * 0.02),
        new THREE.BoxGeometry(0.044, 2.94, 0.04).translate(-0.84, floorY + 1.48, faceZ + liftSign * 0.02),
        new THREE.BoxGeometry(0.044, 2.94, 0.04).translate(0.84, floorY + 1.48, faceZ + liftSign * 0.02),
        new THREE.BoxGeometry(0.044, 2.94, 0.04).translate(2, floorY + 1.48, faceZ + liftSign * 0.02),
        new THREE.BoxGeometry(4.06, 0.048, 0.038).translate(0, floorY + 2.46, faceZ + liftSign * 0.018),
        new THREE.BoxGeometry(4.06, 0.044, 0.038).translate(0, floorY + 2.96, faceZ + liftSign * 0.018),
        new THREE.BoxGeometry(1.12, 0.052, 0.028).translate(leftX, floorY + 0.86, faceZ + liftSign * 0.026),
        new THREE.BoxGeometry(1.12, 0.052, 0.028).translate(rightX, floorY + 0.56, faceZ + liftSign * 0.026),
        new THREE.CylinderGeometry(0.02, 0.02, 1.04, 8).rotateZ(Math.PI / 2).translate(leftX, floorY + 0.14, faceZ + liftSign * 0.068),
        new THREE.CylinderGeometry(0.02, 0.02, 1.04, 8).rotateZ(Math.PI / 2).translate(rightX, floorY + 0.14, faceZ + liftSign * 0.068),
    );
    // Right-side-only crimson Priority floor strip beside longitudinal charcoal tactile stem (p_18, p_19, p_31)
    parts.plinth.push(new THREE.BoxGeometry(1.62, 0.008, 0.48).translate(0, floorY + 0.004, liftSign * 6.18));
    parts.platformExtraSigns.push(
        createFloorDecalQuad(liftSign * 0.58, floorY + 0.006, liftSign * 6.96, 0.92, 0.92, [0.5, 0.5, 0.75, 0.75], isUpperL2 ? 0 : Math.PI),
    );
    // 2 warm recessed round vestibule ceiling downlights illuminating frosted transom directly in front of lift doors (p_18, p_19, p_31)
    for (const dx of [-0.72, 0.72]) {
        for (const dz of [6.35, 7.25]) {
            parts.steel.push(new THREE.CylinderGeometry(0.09, 0.09, 0.012, 10).translate(dx, floorY + SOFFIT_BOTTOM - 0.004, liftSign * dz));
            const disc = new THREE.CircleGeometry(0.068, 10).rotateX(Math.PI / 2).translate(dx, floorY + SOFFIT_BOTTOM - 0.012, liftSign * dz);
            parts[lit ? 'lightPanel' : 'soffitPlain'].push(disc);
        }
    }
}

// 1080p-exact L2 North Core 3-tier pale frosted sage-mint glass + 3 vertical brushed-stainless sheets bulkhead (p_20b)
function addL2NorthMachineryBulkhead(group, parts, models, floorY) {
    const faceZ = -5.84;
    // Lower 0.64m & upper 0.48m 3-bay pale milky frosted sage-mint glass bands + middle 1.66m gleaming vertical brushed-stainless panels
    parts.liftFrostedMint.push(
        createVerticalQuad(0, floorY + 0.47, faceZ - 0.028, 5.32, 0.64, '-z'),
        createVerticalQuad(0, floorY + 2.72, faceZ - 0.028, 5.32, 0.48, '-z'),
    );
    parts.brushedStainless.push(
        new THREE.BoxGeometry(1.75, 1.66, 0.055).translate(-1.78, floorY + 1.63, faceZ - 0.008),
        new THREE.BoxGeometry(1.75, 1.66, 0.055).translate(0, floorY + 1.63, faceZ - 0.008),
        new THREE.BoxGeometry(1.75, 1.66, 0.055).translate(1.78, floorY + 1.63, faceZ - 0.008),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(0.016, 1.66, 0.02).translate(-0.89, floorY + 1.63, faceZ - 0.036),
        new THREE.BoxGeometry(0.016, 1.66, 0.02).translate(0.89, floorY + 1.63, faceZ - 0.036),
    );
    parts.steel.push(
        new THREE.BoxGeometry(5.38, 0.048, 0.084).translate(0, floorY + 0.8, faceZ - 0.014),
        new THREE.BoxGeometry(5.38, 0.048, 0.084).translate(0, floorY + 2.47, faceZ - 0.014),
        new THREE.BoxGeometry(5.38, 0.045, 0.084).translate(0, floorY + 2.96, faceZ - 0.014),
        new THREE.BoxGeometry(0.032, 0.64, 0.072).translate(-0.89, floorY + 0.47, faceZ - 0.014),
        new THREE.BoxGeometry(0.032, 0.64, 0.072).translate(0.89, floorY + 0.47, faceZ - 0.014),
        new THREE.BoxGeometry(0.032, 0.48, 0.072).translate(-0.89, floorY + 2.72, faceZ - 0.014),
        new THREE.BoxGeometry(0.032, 0.48, 0.072).translate(0.89, floorY + 2.72, faceZ - 0.014),
        // Full-width cylindrical brushed-stainless bottom bumper rail (continuous warm golden terrazzo right up to skirt — NO black floor border, exact p_20b!)
        new THREE.CylinderGeometry(0.022, 0.022, 5.24, 8).rotateZ(Math.PI / 2).translate(0, floorY + 0.16, faceZ - 0.078),
    );
    // Centered portable evaporative air cooler inside thin yellow floor tape outline (p_20b)
    addClonedModel(group, models.airCooler, 0, floorY, -6.32, Math.PI);
    addContactShadow(parts, 0, -6.32, 0.72, 0.48, 0.26, floorY);
    parts.stairYellow.push(
        new THREE.BoxGeometry(0.92, 0.004, 0.024).translate(0, floorY + 0.005, -6.62),
        new THREE.BoxGeometry(0.024, 0.004, 0.62).translate(-0.46, floorY + 0.005, -6.32),
        new THREE.BoxGeometry(0.024, 0.004, 0.62).translate(0.46, floorY + 0.005, -6.32),
    );
}

function addCoreFlushFireCabinet(parts, x, floorY, z, facing) {
    const sign = facing === '+x' ? 1 : -1;
    // Flush satin brushed pewter-bronze fire cabinet frame (exact 1080p p_17 — NOT pitch black!)
    parts.brushedStainless.push(new THREE.BoxGeometry(0.048, 1.38, 0.96).translate(x + sign * 0.008, floorY + 0.84, z));
    parts.steel.push(
        new THREE.BoxGeometry(0.06, 0.028, 1.0).translate(x + sign * 0.01, floorY + 1.542, z),
        new THREE.BoxGeometry(0.06, 0.028, 1.0).translate(x + sign * 0.01, floorY + 0.138, z),
        new THREE.BoxGeometry(0.06, 1.42, 0.028).translate(x + sign * 0.01, floorY + 0.84, z - 0.488),
        new THREE.BoxGeometry(0.06, 1.42, 0.028).translate(x + sign * 0.01, floorY + 0.84, z + 0.488),
    );
    parts.platformHdSigns.push(
        createVerticalQuad(x + sign * 0.038, floorY + 0.84, z, 0.92, 1.34, facing, [0.375, 0.625, 0.4375, 0.71875]),
        createVerticalQuad(x + sign * 0.025, floorY + 2.34, z, 0.64, 0.2, facing, [0.5, 0.70996, 0.625, 0.74707]),
    );
}

export function addPlatformCoreStructure(ctx, floorY, isUpperL2 = false) {
    const { group, parts, resources, lit } = ctx;
    const { models } = resources;
    const liftSign = isUpperL2 ? 1 : -1;
    const liftRotY = isUpperL2 ? 0 : Math.PI;

    parts.greyMosaic.push(createMosaicBox(0, floorY + CEILING_HEIGHT / 2, 0, 5.4, CEILING_HEIGHT, 11.6, MOSAIC_TILE));
    parts.plinth.push(new THREE.BoxGeometry(5.44, 0.15, 11.64).translate(0, floorY + 0.075, 0));
    addContactShadow(parts, 0, 0, 5.4, 11.6, 0.45, floorY);
    for (const cxSign of [-1, 1]) {
        for (const czSign of [-1, 1]) {
            parts.steel.push(
                new THREE.BoxGeometry(0.042, SOFFIT_BOTTOM, 0.042).translate(cxSign * 2.7, floorY + SOFFIT_BOTTOM / 2, czSign * 5.8),
            );
        }
    }

    // Giant white 旺角 Mong Kok calligraphy on West & East warm olive-pewter core walls (p_35, u_104)
    parts.signMongKok.push(
        createVerticalQuad(-2.72, floorY + 2.02, -2.8, 2.7, 1.35, '-x'),
        createVerticalQuad(2.72, floorY + 2.02, 2.6, 2.7, 1.35, '+x'),
    );

    // Through-car 3-level KONE passenger lift: L2 opens SOUTH (+Z, p_18/p_19), L3 opens NORTH (-Z, p_31)
    // Authentic unobstructed pale sage-mint glass transom — ZERO protruding top TV sign box (p_18, p_19, p_31)!
    parts.liftDoors.push(createVerticalQuad(0, floorY + 1.08, liftSign * 5.875, 1.44, 2.16, isUpperL2 ? '+z' : '-z'));
    addClonedModel(group, models.liftPanelPlatform || models.liftPanel, 0, floorY, liftSign * 5.845, liftRotY);
    addPlatformLiftSurround(parts, floorY, isUpperL2, lit);

    // Authentic flush double-bay brushed pewter-bronze Fire Cabinets (p_17), AED, East Help Line & 3-stream recycling bin
    addCoreFlushFireCabinet(parts, 2.7, floorY, 0.2, '+x');
    addCoreFlushFireCabinet(parts, -2.7, floorY, 3.6, '-x');
    addWallAedCabinet(parts, 2.705, floorY + 1.48, -1.15, '+x');
    addClonedModel(group, models.phone, 2.705, floorY + 1.44, 4.6, Math.PI / 2);
    // 3-stream brushed-stainless HK EPD recycling bin tucked cleanly against West grey core wall (p_32)
    addClonedModel(group, models.recyclingBin, -2.9, floorY, -1.85, -Math.PI / 2);

    // NW stainless plant door with B.T.M. + DANGER notices, security card reader & diagonal yellow/black hazard alarm box (p_06, p_29)
    parts.brushedStainless.push(
        new THREE.BoxGeometry(0.055, 2.14, 0.94).translate(-2.72, floorY + 1.07, -4.75),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.08, 2.2, 0.06).translate(-2.725, floorY + 1.1, -5.24),
        new THREE.BoxGeometry(0.08, 2.2, 0.06).translate(-2.725, floorY + 1.1, -4.26),
        new THREE.BoxGeometry(0.08, 0.06, 1.04).translate(-2.725, floorY + 2.17, -4.75),
        new THREE.BoxGeometry(0.045, 0.26, 0.26).translate(-2.722, floorY + 1.92, -3.95),
    );
    parts.plinth.push(new THREE.BoxGeometry(0.032, 0.14, 0.09).translate(-2.72, floorY + 1.24, -4.08));
    parts.platformHdSigns.push(
        createVerticalQuad(-2.754, floorY + 1.48, -4.75, 0.34, 0.34, '-x', [0.25, 0.5, 0.375, 0.625]),
        createVerticalQuad(-2.752, floorY + 1.92, -3.95, 0.24, 0.24, '-x', [0.46875, 0.65625, 0.5, 0.6875]),
    );
    parts.escalatorRedLed.push(new THREE.BoxGeometry(0.03, 0.09, 0.34).translate(-2.735, floorY + 2.34, -4.75));

    // Closed rear core bulkhead & authentic portable air coolers (exact 1080p p_18, p_19, p_20b, p_31!)
    if (isUpperL2) {
        addL2NorthMachineryBulkhead(group, parts, models, floorY);
        // Slim brushed-stainless cylindrical trash bin tucked flush beside left glass flank against inner-right edge of left red pillar (exact p_18 & p_19!)
        addClonedModel(group, models.trashBinStainless || models.trashBin, -2.32, floorY, 6.18, 0);
        addContactShadow(parts, -2.32, 6.18, 0.38, 0.38, 0.18, floorY);
    } else {
        // L3 closed South rear face + single L3 North waiting-hall air cooler tucked against West red pillar inner face (exact p_31 — NOT twin foreground blockers!)
        parts.signMongKok.push(createVerticalQuad(0, floorY + 2, 5.84, 2.65, 1.32, '+z'));
        addClonedModel(group, models.airCooler, -2.42, floorY, -8.35, Math.PI);
        addContactShadow(parts, -2.42, -8.35, 0.72, 0.54, 0.24, floorY);
        // Slim brushed-stainless bin tucked cleanly on left flank side of L3 North lift matching p_31
        addClonedModel(group, models.trashBinStainless || models.trashBin, 2.32, floorY, -6.18, Math.PI);
        addContactShadow(parts, 2.32, -6.18, 0.38, 0.38, 0.18, floorY);
    }

    // Twin sculpted white/red-cushion hourglass benches nestled against East grey-mosaic core wall (hd_06, u_052)
    if (models.bench) {
        addClonedModel(group, models.bench, 2.91, floorY, -2.85, Math.PI / 2);
        addClonedModel(group, models.bench, 2.91, floorY, -4.05, Math.PI / 2);
        addContactShadow(parts, 2.94, -3.45, 0.44, 2.35, 0.24, floorY);
    }

    // Giant Mong Kok Neighborhood Street Maps with cantilevered stainless linear light pelmets & white HVAC grilles (p_35, p_29)
    addGiantMapWithPelmet(parts, -2.705, floorY + 1.54, 0.8, 1.72, 1.1, '-x');
    addGiantMapWithPelmet(parts, 2.705, floorY + 1.72, -3.45, 1.72, 1.06, '+x');
}

function addHeroPlatformExtras(ctx, floorY) {
    const { group, parts, resources } = ctx;
    const { models } = resources;
    const faceZ = PILLAR_SIZE_Z / 2;

    parts.steel.push(new THREE.BoxGeometry(0.22, 0.24, 0.008).translate(PILLAR_X, floorY + 2.28, faceZ + 0.004));
    parts.plinth.push(new THREE.BoxGeometry(0.195, 0.092, 0.007).translate(PILLAR_X, floorY + 1.82, faceZ + 0.004));
    parts.pillarPanels.push(
        createVerticalQuad(PILLAR_X, floorY + 2.28, faceZ + 0.011, 0.2, 0.22, '+z', [0.5, 0, 0.75, 0.5]),
    );
    parts.baffle.push(
        new THREE.BoxGeometry(0.072, 0.072, 0.014).translate(PILLAR_X - 0.052, floorY + 1.82, faceZ + 0.012),
        new THREE.BoxGeometry(0.072, 0.072, 0.014).translate(PILLAR_X + 0.052, floorY + 1.82, faceZ + 0.012),
    );
    // 1080p-exact L3 portable air cooler sits on bare terrazzo (NO thick orange floor tape box — p_31, hd_21, hd_27)
    addClonedModel(group, models.airCooler, -2.65, floorY, -1.25, 0);
    addContactShadow(parts, -2.65, -1.25, 0.86, 0.56, 0.3, floorY);
    const railX = PILLAR_X - PILLAR_SIZE_X / 2 - 0.14;
    addClonedModel(group, models.railing, railX, floorY, -1.5, Math.PI / 2);
    addContactShadow(parts, railX, -1.5, 0.24, 1.88, 0.22, floorY);
    addClonedModel(group, models.ceilingMonitor, 3.92, floorY + 2.66, -2.1, 0);
    // Track-facing Help Line + Emergency Train Stop safety clusters on platform columns
    addClonedModel(group, models.phone, PILLAR_X + PILLAR_SIZE_X / 2 + 0.008, floorY + 1.15, 0, Math.PI / 2);
    addClonedModel(group, models.phone, -PILLAR_X - PILLAR_SIZE_X / 2 - 0.008, floorY + 1.15, -8, -Math.PI / 2);
}

function addPillarWifiAndSwitch(parts, px, faceZ, sign, floorY) {
    const facing = sign > 0 ? '+z' : '-z';
    parts.steel.push(new THREE.BoxGeometry(0.22, 0.24, 0.008).translate(px, floorY + 2.28, faceZ + sign * 0.004));
    parts.plinth.push(new THREE.BoxGeometry(0.195, 0.092, 0.007).translate(px, floorY + 1.82, faceZ + sign * 0.004));
    parts.pillarPanels.push(
        createVerticalQuad(px, floorY + 2.28, faceZ + sign * 0.011, 0.2, 0.22, facing, [0.5, 0, 0.75, 0.5]),
    );
    parts.baffle.push(
        new THREE.BoxGeometry(0.072, 0.072, 0.014).translate(px - 0.052, floorY + 1.82, faceZ + sign * 0.012),
        new THREE.BoxGeometry(0.072, 0.072, 0.014).translate(px + 0.052, floorY + 1.82, faceZ + sign * 0.012),
    );
}

// 1080p-exact compact square black hanging Help Point "?" cube with white B&W speaking-head+question pictogram (p_19, p_29, p_36, hd_27)
function addHelpLineHangingFlag(parts, px, pz, side, floorY) {
    const fx = px + side * 0.52;
    const fy = floorY + 2.66;
    const uv = [0.25, 0.625, 0.375, 0.75];
    parts.plinth.push(
        new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6).translate(fx, fy + 0.22, pz),
        new THREE.BoxGeometry(0.28, 0.28, 0.08).translate(fx, fy, pz),
    );
    parts.platformHdSigns.push(
        createVerticalQuad(fx, fy, pz + 0.044, 0.25, 0.25, '+z', uv),
        createVerticalQuad(fx, fy, pz - 0.044, 0.25, 0.25, '-z', uv),
    );
}

const PILLAR_HD_POSTERS = [
    ['platformHdSigns', [0, 0.75, 0.25, 1]], // 隨時為你提供協助 We're here to help (2928 4220 + 鐵仔 — p_44)
    ['platformHdSigns', [0.25, 0.75, 0.5, 1]], // 緊握扶手 左右企穩 安全要緊 (p_27, hd_16)
    ['platformHdSigns', [0.5, 0.75, 0.75, 1]], // Modern blue-header 小心月台空隙 (p_01)
    ['platformExtraSigns', [0.5, 0.75, 0.75, 1]], // 列車緊急疏散篇 (hd_18, p_26)
];

function addCoreColumnPanels(parts, px, pz, side, floorY, isUpperL2, faceZ, panelTarget, benchPlacements) {
    // Mirror layout.js A3: inward pillar benches sit ONLY on the closed bulkhead end (L2 pz = -8, L3 pz = +8)
    const isClosedBulkheadSide = (isUpperL2 && pz < 0) || (!isUpperL2 && pz > 0);
    if (isClosedBulkheadSide) {
        const benchX = PILLAR_X - PILLAR_SIZE_X / 2 - 0.21;
        const bx = side * benchX;
        benchPlacements.push([bx, floorY, pz, side < 0 ? Math.PI / 2 : -Math.PI / 2]);
        addContactShadow(parts, bx, pz, 0.48, 1.06, 0.26, floorY);
    }
    const outSign = pz < 0 ? -1 : 1;
    // L2 South Lift right pillar carries paired side-by-side safety posters (p_19)
    if (isUpperL2 && pz > 0 && side > 0) {
        addFramedPanel(parts, px - 0.21, floorY + 1.54, pz + faceZ, 0.38, 0.38, '+z', [0.5, 0.75, 0.75, 1], 0.016, 0.016, 'platformExtraSigns');
        addFramedPanel(parts, px + 0.21, floorY + 1.54, pz + faceZ, 0.38, 0.38, '+z', [0, 0.75, 0.25, 1], 0.016, 0.016, 'platformHdSigns');
    } else {
        const [target, uv] = PILLAR_HD_POSTERS[(side > 0 ? 0 : 3)];
        addFramedPanel(parts, px, floorY + 1.56, pz + outSign * faceZ, 0.54, 0.54, outSign < 0 ? '-z' : '+z', uv, 0.02, 0.018, target);
    }
    addFramedPanel(parts, px, floorY + 1.56, pz - outSign * faceZ, 0.48, 0.52, outSign < 0 ? '+z' : '-z', [0.5, 0.5, 0.75, 1], 0.02, 0.018, panelTarget);
    addPillarMicroFixtures(parts, px, pz + outSign * faceZ, outSign, floorY);
}

function addEndColumnPanels(parts, cz, px, side, floorY, faceZ, panelTarget, station) {
    const { stationMinCz, stationMaxCz } = station;
    if (cz === stationMaxCz) {
        // South headwall flanking crimson columns carry 列車緊急疏散篇 Evacuating from the train (p_41b, NO retro yellow-foot poster!)
        addFramedPanel(parts, px, floorY + 1.56, 8 - faceZ, 0.56, 0.56, '-z', [0.5, 0.75, 0.75, 1], 0.022, 0.02, 'platformExtraSigns');
    } else {
        addFramedPanel(parts, px, floorY + 1.56, 8 - faceZ, 0.48, 0.52, '-z', [0.5, 0.5, 0.75, 1], 0.02, 0.018, panelTarget);
    }
    if (cz === stationMinCz && side < 0) {
        // Zone 1 Car 1 North crimson column right of 2016 esc carries 緊握扶手 左右企穩 安全要緊 (p_27, hd_16)
        addFramedPanel(parts, px, floorY + 1.58, 8 + faceZ, 0.56, 0.56, '+z', [0.25, 0.75, 0.5, 1], 0.022, 0.02, 'platformHdSigns');
    } else if ((cz + (side > 0 ? 1 : 0)) % 2 === 0) {
        const [target, uv] = PILLAR_HD_POSTERS[Math.abs(cz + (side > 0 ? 1 : 0)) % PILLAR_HD_POSTERS.length];
        addFramedPanel(parts, px, floorY + 1.58, 8 + faceZ, 0.56, 0.56, '+z', uv, 0.022, 0.02, target);
    } else {
        addFramedPanel(parts, px, floorY + 1.54, 8 + faceZ, 0.54, 1.15, '+z', [0.75, 0, 1, 1], 0.022, 0.02, panelTarget);
    }
    addPillarMicroFixtures(parts, px, 8 + faceZ, 1, floorY);
}

function addStandardColumnFrontFace(parts, cz, px, pz, side, floorY, faceZ, uv, panelTarget, station) {
    // North Headwall flanking columns (cz=-4, pz=-8) carry 列車緊急疏散篇 with NO Wi-Fi above (p_26, hd_18)
    if (cz === station.stationMinCz && pz === -8) {
        addFramedPanel(parts, px, floorY + 1.56, pz + faceZ, 0.56, 0.56, '+z', [0.5, 0.75, 0.75, 1], 0.022, 0.02, 'platformExtraSigns');
        return;
    }
    if ((cz + (pz === 0 ? 1 : 0) + (side > 0 ? 1 : 0)) % 3 === 0) {
        const [target, posterUv] = PILLAR_HD_POSTERS[Math.abs(cz * 2 + (side > 0 ? 1 : 0)) % PILLAR_HD_POSTERS.length];
        addFramedPanel(parts, px, floorY + 1.52, pz + faceZ, 0.56, 0.56, '+z', posterUv, 0.022, 0.02, target);
        addPillarWifiAndSwitch(parts, px, pz + faceZ, 1, floorY);
        return;
    }
    addFramedPanel(parts, px, floorY + 1.54, pz + faceZ, 0.62, 1.32, '+z', uv, 0.024, 0.022, panelTarget);
    addPillarMicroFixtures(parts, px, pz + faceZ, 1, floorY);
}

function addStandardColumnNorthFace(parts, cz, px, pz, side, floorY, faceZ, northUv, station) {
    // Zone 1 L3 North 2016 escalator right red pillar carries blue 緊握扶手 左右企穩 安全要緊 facing North (-z, p_27, hd_16)
    if (cz === station.stationMinCz && pz === 0 && side < 0) {
        addFramedPanel(parts, px, floorY + 1.56, pz - faceZ, 0.56, 0.56, '-z', [0.25, 0.75, 0.5, 1], 0.022, 0.02, 'platformHdSigns');
        addPillarWifiAndSwitch(parts, px, pz - faceZ, -1, floorY);
        return;
    }
    if (cz === 0 && pz === -8 && side > 0) {
        // Hero North-East red pillar carries 隨時為你提供協助 2928 4220 + 鐵仔 mascot (p_44)
        addFramedPanel(parts, px, floorY + 1.56, pz - faceZ, 0.58, 0.58, '-z', [0, 0.75, 0.25, 1], 0.022, 0.02, 'platformHdSigns');
        addPillarMicroFixtures(parts, px, pz - faceZ, -1, floorY);
        return;
    }
    addFramedPanel(parts, px, floorY + 1.54, pz - faceZ, 0.62, 1.32, '-z', northUv, 0.024, 0.022, 'pillarRoutesNorth');
}

const EMERGENCY_PHONE_CZS = new Set([-3, 0, 2, 3]);

function addColumnTrackSideFixture(ctx, px, pz, side, floorY, isHeroFrontCol) {
    const { group, parts, cz, resources } = ctx;
    if (pz !== 0) return;
    // Track-facing Help Line + Emergency Train Stop + B&W "?" cube (hd_09, hd_27) OR standalone pill 緊急停車掣 (p_16)
    if (EMERGENCY_PHONE_CZS.has(cz) && !isHeroFrontCol) {
        addClonedModel(group, resources.models.phone, px + side * (PILLAR_SIZE_X / 2 + 0.008), floorY + 1.15, pz, side > 0 ? Math.PI / 2 : -Math.PI / 2);
        addHelpLineHangingFlag(parts, px, pz, side, floorY);
        return;
    }
    if (cz === -2 || cz === 1) {
        const stopX = px + side * (PILLAR_SIZE_X / 2 + 0.018);
        parts.steel.push(new THREE.BoxGeometry(0.028, 0.31, 0.22).translate(stopX, floorY + 1.34, pz));
        parts.platformHdSigns.push(
            createVerticalQuad(stopX + side * 0.018, floorY + 1.34, pz, 0.2, 0.29, side > 0 ? '+x' : '-x', [0.3975, 0.5039, 0.4775, 0.6201]),
        );
    }
}

function getNorthPillarRouteUv(isUpperL2, side) {
    // -Z North face (viewed looking South +Z): West is RIGHT (→), East is LEFT (←)
    const northCol = (isUpperL2 ? 2 : 0) + (side < 0 ? 0 : 1);
    return [northCol * 0.25, 0, (northCol + 1) * 0.25, 1];
}

function allowColumnBench(cz, pz, stationMinCz) {
    return pz === 0 || Math.abs(cz) <= 2 || (cz === stationMinCz && pz === -8);
}

function addSinglePlatformColumn(ctx, side, pz, floorY, isUpperL2, benchPlacements) {
    const { parts, cz, archetype, station } = ctx;
    const { stationMinCz, stationMaxCz, isPointNearAnyLinkOnFloor } = station;
    const isZone1FlushRed = cz === stationMinCz && !isUpperL2 && side < 0 && pz === 0;
    const px = isZone1FlushRed ? -2.98 : side * PILLAR_X;
    const sizeX = isZone1FlushRed ? 1.59 : PILLAR_SIZE_X;
    addPillarWithPlinth(parts, px, pz, floorY, sizeX, PILLAR_SIZE_Z);
    const panelTarget = isUpperL2 ? 'pillarPanelsL2' : 'pillarPanels';
    const faceZ = PILLAR_SIZE_Z / 2;
    const faceX = sizeX / 2 + 0.012;
    const benchX = PILLAR_X - PILLAR_SIZE_X / 2 - 0.21;
    const isHeroFrontCol = archetype === 'station_hero' && !isUpperL2 && side > 0 && pz === 0;

    // Bold authentic 旺角 Mong Kok calligraphy spanning track-facing red bullnose column width (p_32c, p_44)
    parts.signMongKok.push(createVerticalQuad(px + side * faceX, floorY + 1.9, pz, 1.2, 0.6, side > 0 ? '+x' : '-x'));

    if (archetype === 'station_core') {
        addCoreColumnPanels(parts, px, pz, side, floorY, isUpperL2, faceZ, panelTarget, benchPlacements);
        return;
    }
    if (pz === 8) {
        addEndColumnPanels(parts, cz, px, side, floorY, faceZ, panelTarget, station);
        if (cz === stationMaxCz && !isPointNearAnyLinkOnFloor(cz, pz, floorY, 1.5)) {
            // South headwall flanking columns carry authentic inward benches (p_41b, P20)
            const bx = side * benchX;
            benchPlacements.push([bx, floorY, pz, side < 0 ? Math.PI / 2 : -Math.PI / 2]);
            addContactShadow(parts, bx, pz, 0.48, 1.06, 0.26, floorY);
        }
        return;
    }

    const uv = side < 0 ? [0, 0, 0.25, 1] : [0.25, 0, 0.5, 1];
    addStandardColumnNorthFace(parts, cz, px, pz, side, floorY, faceZ, getNorthPillarRouteUv(isUpperL2, side), station);
    if (!isHeroFrontCol) {
        addStandardColumnFrontFace(parts, cz, px, pz, side, floorY, faceZ, uv, panelTarget, station);
    }
    addColumnTrackSideFixture(ctx, px, pz, side, floorY, isHeroFrontCol);

    if (allowColumnBench(cz, pz, stationMinCz) && !isPointNearAnyLinkOnFloor(cz, pz, floorY, 1.5)) {
        const bx = side * benchX;
        benchPlacements.push([bx, floorY, pz, side < 0 ? Math.PI / 2 : -Math.PI / 2]);
        addContactShadow(parts, bx, pz, 0.48, 1.06, 0.26, floorY);
    }
}

function shouldSkipPlatformColumn(cz, side, pz, isUpperL2, allOpenings, station) {
    const floorY = isUpperL2 ? Y_L2 : Y_L3;
    if (station.isReplacedByStructuralPier(cz, side, pz, floorY)) return true;
    const px = side * PILLAR_X;
    return overlapsAnyOpening(px - 0.65, px + 0.65, pz - 0.75, pz + 0.75, allOpenings, 0.25);
}

function addPlatformFurnitureExtras(ctx, floorY, isUpperL2, allOpenings) {
    const { group, parts, cz, archetype, resources, station } = ctx;
    if (archetype === 'station_hero' && !isUpperL2) {
        addHeroPlatformExtras(ctx, floorY);
        addHelpLineHangingFlag(parts, PILLAR_X, 0, 1, floorY);
        if (resources.models.recyclingBin) {
            addClonedModel(group, resources.models.recyclingBin, PILLAR_X - 0.72, floorY, -8.85, Math.PI);
            addContactShadow(parts, PILLAR_X - 0.72, -8.85, 0.96, 0.44, 0.22, floorY);
        }
    } else if (archetype === 'station_hero' && isUpperL2) {
        const railX = -PILLAR_X - PILLAR_SIZE_X / 2 + 0.14;
        addClonedModel(group, resources.models.railing, railX, floorY, 1.5, Math.PI / 2);
        addContactShadow(parts, railX, 1.5, 0.24, 1.88, 0.22, floorY);
    }
    // Keep North Headwall clean between pillars (exact 1080p p_26 — ZERO stray trash bin!)
    if (archetype !== 'station_core' && cz !== station.stationMinCz && !overlapsAnyOpening(-3.1, -2.1, -9.2, -8.3, allOpenings)) {
        // Keep cz=+1 L3 North Express #5 foreground open (hd_27) by tucking recycling bin beside z=0 column instead
        const binZ = cz === 1 && !isUpperL2 ? 0.85 : -8.8;
        const binModel = (cz === 1 || cz === -2) && resources.models.recyclingBin
            ? resources.models.recyclingBin
            : (resources.models.trashBinStainless || resources.models.trashBin);
        addClonedModel(group, binModel, -PILLAR_X + 0.78, floorY, binZ, 0);
        addContactShadow(parts, -PILLAR_X + 0.78, binZ, 0.62, 0.46, 0.22, floorY);
    }
}

function addPlatformColumnsAndFurniture(ctx, floorY, isUpperL2, zMin, zMax, allOpenings) {
    const { group, parts, cz, archetype, resources, station } = ctx;
    const benchPlacements = [];

    for (const pz of PILLAR_Z_POSITIONS) {
        if (pz < zMin + 0.9 || pz > zMax - 0.9) continue;
        if (archetype === 'station_core' && pz === 0) continue;
        for (const side of [-1, 1]) {
            if (shouldSkipPlatformColumn(cz, side, pz, isUpperL2, allOpenings, station)) continue;
            addSinglePlatformColumn(ctx, side, pz, floorY, isUpperL2, benchPlacements);
        }
    }

    station.hooks?.onPlatformZoneStructuralPiers?.(parts, cz, floorY, isUpperL2);
    station.hooks?.onPlatformAlcoves?.(parts, cz, floorY, isUpperL2, benchPlacements);
    addInstancedModelGroup(group, resources.models.bench, benchPlacements, getPropCullFloor(0, floorY));
    addPlatformFurnitureExtras(ctx, floorY, isUpperL2, allOpenings);
}

const CAR_DOOR_DECAL_UVS = [
    [0.75, 0.6875, 0.875, 0.75], // 1-1 0000
    [0.875, 0.6875, 1, 0.75], // 2-5 wheelchair
    [0.75, 0.625, 0.875, 0.6875], // 3-5
    [0.875, 0.625, 1, 0.6875], // 4-2
    [0.75, 0.5625, 0.875, 0.625], // 5-3 0000
    [0.875, 0.5625, 1, 0.625], // 6-1
    [0.75, 0.5, 0.875, 0.5625], // 7-3 wheelchair
    [0.875, 0.5, 1, 0.5625], // 8-3 wheelchair
];

function addPlatformPsdBays(group, parts, models, cz, floorY, isUpperL2, zMin, zMax, station) {
    const westPsdModel = isUpperL2 ? (models.psdP1 || models.psdRed) : models.psdRed;
    const eastPsdModel = isUpperL2 ? (models.psdP3 || models.psdGreen) : models.psdGreen;
    const bayOffset = (PSD_BAY_WIDTH * PSD_BAYS_PER_CHUNK) / 2;
    const westPlacements = [];
    const eastPlacements = [];
    const carIdxBase = Math.max(0, Math.min(7, station.stationMaxCz - cz));
    for (let bay = 0; bay < PSD_BAYS_PER_CHUNK; bay++) {
        const bz = -bayOffset + (bay + 0.5) * PSD_BAY_WIDTH;
        if (bz + PSD_BAY_WIDTH / 2 <= zMin || bz - PSD_BAY_WIDTH / 2 >= zMax) continue;
        westPlacements.push([-PLATFORM_HALF_WIDTH, floorY, bz, Math.PI / 2]);
        eastPlacements.push([PLATFORM_HALF_WIDTH, floorY, bz, -Math.PI / 2]);
        // Compact subtle dark translucent glass-corner car-door codes (exact 1080p p_10, p_17, p_35, p_43!)
        const uv = CAR_DOOR_DECAL_UVS[(carIdxBase + (bay >= 3 ? 1 : 0)) % CAR_DOOR_DECAL_UVS.length];
        parts.platformHdSigns.push(
            createVerticalQuad(-PLATFORM_HALF_WIDTH + 0.028, floorY + 2.02, bz + 1.52, 0.112, 0.056, '+x', uv),
            createVerticalQuad(PLATFORM_HALF_WIDTH - 0.028, floorY + 2.02, bz - 1.52, 0.112, 0.056, '-x', uv),
        );
    }
    addInstancedModelGroup(group, westPsdModel, westPlacements);
    addInstancedModelGroup(group, eastPsdModel, eastPlacements);
}

const SIDE_EXIT_SIGN_ARCHETYPES = new Set(['station_core', 'station_north_mid', 'station_south_gates', 'station_argyle_hall']);
const LIFT_APPROACH_CZS = new Set([-3, -2, 0, 1]);

function addMidPlatformLiftSigns(group, extra, cz, floorY, levelTransferEast) {
    // 1080p-exact Lift wayfinding: arrowless at cz = -1 (p_19/p_31), directional ↑ approaching, U-turn ↷ past lift (p_03/p_22)
    if (cz === -1 && extra.liftNoArrow) {
        addClonedModel(group, extra.liftNoArrow, -4.72, floorY + 2.6, -0.8, 0);
        addClonedModel(group, extra.liftNoArrow, 4.72, floorY + 2.6, -0.8, 0);
        return;
    }
    if (LIFT_APPROACH_CZS.has(cz) && extra.lift) {
        const liftRot = cz >= 0 ? 0 : Math.PI;
        addClonedModel(group, extra.lift, -4.72, floorY + 2.6, -0.8, liftRot);
        addClonedModel(group, extra.lift, 4.72, floorY + 2.6, -0.8, liftRot);
        return;
    }
    if (extra.exitEscStair) addClonedModel(group, extra.exitEscStair, -4.72, floorY + 2.6, -0.8, 0);
    if (levelTransferEast) addClonedModel(group, levelTransferEast, 4.72, floorY + 2.6, -0.8, 0);
}

function addPlatformHangingSigns(group, models, cz, floorY, isUpperL2, lit, ceilOpenings, archetype, station) {
    const { stationMinCz } = station;
    const signs = models.hangingSigns || [];
    const extra = models.hangingSignsExtra || {};
    if (signs.length < 8) return;
    let westSign = signs[7];
    if (lit) {
        westSign = isUpperL2 ? signs[2] : signs[0];
    }
    const eastSign = isUpperL2 ? signs[3] : signs[1];

    // Skip center z=-4 pair at North End (cz=-4) so Zone 1 open stair & 2016 escalator stay unobstructed (North Headwall carries centered pair at z=-8.85)
    if (cz !== stationMinCz && !overlapsAnyOpening(-1.8, 1.8, -4.4, -3.6, ceilOpenings)) {
        addClonedModel(group, westSign, -0.96, floorY + 2.6, -4, 0);
        addClonedModel(group, eastSign, 0.96, floorY + 2.6, -4, 0);
    }
    addClonedModel(group, eastSign, 4.72, floorY + 2.6, -8, 0);
    addClonedModel(group, westSign, -4.72, floorY + 2.6, -8, 0);

    const levelTransferWest = isUpperL2 ? (extra.lowerPlatformWest || extra.lowerPlatform) : (extra.upperPlatformWest || extra.upperPlatform);
    const levelTransferEast = isUpperL2 ? (extra.lowerPlatformEast || extra.lowerPlatform) : (extra.upperPlatformEast || extra.upperPlatform);
    addMidPlatformLiftSigns(group, extra, cz, floorY, levelTransferEast);

    if (SIDE_EXIT_SIGN_ARCHETYPES.has(archetype)) {
        addClonedModel(group, extra.exitEscStair || signs[4], -4.72, floorY + 2.6, 4.4, 0);
        addClonedModel(group, levelTransferEast || signs[5], 4.72, floorY + 2.6, 4.4, 0);
    }
    // Zone 1 Car 1 North (hd_16): flanking aisle sign pairs [出 EXIT][esc][stair] + platform route on BOTH sides facing North
    if (cz === stationMinCz && !isUpperL2) {
        addClonedModel(group, extra.exitEscStair || signs[4], 4.18, floorY + 2.58, -2.7, 0);
        addClonedModel(group, eastSign, 5.26, floorY + 2.58, -2.7, 0);
        addClonedModel(group, extra.exitEscStair || signs[4], -4.18, floorY + 2.58, -2.7, 0);
        addClonedModel(group, westSign, -5.26, floorY + 2.58, -2.7, 0);
    }
    // Zone 4 South L2 (p_09, p_07, p_10): flanking dual-sided Central ② / Whampoa ④ lower-platform transfer signs always pointing INWARD to central escalators!
    if (cz === 2 && isUpperL2 && levelTransferWest && levelTransferEast) {
        for (const sz of [-10.1, 10.1]) {
            addClonedModel(group, levelTransferWest, -4.35, floorY + 2.58, sz, 0);
            addClonedModel(group, levelTransferEast, 4.35, floorY + 2.58, sz, 0);
        }
    }
}

const EXTRA_MONITOR_CZS = new Set([-4, -2, 2, 4]);

function addPlatformPropsAndSigns(ctx, floorY, isUpperL2, zMin, zMax, ceilOpenings) {
    const { group, parts, cz, archetype, lit, resources, station } = ctx;
    const { stationMinCz, stationMaxCz } = station;
    const { models } = resources;

    addPlatformPsdBays(group, parts, models, cz, floorY, isUpperL2, zMin, zMax, station);

    // Only spawn parked M-Trains on far north/south station ends (|cz| === 4) so primary chunks stay station-focused
    if (models.trainCar && Math.abs(cz) === stationMaxCz) {
        const trainSide = (cz > 0 ? 1 : -1) * (isUpperL2 ? -1 : 1);
        addClonedModel(group, models.trainCar, trainSide * TRACK_CENTER_OFFSET, floorY, 0, trainSide > 0 ? Math.PI : 0);
    }

    addPlatformHangingSigns(group, models, cz, floorY, isUpperL2, lit, ceilOpenings, archetype, station);

    // 4 platform-specific bright white/sky-blue MTR PIDS: L2 West P1 / East P3, L3 West P2 / East P4 (p_02, p_11, p_28, p_39)
    const pids = models.pidMonitors || {};
    const westPid = (isUpperL2 ? pids.p1 : pids.p2) || models.pidMonitor;
    const eastPid = (isUpperL2 ? pids.p3 : pids.p4) || models.pidMonitor;
    if (cz !== stationMinCz) {
        addClonedModel(group, eastPid, 4.72, floorY + 2.58, -5.8, 0);
    }
    addClonedModel(group, westPid, -4.72, floorY + 2.58, 2.6, 0);
    if (EXTRA_MONITOR_CZS.has(cz)) {
        addClonedModel(group, models.ceilingMonitor, 3.92, floorY + 2.66, -2.1, 0);
    }
    addClonedModel(group, models.clock, 4.18, floorY + 2.58, -3.4, 0);
    addClonedModel(group, models.clock, -4.18, floorY + 2.58, -4.5, 0);
    addClonedModel(group, models.platformFan, 3.9, floorY + 2.98, -4.2, Math.PI);
    addClonedModel(group, models.platformFan, -3.9, floorY + 2.98, 4.2, 0);
    if (cz === 1 && !isUpperL2) {
        addClonedModel(group, models.clock, 4.18, floorY + 2.58, 4.2, 0);
        addClonedModel(group, models.platformFan, 3.9, floorY + 2.98, 3.4, Math.PI);
    }
    // Paired ceiling CCTV domes on soffit beams (p_26, hd_18) + sleek hanging black aisle CCTV dome boxes (p_18, p_32)
    addClonedModel(group, models.cctv, -PILLAR_X - 0.16, floorY + SOFFIT_BOTTOM, -4, 0);
    addClonedModel(group, models.cctv, -PILLAR_X + 0.16, floorY + SOFFIT_BOTTOM, -4, 0);
    addClonedModel(group, models.cctv, PILLAR_X - 0.16, floorY + SOFFIT_BOTTOM, 4, 0);
    addClonedModel(group, models.cctv, PILLAR_X + 0.16, floorY + SOFFIT_BOTTOM, 4, 0);
    if (Math.abs(cz) <= 1 && models.cctvAisle) {
        addClonedModel(group, models.cctvAisle, -5.25, floorY + SOFFIT_BOTTOM, 0.8, 0);
        addClonedModel(group, models.cctvAisle, 5.25, floorY + SOFFIT_BOTTOM, 0.8, Math.PI);
    }
}

export function buildPlatformLevel(ctx, floorY, isUpperL2) {
    const { parts, cx, cz, archetype, lit, station } = ctx;
    const { stationMinCz, stationMaxCz, getFloorOpenings, getChunkVerticalLinks } = station;
    const { zMin, zMax } = getStationZBounds(cz, stationMinCz, stationMaxCz);
    const floorOpenings = getFloorOpenings(cx, cz, floorY) || [];
    const upperFloorY = isUpperL2 ? Y_L1 : Y_L2;
    const ceilOpenings = getFloorOpenings(cx, cz, upperFloorY) || [];
    const allOpenings = [...floorOpenings, ...ceilOpenings];
    const links = getChunkVerticalLinks(cx, cz) || [];

    addSlottedHorizontalSlab(parts, -PLATFORM_HALF_WIDTH, PLATFORM_HALF_WIDTH, zMin, zMax, floorY, 0, floorOpenings, 'terrazzo', {
        facingUp: true,
        tileScale: TERRAZZO_TILE,
    });
    addPlatformFloorDetails(parts, cz, floorY, isUpperL2, zMin, zMax, floorOpenings, archetype, links, station);
    addPlatformTransverseCeiling(ctx, floorY, zMin, zMax, ceilOpenings);
    addPsdEndPiers(parts, cz, floorY, zMin, zMax, lit, station);
    addTrackTunnels(parts, floorY, cx, cz, lit, isUpperL2 ? 1 : 0);

    if (cz === stationMinCz) addPlatformEndHeadwall(ctx, floorY, -1, isUpperL2);
    if (cz === stationMaxCz) addPlatformEndHeadwall(ctx, floorY, 1, isUpperL2);

    if (archetype === 'station_core') {
        addPlatformCoreStructure(ctx, floorY, isUpperL2);
    }
    addPlatformColumnsAndFurniture(ctx, floorY, isUpperL2, zMin, zMax, allOpenings);
    addPlatformPropsAndSigns(ctx, floorY, isUpperL2, zMin, zMax, ceilOpenings);
}
