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
    addGreyMosaicPierWithPlinth,
    addHvacLouvreGrille,
    addPillarWithPlinth,
    addSolidParapetSegment,
    addTwoBarTubularGuardrail,
    createMosaicBox,
    createVerticalQuad,
} from '../mtr-kit/index.js';

/**
 * Mong Kok Station (旺角站) Unique Architectural Landmarks:
 * - Liao Yibai "Like Water" (《上善若水》) enclosed grey-mosaic shaft & 2x3 dark-bronze soffit (cz=0)
 * - L3 Direct Express Esc #5 smooth painted concrete utility room & East grey pier (cz=0)
 * - L2 cz=+3 open-top bullnose grey-mosaic half-wall twin-bench alcove
 * - North-Mid flush B.C.F. machine-room wall & West framing piers (cz=-3/-2)
 * - Zone 3B Exit C2 & Zone 4 side-by-side scissor structural grey piers & guardrails (cz=+1/+2)
 */


// Iconic L2 open-top 1.10 m bullnose grey-mosaic half-wall twin-bench alcove with chunky 1.02 m framing piers + header lintel (hd_06, cz=+3)
export function addL2HalfWallBenchAlcove(parts, floorY, benchPlacements) {
    const wallX = 0;
    const wallZ = 0;
    const wallLen = 2.66;
    const pierSize = 1.02;
    addSolidParapetSegment(parts, wallX, wallZ, wallLen, floorY, true, 1, true);
    for (const endSign of [-1, 1]) {
        const pz = wallZ + endSign * (wallLen / 2 + pierSize / 2);
        addGreyMosaicPierWithPlinth(parts, wallX, pz, floorY, pierSize, pierSize);
    }
    // Overhead 22 mm grey-mosaic structural lintel tying the two framing piers cleanly (hd_06)
    parts.greyMosaic.push(createMosaicBox(wallX, floorY + 2.83, wallZ, pierSize, 0.34, wallLen + 0.08, MOSAIC_TILE));
    const northPierZ = wallZ - wallLen / 2 - pierSize / 2;
    parts.signMongKok.push(
        createVerticalQuad(wallX + pierSize / 2 + 0.015, floorY + 2.16, northPierZ, 0.82, 0.41, '+x'),
        createVerticalQuad(wallX - pierSize / 2 - 0.015, floorY + 2.16, northPierZ, 0.82, 0.41, '-x'),
    );
    benchPlacements.push([wallX + 0.52, floorY, wallZ - 0.62, Math.PI / 2], [wallX + 0.52, floorY, wallZ + 0.62, Math.PI / 2]);
    addContactShadow(parts, wallX + 0.54, wallZ, 0.48, 2.35, 0.24, floorY);
}

// Recessed North-facing (-z) full-height 22 mm grey-mosaic B.C.F. machine-room wall & West framing pier RIGHT behind the North-Mid bullnose parapet (hd_11, p_23, P08!)
function addNorthMidExpressFramingWalls(parts, cz) {
    if (cz === -3) {
        const frontZ = 11.2; // world z = -60.8 (only 1.8 m behind the -62.6 parapet bullnose, exact hd_11!)
        const bx = 2.18;
        parts.greyMosaic.push(createMosaicBox(bx, Y_L2 + SOFFIT_BOTTOM / 2, 11.6, 2.14, SOFFIT_BOTTOM, 0.8, MOSAIC_TILE));
        parts.plinth.push(new THREE.BoxGeometry(2.18, 0.14, 0.82).translate(bx, Y_L2 + 0.07, 11.6));
        // Recessed stainless double B.C.F. / 安全帽 / 小心碰頭 door + red 3014 indicator directly behind left parapet lip
        const doorX = 2.02;
        parts.brushedStainless.push(new THREE.BoxGeometry(1.48, 1.84, 0.044).translate(doorX, Y_L2 + 0.96, frontZ - 0.014));
        parts.steel.push(
            new THREE.BoxGeometry(1.56, 0.055, 0.074).translate(doorX, Y_L2 + 1.9, frontZ - 0.018),
            new THREE.BoxGeometry(0.055, 1.9, 0.074).translate(doorX - 0.76, Y_L2 + 0.96, frontZ - 0.018),
            new THREE.BoxGeometry(0.055, 1.9, 0.074).translate(doorX + 0.76, Y_L2 + 0.96, frontZ - 0.018),
            new THREE.BoxGeometry(0.028, 0.18, 0.05).translate(doorX - 0.08, Y_L2 + 1.02, frontZ - 0.036),
            new THREE.BoxGeometry(0.028, 0.18, 0.05).translate(doorX + 0.08, Y_L2 + 1.02, frontZ - 0.036),
        );
        parts.plinth.push(new THREE.BoxGeometry(0.018, 1.82, 0.048).translate(doorX, Y_L2 + 0.96, frontZ - 0.02));
        parts.platformExtraSigns.push(
            createVerticalQuad(doorX, Y_L2 + 1.38, frontZ - 0.044, 1.06, 0.92, '-z', [0.25, 0.75, 0.5, 1]),
        );
        // White square 3014 alarm box with red center LED & top red 3014 label (hd_11)
        parts.whiteEnamel.push(new THREE.BoxGeometry(0.15, 0.15, 0.028).translate(doorX + 0.36, Y_L2 + 2.1, frontZ - 0.016));
        parts.escalatorRedLed.push(
            new THREE.BoxGeometry(0.056, 0.056, 0.032).translate(doorX + 0.36, Y_L2 + 2.1, frontZ - 0.02),
            new THREE.BoxGeometry(0.15, 0.048, 0.024).translate(doorX + 0.36, Y_L2 + 2.25, frontZ - 0.016),
        );
        // Massive West (-X) foreground bullnose grey-mosaic framing pier abutting right parapet corner (p_23, hd_11)
        addGreyMosaicPierWithPlinth(parts, -2.03, 11.6, Y_L2, 1.84, 0.8, SOFFIT_BOTTOM, 0.055);
        // Authentic dark architectural bronze recessed horizontal-slat soffit + bright transverse fluorescent bar (hd_11!)
        parts.baffleDark.push(new THREE.BoxGeometry(2.3, 0.1, 0.8).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.03, 11.6));
        parts.plinth.push(new THREE.BoxGeometry(2.26, 0.018, 0.03).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.082, 11.24));
        parts.lightPanel.push(new THREE.BoxGeometry(1.78, 0.02, 0.12).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.088, 11.62));
        return;
    }
    if (cz === -2) {
        // Continuation of East B.C.F. machine-room wall + West foreground & rear framing piers + dark bronze chute soffit
        parts.greyMosaic.push(createMosaicBox(2.18, Y_L2 + SOFFIT_BOTTOM / 2, -10.4, 2.14, SOFFIT_BOTTOM, 3.2, MOSAIC_TILE));
        parts.plinth.push(new THREE.BoxGeometry(2.18, 0.14, 3.22).translate(2.18, Y_L2 + 0.07, -10.4));
        addGreyMosaicPierWithPlinth(parts, -2.03, -11.6, Y_L2, 1.84, 0.8, SOFFIT_BOTTOM, 0.055);
        addGreyMosaicPierWithPlinth(parts, -1.98, -7.9, Y_L2, 1.74, 1.4, SOFFIT_BOTTOM, 0.068);
        parts.baffleDark.push(new THREE.BoxGeometry(2.3, 0.1, 4.6).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.03, -9.7));
        for (const lz of [-11.3, -10.1, -8.9]) {
            parts.plinth.push(new THREE.BoxGeometry(2.24, 0.018, 0.03).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.082, lz));
        }
        for (const lz of [-10.7, -8.4]) {
            parts.lightPanel.push(new THREE.BoxGeometry(1.78, 0.02, 0.12).translate(0, Y_L2 + SOFFIT_BOTTOM - 0.088, lz));
        }
    }
}

// Zone 4 South side-by-side escalator massive framing piers, overhead lintel, vertical TWL route board & L3 enclosure (p_09, p_38)
function addZone4StructuralPiers(parts, floorY, isUpperL2) {
    if (isUpperL2) {
        for (const sz of [-9.35, 9.35]) {
            const outSign = Math.sign(sz);
            const faceDir = outSign > 0 ? '+z' : '-z';
            addGreyMosaicPierWithPlinth(parts, -2.48, sz, floorY, 1.15, 1.15);
            addGreyMosaicPierWithPlinth(parts, 2.48, sz, floorY, 1.15, 1.15);
            // Continuous 22 mm grey-mosaic overhead structural lintel tying both piers across BOTH escalator lanes (p_09)
            parts.greyMosaic.push(createMosaicBox(0, floorY + 2.83, sz, 3.84, 0.34, 0.96, MOSAIC_TILE));
            // Tall white vertical TWL transfer route board (↙ ② 往中環 / ④ 往黃埔) mounted so ↙ ALWAYS points inward to central escalators (p_09)
            addFramedPanel(parts, outSign * 2.48, floorY + 1.56, sz + outSign * 0.58, 0.56, 1.12, faceDir, [0.875, 0.75, 1, 1], 0.022, 0.02, 'platformHdSigns');
            addEscalatorSilverLightbox(parts, 1.9, floorY + 1.56, sz, 0.56, 0.82, '-x', ESCALATOR_POSTER_UVS[outSign > 0 ? 1 : 3]);
        }
        return;
    }
    // L3 Zone 4 framing grey piers beside BOTH East L3->L2 escalator mouths (North z=-9.35 facing wide cz=+1 hall per p_38, South z=+1.45)
    addGreyMosaicPierWithPlinth(parts, 2.48, -9.35, floorY, 1.12, 1.15);
    addGreyMosaicPierWithPlinth(parts, 2.48, 1.45, floorY, 1.08, 1.1);
    parts.greyMosaic.push(
        createMosaicBox(0.95, floorY + 2.84, -9.35, 2.04, 0.32, 0.92, MOSAIC_TILE),
        createMosaicBox(-0.95, floorY + SOFFIT_BOTTOM / 2, -5.5, 1.75, SOFFIT_BOTTOM, 7.4, MOSAIC_TILE),
        createMosaicBox(-0.95, floorY + SOFFIT_BOTTOM / 2, 5.5, 1.75, SOFFIT_BOTTOM, 7.4, MOSAIC_TILE),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(1.78, 0.14, 7.42).translate(-0.95, floorY + 0.07, -5.5),
        new THREE.BoxGeometry(1.78, 0.14, 7.42).translate(-0.95, floorY + 0.07, 5.5),
    );
    addContactShadow(parts, -0.95, -5.5, 1.75, 7.4, 0.24, floorY);
    addContactShadow(parts, -0.95, 5.5, 1.75, 7.4, 0.24, floorY);
    // Sleek 2-bar brushed-stainless crowd guardrails flanking L3 Zone 4 escalator mouths (p_38!)
    addTwoBarTubularGuardrail(parts, 1.92, -10.55, -9.5, floorY);
    addTwoBarTubularGuardrail(parts, 0.04, -10.55, -9.5, floorY);
    addTwoBarTubularGuardrail(parts, 1.92, 0.45, 1.45, floorY);
    addTwoBarTubularGuardrail(parts, 0.04, 0.45, 1.45, floorY);
}

export function addPlatformZoneStructuralPiers(parts, cz, floorY, isUpperL2) {
    if (isUpperL2 && (cz === -3 || cz === -2)) {
        addNorthMidExpressFramingWalls(parts, cz);
    }
    // Zone 3 L2 Central Express landing twin massive bullnose grey-mosaic pillars & chrome guardrail (hd_03, p_01, P02!)
    if (cz === 0 && isUpperL2) {
        addGreyMosaicPierWithPlinth(parts, -2.42, 2.35, floorY, 1, 1);
        addGreyMosaicPierWithPlinth(parts, 2.42, 2.35, floorY, 1, 1);
        // Subtle brushed-stainless trim post kissing the right balustrade of esc_central_west_l2_l1 (hd_03)
        parts.brushedStainless.push(new THREE.BoxGeometry(0.08, 1.24, 0.1).translate(-1.89, floorY + 0.62, 1.82));
        addTwoBarTubularGuardrail(parts, -1.9, 2.42, 3.55, floorY);
    }
    // Zone 3B Exit C2 L2 massive bullnose grey-mosaic framing piers + 2-bar crowd guardrail (p_16)
    if (cz === 1 && isUpperL2) {
        addGreyMosaicPierWithPlinth(parts, 2.5, 7.6, floorY, 1, 1);
        addGreyMosaicPierWithPlinth(parts, -0.45, 7.6, floorY, 0.8, 1);
        addGreyMosaicPierWithPlinth(parts, -2.5, -6.6, floorY, 1, 1);
        parts.greyMosaic.push(createMosaicBox(1.1, floorY + 2.84, 7.6, 2.15, 0.32, 0.88, MOSAIC_TILE));
        addTwoBarTubularGuardrail(parts, 0.14, 7.65, 8.85, floorY);
        addTwoBarTubularGuardrail(parts, 2.04, 7.65, 8.85, floorY);
        parts.signMongKok.push(createVerticalQuad(3.01, floorY + 2.04, 7.6, 0.72, 0.36, '+x'));
    }
    if (cz === 2) {
        addZone4StructuralPiers(parts, floorY, isUpperL2);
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
        addEscalatorSilverLightbox(parts, -1.835, py, pz, 0.54, 0.78, '+x', ESCALATOR_POSTER_UVS[idx]);
        addEscalatorSilverLightbox(parts, 1.835, py, pz, 0.54, 0.78, '-x', ESCALATOR_POSTER_UVS[(idx + 2) % 4]);
    }
    // Deep Express chute descending wall lightboxes visible on left of P01 (hd_01) & cleanly below L2 parapet lip in P02 (hd_03)
    const deepExpressStops = [
        [3.2, 4.65, 2],
        [4.7, 3.78, 0],
        [6.2, 2.92, 1],
        [7.7, 2.08, 3],
    ];
    for (const [pz, py, idx] of deepExpressStops) {
        addEscalatorSilverLightbox(parts, 1.89, py, pz, 0.72, 0.98, '-x', ESCALATOR_POSTER_UVS[idx]);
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

// 1080p-exact L3 Express #5 wide smooth-concrete utility room (grey-mosaic West cheek) + massive East grey-mosaic pier (hd_27, p_34b, p_46)
export function addCentralExpressLandmarks(ctx, link, dir) {
    const { group, parts, resources } = ctx;
    const { zStart } = link;

    addLikeWaterShaftLandmarks(ctx);

    // Wide smooth painted concrete utility room spanning x ∈ [-3.05, +0.02], z ∈ [6.5, 9.15] (hd_27)
    const utilMidX = -1.515;
    const utilW = 3.07;
    const utilD = 2.65;
    const utilZ = 7.825;
    const utilFrontZ = utilZ + utilD / 2;
    const doorX = -0.78;
    parts.smoothConcreteGrey.push(new THREE.BoxGeometry(utilW, SOFFIT_BOTTOM, utilD).translate(utilMidX, Y_L3 + SOFFIT_BOTTOM / 2, utilZ));
    // Authentic 22 mm grey-mosaic West cheek wall facing Platform 2 aisle (p_46!)
    parts.greyMosaic.push(createMosaicBox(-3.04, Y_L3 + SOFFIT_BOTTOM / 2, utilZ, 0.06, SOFFIT_BOTTOM, utilD, MOSAIC_TILE));
    parts.plinth.push(
        new THREE.BoxGeometry(utilW + 0.04, 0.14, utilD + 0.04).translate(utilMidX, Y_L3 + 0.07, utilZ),
        new THREE.BoxGeometry(0.98, 2.22, 0.024).translate(doorX, Y_L3 + 1.11, utilFrontZ + 0.006),
    );
    parts.brushedStainless.push(
        new THREE.BoxGeometry(0.9, 2.15, 0.04).translate(doorX, Y_L3 + 1.075, utilFrontZ + 0.018),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(-3.05, Y_L3 + SOFFIT_BOTTOM / 2, utilFrontZ),
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(0.02, Y_L3 + SOFFIT_BOTTOM / 2, utilFrontZ),
        new THREE.BoxGeometry(1.02, 0.06, 0.075).translate(doorX, Y_L3 + 2.19, utilFrontZ + 0.025),
        new THREE.BoxGeometry(0.06, 2.22, 0.075).translate(doorX - 0.48, Y_L3 + 1.11, utilFrontZ + 0.025),
        new THREE.BoxGeometry(0.06, 2.22, 0.075).translate(doorX + 0.48, Y_L3 + 1.11, utilFrontZ + 0.025),
        // Lever handle, top door closer & bottom stainless kickplate
        new THREE.BoxGeometry(0.11, 0.024, 0.05).translate(doorX + 0.36, Y_L3 + 1.02, utilFrontZ + 0.048),
        new THREE.BoxGeometry(0.24, 0.045, 0.05).translate(doorX + 0.2, Y_L3 + 2.06, utilFrontZ + 0.048),
        new THREE.BoxGeometry(0.88, 0.22, 0.014).translate(doorX, Y_L3 + 0.14, utilFrontZ + 0.04),
    );
    parts.platformExtraSigns.push(
        createVerticalQuad(doorX, Y_L3 + 1.48, utilFrontZ + 0.044, 0.34, 0.17, '+z', [0.75, 0.75, 1, 0.875]),
    );
    // Paired 請勿飲食 / 請勿吸煙 decals + overhead white aluminium HVAC grille + red fire call point (p_34b, hd_27)
    parts.platformHdSigns.push(
        createVerticalQuad(-1.82, Y_L3 + 1.56, utilFrontZ + 0.018, 0.36, 0.36, '+z', [0.625, 0.625, 0.75, 0.75]),
    );
    addHvacLouvreGrille(parts, doorX, Y_L3 + 2.58, utilFrontZ + 0.008, 0.56, 0.24, '+z');
    parts.concourseEnamel.push(new THREE.BoxGeometry(0.1, 0.1, 0.036).translate(-2.82, Y_L3 + 1.38, utilFrontZ + 0.018));
    addClonedModel(group, resources.models.airCooler, -2.35, Y_L3, utilFrontZ + 0.34, 0);
    addContactShadow(parts, -2.35, utilFrontZ + 0.34, 0.82, 0.54, 0.26, Y_L3);
    addTwoBarTubularGuardrail(parts, 0.06, zStart - dir * 0.15, zStart - dir * 1.15, Y_L3);
    // Massive East bullnose grey-mosaic structural pier directly beside Express Esc #5 (hd_27!)
    addGreyMosaicPierWithPlinth(parts, 2.48, 8.2, Y_L3, 1.05, 1.15);
}

export function addCentralExpressEscalatorSigns(group, models, link, midX) {
    const signs = models.hangingSigns || [];
    const extra = models.hangingSignsExtra || {};
    const { fromY, zStart } = link;
    // 1080p-exact hd_27: compact green-left [出 EXIT] box cleanly below baffles over Express Esc #5 throat + flanking 直上大堂 signs (hd_27, p_46!)
    // At L1 (c58), Express #5 is UP-only and displays ONLY its overhead red ✕ status box (no DOWN platform sign!).
    if (extra.exitWideLeft) {
        const s = addClonedModel(group, extra.exitWideLeft, midX, fromY + 2.5, zStart + 0.35, 0, true);
        if (s) s.scale.set(0.76, 0.76, 0.85);
    }
    addClonedModel(group, extra.expressConcourseMirrored || extra.expressConcourse || signs[4], 3.72, fromY + 2.58, zStart - 0.6, 0);
    addClonedModel(group, extra.expressConcourse || signs[4], -3.72, fromY + 2.58, zStart - 0.6, 0);
}
