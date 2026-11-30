import * as THREE from 'three';
import { CHUNK_SIZE } from '../../constants.js';
import {
    CEILING_HEIGHT,
    HALF_CHUNK,
    MOSAIC_TILE,
    PILLAR_SIZE_X,
    PILLAR_SIZE_Z,
    PILLAR_X,
    PILLAR_Z_POSITIONS,
    PLATFORM_HALF_WIDTH,
    PSD_BAY_WIDTH,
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
    addThreeBarPillarRail,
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

function addRecessedCeilingDownlight(parts, x, y, z, lit) {
    parts.steel.push(new THREE.CylinderGeometry(0.09, 0.09, 0.012, 10).translate(x, y - 0.004, z));
    const disc = new THREE.CircleGeometry(0.068, 10).rotateX(Math.PI / 2).translate(x, y - 0.019, z);
    parts[lit ? 'lightPanel' : 'soffitPlain'].push(disc);
}

// Brushed-stainless lintel plaque, tall right-jamb black-glass red-LED indicator panel & left-jamb silver cover on BOTH L2 (+Z, p_19) & L3 (-Z, p_31)
function addLiftJambAndLintelHardware(parts, floorY, faceZ, isUpperL2) {
    const liftSign = isUpperL2 ? 1 : -1;
    const facing = isUpperL2 ? '+z' : '-z';
    const rightJambX = liftSign * 0.83;
    const leftJambX = -liftSign * 0.83;

    if (isUpperL2) {
        // Seamless brushed-stainless fascia cover over legacy LED recess + compact brushed-silver L2 plaque centered directly on lintel
        parts.brushedStainless.push(
            new THREE.BoxGeometry(0.54, 0.18, 0.022).translate(0, floorY + 2.295, faceZ + 0.126),
        );
        parts.platformHdSigns.push(
            createVerticalQuad(0, floorY + 2.33, faceZ + 0.146, 0.24, 0.12, '+z', [0.625, 0.5625, 0.75, 0.625]),
        );
    }

    // Tall vertical black-glass red-LED floor+call indicator panel mounted flush on viewer's RIGHT stainless jamb (cleanly stepped layers, p_19, p_31)
    parts.steel.push(new THREE.BoxGeometry(0.126, 0.63, 0.012).translate(rightJambX, floorY + 1.42, faceZ + liftSign * 0.116));
    parts.plinth.push(new THREE.BoxGeometry(0.114, 0.61, 0.012).translate(rightJambX, floorY + 1.42, faceZ + liftSign * 0.128));
    parts.psdGlass.push(createVerticalQuad(rightJambX, floorY + 1.42, faceZ + liftSign * 0.142, 0.11, 0.6, facing));
    for (const [dx, dy] of [
        [-0.018, 1.62],
        [0, 1.62],
        [0.018, 1.62],
        [-0.01, 1.585],
        [0.01, 1.585],
        [0, 1.51],
    ]) {
        parts.escalatorRedLed.push(
            new THREE.BoxGeometry(0.01, 0.01, 0.004).translate(rightJambX + dx, floorY + dy, faceZ + liftSign * 0.148),
        );
    }
    parts.escalatorRedLed.push(
        new THREE.BoxGeometry(0.03, 0.03, 0.004).translate(rightJambX, floorY + 1.22, faceZ + liftSign * 0.148),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.018, 0.018, 0.006).translate(rightJambX, floorY + 1.22, faceZ + liftSign * 0.155),
        // Small square brushed-silver service cover trim on viewer's LEFT stainless jamb above hall-call plate (p_18, p_19, p_31)
        new THREE.BoxGeometry(0.118, 0.118, 0.008).translate(leftJambX, floorY + 1.54, faceZ + liftSign * 0.114),
    );
    parts.brushedStainless.push(
        new THREE.BoxGeometry(0.106, 0.106, 0.01).translate(leftJambX, floorY + 1.54, faceZ + liftSign * 0.123),
    );
}

// 1080p-exact Mong Kok Through-Car 3-Level Lift Surround: L2 opens SOUTH (+Z, p_19), L3 opens NORTH (-Z, p_31, hd_21)
function addPlatformLiftSurround(parts, floorY, isUpperL2, lit) {
    const liftSign = isUpperL2 ? 1 : -1;
    const faceZ = liftSign * 5.845;
    const facing = isUpperL2 ? '+z' : '-z';
    // Facing the lift doors: Glass+3-stripe flank is ALWAYS on viewer's LEFT; Crimson Priority directory is ALWAYS on viewer's RIGHT!
    const leftX = -liftSign * 1.42;
    const rightX = liftSign * 1.42;
    const priorityUv = isUpperL2 ? [1 / 3, 0, 2 / 3, 1] : [2 / 3, 0, 1, 1];

    // Full-width pale milky frosted sage-mint glass upper transom spanning doors & both flanks (exact p_18, p_19, p_31!)
    parts.liftFrostedMint.push(
        createVerticalQuad(0, floorY + 2.74, faceZ + liftSign * 0.018, 4.02, 0.56, facing),
    );
    // Left flank: CLEAR reflective glass window revealing dark recessed lift shaft interior + vertical shaft guide rails + 3 slim crimson stripes (p_19, p_31)
    parts.tunnelConcrete.push(
        createVerticalQuad(leftX, floorY + 1.28, faceZ - liftSign * 0.008, 1.12, 2.36, facing),
    );
    parts.pewterBeam.push(
        new THREE.BoxGeometry(0.06, 2.32, 0.014).translate(leftX - 0.34, floorY + 1.28, faceZ - liftSign * 0.002),
        new THREE.BoxGeometry(0.06, 2.32, 0.014).translate(leftX + 0.34, floorY + 1.28, faceZ - liftSign * 0.002),
        new THREE.BoxGeometry(1.06, 0.04, 0.014).translate(leftX, floorY + 0.92, faceZ - liftSign * 0.002),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(1.06, 0.14, 0.018).translate(leftX, floorY + 0.07, faceZ - liftSign * 0.002),
    );
    parts.psdGlass.push(
        createVerticalQuad(leftX, floorY + 1.28, faceZ + liftSign * 0.022, 1.12, 2.36, facing),
    );
    for (const stripeY of [1.02, 1.09, 1.16]) {
        parts.redMosaic.push(
            new THREE.BoxGeometry(1.08, 0.026, 0.012).translate(leftX, floorY + stripeY, faceZ + liftSign * 0.028),
        );
    }
    // Right flank: Level-specific crimson "優先使用 Priority" + sleek white L1/L2/L3 directory panel flush beneath y=2.46 transom rail
    parts.liftPriorityPanel.push(
        createVerticalQuad(rightX, floorY + 1.28, faceZ + liftSign * 0.018, 1.12, 2.36, facing, priorityUv),
    );

    // Brushed-stainless mullions, flush upper transom rail & cylindrical bottom bumper rails (NO extra horizontal mid-bars!)
    parts.steel.push(
        new THREE.BoxGeometry(0.044, 2.94, 0.04).translate(-2, floorY + 1.48, faceZ + liftSign * 0.02),
        new THREE.BoxGeometry(0.044, 2.94, 0.04).translate(-0.84, floorY + 1.48, faceZ + liftSign * 0.02),
        new THREE.BoxGeometry(0.044, 2.94, 0.04).translate(0.84, floorY + 1.48, faceZ + liftSign * 0.02),
        new THREE.BoxGeometry(0.044, 2.94, 0.04).translate(2, floorY + 1.48, faceZ + liftSign * 0.02),
        new THREE.BoxGeometry(4.06, 0.048, 0.038).translate(0, floorY + 2.46, faceZ + liftSign * 0.018),
        new THREE.BoxGeometry(4.06, 0.044, 0.038).translate(0, floorY + 2.96, faceZ + liftSign * 0.018),
        new THREE.CylinderGeometry(0.02, 0.02, 1.04, 8).rotateZ(Math.PI / 2).translate(leftX, floorY + 0.14, faceZ + liftSign * 0.068),
        new THREE.CylinderGeometry(0.02, 0.02, 1.04, 8).rotateZ(Math.PI / 2).translate(rightX, floorY + 0.14, faceZ + liftSign * 0.068),
    );
    parts.plinth.push(
        new THREE.PlaneGeometry(1.62, 0.26).rotateX(-Math.PI / 2).translate(0, floorY + 0.008, liftSign * 6.01),
    );

    addLiftJambAndLintelHardware(parts, floorY, faceZ, isUpperL2);

    if (isUpperL2) {
        // Crimson Priority floor mat aligned cleanly beside right-jamb tactile stem (X[-0.07..+0.71], ZERO overlap with x = +0.92 stem or +7.35 cross-tactile, p_19!)
        parts.platformExtraSigns.push(
            createFloorDecalQuad(0.32, floorY + 0.007, 6.55, 0.78, 0.78, [0.5, 0.5, 0.75, 0.75], 0),
        );
        // Slim flush warm-beige vestibule ceiling surround (lz = +5.85..+6.43, y = floorY + 2.96) housing 2 warm round downlights directly over doorway (p_19)
        parts.soffit.push(new THREE.BoxGeometry(4.1, 0.04, 0.58).translate(0, floorY + 2.98, 6.14));
        for (const dx of [-0.72, 0.72]) {
            addRecessedCeilingDownlight(parts, dx, floorY + 2.96, 6.18, lit);
        }
        return;
    }

    // L3 North lift vestibule: clean terrazzo + charcoal tactile stem (NO red floor decal, NO floating silver L3 badge!)
    for (const dx of [-0.72, 0.72]) {
        for (const dz of [-6.35, -7.25]) {
            addRecessedCeilingDownlight(parts, dx, floorY + SOFFIT_BOTTOM, dz, lit);
        }
    }
}

// 1080p-exact L2 North Core 3-tier pale frosted sage-mint glass + 4-panel brushed-stainless bulkhead & flush canopy soffit (p_20b, hd_09)
function addL2NorthMachineryBulkhead(group, parts, models, floorY, lit) {
    const faceZ = -5.84;
    const panelCenters = [-1.5225, -0.5075, 0.5075, 1.5225];
    const seamXs = [-1.015, 0, 1.015];

    // Lower 0.64m & upper 0.48m 4-bay pale milky frosted sage-mint glass bands (4.06 m wide) + 4 gleaming vertical brushed-stainless panels
    parts.liftFrostedMint.push(
        createVerticalQuad(0, floorY + 0.47, faceZ - 0.028, 4.06, 0.64, '-z'),
        createVerticalQuad(0, floorY + 2.72, faceZ - 0.028, 4.06, 0.48, '-z'),
    );
    for (const px of panelCenters) {
        parts.brushedStainless.push(new THREE.BoxGeometry(0.998, 1.66, 0.055).translate(px, floorY + 1.63, faceZ - 0.008));
    }
    for (const sx of seamXs) {
        parts.plinth.push(new THREE.BoxGeometry(0.016, 1.66, 0.02).translate(sx, floorY + 1.63, faceZ - 0.036));
        parts.steel.push(
            new THREE.BoxGeometry(0.032, 0.64, 0.072).translate(sx, floorY + 0.47, faceZ - 0.014),
            new THREE.BoxGeometry(0.032, 0.48, 0.072).translate(sx, floorY + 2.72, faceZ - 0.014),
        );
    }
    parts.steel.push(
        new THREE.BoxGeometry(4.1, 0.048, 0.084).translate(0, floorY + 0.8, faceZ - 0.014),
        new THREE.BoxGeometry(4.1, 0.048, 0.084).translate(0, floorY + 2.47, faceZ - 0.014),
        new THREE.BoxGeometry(4.1, 0.045, 0.084).translate(0, floorY + 2.96, faceZ - 0.014),
        // Grounded full-width brushed-stainless bottom bumper rail with 4 vertical floor legs & end returns (no floating cylinder!)
        new THREE.CylinderGeometry(0.022, 0.022, 3.98, 8).rotateZ(Math.PI / 2).translate(0, floorY + 0.16, faceZ - 0.078),
    );
    for (const lx of [-1.88, -0.68, 0.68, 1.88]) {
        parts.steel.push(
            new THREE.CylinderGeometry(0.018, 0.018, 0.16, 8).translate(lx, floorY + 0.08, faceZ - 0.078),
            new THREE.CylinderGeometry(0.036, 0.04, 0.012, 10).translate(lx, floorY + 0.006, faceZ - 0.078),
        );
    }
    for (const endX of [-1.99, 1.99]) {
        parts.steel.push(
            new THREE.CylinderGeometry(0.02, 0.02, 0.08, 8).rotateX(Math.PI / 2).translate(endX, floorY + 0.16, faceZ - 0.039),
        );
    }

    // Slim flush warm-beige vestibule surround (lz = -6.43..-5.85, y = floorY + 2.96) w/ 1 warm downlight (+X) + 1 round cream detector (-X) (p_20b)
    parts.soffit.push(new THREE.BoxGeometry(4.1, 0.04, 0.58).translate(0, floorY + 2.98, -6.14));
    addRecessedCeilingDownlight(parts, 0.72, floorY + 2.96, -6.18, lit);
    parts.whiteEnamel.push(
        new THREE.CylinderGeometry(0.072, 0.076, 0.014, 12).translate(-0.72, floorY + 2.953, -6.18),
        new THREE.CylinderGeometry(0.052, 0.056, 0.016, 12).translate(-0.72, floorY + 2.928, -6.18),
    );
    parts.ceilingGroove.push(
        new THREE.CylinderGeometry(0.058, 0.058, 0.01, 12).translate(-0.72, floorY + 2.941, -6.18),
    );

    // Centered portable evaporative air cooler inside widened 1.22 m yellow floor tape outline (p_20b)
    addClonedModel(group, models.airCooler, 0, floorY, -6.32, Math.PI);
    addContactShadow(parts, 0, -6.32, 0.72, 0.48, 0.26, floorY);
    parts.stairYellow.push(
        new THREE.BoxGeometry(1.22, 0.004, 0.024).translate(0, floorY + 0.005, -6.62),
        new THREE.BoxGeometry(0.024, 0.004, 0.62).translate(-0.61, floorY + 0.005, -6.32),
        new THREE.BoxGeometry(0.024, 0.004, 0.62).translate(0.61, floorY + 0.005, -6.32),
    );
}

// 1080p-exact L3 Glazed Lift Rear Shaft Wall at lz = +0.20 (X[-2.05, +2.05], hd_23 / p_33):
// Frosted mint lower band (0.14..0.72), dark reflective architectural glass (0.72..2.46) w/ shaft guide rails, 3 crimson stripes & stainless mullions, frosted mint transom (2.46..3.00)
function addL3GlazedLiftRearWall(parts, floorY, lit) {
    const rearZ = 0.2;
    parts.plinth.push(new THREE.BoxGeometry(4.1, 0.14, 0.044).translate(0, floorY + 0.07, rearZ));
    parts.liftFrostedMint.push(
        createVerticalQuad(0, floorY + 0.43, rearZ + 0.018, 4.02, 0.58, '+z'),
        createVerticalQuad(0, floorY + 2.73, rearZ + 0.018, 4.02, 0.54, '+z'),
    );
    // Dark recessed lift shaft interior + vertical steel guide rails visible behind clear reflective glass (zero milky white glare!)
    parts.tunnelConcrete.push(
        createVerticalQuad(0, floorY + 1.59, rearZ - 0.008, 4.02, 1.74, '+z'),
    );
    for (const rx of [-1.45, -0.42, 0.42, 1.45]) {
        parts.pewterBeam.push(new THREE.BoxGeometry(0.06, 1.7, 0.014).translate(rx, floorY + 1.59, rearZ - 0.002));
    }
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
    // 3 recessed round ceiling downlights in front of glazed South rear wall of L3 Lift (hd_23)
    for (const dx of [-1.2, 0, 1.2]) {
        addRecessedCeilingDownlight(parts, dx, floorY + SOFFIT_BOTTOM, 0.75, lit);
    }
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
        addL2NorthMachineryBulkhead(group, parts, models, floorY, lit);
    } else {
        // Slim shortened 4.10 x 6.0 m L3 Lift Core (X[-2.05, +2.05], lz[-5.8, +0.2]) + flush 22 mm grey-mosaic West flank niche (X[-3.05, -2.05], p_32b/hd_22)
        parts.greyMosaic.push(
            createMosaicBox(0, floorY + CEILING_HEIGHT / 2, -2.82, coreW, CEILING_HEIGHT, 5.96, MOSAIC_TILE),
            createMosaicBox(-2.55, floorY + CEILING_HEIGHT / 2, -2.82, 1, CEILING_HEIGHT, 5.96, MOSAIC_TILE),
        );
        parts.plinth.push(
            new THREE.BoxGeometry(coreW + 0.04, 0.15, 5.98).translate(0, floorY + 0.075, -2.82),
            new THREE.BoxGeometry(1, 0.15, 5.98).translate(-2.57, floorY + 0.075, -2.82),
        );
        addContactShadow(parts, 0, -2.8, coreW, 6, 0.45, floorY);
        addContactShadow(parts, -2.55, -2.8, 1, 6, 0.3, floorY);
        for (const cxSign of [-1, 1]) {
            parts.steel.push(
                new THREE.BoxGeometry(0.042, SOFFIT_BOTTOM, 0.042).translate(cxSign * coreHalfW, floorY + SOFFIT_BOTTOM / 2, -5.8),
            );
        }
        parts.steel.push(
            new THREE.BoxGeometry(0.038, SOFFIT_BOTTOM, 0.038).translate(-3.05, floorY + SOFFIT_BOTTOM / 2, -5.8),
            new THREE.BoxGeometry(0.038, SOFFIT_BOTTOM, 0.038).translate(-3.05, floorY + SOFFIT_BOTTOM / 2, 0.16),
        );
        addL3GlazedLiftRearWall(parts, floorY, lit);
        // Sync BOTH L3 Lift Lobby evaporative air coolers visually at (±3.30, Y_L3, -8.88) matching layout.js colliders & hd_21
        for (const side of [-1, 1]) {
            const cx = side * PILLAR_X;
            addClonedModel(group, models.airCooler, cx, floorY, -8.88, Math.PI);
            addContactShadow(parts, cx, -8.88, 0.72, 0.54, 0.24, floorY);
        }
    }

    // Through-car 3-level KONE passenger lift: L2 opens SOUTH (+Z, p_18/p_19), L3 opens NORTH (-Z, p_31)
    parts.liftDoors.push(createVerticalQuad(0, floorY + 1.08, liftSign * 5.875, 1.44, 2.16, isUpperL2 ? '+z' : '-z'));
    const liftPanelModel = isUpperL2
        ? (models.liftPanelPlatformL2 || models.liftPanelPlatform || models.liftPanel)
        : (models.liftPanelPlatform || models.liftPanel);
    addClonedModel(group, liftPanelModel, 0, floorY, liftSign * 5.845, liftRotY);
    addPlatformLiftSurround(parts, floorY, isUpperL2, lit);

    // Visual Help Line synced to slim East Lift Core wall (+2.07, -1.2) matching getPhoneSpot(0, -1)
    addClonedModel(group, models.phone, coreHalfW + 0.02, floorY + 1.44, -1.2, Math.PI / 2);
}

function addHeroPlatformExtras(ctx, floorY) {
    const { group, resources } = ctx;
    const { models } = resources;

    addClonedModel(group, models.ceilingMonitor, 3.92, floorY + 2.66, -2.1, 0);
    // Track-facing Help Line + Emergency Train Stop safety clusters on platform columns
    addClonedModel(group, models.phone, PILLAR_X + PILLAR_SIZE_X / 2 + 0.008, floorY + 1.15, 0, Math.PI / 2);
    addClonedModel(group, models.phone, -PILLAR_X - PILLAR_SIZE_X / 2 - 0.008, floorY + 1.15, -8, -Math.PI / 2);
}

function addPillarWifiBadgeOnly(parts, px, faceZ, sign, floorY, badgeY = 2.28) {
    const facing = sign > 0 ? '+z' : '-z';
    parts.steel.push(new THREE.BoxGeometry(0.22, 0.24, 0.008).translate(px, floorY + badgeY, faceZ + sign * 0.004));
    parts.pillarPanels.push(
        createVerticalQuad(px, floorY + badgeY, faceZ + sign * 0.016, 0.2, 0.22, facing, [0.5, 0, 0.75, 0.5]),
    );
}

function addPillarTwinGreySwitches(parts, px, faceZ, sign, floorY, switchY = 1.82) {
    parts.plinth.push(new THREE.BoxGeometry(0.195, 0.092, 0.007).translate(px, floorY + switchY, faceZ + sign * 0.004));
    parts.baffle.push(
        new THREE.BoxGeometry(0.072, 0.072, 0.014).translate(px - 0.052, floorY + switchY, faceZ + sign * 0.012),
        new THREE.BoxGeometry(0.072, 0.072, 0.014).translate(px + 0.052, floorY + switchY, faceZ + sign * 0.012),
    );
}

function addPillarWifiAndSwitch(parts, px, faceZ, sign, floorY) {
    addPillarWifiBadgeOnly(parts, px, faceZ, sign, floorY, 2.28);
    addPillarTwinGreySwitches(parts, px, faceZ, sign, floorY, 1.82);
}

// Compact authentic tiny switches on L2 cz=-1 North pillars (p_20b) — NO red alarms!
function addL2CoreNorthSwitches(parts, px, faceZ, side, floorY) {
    if (side > 0) {
        // NE (+3.3, -8): 1 centered dark dual-gang switch at y = 2.25
        parts.plinth.push(new THREE.BoxGeometry(0.13, 0.074, 0.016).translate(px, floorY + 2.25, faceZ - 0.008));
        parts.pewterBeam.push(
            new THREE.BoxGeometry(0.032, 0.038, 0.012).translate(px - 0.028, floorY + 2.25, faceZ - 0.018),
            new THREE.BoxGeometry(0.032, 0.038, 0.012).translate(px + 0.028, floorY + 2.25, faceZ - 0.018),
        );
        return;
    }
    // NW (-3.3, -8): 3 horizontal tiny boxes at y = 2.25 + low plate at y = 0.35
    for (const dx of [-0.14, 0, 0.14]) {
        parts.steel.push(new THREE.BoxGeometry(0.064, 0.064, 0.016).translate(px + dx, floorY + 2.25, faceZ - 0.008));
        parts.pewterBeam.push(new THREE.BoxGeometry(0.034, 0.034, 0.01).translate(px + dx, floorY + 2.25, faceZ - 0.017));
    }
    parts.steel.push(new THREE.BoxGeometry(0.11, 0.08, 0.012).translate(px, floorY + 0.35, faceZ - 0.006));
    parts.plinth.push(new THREE.BoxGeometry(0.046, 0.038, 0.008).translate(px, floorY + 0.35, faceZ - 0.013));
}

function addTinyWhiteSwitch(parts, px, faceZ, sign, floorY, switchY = 1.48) {
    parts.whiteEnamel.push(
        new THREE.BoxGeometry(0.086, 0.086, 0.014).translate(px, floorY + switchY, faceZ + sign * 0.007),
    );
    parts.soffitPlain.push(
        new THREE.BoxGeometry(0.024, 0.036, 0.01).translate(px, floorY + switchY, faceZ + sign * 0.015),
    );
}

// Slim vertical white surface conduit pipe down North face of L3 cz=-1 North pillars (p_31)
function addVerticalSurfaceConduit(parts, x, z, floorY) {
    const pipeH = SOFFIT_BOTTOM - 0.14;
    parts.whiteEnamel.push(
        new THREE.CylinderGeometry(0.014, 0.014, pipeH, 8).translate(x, floorY + 0.14 + pipeH / 2, z),
    );
    for (const cy of [0.65, 1.55, 2.45]) {
        parts.steel.push(new THREE.BoxGeometry(0.042, 0.02, 0.028).translate(x, floorY + cy, z + 0.004));
    }
}

// 1080p-exact compact square black hanging Help Point "?" cube with white B&W speaking-head+question pictogram (p_19, p_20b, p_29, p_36, hd_04, hd_27)
function addHelpPointCubeAt(parts, fx, fy, fz, floorY) {
    const uv = [0.25, 0.625, 0.375, 0.75];
    const stemTop = floorY + SOFFIT_BOTTOM;
    const stemBot = fy + 0.14;
    const stemH = Math.max(0.08, stemTop - stemBot);
    parts.plinth.push(
        new THREE.CylinderGeometry(0.012, 0.012, stemH, 6).translate(fx, stemBot + stemH / 2, fz),
        new THREE.BoxGeometry(0.28, 0.28, 0.08).translate(fx, fy, fz),
    );
    parts.platformHdSigns.push(
        createVerticalQuad(fx, fy, fz + 0.048, 0.25, 0.25, '+z', uv),
        createVerticalQuad(fx, fy, fz - 0.048, 0.25, 0.25, '-z', uv),
    );
}

function addHelpLineHangingFlag(parts, px, pz, side, floorY) {
    addHelpPointCubeAt(parts, px + side * 0.52, floorY + 2.66, pz, floorY);
}

const PILLAR_HD_POSTERS = [
    ['platformHdSigns', [0, 0.75, 0.25, 1]], // 隨時為你提供協助 We're here to help (2928 4220 + 鐵仔 — p_44)
    ['platformHdSigns', [0.25, 0.75, 0.5, 1]], // 緊握扶手 左右企穩 安全要緊 (p_27, hd_16)
    ['platformHdSigns', [0.5, 0.75, 0.75, 1]], // Modern blue-header 小心月台空隙 (p_01)
    ['platformExtraSigns', [0.5, 0.75, 0.75, 1]], // 列車緊急疏散篇 (hd_18, p_26)
];

function addCoreColumnPanels(parts, px, pz, side, floorY, isUpperL2, faceZ, benchPlacements) {
    // Mirror layout.js: L2 pz=-8 gets inward benches both sides; L3 pz=+8 gets East bench ONLY (NO West bench per hd_23!)
    const allowCoreBench = (isUpperL2 && pz < 0) || (!isUpperL2 && pz > 0 && side > 0);
    if (allowCoreBench) {
        pushInwardColumnBench(parts, benchPlacements, side, pz, floorY);
    }

    const outSign = pz < 0 ? -1 : 1;
    // Always read Mind the Gap from 'pillarPanels' on the inward core-facing side
    addFramedPanel(parts, px, floorY + 1.56, pz - outSign * faceZ, 0.48, 0.52, outSign < 0 ? '+z' : '-z', [0.5, 0.5, 0.75, 1], 0.02, 0.018, 'pillarPanels');

    if (isUpperL2) {
        if (pz < 0) {
            // L2 NW & NE (-Z) faces: bare crimson EXCEPT authentic tiny upper switches (NO red alarms, p_20b)
            addL2CoreNorthSwitches(parts, px, pz - faceZ, side, floorY);
            return;
        }
        // L2 SW & SE (+Z) South faces: 100% BARE crimson (p_18, p_19); SE carries 2 portrait (0.36x0.52m) blue-header posters on WEST (-X, inward) face
        if (side > 0) {
            const inwardX = px - PILLAR_SIZE_X / 2;
            addFramedPanel(parts, inwardX, floorY + 1.56, pz - 0.22, 0.36, 0.52, '-x', [0.5, 0.75, 0.75, 1], 0.016, 0.016, 'platformExtraSigns');
            addFramedPanel(parts, inwardX, floorY + 1.56, pz + 0.22, 0.36, 0.52, '-x', [0.5, 0.75, 0.75, 1], 0.016, 0.016, 'platformHdSigns');
        }
        return;
    }

    // L3 cz=-1: North pillars (±3.3, -8, p_31) get slim vertical white surface conduit pipe down North face
    if (pz < 0) {
        addVerticalSurfaceConduit(parts, px + side * 0.34, pz - faceZ - 0.016, floorY);
    }
    const [target, uv] = PILLAR_HD_POSTERS[side > 0 ? 0 : 3];
    addFramedPanel(parts, px, floorY + 1.56, pz + outSign * faceZ, 0.54, 0.54, outSign < 0 ? '-z' : '+z', uv, 0.02, 0.018, target);
    addPillarMicroFixtures(parts, px, pz + outSign * faceZ, outSign, floorY);
}

function addEndColumnNorthFace(parts, cz, px, side, floorY, isUpperL2, faceZ, station) {
    const northZ = 8 - faceZ;
    if (cz === station.stationMaxCz) {
        // L3 cz=+4 South Headwall columns: -Z North faces 100% BARE crimson (p_41b, p_42 — NO false 列車緊急疏散篇!)
        if (isUpperL2) {
            addFramedPanel(parts, px, floorY + 1.56, northZ, 0.56, 0.56, '-z', [0.5, 0.75, 0.75, 1], 0.022, 0.02, 'platformExtraSigns');
        }
        return;
    }
    if (isUpperL2 && cz === 0) {
        // L2 cz=0 South (±3.3, +8): East North face bare; West North face = orange FREE Wi-Fi above blue-header 小心月台空隙 (p_01)
        if (side < 0) {
            addFramedPanel(parts, px, floorY + 1.52, northZ, 0.56, 0.56, '-z', [0.5, 0.75, 0.75, 1], 0.022, 0.02, 'platformHdSigns');
            addPillarWifiBadgeOnly(parts, px, northZ, -1, floorY, 2.22);
        }
        return;
    }
    if (isUpperL2 && cz === 1 && side > 0) {
        // L2 cz=+1 pz=+8 East North face: bare crimson + tiny white switch (p_02)
        addTinyWhiteSwitch(parts, px, northZ, -1, floorY, 1.48);
        return;
    }
    if (!isUpperL2 && cz === -3 && side > 0) {
        // L3 cz=-3 pz=+8 East North face: 100% BARE crimson (p_28, hd_19)
        return;
    }
    if (!isUpperL2 && cz === 1 && side > 0) {
        // L3 cz=+1 pz=+8 East North face: blue safety poster (p_38)
        addFramedPanel(parts, px, floorY + 1.56, northZ, 0.56, 0.56, '-z', [0.5, 0.75, 0.75, 1], 0.022, 0.02, 'platformHdSigns');
        return;
    }
    addFramedPanel(parts, px, floorY + 1.56, northZ, 0.48, 0.52, '-z', [0.5, 0.5, 0.75, 1], 0.02, 0.018, 'pillarPanels');
}

function addEndColumnSouthFace(parts, cz, px, side, floorY, isUpperL2, faceZ, station) {
    const southZ = 8 + faceZ;
    if (isUpperL2 && cz === 1) {
        // L2 cz=+1 pz=+8: West = ← ① 往荃灣 (Col 0), East = ③ 往調景嶺 → (Col 1), clean, NO micro-fixtures (p_13, p_14)
        const uv = side < 0 ? [0, 0, 0.25, 1] : [0.25, 0, 0.5, 1];
        addFramedPanel(parts, px, floorY + 1.54, southZ, 0.62, 1.32, '+z', uv, 0.024, 0.022, 'pillarPanelsL2');
        return;
    }
    if (!isUpperL2 && cz === 1 && side < 0) {
        // L3 cz=+1 pz=+8 West: ← ② 往中環 + twin grey switches (NO Wi-Fi, NO red alarm, p_45)
        addFramedPanel(parts, px, floorY + 1.54, southZ, 0.62, 1.32, '+z', [0, 0, 0.25, 1], 0.024, 0.022, 'pillarPanels');
        addPillarTwinGreySwitches(parts, px, southZ, 1, floorY, 2.38);
        return;
    }
    if (cz === station.stationMinCz && side < 0) {
        // Zone 1 Car 1 North crimson column right of 2016 esc carries 緊握扶手 左右企穩 安全要緊 (p_27, hd_16)
        addFramedPanel(parts, px, floorY + 1.58, southZ, 0.56, 0.56, '+z', [0.25, 0.75, 0.5, 1], 0.022, 0.02, 'platformHdSigns');
    } else if ((cz + (side > 0 ? 1 : 0)) % 2 === 0) {
        const [target, uv] = PILLAR_HD_POSTERS[Math.abs(cz + (side > 0 ? 1 : 0)) % PILLAR_HD_POSTERS.length];
        addFramedPanel(parts, px, floorY + 1.58, southZ, 0.56, 0.56, '+z', uv, 0.022, 0.02, target);
    } else {
        // Always read MTR System Map from 'pillarPanels' on BOTH L2 and L3
        addFramedPanel(parts, px, floorY + 1.54, southZ, 0.54, 1.15, '+z', [0.75, 0, 1, 1], 0.022, 0.02, 'pillarPanels');
    }
    addPillarMicroFixtures(parts, px, southZ, 1, floorY);
}

function addEndColumnPanels(parts, cz, px, side, floorY, isUpperL2, faceZ, station) {
    addEndColumnNorthFace(parts, cz, px, side, floorY, isUpperL2, faceZ, station);
    addEndColumnSouthFace(parts, cz, px, side, floorY, isUpperL2, faceZ, station);
}

function addStandardColumnFrontFace(parts, cz, px, pz, side, floorY, isUpperL2, faceZ, uv, panelTarget, station) {
    // L2 cz=-3 NW (-3.3, -8): South face 100% BARE crimson (p_22)
    if (isUpperL2 && cz === -3 && pz === -8 && side < 0) return;
    // L3 cz=+1 pz=-8: both faces clean bare crimson (hd_27, p_36)
    if (!isUpperL2 && cz === 1 && pz === -8) return;
    // L3 Hero Thumbnail column (cz=+3, pz=-8 East, p_43/hd_26): bare crimson + orange FREE Wi-Fi (y=2.28) + twin grey switches (y=1.82)
    if (!isUpperL2 && cz === 3 && pz === -8 && side > 0) {
        addPillarWifiAndSwitch(parts, px, pz + faceZ, 1, floorY);
        return;
    }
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

function addStandardColumnNorthFace(parts, cz, px, pz, side, floorY, isUpperL2, faceZ, northUv, station) {
    // Zone 1 L3 North 2016 escalator right red pillar carries blue 緊握扶手 poster facing North ONLY (NO false Wi-Fi/switches, p_27, hd_16)
    if (cz === station.stationMinCz && pz === 0 && side < 0) {
        addFramedPanel(parts, px, floorY + 1.56, pz - faceZ, 0.56, 0.56, '-z', [0.25, 0.75, 0.5, 1], 0.022, 0.02, 'platformHdSigns');
        return;
    }
    // L3 cz=0 pz=-8 West (p_34b) & East (p_48): North faces 100% BARE crimson!
    if (!isUpperL2 && cz === 0 && pz === -8) return;
    // L3 cz=+1: pz=-8 both faces clean & pz=0 East -Z clean (hd_27, p_36, p_37)
    if (!isUpperL2 && cz === 1 && (pz === -8 || (pz === 0 && side > 0))) return;
    // L3 Hero Thumbnail column (cz=+3, pz=-8 East, p_44): 隨時為你提供協助 2928 4220 + 鐵仔 poster!
    if (!isUpperL2 && cz === 3 && pz === -8 && side > 0) {
        addFramedPanel(parts, px, floorY + 1.56, pz - faceZ, 0.58, 0.58, '-z', [0, 0.75, 0.25, 1], 0.022, 0.02, 'platformHdSigns');
        return;
    }
    addFramedPanel(parts, px, floorY + 1.54, pz - faceZ, 0.62, 1.32, '-z', northUv, 0.024, 0.022, 'pillarRoutesNorth');
}

const EMERGENCY_PHONE_CZS = new Set([-3, 0, 2, 3]);

function addStandaloneEmergencyStopButton(parts, px, pz, side, floorY, buttonY = 1.34) {
    const stopX = px + side * (PILLAR_SIZE_X / 2 + 0.018);
    parts.steel.push(new THREE.BoxGeometry(0.028, 0.31, 0.22).translate(stopX, floorY + buttonY, pz));
    parts.platformHdSigns.push(
        createVerticalQuad(stopX + side * 0.022, floorY + buttonY, pz, 0.2, 0.29, side > 0 ? '+x' : '-x', [0.3975, 0.5039, 0.4775, 0.6201]),
    );
}

function addColumnTrackSideFixture(ctx, px, pz, side, floorY, isUpperL2, isHeroFrontCol) {
    const { group, parts, cz, resources } = ctx;
    // L3 cz=+1 pz=-8 West column: track-side Help Line + hanging "?" cube at (-4.0, 2.58, -8.0) (hd_27, p_36)
    if (!isUpperL2 && cz === 1 && pz === -8 && side < 0) {
        addClonedModel(group, resources.models.phone, px - PILLAR_SIZE_X / 2 - 0.008, floorY + 1.15, pz, -Math.PI / 2);
        addHelpPointCubeAt(parts, -4, floorY + 2.58, -8, floorY);
        return;
    }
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
    // L3 cz=+1 & cz=+2 omit pz=±8 benches (cz=+1 per hd_27/p_38/p_45; cz=+2 per n_04/s_16 & clears SW air cooler!)
    if (!isUpperL2 && (cz === 1 || cz === 2) && pz !== 0) return false;
    // Keep North Headwall (cz=-4, pz=-8) benches on L3 ONLY (!isUpperL2, matching hd_15; L2 North Headwall stays clean per p_26)
    return pz === 0 || Math.abs(cz) <= 2 || (cz === stationMinCz && pz === -8 && !isUpperL2);
}

function pushInwardColumnBench(parts, benchPlacements, side, pz, floorY) {
    const benchX = PILLAR_X - PILLAR_SIZE_X / 2 - 0.21;
    const bx = side * benchX;
    benchPlacements.push([bx, floorY, pz, side < 0 ? Math.PI / 2 : -Math.PI / 2]);
    addContactShadow(parts, bx, pz, 0.48, 1.06, 0.26, floorY);
}

function addEndColumnDetails(parts, cz, px, pz, side, floorY, isUpperL2, faceZ, station, benchPlacements) {
    const { stationMaxCz, isPointNearAnyLinkOnFloor } = station;
    addEndColumnPanels(parts, cz, px, side, floorY, isUpperL2, faceZ, station);
    // Zone 3 (cz = 0, L2): mount standalone pill 緊急停車掣 raised to y=1.50 on pz=+8 West red column (p_16)
    if (cz === 0 && isUpperL2 && side < 0) {
        addStandaloneEmergencyStopButton(parts, px, pz, side, floorY, 1.5);
    }
    // L2 cz=+1 pz=+8 East inward West (-X) face gets 3-bar stainless pillar rail (p_14, NO bench!)
    if (cz === 1 && isUpperL2 && side > 0) {
        addThreeBarPillarRail(parts, px - PILLAR_SIZE_X / 2, floorY, pz, '-x', 0.88);
    }
    // Sync pz=+8 benches on South Headwall (L2/L3, p_41b) and L3 |cz|<=2 excluding cz=+1/+2 (hd_21, p_38, s_16)
    const allowEndBench = cz === stationMaxCz || (!isUpperL2 && Math.abs(cz) <= 2 && cz !== 1 && cz !== 2);
    if (allowEndBench && !isPointNearAnyLinkOnFloor(cz, pz, floorY, 1.5)) {
        pushInwardColumnBench(parts, benchPlacements, side, pz, floorY);
    }
}

function addSinglePlatformColumn(ctx, side, pz, floorY, isUpperL2, benchPlacements) {
    const { parts, cz, archetype, station } = ctx;
    const { stationMinCz, isPointNearAnyLinkOnFloor } = station;
    const isZone1FlushRed = cz === stationMinCz && !isUpperL2 && side < 0 && pz === 0;
    const px = isZone1FlushRed ? -2.98 : side * PILLAR_X;
    const sizeX = isZone1FlushRed ? 1.59 : PILLAR_SIZE_X;
    addPillarWithPlinth(parts, px, pz, floorY, sizeX, PILLAR_SIZE_Z);
    const panelTarget = isUpperL2 ? 'pillarPanelsL2' : 'pillarPanels';
    const faceZ = PILLAR_SIZE_Z / 2;
    const faceX = sizeX / 2 + 0.012;
    const isHeroFrontCol = archetype === 'station_hero' && !isUpperL2 && side > 0 && pz === 0;

    // Bold authentic 旺角 Mong Kok calligraphy spanning track-facing red bullnose column width (omit above L2 cz=0 pz=+8 West pill button per p_16!)
    const omitMongKokSign = isUpperL2 && cz === 0 && pz === 8 && side < 0;
    if (!omitMongKokSign) {
        parts.signMongKok.push(createVerticalQuad(px + side * faceX, floorY + 1.9, pz, 1.2, 0.6, side > 0 ? '+x' : '-x'));
    }

    if (archetype === 'station_core') {
        addCoreColumnPanels(parts, px, pz, side, floorY, isUpperL2, faceZ, benchPlacements);
        return;
    }
    if (pz === 8) {
        addEndColumnDetails(parts, cz, px, pz, side, floorY, isUpperL2, faceZ, station, benchPlacements);
        return;
    }

    const uv = side < 0 ? [0, 0, 0.25, 1] : [0.25, 0, 0.5, 1];
    addStandardColumnNorthFace(parts, cz, px, pz, side, floorY, isUpperL2, faceZ, getNorthPillarRouteUv(isUpperL2, side), station);
    addStandardColumnFrontFace(parts, cz, px, pz, side, floorY, isUpperL2, faceZ, uv, panelTarget, station);
    addColumnTrackSideFixture(ctx, px, pz, side, floorY, isUpperL2, isHeroFrontCol);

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

    // Recessed 0.086 m matte-black base plinth + crisp dark horizontal mid-seam + deep dark recessed top litter slot
    parts.plinth.push(
        place(new THREE.BoxGeometry(0.52, 0.086, 0.3).translate(0, 0.043, 0)),
        place(new THREE.BoxGeometry(0.576, 0.012, 0.356).translate(0, 0.44, 0)),
        place(new THREE.BoxGeometry(0.45, 0.024, 0.17).rotateX(hoodTilt).translate(0, 0.772, 0.02)),
    );
    // Two-tier bright brushed-stainless rectangular cabinet + slanted hood backing & cheeks cleanly clear of cabinet & steel rim
    parts.brushedStainless.push(
        place(new THREE.BoxGeometry(0.58, 0.336, 0.36).translate(0, 0.268, 0)),
        place(new THREE.BoxGeometry(0.58, 0.296, 0.36).translate(0, 0.592, 0)),
        place(new THREE.BoxGeometry(0.56, 0.072, 0.11).translate(0, 0.784, -0.125)),
        place(new THREE.BoxGeometry(0.056, 0.064, 0.336).rotateX(hoodTilt).translate(-0.252, 0.774, 0)),
        place(new THREE.BoxGeometry(0.056, 0.064, 0.336).rotateX(hoodTilt).translate(0.252, 0.774, 0)),
    );
    // Crisp chamfered slanted stainless hood rim & lower kick trim stacked cleanly between plinth (0.086) & cabinet (0.100)
    parts.steel.push(
        place(new THREE.BoxGeometry(0.596, 0.014, 0.376).translate(0, 0.093, 0)),
        place(new THREE.BoxGeometry(0.596, 0.014, 0.018).translate(0, 0.742, 0.184)),
        place(new THREE.BoxGeometry(0.584, 0.022, 0.12).rotateX(hoodTilt).translate(0, 0.818, -0.11)),
        place(new THREE.BoxGeometry(0.584, 0.022, 0.065).rotateX(hoodTilt).translate(0, 0.768, 0.145)),
        place(new THREE.BoxGeometry(0.068, 0.024, 0.22).rotateX(hoodTilt).translate(-0.258, 0.8, 0.02)),
        place(new THREE.BoxGeometry(0.068, 0.024, 0.22).rotateX(hoodTilt).translate(0.258, 0.8, 0.02)),
    );
    // Twin white 請勿飲食 / 請勿吸煙 stickers centered 1:1 on upper front stainless cabinet panel (8 mm proud!)
    parts.platformHdSigns.push(
        place(createVerticalQuad(0, 0.592, 0.188, 0.24, 0.24, '+z', [0.625, 0.625, 0.75, 0.75])),
    );
    addContactShadow(parts, x, z, isX ? 0.36 : 0.58, isX ? 0.58 : 0.36, 0.18, floorY);
}

// Shared 5 real, grounded, collided platform bins matching PLATFORM_BINS in layout.js (p_18/19, p_30/hd_20, p_32, p_44)
const DEFAULT_PLATFORM_BINS = [
    { cz: -1, floorY: Y_L2, x: -2.66, z: 7.82, kind: 'cylinder', rotY: 0 },
    { cz: 3, floorY: Y_L2, x: -2.6, z: -8, kind: 'rect', facing: '+x' },
    { cz: -3, floorY: Y_L3, x: 3.3, z: 8.82, kind: 'cylinder', rotY: 0 },
    { cz: -1, floorY: Y_L3, x: -2.62, z: -6.02, kind: 'rect', facing: '-z' },
    { cz: 3, floorY: Y_L3, x: -2.6, z: -8, kind: 'rect', facing: '+x' },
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

    station.hooks?.onPlatformZoneStructuralPiers?.(parts, cz, floorY, isUpperL2, ctx);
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

const GLOBAL_PSD_MIN_K = -22; // wz = -99.0 (bay covers [-101.25, -96.75])
const GLOBAL_PSD_MAX_K = 22; // wz = +99.0 (bay covers [+96.75, +101.25])

function resolvePsdModels(models, isUpperL2) {
    const westDoorA = isUpperL2 ? (models.psdP1 || models.psdRed) : models.psdRed;
    const eastDoorA = isUpperL2 ? (models.psdP3 || models.psdGreen) : models.psdGreen;
    return {
        westDoorA,
        westDoorB: (isUpperL2 ? models.psdP1Warn : models.psdRedWarn) || westDoorA,
        westRoute: isUpperL2 ? models.psdP1Route : models.psdRedRoute,
        eastDoorA,
        eastDoorB: (isUpperL2 ? models.psdP3Warn : models.psdGreenWarn) || eastDoorA,
        eastRoute: isUpperL2 ? models.psdP3Route : models.psdGreenRoute,
    };
}

function addPlatformPsdBays(group, parts, models, cz, floorY, isUpperL2) {
    const psd = resolvePsdModels(models, isUpperL2);
    const baseZ = cz * CHUNK_SIZE;
    const westPlacementsA = [];
    const westPlacementsB = [];
    const eastPlacementsA = [];
    const eastPlacementsB = [];
    const westRoutePlacements = [];
    const eastRoutePlacements = [];
    // Seamless global 4.50 m Kaba Gilgen PSD lattice (45 contiguous bays covering [-101.25, +101.25] with ZERO 24 m chunk-seam gaps!)
    // Alternating even/odd door headers (Direction Header <-> High Voltage triangle) + 44 undivided 2.52 m inter-door Route Line Diagrams!
    for (let k = GLOBAL_PSD_MIN_K; k <= GLOBAL_PSD_MAX_K; k++) {
        const bz = k * PSD_BAY_WIDTH - baseZ;
        if (bz >= -HALF_CHUNK && bz < HALF_CHUNK) {
            const isDir = ((k % 2) + 2) % 2 === 0;
            (isDir ? westPlacementsA : westPlacementsB).push([-PLATFORM_HALF_WIDTH, floorY, bz, Math.PI / 2]);
            (isDir ? eastPlacementsA : eastPlacementsB).push([PLATFORM_HALF_WIDTH, floorY, bz, -Math.PI / 2]);
            const carStep = isUpperL2 ? k - GLOBAL_PSD_MIN_K : GLOBAL_PSD_MAX_K - k;
            const carIdx = Math.max(0, Math.min(7, Math.floor(carStep / 5)));
            const uv = CAR_DOOR_DECAL_UVS[carIdx];
            // Authentic car-door number badge tucked tight in top-left corner of fixed glass immediately RIGHT of each sliding door (p_17, p_33, p_42, ref_mok_platform_2022!)
            parts.platformHdSigns.push(
                createVerticalQuad(-PLATFORM_HALF_WIDTH + 0.028, floorY + 2.04, bz - 1.15, 0.185, 0.0925, '+x', uv),
                createVerticalQuad(PLATFORM_HALF_WIDTH - 0.028, floorY + 2.04, bz + 1.15, 0.185, 0.0925, '-x', uv),
            );
        }
        const routeZ = (k + 0.5) * PSD_BAY_WIDTH - baseZ;
        if (k < GLOBAL_PSD_MAX_K && routeZ >= -HALF_CHUNK && routeZ < HALF_CHUNK) {
            westRoutePlacements.push([-PLATFORM_HALF_WIDTH, floorY, routeZ, Math.PI / 2]);
            eastRoutePlacements.push([PLATFORM_HALF_WIDTH, floorY, routeZ, -Math.PI / 2]);
        }
    }
    addInstancedModelGroup(group, psd.westDoorA, westPlacementsA);
    addInstancedModelGroup(group, psd.westDoorB, westPlacementsB);
    addInstancedModelGroup(group, psd.eastDoorA, eastPlacementsA);
    addInstancedModelGroup(group, psd.eastDoorB, eastPlacementsB);
    addInstancedModelGroup(group, psd.westRoute, westRoutePlacements);
    addInstancedModelGroup(group, psd.eastRoute, eastRoutePlacements);
}

function addL2HangingSigns(group, parts, extra, signs, cz, floorY) {
    const levelTransferWest = extra.lowerPlatformWest || extra.lowerPlatform;
    const levelTransferEast = extra.lowerPlatformEast || extra.lowerPlatform;
    const exitEscOnly = extra.exitEscOnly || extra.exitEscStair || signs[4];
    const liftUturnLeft = extra.liftUturnLeft || extra.liftUturn || extra.lift;

    switch (cz) {
        case -4: {
            // L2 Zone 1 Car 1 North (p_25, hd_12): P1 Central ② / Whampoa ④ ↘ + [出 EXIT] ↑, P3 ↙ ② 中環 / ④ 黃埔
            addClonedModel(group, levelTransferWest, -5.2, floorY + 2.6, 8.4, 0);
            addClonedModel(group, extra.exitUpArrow || extra.exitEscStair || signs[4], -3.9, floorY + 2.6, 8.4, 0);
            addClonedModel(group, levelTransferEast, 4.4, floorY + 2.6, 7.8, 0);
            break;
        }
        case -3: {
            // L2 cz=-3 P1 (p_22): 升降機 ↷ aligned with NW red pillar (NO lz=-0.8 lift sign!)
            addClonedModel(group, extra.lift, -4.5, floorY + 2.6, -7.5, Math.PI);
            break;
        }
        case -1: {
            // L2 Lift Vestibule (p_18, p_19, p_20b): arrowless Lift signs + black "?" Help Point cube off NW pillar West side
            addClonedModel(group, extra.liftNoArrow || extra.lift, -4.4, floorY + 2.6, 8.2, 0);
            addClonedModel(group, extra.liftNoArrow || extra.lift, 4.4, floorY + 2.6, 8.1, 0);
            addHelpPointCubeAt(parts, -3.9, floorY + 2.58, -8, floorY);
            break;
        }
        case 0: {
            // L2 cz=0 P1 (p_01, p_15, p_17): paired dual-sided signs at lz=+8.0 clear of -3.775 pillar (NO fake lz=-0.8 lift sign!)
            addClonedModel(group, extra.lowerTransferAheadUturn || levelTransferWest, -5.55, floorY + 2.6, 8, 0);
            addClonedModel(group, extra.exitStairDual || extra.exitStairOnly || extra.exitEscStair || signs[4], -4.38, floorY + 2.6, 8, 0);
            break;
        }
        case 1: {
            // L2 cz=+1 (p_02, p_03, p_13, hd_04): East & West [出 EXIT | esc] clear behind RADO clock + hanging "?" cube beside stair East wall
            addClonedModel(group, exitEscOnly, 4.1, floorY + 2.6, 4, 0);
            addClonedModel(group, exitEscOnly, -3.95, floorY + 2.6, 5.4, 0);
            addHelpPointCubeAt(parts, 2.9, floorY + 2.58, -4, floorY);
            break;
        }
        case 2: {
            // L2 Zone 4 North (lz=-9.6, p_03, p_04, p_11, p_12): paired Lift U-turn outer + [出 EXIT | esc] inner on BOTH aisles
            addClonedModel(group, liftUturnLeft, 5.22, floorY + 2.6, -9.6, 0);
            addClonedModel(group, exitEscOnly, 4, floorY + 2.6, -9.6, 0);
            addClonedModel(group, liftUturnLeft, -5.22, floorY + 2.6, -9.6, 0);
            addClonedModel(group, exitEscOnly, -4, floorY + 2.6, -9.6, 0);
            // L2 Zone 4 South (lz=+10.1, p_06, p_07, p_09, p_10): lower-platform transfer outer + paired blankBackBox inner w/ crisp air gap
            addClonedModel(group, levelTransferWest, -5.02, floorY + 2.6, 10.1, 0);
            addClonedModel(group, extra.blankBackBox, -3.52, floorY + 2.6, 10.1, 0);
            addClonedModel(group, levelTransferEast, 5.02, floorY + 2.6, 10.1, 0);
            addClonedModel(group, extra.blankBackBox, 3.52, floorY + 2.6, 10.1, 0);
            break;
        }
        default: {
            break;
        }
    }
}

const L3_CENTRAL_HALL_SIGN_Z = new Map([
    [-3, 4.5],
    [1, -4],
    [3, -4],
]);

function addL3HangingSigns(group, extra, signs, westSign, eastSign, cz, floorY, ceilOpenings) {
    const levelTransferWest = extra.upperPlatformWest || extra.upperPlatform;
    const levelTransferEast = extra.upperPlatformEast || extra.upperPlatform;
    const hallZ = L3_CENTRAL_HALL_SIGN_Z.get(cz);
    if (hallZ !== undefined && !overlapsAnyOpening(-1.8, 1.8, hallZ - 0.4, hallZ + 0.4, ceilOpenings)) {
        addClonedModel(group, westSign, -0.96, floorY + 2.6, hallZ, 0);
        addClonedModel(group, eastSign, 0.96, floorY + 2.6, hallZ, 0);
    }

    switch (cz) {
        case -4: {
            // Zone 1 Car 1 North L3 (p_27, hd_16, hd_17): East [出 EXIT|esc|stair] + upperPlatformEast; West mirrored [stair|esc|出 EXIT] + upperPlatformWest
            addClonedModel(group, extra.exitEscStair || signs[4], 4.02, floorY + 2.58, -2.7, 0);
            addClonedModel(group, levelTransferEast || eastSign, 5.3, floorY + 2.58, -2.7, 0);
            addClonedModel(group, extra.exitEscStairMirrored || extra.exitEscStair || signs[4], -4.02, floorY + 2.58, -2.7, 0);
            addClonedModel(group, levelTransferWest || westSign, -5.3, floorY + 2.58, -2.7, 0);
            break;
        }
        case -2: {
            // L3 cz=-2 (p_29, hd_19, p_32, p_34b): P4 升降機 ↑ + paired blankBackBox; P2 West liftUturnLeft approaching from North
            addClonedModel(group, extra.lift, 4.85, floorY + 2.6, -0.8, Math.PI);
            addClonedModel(group, extra.blankBackBox, 3.65, floorY + 2.6, -0.8, Math.PI);
            addClonedModel(group, extra.liftUturnLeft || extra.lift, -4.72, floorY + 2.6, -0.8, Math.PI);
            break;
        }
        case -1: {
            // L3 North Lift Vestibule (p_31): arrowless Lift signs
            addClonedModel(group, extra.liftNoArrow || extra.lift, -4.72, floorY + 2.6, -7, 0);
            addClonedModel(group, extra.liftNoArrow || extra.lift, 4.72, floorY + 2.6, -7, 0);
            break;
        }
        case 1: {
            // L3 cz=+1 (p_38, p_45): [← ② 中環] beside pz=+8 West column + blankBackBox beside pz=+8 East column
            addClonedModel(group, signs[0], -4.42, floorY + 2.6, 8.4, 0);
            addClonedModel(group, extra.blankBackBox, 4.42, floorY + 2.6, 8, 0);
            break;
        }
        case 2: {
            // L3 cz=+2 South (s_16 / p_39 / hd_24): West P2 [①/③] + [出 EXIT] & East P4 [esc | 出 EXIT] framing restored pz = +8 crimson columns
            addClonedModel(group, extra.exitEscOnly || extra.exitEscStair || signs[4], -4.05, floorY + 2.6, 9.2, Math.PI);
            addClonedModel(group, levelTransferWest || westSign, -5.35, floorY + 2.6, 9.2, Math.PI);
            addClonedModel(group, extra.exitEscOnly || extra.exitEscStair || signs[4], 4.25, floorY + 2.6, 9.2, Math.PI);
            break;
        }
        case 3: {
            // L3 cz=+3 (p_43, hd_26): blankBackBox beside pz=-8 East column
            addClonedModel(group, extra.blankBackBox, 4.42, floorY + 2.6, -8, 0);
            break;
        }
        default: {
            break;
        }
    }
}

function addPlatformHangingSigns(group, parts, models, cz, floorY, isUpperL2, lit, ceilOpenings) {
    const signs = models.hangingSigns || [];
    const extra = models.hangingSignsExtra || {};
    if (signs.length < 8) return;
    if (isUpperL2) {
        addL2HangingSigns(group, parts, extra, signs, cz, floorY);
        return;
    }
    const westSign = lit ? signs[0] : signs[7];
    const eastSign = signs[1];
    addL3HangingSigns(group, extra, signs, westSign, eastSign, cz, floorY, ceilOpenings);
}

const EXTRA_MONITOR_CZS = new Set([-2, 2, 4]);

// Exact video-grounded RADO clock spots (p_03, p_13, hd_08, p_21, hd_10, p_31, p_38)
const L2_CLOCK_SPOTS = new Map([
    [-2, [[-4.18, -4.5]]],
    [1, [[4.18, 7.5], [-4.18, 7.5]]],
]);
const L3_CLOCK_SPOTS = new Map([
    [-2, [[-4.18, 8]]],
    [1, [[4.18, 4.2]]],
]);

// Exact video-grounded Platform Ceiling Fan spots — ZERO fans on L2! (p_26, p_38, p_41b, p_43, hd_26)
const L3_FAN_SPOTS = new Map([
    [-4, [[-3.9, -9, 0], [3.9, -9, Math.PI]]],
    [1, [[3.9, 4.8, Math.PI]]],
    [3, [[3.9, -9, Math.PI]]],
    [4, [[3.9, 7, Math.PI]]],
]);

// Exact verified video-spot white ceiling mini-dome CCTVs
const L2_MINI_DOME_CCTVS = new Map([
    [0, [[0, 3.45, 1.5]]],
    [1, [[5.22, SOFFIT_BOTTOM, 0], [-5.6, SOFFIT_BOTTOM, 7.5]]],
    [2, [[-0.9, SOFFIT_BOTTOM, -9.8], [0.9, SOFFIT_BOTTOM, -9.8], [5.6, SOFFIT_BOTTOM, 1.5], [-5.22, SOFFIT_BOTTOM, 0.5]]],
]);
const L3_MINI_DOME_CCTVS = new Map([
    [-4, [[-2, SOFFIT_BOTTOM, -3.5]]],
    [-2, [[5.85, SOFFIT_BOTTOM, -9]]],
    [0, [[2.5, SOFFIT_BOTTOM, 11]]],
]);

function addPlatformClocksAndFans(group, models, cz, floorY, isUpperL2) {
    const clockSpots = (isUpperL2 ? L2_CLOCK_SPOTS : L3_CLOCK_SPOTS).get(cz);
    if (clockSpots) {
        for (const [cx, czPos] of clockSpots) {
            addClonedModel(group, models.clock, cx, floorY + 2.58, czPos, 0);
        }
    }
    if (isUpperL2) return;
    const fanSpots = L3_FAN_SPOTS.get(cz);
    if (fanSpots) {
        for (const [fx, fz, rotY] of fanSpots) {
            addClonedModel(group, models.platformFan, fx, floorY + 2.98, fz, rotY);
        }
    }
}

function addPlatformCctvCameras(group, models, cz, floorY, isUpperL2, ceilOpenings) {
    // Paired ceiling CCTV domes on soffit beams (p_26, hd_18), skipped if overlapping ceiling cutouts
    if (!overlapsAnyOpening(-PILLAR_X - 0.3, -PILLAR_X + 0.3, -4.2, -3.8, ceilOpenings)) {
        addClonedModel(group, models.cctv, -PILLAR_X - 0.16, floorY + SOFFIT_BOTTOM, -4, 0);
        addClonedModel(group, models.cctv, -PILLAR_X + 0.16, floorY + SOFFIT_BOTTOM, -4, 0);
    }
    if (!overlapsAnyOpening(PILLAR_X - 0.3, PILLAR_X + 0.3, 3.8, 4.2, ceilOpenings)) {
        addClonedModel(group, models.cctv, PILLAR_X - 0.16, floorY + SOFFIT_BOTTOM, 4, 0);
        addClonedModel(group, models.cctv, PILLAR_X + 0.16, floorY + SOFFIT_BOTTOM, 4, 0);
    }
    // Verified video-spot white ceiling mini-dome CCTVs
    const miniDomes = (isUpperL2 ? L2_MINI_DOME_CCTVS : L3_MINI_DOME_CCTVS).get(cz);
    if (miniDomes) {
        for (const [dx, dy, dz] of miniDomes) {
            addClonedModel(group, models.cctv, dx, floorY + dy, dz, 0);
        }
    }
    // Hanging black aisle CCTV dome boxes: L2 cz=-1 moved to (-5.5, 3.0, +10.2) per p_18
    if (models.cctvAisle) {
        if (isUpperL2 && cz === -1) {
            addClonedModel(group, models.cctvAisle, -5.5, floorY + SOFFIT_BOTTOM, 10.2, 0);
        } else if (Math.abs(cz) <= 1) {
            addClonedModel(group, models.cctvAisle, -5.25, floorY + SOFFIT_BOTTOM, 0.8, 0);
            addClonedModel(group, models.cctvAisle, 5.25, floorY + SOFFIT_BOTTOM, 0.8, Math.PI);
        }
    }
}

function addPlatformPropsAndSigns(ctx, floorY, isUpperL2, zMin, zMax, ceilOpenings) {
    const { group, parts, cz, lit, resources, station } = ctx;
    const { stationMinCz, stationMaxCz } = station;
    const { models } = resources;

    addPlatformPsdBays(group, parts, models, cz, floorY, isUpperL2);

    // Only spawn parked M-Trains on far north/south station ends (|cz| === 4) so primary chunks stay station-focused
    if (models.trainCar && Math.abs(cz) === stationMaxCz) {
        const trainSide = (cz > 0 ? 1 : -1) * (isUpperL2 ? -1 : 1);
        addClonedModel(group, models.trainCar, trainSide * TRACK_CENTER_OFFSET, floorY, 0, trainSide > 0 ? Math.PI : 0);
    }

    addPlatformHangingSigns(group, parts, models, cz, floorY, isUpperL2, lit, ceilOpenings);

    // 4 platform-specific bright white/sky-blue MTR PIDS: L2 West P1 / East P3, L3 West P2 / East P4 (p_02, p_11, p_28, p_39)
    const pids = models.pidMonitors || {};
    const westPid = (isUpperL2 ? pids.p1 : pids.p2) || models.pidMonitor;
    const eastPid = (isUpperL2 ? pids.p3 : pids.p4) || models.pidMonitor;
    if (cz !== stationMinCz) {
        addClonedModel(group, eastPid, 4.72, floorY + 2.58, -5.8, 0);
    }
    addClonedModel(group, westPid, -4.72, floorY + 2.58, 2.6, 0);
    // Stop spawning ceilingMonitor on L2 cz=+2 (p_06, hd_07)
    if (EXTRA_MONITOR_CZS.has(cz) && !(isUpperL2 && cz === 2)) {
        addClonedModel(group, models.ceilingMonitor, 3.92, floorY + 2.66, -2.1, 0);
    }
    addPlatformClocksAndFans(group, models, cz, floorY, isUpperL2);
    addPlatformCctvCameras(group, models, cz, floorY, isUpperL2, ceilOpenings);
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
