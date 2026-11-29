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
    addInstancedModelGroup,
    addPillarMicroFixtures,
    addPillarWithPlinth,
    addSlottedHorizontalSlab,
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
        new THREE.BoxGeometry(1.06, 0.14, 0.018).translate(leftX, floorY + 0.07, faceZ - liftSign * 0.002),
    );
    parts.psdGlass.push(
        createVerticalQuad(leftX, floorY + 1.28, faceZ + liftSign * 0.022, 1.12, 2.36, facing),
    );
    for (const stripeY of [1.02, 1.09, 1.16]) {
        parts.redMosaic.push(new THREE.BoxGeometry(1.08, 0.026, 0.012).translate(leftX, floorY + stripeY, faceZ + liftSign * 0.028));
    }
    // Right flank: Level-specific crimson "優先使用 Priority" + sleek white L1/L2/L3 directory panel flush beneath y=2.46 transom rail (p_18, p_19, p_31)
    parts.liftPriorityPanel.push(createVerticalQuad(rightX, floorY + 1.28, faceZ + liftSign * 0.018, 1.12, 2.36, facing, priorityUv));
    // Compact brushed-silver 2:1 L2 / L3 plaque centered cleanly proud of the brushed-stainless lintel lip (p_19, p_31)
    parts.platformHdSigns.push(createVerticalQuad(0, floorY + 2.51, faceZ + liftSign * 0.048, 0.24, 0.12, facing, badgeUv));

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

// 1080p-exact L2 North Core 3-tier pale frosted sage-mint glass + 3 vertical brushed-stainless sheets bulkhead matching slim 4.10 m shaft (p_20b)
function addL2NorthMachineryBulkhead(group, parts, models, floorY) {
    const faceZ = -5.84;
    // Lower 0.64m & upper 0.48m 3-bay pale milky frosted sage-mint glass bands (4.06 m wide) + middle 1.66m gleaming vertical brushed-stainless panels
    parts.liftFrostedMint.push(
        createVerticalQuad(0, floorY + 0.47, faceZ - 0.028, 4.06, 0.64, '-z'),
        createVerticalQuad(0, floorY + 2.72, faceZ - 0.028, 4.06, 0.48, '-z'),
    );
    parts.brushedStainless.push(
        new THREE.BoxGeometry(1.33, 1.66, 0.055).translate(-1.35, floorY + 1.63, faceZ - 0.008),
        new THREE.BoxGeometry(1.33, 1.66, 0.055).translate(0, floorY + 1.63, faceZ - 0.008),
        new THREE.BoxGeometry(1.33, 1.66, 0.055).translate(1.35, floorY + 1.63, faceZ - 0.008),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(0.016, 1.66, 0.02).translate(-0.675, floorY + 1.63, faceZ - 0.036),
        new THREE.BoxGeometry(0.016, 1.66, 0.02).translate(0.675, floorY + 1.63, faceZ - 0.036),
    );
    parts.steel.push(
        new THREE.BoxGeometry(4.1, 0.048, 0.084).translate(0, floorY + 0.8, faceZ - 0.014),
        new THREE.BoxGeometry(4.1, 0.048, 0.084).translate(0, floorY + 2.47, faceZ - 0.014),
        new THREE.BoxGeometry(4.1, 0.045, 0.084).translate(0, floorY + 2.96, faceZ - 0.014),
        new THREE.BoxGeometry(0.032, 0.64, 0.072).translate(-0.675, floorY + 0.47, faceZ - 0.014),
        new THREE.BoxGeometry(0.032, 0.64, 0.072).translate(0.675, floorY + 0.47, faceZ - 0.014),
        new THREE.BoxGeometry(0.032, 0.48, 0.072).translate(-0.675, floorY + 2.72, faceZ - 0.014),
        new THREE.BoxGeometry(0.032, 0.48, 0.072).translate(0.675, floorY + 2.72, faceZ - 0.014),
        // Full-width cylindrical brushed-stainless bottom bumper rail (continuous warm golden terrazzo right up to skirt — NO black floor border, exact p_20b!)
        new THREE.CylinderGeometry(0.022, 0.022, 3.98, 8).rotateZ(Math.PI / 2).translate(0, floorY + 0.16, faceZ - 0.078),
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

// 1080p-exact L3 Glazed Lift Rear Shaft Wall at lz = +0.20 (X[-2.05, +2.05], hd_23 / p_33):
// Frosted mint lower band (0.14..0.72), clear architectural glass (0.72..2.46) w/ 3 crimson stripes & stainless mullions, frosted mint transom (2.46..3.00)
function addL3GlazedLiftRearWall(parts, floorY) {
    const rearZ = 0.2;
    parts.plinth.push(new THREE.BoxGeometry(4.1, 0.14, 0.044).translate(0, floorY + 0.07, rearZ));
    parts.liftFrostedMint.push(
        createVerticalQuad(0, floorY + 0.43, rearZ + 0.018, 4.02, 0.58, '+z'),
        createVerticalQuad(0, floorY + 2.73, rearZ + 0.018, 4.02, 0.54, '+z'),
    );
    // Recessed brushed-stainless lift shaft interior visible behind the clear architectural glass bay
    parts.brushedStainless.push(
        createVerticalQuad(0, floorY + 1.59, rearZ - 0.008, 4.02, 1.74, '+z'),
    );
    parts.psdGlass.push(
        createVerticalQuad(0, floorY + 1.59, rearZ + 0.022, 4.02, 1.74, '+z'),
    );
    for (const stripeY of [1.03, 1.09, 1.15]) {
        parts.redMosaic.push(new THREE.BoxGeometry(3.98, 0.026, 0.012).translate(0, floorY + stripeY, rearZ + 0.028));
    }
    for (const mx of [-2.02, -0.68, 0.68, 2.02]) {
        parts.steel.push(
            new THREE.BoxGeometry(0.044, SOFFIT_BOTTOM, 0.044).translate(mx, floorY + SOFFIT_BOTTOM / 2, rearZ + 0.018),
        );
    }
    parts.steel.push(
        new THREE.BoxGeometry(4.08, 0.046, 0.044).translate(0, floorY + 0.72, rearZ + 0.018),
        new THREE.BoxGeometry(4.08, 0.048, 0.044).translate(0, floorY + 2.46, rearZ + 0.018),
        new THREE.BoxGeometry(4.08, 0.044, 0.044).translate(0, floorY + 2.97, rearZ + 0.018),
        new THREE.CylinderGeometry(0.02, 0.02, 3.96, 8).rotateZ(Math.PI / 2).translate(0, floorY + 0.16, rearZ + 0.068),
    );
}

export function addPlatformCoreStructure(ctx, floorY, isUpperL2 = false) {
    const { group, parts, resources, lit } = ctx;
    const { models } = resources;
    const liftSign = isUpperL2 ? 1 : -1;
    const liftRotY = isUpperL2 ? 0 : Math.PI;
    const coreW = 4.1;
    const coreHalfW = coreW / 2;

    if (isUpperL2) {
        // Slim 4.10 x 11.6 m L2 Lift Core (X[-2.05, +2.05], lz[-5.8, +5.8]) — clean grey-mosaic flanks w/ Mong Kok calligraphy ONLY
        parts.greyMosaic.push(createMosaicBox(0, floorY + CEILING_HEIGHT / 2, 0, coreW, CEILING_HEIGHT, 11.6, MOSAIC_TILE));
        parts.plinth.push(new THREE.BoxGeometry(coreW + 0.04, 0.15, 11.64).translate(0, floorY + 0.075, 0));
        addContactShadow(parts, 0, 0, coreW, 11.6, 0.45, floorY);
        for (const cxSign of [-1, 1]) {
            for (const czSign of [-1, 1]) {
                parts.steel.push(
                    new THREE.BoxGeometry(0.042, SOFFIT_BOTTOM, 0.042).translate(cxSign * coreHalfW, floorY + SOFFIT_BOTTOM / 2, czSign * 5.8),
                );
            }
        }
        parts.signMongKok.push(
            createVerticalQuad(-(coreHalfW + 0.02), floorY + 2.02, -1.6, 2.7, 1.35, '-x'),
            createVerticalQuad(coreHalfW + 0.02, floorY + 2.02, 1.6, 2.7, 1.35, '+x'),
        );
        addL2NorthMachineryBulkhead(group, parts, models, floorY);
    } else {
        // Slim shortened 4.10 x 6.0 m L3 Lift Core (X[-2.05, +2.05], lz[-5.8, +0.2]) w/ glazed South rear wall (hd_23 / p_33)
        parts.greyMosaic.push(createMosaicBox(0, floorY + CEILING_HEIGHT / 2, -2.82, coreW, CEILING_HEIGHT, 5.96, MOSAIC_TILE));
        parts.plinth.push(new THREE.BoxGeometry(coreW + 0.04, 0.15, 5.98).translate(0, floorY + 0.075, -2.82));
        addContactShadow(parts, 0, -2.8, coreW, 6, 0.45, floorY);
        for (const cxSign of [-1, 1]) {
            parts.steel.push(
                new THREE.BoxGeometry(0.042, SOFFIT_BOTTOM, 0.042).translate(cxSign * coreHalfW, floorY + SOFFIT_BOTTOM / 2, -5.8),
            );
        }
        addL3GlazedLiftRearWall(parts, floorY);
        // Sync BOTH L3 Lift Lobby evaporative air coolers visually at (±3.30, Y_L3, -8.88) matching layout.js colliders & hd_21
        for (const side of [-1, 1]) {
            const cx = side * PILLAR_X;
            addClonedModel(group, models.airCooler, cx, floorY, -8.88, Math.PI);
            addContactShadow(parts, cx, -8.88, 0.72, 0.54, 0.24, floorY);
        }
    }

    // Through-car 3-level KONE passenger lift: L2 opens SOUTH (+Z, p_18/p_19), L3 opens NORTH (-Z, p_31)
    parts.liftDoors.push(createVerticalQuad(0, floorY + 1.08, liftSign * 5.875, 1.44, 2.16, isUpperL2 ? '+z' : '-z'));
    addClonedModel(group, models.liftPanelPlatform || models.liftPanel, 0, floorY, liftSign * 5.845, liftRotY);
    addPlatformLiftSurround(parts, floorY, isUpperL2, lit);

    // Visual Help Line synced to slim East Lift Core wall (+2.07, -1.2) matching getPhoneSpot(0, -1)
    addClonedModel(group, models.phone, coreHalfW + 0.02, floorY + 1.44, -1.2, Math.PI / 2);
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

function addCoreColumnPanels(parts, px, pz, side, floorY, isUpperL2, faceZ, benchPlacements) {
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
    // Always read Mind the Gap from 'pillarPanels' on BOTH L2 and L3 (pillarPanelsL2 Col 2-3 hold L2 transfer boards)
    addFramedPanel(parts, px, floorY + 1.56, pz - outSign * faceZ, 0.48, 0.52, outSign < 0 ? '+z' : '-z', [0.5, 0.5, 0.75, 1], 0.02, 0.018, 'pillarPanels');
    addPillarMicroFixtures(parts, px, pz + outSign * faceZ, outSign, floorY);
}

function addEndColumnPanels(parts, cz, px, side, floorY, faceZ, station) {
    const { stationMinCz, stationMaxCz } = station;
    if (cz === stationMaxCz) {
        // South headwall flanking crimson columns carry 列車緊急疏散篇 Evacuating from the train (p_41b, NO retro yellow-foot poster!)
        addFramedPanel(parts, px, floorY + 1.56, 8 - faceZ, 0.56, 0.56, '-z', [0.5, 0.75, 0.75, 1], 0.022, 0.02, 'platformExtraSigns');
    } else {
        addFramedPanel(parts, px, floorY + 1.56, 8 - faceZ, 0.48, 0.52, '-z', [0.5, 0.5, 0.75, 1], 0.02, 0.018, 'pillarPanels');
    }
    if (cz === stationMinCz && side < 0) {
        // Zone 1 Car 1 North crimson column right of 2016 esc carries 緊握扶手 左右企穩 安全要緊 (p_27, hd_16)
        addFramedPanel(parts, px, floorY + 1.58, 8 + faceZ, 0.56, 0.56, '+z', [0.25, 0.75, 0.5, 1], 0.022, 0.02, 'platformHdSigns');
    } else if ((cz + (side > 0 ? 1 : 0)) % 2 === 0) {
        const [target, uv] = PILLAR_HD_POSTERS[Math.abs(cz + (side > 0 ? 1 : 0)) % PILLAR_HD_POSTERS.length];
        addFramedPanel(parts, px, floorY + 1.58, 8 + faceZ, 0.56, 0.56, '+z', uv, 0.022, 0.02, target);
    } else {
        // Always read MTR System Map from 'pillarPanels' on BOTH L2 and L3
        addFramedPanel(parts, px, floorY + 1.54, 8 + faceZ, 0.54, 1.15, '+z', [0.75, 0, 1, 1], 0.022, 0.02, 'pillarPanels');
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

function addStandaloneEmergencyStopButton(parts, px, pz, side, floorY) {
    const stopX = px + side * (PILLAR_SIZE_X / 2 + 0.018);
    parts.steel.push(new THREE.BoxGeometry(0.028, 0.31, 0.22).translate(stopX, floorY + 1.34, pz));
    parts.platformHdSigns.push(
        createVerticalQuad(stopX + side * 0.018, floorY + 1.34, pz, 0.2, 0.29, side > 0 ? '+x' : '-x', [0.3975, 0.5039, 0.4775, 0.6201]),
    );
}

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
        addStandaloneEmergencyStopButton(parts, px, pz, side, floorY);
    }
}

function getNorthPillarRouteUv(isUpperL2, side) {
    // -Z North face (viewed looking South +Z): West is RIGHT (→), East is LEFT (←)
    const northCol = (isUpperL2 ? 2 : 0) + (side < 0 ? 0 : 1);
    return [northCol * 0.25, 0, (northCol + 1) * 0.25, 1];
}

function allowColumnBench(cz, pz, isUpperL2, stationMinCz) {
    // Keep North Headwall (cz=-4, pz=-8) benches on L3 ONLY (!isUpperL2, matching hd_15; L2 North Headwall stays clean per p_26)
    return pz === 0 || Math.abs(cz) <= 2 || (cz === stationMinCz && pz === -8 && !isUpperL2);
}

function pushInwardColumnBench(parts, benchPlacements, side, pz, floorY) {
    const benchX = PILLAR_X - PILLAR_SIZE_X / 2 - 0.21;
    const bx = side * benchX;
    benchPlacements.push([bx, floorY, pz, side < 0 ? Math.PI / 2 : -Math.PI / 2]);
    addContactShadow(parts, bx, pz, 0.48, 1.06, 0.26, floorY);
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
    const isHeroFrontCol = archetype === 'station_hero' && !isUpperL2 && side > 0 && pz === 0;

    // Bold authentic 旺角 Mong Kok calligraphy spanning track-facing red bullnose column width (p_32c, p_44)
    parts.signMongKok.push(createVerticalQuad(px + side * faceX, floorY + 1.9, pz, 1.2, 0.6, side > 0 ? '+x' : '-x'));

    if (archetype === 'station_core') {
        addCoreColumnPanels(parts, px, pz, side, floorY, isUpperL2, faceZ, benchPlacements);
        return;
    }
    if (pz === 8) {
        addEndColumnPanels(parts, cz, px, side, floorY, faceZ, station);
        // Zone 3 (cz = 0, L2): mount standalone pill 緊急停車掣 on pz = +8 West red column (X = -3.79, lz = +8.0, p_16)
        if (cz === 0 && isUpperL2 && side < 0) {
            addStandaloneEmergencyStopButton(parts, px, pz, side, floorY);
        }
        // Sync pz = +8 benches on South Headwall (L2/L3, p_41b) and L3 |cz| <= 2 (cz = -2 & cz = +1, hd_21)
        const allowEndBench = cz === stationMaxCz || (!isUpperL2 && Math.abs(cz) <= 2);
        if (allowEndBench && !isPointNearAnyLinkOnFloor(cz, pz, floorY, 1.5)) {
            pushInwardColumnBench(parts, benchPlacements, side, pz, floorY);
        }
        return;
    }

    const uv = side < 0 ? [0, 0, 0.25, 1] : [0.25, 0, 0.5, 1];
    addStandardColumnNorthFace(parts, cz, px, pz, side, floorY, faceZ, getNorthPillarRouteUv(isUpperL2, side), station);
    if (!isHeroFrontCol) {
        addStandardColumnFrontFace(parts, cz, px, pz, side, floorY, faceZ, uv, panelTarget, station);
    }
    addColumnTrackSideFixture(ctx, px, pz, side, floorY, isHeroFrontCol);

    if (allowColumnBench(cz, pz, isUpperL2, stationMinCz) && !isPointNearAnyLinkOnFloor(cz, pz, floorY, 1.5)) {
        pushInwardColumnBench(parts, benchPlacements, side, pz, floorY);
    }
}

function shouldSkipPlatformColumn(cz, side, pz, isUpperL2, allOpenings, station) {
    const floorY = isUpperL2 ? Y_L2 : Y_L3;
    if (station.isReplacedByStructuralPier(cz, side, pz, floorY)) return true;
    const px = side * PILLAR_X;
    return overlapsAnyOpening(px - 0.65, px + 0.65, pz - 0.75, pz + 0.75, allOpenings, 0.25);
}

const BIN_FACING_ROT_Y = new Map([
    ['+x', Math.PI / 2],
    ['-x', -Math.PI / 2],
    ['-z', Math.PI],
    ['+z', 0],
]);

// Authentic 1080p HK MTR rectangular brushed-stainless litter bin (p_32 / p_44):
// 0.36 m deep x 0.58 m wide x 0.82 m tall, recessed 0.10 m black plinth, chamfered slanted stainless hood w/ dark litter slot,
// crisp horizontal mid-seam, and twin white 請勿飲食 / 請勿吸煙 stickers from platformHdSigns [0.625, 0.625, 0.75, 0.75]
export function addMtrRectangularStainlessBin(parts, x, floorY, z, facing = '+x') {
    const isX = facing === '+x' || facing === '-x';
    const rotY = BIN_FACING_ROT_Y.get(facing) ?? Math.PI / 2;
    const place = (geom) => (rotY === 0 ? geom : geom.rotateY(rotY)).translate(x, floorY, z);
    const hoodTilt = 0.16;

    // Recessed 0.10 m matte-black base plinth + crisp dark horizontal mid-seam + deep dark recessed top litter slot
    parts.plinth.push(
        place(new THREE.BoxGeometry(0.52, 0.1, 0.3).translate(0, 0.05, 0)),
        place(new THREE.BoxGeometry(0.576, 0.012, 0.356).translate(0, 0.44, 0)),
        place(new THREE.BoxGeometry(0.45, 0.024, 0.17).rotateX(hoodTilt).translate(0, 0.772, 0.02)),
    );
    // Two-tier bright brushed-stainless rectangular cabinet + slanted hood backing & cheeks
    parts.brushedStainless.push(
        place(new THREE.BoxGeometry(0.58, 0.336, 0.36).translate(0, 0.268, 0)),
        place(new THREE.BoxGeometry(0.58, 0.296, 0.36).translate(0, 0.592, 0)),
        place(new THREE.BoxGeometry(0.576, 0.08, 0.11).translate(0, 0.78, -0.125)),
        place(new THREE.BoxGeometry(0.06, 0.072, 0.356).rotateX(hoodTilt).translate(-0.258, 0.768, 0)),
        place(new THREE.BoxGeometry(0.06, 0.072, 0.356).rotateX(hoodTilt).translate(0.258, 0.768, 0)),
    );
    // Crisp chamfered slanted stainless hood rim & lower kick trim
    parts.steel.push(
        place(new THREE.BoxGeometry(0.582, 0.012, 0.362).translate(0, 0.106, 0)),
        place(new THREE.BoxGeometry(0.582, 0.014, 0.018).translate(0, 0.742, 0.176)),
        place(new THREE.BoxGeometry(0.576, 0.022, 0.12).rotateX(hoodTilt).translate(0, 0.808, -0.11)),
        place(new THREE.BoxGeometry(0.576, 0.022, 0.065).rotateX(hoodTilt).translate(0, 0.758, 0.145)),
        place(new THREE.BoxGeometry(0.065, 0.024, 0.22).rotateX(hoodTilt).translate(-0.255, 0.784, 0.02)),
        place(new THREE.BoxGeometry(0.065, 0.024, 0.22).rotateX(hoodTilt).translate(0.255, 0.784, 0.02)),
    );
    // Twin white 請勿飲食 / 請勿吸煙 stickers centered 1:1 on upper front stainless cabinet panel
    parts.platformHdSigns.push(
        place(createVerticalQuad(0, 0.592, 0.184, 0.24, 0.24, '+z', [0.625, 0.625, 0.75, 0.75])),
    );
    addContactShadow(parts, x, z, isX ? 0.36 : 0.58, isX ? 0.58 : 0.36, 0.18, floorY);
}

// Shared 5 real, grounded, collided platform bins matching PLATFORM_BINS in layout.js (p_18/19, p_30/hd_20, p_32, p_44)
const DEFAULT_PLATFORM_BINS = [
    { cz: -1, floorY: Y_L2, x: -2.62, z: 7.55, kind: 'cylinder', rotY: 0 },
    { cz: 3, floorY: Y_L2, x: -2.6, z: -8, kind: 'rectangular', facing: '+x' },
    { cz: -3, floorY: Y_L3, x: 3.3, z: 8.82, kind: 'cylinder', rotY: 0 },
    { cz: -1, floorY: Y_L3, x: -2.7, z: -6.2, kind: 'recycling', rotY: Math.PI / 2 },
    { cz: 3, floorY: Y_L3, x: -2.6, z: -8, kind: 'rectangular', facing: '+x' },
];

function binMatchesFloor(bin, floorY, isUpperL2) {
    if (typeof bin.floorY === 'number') return Math.abs(bin.floorY - floorY) < 0.1;
    if (bin.floor === 'L2') return isUpperL2;
    if (bin.floor === 'L3') return !isUpperL2;
    return false;
}

function resolveBinFacing(bin) {
    if (bin.facing) return bin.facing;
    if (bin.rotY === -Math.PI / 2) return '-x';
    if (bin.rotY === Math.PI) return '-z';
    if (bin.rotY === 0) return '+z';
    return '+x';
}

function addPlatformBins(ctx, floorY, isUpperL2) {
    const { group, parts, cz, resources, station } = ctx;
    const { models } = resources;
    const bins = station?.platformBins || DEFAULT_PLATFORM_BINS;
    for (const bin of bins) {
        if (bin.cz !== cz || !binMatchesFloor(bin, floorY, isUpperL2)) continue;
        const binKind = String(bin.kind || bin.type || 'cylinder');
        if (binKind.includes('rect')) {
            addMtrRectangularStainlessBin(parts, bin.x, floorY, bin.z, resolveBinFacing(bin));
        } else if (binKind.includes('recycl')) {
            addClonedModel(group, models.recyclingBin, bin.x, floorY, bin.z, bin.rotY ?? Math.PI / 2);
            addContactShadow(parts, bin.x, bin.z, 0.44, 1.04, 0.2, floorY);
        } else {
            addClonedModel(group, models.trashBinStainless || models.trashBin, bin.x, floorY, bin.z, bin.rotY ?? 0);
            addContactShadow(parts, bin.x, bin.z, 0.38, 0.38, 0.18, floorY);
        }
    }
}

function addPlatformFurnitureExtras(ctx, floorY, isUpperL2) {
    const { parts, archetype } = ctx;
    if (archetype === 'station_hero' && !isUpperL2) {
        addHeroPlatformExtras(ctx, floorY);
        addHelpLineHangingFlag(parts, PILLAR_X, 0, 1, floorY);
    }
    addPlatformBins(ctx, floorY, isUpperL2);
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
    addPlatformFurnitureExtras(ctx, floorY, isUpperL2);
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

const SIDE_EXIT_SIGN_ARCHETYPES = new Set(['station_north_mid', 'station_south_gates']);
const LIFT_APPROACH_CZS = new Set([-3, -2, 0, 1]);

function addMidPlatformLiftSigns(group, extra, cz, floorY, isUpperL2, levelTransferEast) {
    // 1080p-exact Lift wayfinding: arrowless in open lift vestibules at cz = -1 (L2 lz=+7, L3 lz=-7, p_19/p_31), directional ↑ approaching
    if (cz === -1 && extra.liftNoArrow) {
        const liftVestibuleZ = isUpperL2 ? 7 : -7;
        addClonedModel(group, extra.liftNoArrow, -4.72, floorY + 2.6, liftVestibuleZ, 0);
        addClonedModel(group, extra.liftNoArrow, 4.72, floorY + 2.6, liftVestibuleZ, 0);
        return;
    }
    if (LIFT_APPROACH_CZS.has(cz) && extra.lift) {
        const liftRot = cz >= 0 ? 0 : Math.PI;
        addClonedModel(group, extra.lift, -4.72, floorY + 2.6, -0.8, liftRot);
        addClonedModel(group, extra.lift, 4.72, floorY + 2.6, -0.8, liftRot);
        return;
    }
    if (cz === -4) return;
    if (extra.exitEscStair) addClonedModel(group, extra.exitEscStair, -4.72, floorY + 2.6, -0.8, 0);
    // Skip East transfer sign at z=-0.8 on cz=2 (would point into Zone 4 solid East wall)
    if (cz !== 2 && levelTransferEast) addClonedModel(group, levelTransferEast, 4.72, floorY + 2.6, -0.8, 0);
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

    // Skip center z=-4 pair at North End (cz=-4) and Lift Core (station_core) so signs are never buried inside Lift Core or obstructing Zone 1
    if (cz !== stationMinCz && archetype !== 'station_core' && !overlapsAnyOpening(-1.8, 1.8, -4.4, -3.6, ceilOpenings)) {
        addClonedModel(group, westSign, -0.96, floorY + 2.6, -4, 0);
        addClonedModel(group, eastSign, 0.96, floorY + 2.6, -4, 0);
    }
    // Omit z=-8.0 outer aisle signs at North End (cz=stationMinCz) to avoid overlapping North Headwall Driver CCTV hoods (C11/P14)
    if (cz !== stationMinCz) {
        addClonedModel(group, eastSign, 4.72, floorY + 2.6, -8, 0);
        addClonedModel(group, westSign, -4.72, floorY + 2.6, -8, 0);
    }

    const levelTransferWest = isUpperL2 ? (extra.lowerPlatformWest || extra.lowerPlatform) : (extra.upperPlatformWest || extra.upperPlatform);
    const levelTransferEast = isUpperL2 ? (extra.lowerPlatformEast || extra.lowerPlatform) : (extra.upperPlatformEast || extra.upperPlatform);
    addMidPlatformLiftSigns(group, extra, cz, floorY, isUpperL2, levelTransferEast);

    if (SIDE_EXIT_SIGN_ARCHETYPES.has(archetype)) {
        addClonedModel(group, extra.exitEscStair || signs[4], -4.72, floorY + 2.6, 4.4, 0);
        addClonedModel(group, levelTransferEast || signs[5], 4.72, floorY + 2.6, 4.4, 0);
    }
    // Zone 1 Car 1 North L3 (hd_16/hd_17): cleanly spaced (±4.02 & ±5.30) [出 EXIT][esc][stair] + upperPlatform (1 Tsuen Wan / 3 Tiu Keng Leng)
    if (cz === stationMinCz && !isUpperL2) {
        addClonedModel(group, extra.exitEscStair || signs[4], 4.02, floorY + 2.58, -2.7, 0);
        addClonedModel(group, levelTransferEast || eastSign, 5.3, floorY + 2.58, -2.7, 0);
        addClonedModel(group, extra.exitEscStair || signs[4], -4.02, floorY + 2.58, -2.7, 0);
        addClonedModel(group, levelTransferWest || westSign, -5.3, floorY + 2.58, -2.7, 0);
    }
    // Zone 4 South L2 (p_09, p_07, p_10): flanking dual-sided Central ② / Whampoa ④ lower-platform transfer signs at South entrance (sz = +10.1 ONLY)
    if (cz === 2 && isUpperL2 && levelTransferWest && levelTransferEast) {
        addClonedModel(group, levelTransferWest, -4.35, floorY + 2.58, 10.1, 0);
        addClonedModel(group, levelTransferEast, 4.35, floorY + 2.58, 10.1, 0);
    }
}

const EXTRA_MONITOR_CZS = new Set([-2, 2, 4]);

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
