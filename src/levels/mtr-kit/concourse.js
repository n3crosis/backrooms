import * as THREE from 'three';
import {
    CONCOURSE_CEILING_OFFSET,
    CONCOURSE_HALF_WIDTH,
    ENAMEL_TILE,
    END_WALL_Z,
    HALF_CHUNK,
    MOSAIC_TILE,
    PILLAR_SIZE_X,
    PILLAR_SIZE_Z,
    TERRAZZO_TILE,
    Y_L1,
    getStationZBounds,
} from './constants.js';
import {
    addClonedModel,
    addContactShadow,
    addFloorAccessHatch,
    addFramedPanel,
    addInstancedModelGroup,
    addPillarMicroFixtures,
    addPillarWithPlinth,
    addSlottedHorizontalSlab,
    addTactileRunClipped,
    addTerrazzoBorderBand,
    addTwoTonePillarWithPlinth,
    addWallAedCabinet,
    createChamferedPillar,
    createFloorDecalQuad,
    createMosaicBox,
    createSubdividedPlane,
    createVerticalQuad,
    overlapsAnyOpening,
    splitInterval1D,
} from './geometry.js';

/**
 * Reusable Hong Kong MTR L1 Ticket Hall Concourse Component:
 * Slatted transverse ceilings, enamel perimeter walls, paid/unpaid glass barriers,
 * fare gate banks, ticket/AVM kiosks, station shops, CSC booths, paid toilets,
 * street lift alcoves, L1 through-car lift enclosure, and concourse wayfinding.
 */

const L1_SHOP_MODEL_SPEC = {
    seven_eleven: { key: 'shop711', width: 4.8 },
    maxims_cakes: { key: 'shopMaxims', width: 4.4 },
    kiosk_bakery: { key: 'shopMaxims', width: 4.4 },
    kiosk_convenience: { key: 'shopMaxims', width: 4.4 },
    hung_fook_tong: { key: 'shopHungFookTong', width: 4.2 },
    kiosk_herbal: { key: 'shopHungFookTong', width: 4.2 },
    tong_ren_tang: { key: 'shopTongRenTang', width: 4.2 },
    herbal_pharmacy: { key: 'shopTongRenTang', width: 4.2 },
    pop_pop_rangers: { key: 'shopPopPop', width: 4.2 },
    kiosk_snacks: { key: 'shopPopPop', width: 4.2 },
    kiosk_cosmetics: { key: 'shopPopPop', width: 4.2 },
    kiosk_retail: { key: 'shopPopPop', width: 4.2 },
    hang_seng_bank: { key: 'bankHangSeng', width: 5.2 },
    boc_jetco: { key: 'atmBoc', width: 2.4 },
};

function getShopModelSpec(tenant) {
    return L1_SHOP_MODEL_SPEC[tenant] || { key: 'shopHungFookTong', width: 4.2 };
}

function addConcourseTransverseSlatBand(parts, xMin, xMax, zMin, zMax, ceilY, luminaireGaps) {
    const spanX = xMax - xMin;
    if (spanX < 0.2) return;
    const xMid = (xMin + xMax) / 2;
    const zSegs = splitInterval1D(zMin, zMax, luminaireGaps);
    const grooveZ = 0.028;
    for (const [s0, s1] of zSegs) {
        const segLen = s1 - s0;
        if (segLen < 0.16) continue;
        const count = Math.max(1, Math.round(segLen / 0.25));
        const slatD = (segLen - (count + 1) * grooveZ) / count;
        if (slatD < 0.06) continue;
        for (let i = 0; i < count; i++) {
            const sz = s0 + grooveZ + slatD / 2 + i * (slatD + grooveZ);
            parts.concourseCeiling.push(new THREE.BoxGeometry(spanX, 0.024, slatD).translate(xMid, ceilY + 0.018, sz));
        }
    }
}

function addConcourseLuminaireRowSlats(parts, fz, ceilY) {
    const fillerXBays = [
        [-CONCOURSE_HALF_WIDTH + 0.06, -8.72],
        [-6.88, -5.98],
        [-4.82, -3.52],
        [-1.68, -0.032],
        [0.032, 1.68],
        [3.52, 4.82],
        [5.98, 6.88],
        [8.72, CONCOURSE_HALF_WIDTH - 0.06],
    ];
    for (const [x0, x1] of fillerXBays) {
        const spanX = x1 - x0;
        const xMid = (x0 + x1) / 2;
        parts.concourseCeiling.push(
            new THREE.BoxGeometry(spanX, 0.024, 0.194).translate(xMid, ceilY + 0.018, fz - 0.105),
            new THREE.BoxGeometry(spanX, 0.024, 0.194).translate(xMid, ceilY + 0.018, fz + 0.105),
        );
    }
}

// 90°-corrected Mong Kok L1 Concourse ceiling: transverse East–West extruded aluminum slats,
// brushed pewter-silver flat metallic column-line beams (x = ±5.4), narrow 60 mm N-S cassette channels,
// and flush transverse East–West rectangular fluorescent luminaires (c24–c60; zero fake beam downlights).
function addConcourseCeilingL1(ctx, zMin, zMax) {
    const { parts, lit, concourseLuminaireInstances, station } = ctx;
    const { ceilingLightGrid } = station.l1;
    const ceilY = Y_L1 + CONCOURSE_CEILING_OFFSET;
    const beamY = ceilY - 0.014;
    const zLen = zMax - zMin;
    const zMid = (zMin + zMax) / 2;

    // Dark recessed acoustic plenum backing behind transverse aluminum slats
    parts.ceilingGroove.push(createSubdividedPlane(0, ceilY + 0.036, zMid, CONCOURSE_HALF_WIDTH * 2, zLen, false, 2));

    // Transverse East–West luminaire gaps along Z (3.0 m rhythm)
    const activeLuminaireZs = ceilingLightGrid.luminaireZRows.filter((fz) => fz > zMin + 0.35 && fz < zMax - 0.35);
    const luminaireGaps = activeLuminaireZs.map((fz) => [fz - 0.21, fz + 0.21]);

    // Transverse East–West aluminum slats split cleanly around column beams and 64 mm N-S cassette channels (zero slat/rail overlap!)
    const xSlatBays = [
        [-CONCOURSE_HALF_WIDTH + 0.06, -8.432],
        [-8.368, -5.98],
        [-4.82, -2.432],
        [-2.368, -0.032],
        [0.032, 2.368],
        [2.432, 4.82],
        [5.98, 8.368],
        [8.432, CONCOURSE_HALF_WIDTH - 0.06],
    ];
    for (const [x0, x1] of xSlatBays) {
        addConcourseTransverseSlatBand(parts, x0, x1, zMin, zMax, ceilY, luminaireGaps);
    }

    // Wide brushed pewter-silver flat metallic column-line beams at x = ±5.4 (NOT black!)
    for (const bx of [-5.4, 5.4]) {
        parts.pewterBeam.push(new THREE.BoxGeometry(1.12, 0.044, zLen).translate(bx, beamY + 0.022, zMid));
        parts.steel.push(
            new THREE.BoxGeometry(0.026, 0.02, zLen).translate(bx - 0.56, beamY + 0.01, zMid),
            new THREE.BoxGeometry(0.026, 0.02, zLen).translate(bx + 0.56, beamY + 0.01, zMid),
        );
    }

    // Narrow 60 mm dark North–South modular cassette channels nested cleanly inside the 64 mm slat gaps & clipped around luminaires
    const railZSegs = splitInterval1D(zMin, zMax, luminaireGaps);
    for (const cxRail of [-8.4, -2.4, 0, 2.4, 8.4]) {
        const segs = cxRail === 0 ? [[zMin, zMax]] : railZSegs;
        for (const [s0, s1] of segs) {
            const len = s1 - s0;
            if (len < 0.05) continue;
            parts.ceilingGroove.push(new THREE.BoxGeometry(0.056, 0.016, len).translate(cxRail, ceilY + 0.014, (s0 + s1) / 2));
        }
    }

    // Flush transverse East–West rectangular fluorescent luminaire boxes + continuous filler slats between fixtures
    for (const fz of activeLuminaireZs) {
        addConcourseLuminaireRowSlats(parts, fz, ceilY);
        for (const fx of ceilingLightGrid.xBays) {
            parts.steel.push(new THREE.BoxGeometry(1.82, 0.014, 0.38).translate(fx, ceilY + 0.018, fz));
            parts.ceilingGroove.push(new THREE.BoxGeometry(1.76, 0.01, 0.34).translate(fx, ceilY + 0.006, fz));
            concourseLuminaireInstances.push({ x: fx, y: ceilY - 0.007, z: fz, sx: 1, sz: 1, powered: lit });
        }
    }
}

function addConcourseExitStub(group, parts, side, ex, h, models) {
    const ew = ex.zMax - ex.zMin;
    const emz = (ex.zMin + ex.zMax) / 2;
    const stubSpan = HALF_CHUNK - CONCOURSE_HALF_WIDTH;
    const stubX = side * (CONCOURSE_HALF_WIDTH + stubSpan / 2);
    const stubXMin = side < 0 ? -HALF_CHUNK : CONCOURSE_HALF_WIDTH;
    const stubXMax = side < 0 ? -CONCOURSE_HALF_WIDTH : HALF_CHUNK;
    const wallSpan = Math.max(0.1, stubSpan - 0.41);
    const wallX = side * (CONCOURSE_HALF_WIDTH + 0.41 + wallSpan / 2);
    parts.terrazzo.push(createSubdividedPlane(stubX, Y_L1, emz, stubSpan, ew, true, TERRAZZO_TILE));
    // Seamless continuation of rose-terracotta floor border bands & red ceiling accent strips across cx=0 <-> cx=±1 portal seam (N33, N40)
    addTerrazzoBorderBand(parts, stubXMin, stubXMax, ex.zMin + 0.24, ex.zMin + 0.62, Y_L1, [], 'terrazzoRoseBorder');
    addTerrazzoBorderBand(parts, stubXMin, stubXMax, ex.zMax - 0.62, ex.zMax - 0.24, Y_L1, [], 'terrazzoRoseBorder');
    parts.pewterBeam.push(createSubdividedPlane(stubX, Y_L1 + h, emz, stubSpan, ew, false, 2));
    for (const redZ of [-1.52, 1.52]) {
        parts.concourseEnamel.push(new THREE.BoxGeometry(stubSpan, 0.026, 0.14).translate(stubX, Y_L1 + h - 0.012, emz + redZ));
    }
    for (const endZ of [ex.zMin, ex.zMax]) {
        const zSign = endZ === ex.zMin ? -1 : 1;
        // Authentic 22 mm ruby-crimson glass mosaic exit subway portal walls starting cleanly outside the 0.40 m concourse wall + bullnose corner piers
        parts.redMosaic.push(
            createMosaicBox(wallX, Y_L1 + h / 2, endZ + zSign * 0.16, wallSpan, h, 0.32, MOSAIC_TILE),
            createChamferedPillar(side * CONCOURSE_HALF_WIDTH, endZ + zSign * 0.14, 0.34, 0.34, h - 0.14, MOSAIC_TILE, Y_L1 + 0.14, 0.065, 2),
        );
        parts.plinth.push(
            new THREE.BoxGeometry(wallSpan, 0.14, 0.04).translate(wallX, Y_L1 + 0.07, endZ - zSign * 0.01),
            createChamferedPillar(side * CONCOURSE_HALF_WIDTH, endZ + zSign * 0.14, 0.36, 0.36, 0.14, 1, Y_L1, 0.07, 1, true),
        );
    }
    parts.steel.push(new THREE.BoxGeometry(0.18, 0.22, ew).translate(side * CONCOURSE_HALF_WIDTH, Y_L1 + h - 0.115, emz));
    // Stop exit cross-tactile flush at ±8.25 m cleanly clear of the ±8.4 m N-S tactile runner
    addTactileRunClipped(
        parts,
        emz,
        side < 0 ? -HALF_CHUNK : CONCOURSE_HALF_WIDTH - 2.25,
        side < 0 ? -CONCOURSE_HALF_WIDTH + 2.25 : HALF_CHUNK,
        Y_L1,
        false,
        [],
        'tactileCharcoal',
    );
    const exitLetter = ex.exitLetter || ex.id[0];
    const exitSign = models.exitSigns?.[exitLetter] || models.hangingSigns?.[5];
    if (exitSign) {
        addClonedModel(group, exitSign, side * (CONCOURSE_HALF_WIDTH - 0.75), Y_L1 + 2.66, emz, side > 0 ? -Math.PI / 2 : Math.PI / 2);
    }
}

function addConcourseHeadwallDecor(parts, wallZ, inwardFacing, adUv) {
    const sign = inwardFacing === '+z' ? 1 : -1;
    parts.signMongKok.push(createVerticalQuad(0, Y_L1 + 1.95, wallZ + sign * 0.03, 2.2, 1.1, inwardFacing));
    addFramedPanel(parts, -3.4, Y_L1 + 1.55, wallZ + sign * 0.04, 1.52, 1.52, inwardFacing, [0, 0, 1, 1], 0.03, 0.026, 'stationLayoutMap');
    const adW = 2.24;
    const adH = 1.12;
    parts.plinth.push(new THREE.BoxGeometry(adW + 0.14, adH + 0.14, 0.08).translate(3.4, Y_L1 + 1.55, wallZ + sign * 0.04));
    parts.steel.push(
        new THREE.BoxGeometry(adW + 0.16, 0.022, 0.088).translate(3.4, Y_L1 + 1.55 + adH / 2 + 0.07, wallZ + sign * 0.044),
        new THREE.BoxGeometry(adW + 0.16, 0.022, 0.088).translate(3.4, Y_L1 + 1.55 - adH / 2 - 0.07, wallZ + sign * 0.044),
    );
    parts.trackAds.push(createVerticalQuad(3.4, Y_L1 + 1.55, wallZ + sign * 0.09, adW, adH, inwardFacing, adUv));
}

function collectSideWallOpenings(cz, side, sideExits, shopPlacements) {
    const gaps = sideExits.map((e) => [e.zMin, e.zMax]);
    for (const shop of shopPlacements) {
        if (shop.cz !== cz || shop.side !== side) continue;
        const halfW = getShopModelSpec(shop.tenant).width / 2 - 0.02;
        gaps.push([shop.z - halfW, shop.z + halfW]);
    }
    return gaps;
}

function addConcourseOuterWallsL1(ctx, zMin, zMax, exitOpenings) {
    const { group, parts, cz, resources, station } = ctx;
    const { stationMinCz, stationMaxCz, l1 } = station;
    const h = CONCOURSE_CEILING_OFFSET;
    const wallThick = 0.4;

    for (const side of [-1, 1]) {
        const sideExits = exitOpenings.filter((e) => e.side === side);
        const gaps = collectSideWallOpenings(cz, side, sideExits, l1.shopPlacements);
        const segs = splitInterval1D(zMin, zMax, gaps);
        for (const [s0, s1] of segs) {
            const len = s1 - s0;
            if (len < 0.05) continue;
            const mz = (s0 + s1) / 2;
            const useSilverNe = cz === -4 && side === 1 && s1 <= -2;
            const wallTarget = useSilverNe ? 'silverEnamel' : 'concourseEnamel';
            parts[wallTarget].push(
                createMosaicBox(side * (CONCOURSE_HALF_WIDTH + 0.2), Y_L1 + h / 2, mz, wallThick, h, len, ENAMEL_TILE),
            );
            parts.plinth.push(
                new THREE.BoxGeometry(0.04, 0.14, len).translate(side * (CONCOURSE_HALF_WIDTH - 0.01), Y_L1 + 0.07, mz),
            );
        }
        for (const ex of sideExits) {
            addConcourseExitStub(group, parts, side, ex, h, resources.models);
        }
    }

    if (cz === stationMinCz) {
        parts.concourseEnamel.push(createMosaicBox(0, Y_L1 + h / 2, -END_WALL_Z - 0.2, CONCOURSE_HALF_WIDTH * 2 + 0.8, h, 0.4, ENAMEL_TILE));
        parts.plinth.push(new THREE.BoxGeometry(CONCOURSE_HALF_WIDTH * 2, 0.14, 0.04).translate(0, Y_L1 + 0.07, -END_WALL_Z + 0.01));
        addConcourseHeadwallDecor(parts, -END_WALL_Z, '+z', [0, 0.5, 0.5, 1]);
    }
    if (cz === stationMaxCz) {
        parts.concourseEnamel.push(createMosaicBox(0, Y_L1 + h / 2, END_WALL_Z + 0.2, CONCOURSE_HALF_WIDTH * 2 + 0.8, h, 0.4, ENAMEL_TILE));
        parts.plinth.push(new THREE.BoxGeometry(CONCOURSE_HALF_WIDTH * 2, 0.14, 0.04).translate(0, Y_L1 + 0.07, END_WALL_Z - 0.01));
        addConcourseHeadwallDecor(parts, END_WALL_Z, '-z', [0.5, 0, 1, 0.5]);
    }
}

function addConcourseWallAd(parts, side, z, w, h, uvRect) {
    const wallX = side * CONCOURSE_HALF_WIDTH;
    const facing = side < 0 ? '+x' : '-x';
    parts.plinth.push(new THREE.BoxGeometry(0.08, h + 0.14, w + 0.14).translate(wallX - side * 0.04, Y_L1 + 1.54, z));
    parts.steel.push(
        new THREE.BoxGeometry(0.088, 0.022, w + 0.16).translate(wallX - side * 0.044, Y_L1 + 1.54 + h / 2 + 0.07, z),
        new THREE.BoxGeometry(0.088, 0.022, w + 0.16).translate(wallX - side * 0.044, Y_L1 + 1.54 - h / 2 - 0.07, z),
    );
    parts.trackAds.push(createVerticalQuad(wallX - side * 0.09, Y_L1 + 1.54, z, w, h, facing, uvRect));
}

function addConcourseExitMural(parts, side, zCenter) {
    // Wide flush Mong Kok L1 Concourse Exit Directory & Street Map mural (4.60 m W x 1.72 m H, ref_mok_exit_map.jpg)
    const wallX = side * (CONCOURSE_HALF_WIDTH - 0.035);
    const facing = side < 0 ? '+x' : '-x';
    addFramedPanel(parts, wallX, Y_L1 + 1.66, zCenter, 4.6, 1.72, facing, [0, 0, 1, 1], 0.026, 0.022, 'concourseExitMural');
}

function isWallSpotClear(cz, side, zCenter, halfSpan, exitOpenings, l1) {
    const z0 = zCenter - halfSpan;
    const z1 = zCenter + halfSpan;
    if (exitOpenings.some((e) => e.side === side && z1 > e.zMin - 0.3 && z0 < e.zMax + 0.3)) return false;
    if (cz === l1.streetLiftAlcove.cz && side === -1 && z1 > -8.6 && z0 < -3.6) return false;
    for (const shop of l1.shopPlacements) {
        if (shop.cz !== cz || shop.side !== side) continue;
        const sw = getShopModelSpec(shop.tenant).width / 2 + 0.25;
        if (z1 > shop.z - sw && z0 < shop.z + sw) return false;
    }
    for (const bank of l1.ticketBanks) {
        if (bank.cz !== cz || bank.freestanding) continue;
        const bankSide = bank.x > 0 ? 1 : -1;
        if (bankSide !== side) continue;
        if (z1 > bank.z - bank.sz / 2 - 0.25 && z0 < bank.z + bank.sz / 2 + 0.25) return false;
    }
    return true;
}

// Authentic East perforated stainless barrier (c33-c45), West 3-bar tubular stainless railing (c35, c48-c54),
// and full-height mosaic / silver-enamel service-core partitions driven directly by L1_BARRIER_SEGMENTS.
function addPerforatedBarrier(parts, seg) {
    const cx = (seg.xMin + seg.xMax) / 2;
    const czPos = (seg.zMin + seg.zMax) / 2;
    const len = seg.orientation === 'ew' ? seg.xMax - seg.xMin : seg.zMax - seg.zMin;
    if (len < 0.15) return;
    const h = seg.height;
    const postCount = Math.max(2, Math.round(len / 1.55) + 1);
    const alongZ = seg.orientation === 'ns';

    if (alongZ) {
        parts.steel.push(
            new THREE.CylinderGeometry(0.025, 0.025, len, 8).rotateX(Math.PI / 2).translate(cx, Y_L1 + h, czPos),
            new THREE.BoxGeometry(0.055, 0.075, len).translate(cx, Y_L1 + 0.038, czPos),
            new THREE.BoxGeometry(0.032, 0.026, len).translate(cx, Y_L1 + 0.92, czPos),
            new THREE.BoxGeometry(0.032, 0.026, len).translate(cx, Y_L1 + 0.2, czPos),
        );
        parts.perforatedSteel.push(new THREE.BoxGeometry(0.018, 0.72, len - 0.04).translate(cx, Y_L1 + 0.56, czPos));
        for (let i = 0; i < postCount; i++) {
            const pz = seg.zMin + 0.04 + (i / (postCount - 1)) * Math.max(0.04, len - 0.08);
            parts.steel.push(new THREE.CylinderGeometry(0.022, 0.022, h, 8).translate(cx, Y_L1 + h / 2, pz));
        }
        addContactShadow(parts, cx, czPos, 0.18, len, 0.18, Y_L1);
        return;
    }
    parts.steel.push(
        new THREE.CylinderGeometry(0.025, 0.025, len, 8).rotateZ(Math.PI / 2).translate(cx, Y_L1 + h, czPos),
        new THREE.BoxGeometry(len, 0.075, 0.055).translate(cx, Y_L1 + 0.038, czPos),
    );
    parts.perforatedSteel.push(new THREE.BoxGeometry(len - 0.04, 0.72, 0.018).translate(cx, Y_L1 + 0.56, czPos));
    addContactShadow(parts, cx, czPos, len, 0.18, 0.18, Y_L1);
}

function addThreeBarRailing(parts, seg) {
    const cx = (seg.xMin + seg.xMax) / 2;
    const czPos = (seg.zMin + seg.zMax) / 2;
    const len = seg.zMax - seg.zMin;
    if (len < 0.15) return;
    const h = seg.height;
    const postCount = Math.max(2, Math.round(len / 1.55) + 1);
    for (const [ry, rad] of [[h, 0.024], [0.72, 0.016], [0.38, 0.016]]) {
        parts.steel.push(new THREE.CylinderGeometry(rad, rad, len, 8).rotateX(Math.PI / 2).translate(cx, Y_L1 + ry, czPos));
    }
    for (let i = 0; i < postCount; i++) {
        const pz = seg.zMin + 0.04 + (i / (postCount - 1)) * Math.max(0.04, len - 0.08);
        parts.steel.push(
            new THREE.CylinderGeometry(0.022, 0.022, h, 8).translate(cx, Y_L1 + h / 2, pz),
            new THREE.CylinderGeometry(0.045, 0.048, 0.014, 8).translate(cx, Y_L1 + 0.007, pz),
        );
    }
    addContactShadow(parts, cx, czPos, 0.14, len, 0.14, Y_L1);
}

function addL1PerimeterBarriers(parts, cz, barrierSegments) {
    for (const seg of barrierSegments) {
        if (seg.cz !== cz) continue;
        const cx = (seg.xMin + seg.xMax) / 2;
        const czPos = (seg.zMin + seg.zMax) / 2;
        const sx = seg.xMax - seg.xMin;
        const sz = seg.zMax - seg.zMin;
        switch (seg.style) {
            case 'perforated_steel': {
                addPerforatedBarrier(parts, seg);
                break;
            }
            case 'three_bar_rail': {
                addThreeBarRailing(parts, seg);
                break;
            }
            case 'service_wall': {
                // NE Exit B arrival satin silver-grey service-core wall + backlit "✕ 不准等候 No waiting ✕" fascia (c22-c26)
                parts.silverEnamel.push(createMosaicBox(cx, Y_L1 + CONCOURSE_CEILING_OFFSET / 2, czPos, sx, CONCOURSE_CEILING_OFFSET, sz, ENAMEL_TILE));
                parts.plinth.push(new THREE.BoxGeometry(sx + 0.04, 0.14, sz + 0.04).translate(cx, Y_L1 + 0.07, czPos));
                const panelSteps = Math.max(2, Math.round(sz / 1.4));
                for (let k = 1; k < panelSteps; k++) {
                    const jz = seg.zMin + (k / panelSteps) * sz;
                    parts.ceilingGroove.push(new THREE.BoxGeometry(sx + 0.012, CONCOURSE_CEILING_OFFSET - 0.16, 0.014).translate(cx, Y_L1 + 1.56, jz));
                }
                // Backlit "✕ 不准等候 No waiting ✕" fascia facing Exit B arrival (+x, Slot 12 flipY=true: [0, 0.125, 0.5, 0.25])
                addFramedPanel(parts, seg.xMax + 0.015, Y_L1 + 2.38, 0.2, 2.2, 0.54, '+x', [0, 0.125, 0.5, 0.25], 0.022, 0.024, 'concourseSignsL1');
                addContactShadow(parts, cx, czPos, sx, sz, 0.3, Y_L1);
                break;
            }
            case 'solid_partition': {
                parts.greyMosaic.push(createMosaicBox(cx, Y_L1 + CONCOURSE_CEILING_OFFSET / 2, czPos, sx, CONCOURSE_CEILING_OFFSET, sz, MOSAIC_TILE));
                parts.plinth.push(new THREE.BoxGeometry(sx + 0.04, 0.14, sz + 0.04).translate(cx, Y_L1 + 0.07, czPos));
                if (seg.orientation === 'ew' && sx >= 4) {
                    parts.signMongKok.push(
                        createVerticalQuad(cx, Y_L1 + 2.02, seg.zMin - 0.02, 2.1, 1.05, '-z'),
                        createVerticalQuad(cx, Y_L1 + 2.02, seg.zMax + 0.02, 2.1, 1.05, '+z'),
                    );
                }
                addContactShadow(parts, cx, czPos, sx, sz, 0.3, Y_L1);
                break;
            }
            default: {
                break;
            }
        }
    }
}

function getBankCabinetPositions(seg) {
    const margin = 0.16;
    if (seg.len < 0.54) return [seg.mid];
    const usable = seg.len - margin * 2;
    const count = Math.max(2, Math.round(usable / 0.84) + 1);
    const out = [];
    for (let i = 0; i < count; i++) {
        out.push(seg.min + margin + (i / (count - 1)) * usable);
    }
    return out;
}

function chooseGateRotation(bank, pos, isFirst, isLast, segIndex, totalSegs) {
    if (bank.orientation === 'ew') {
        const defaultRot = bank.entryDir === '+z' ? Math.PI : 0;
        if (isLast && segIndex < totalSegs - 1) return Math.PI; // flap points -X (away from wide lane)
        if (isFirst && segIndex > 0) return 0; // flap points +X (away from wide lane)
        return defaultRot;
    }
    // orientation === 'ns': rotY = +PI/2 faces +X (flap -Z); rotY = -PI/2 faces -X (flap +Z)
    const defaultRot = bank.entryDir === '-x' ? Math.PI / 2 : -Math.PI / 2;
    if (isLast && segIndex < totalSegs - 1) return Math.PI / 2; // flap points -Z (away from wide lane)
    if (isFirst && segIndex > 0) return -Math.PI / 2; // flap points +Z (away from wide lane)
    return defaultRot;
}

// 8 perimeter C3025 contactless fare-gate banks (49 gates) with clear 1.36 m wide accessible lanes & overhead lightboxes.
function addL1FareGateBanks(ctx) {
    const { group, parts, cz, resources, station } = ctx;
    const { getFareGateSolidSegments, l1 } = station;
    const { models } = resources;
    const l1Signs = models.concourseSignsL1 || {};
    const placements = [];

    for (const bank of l1.fareGateBanks) {
        if (bank.cz !== cz) continue;
        const segments = getFareGateSolidSegments(bank);
        const signRot = bank.orientation === 'ew' ? 0 : Math.PI / 2;

        segments.forEach((seg, segIndex) => {
            const coords = getBankCabinetPositions(seg);
            coords.forEach((coord, idx) => {
                const rotY = chooseGateRotation(bank, coord, idx === 0, idx === coords.length - 1, segIndex, segments.length);
                if (bank.orientation === 'ew') {
                    placements.push([coord, Y_L1, bank.axisCoord, rotY]);
                } else {
                    placements.push([bank.axisCoord, Y_L1, coord, rotY]);
                }
            });
            if (bank.orientation === 'ew') {
                addContactShadow(parts, seg.mid, bank.axisCoord, seg.len, bank.depth, 0.24, Y_L1);
            } else {
                addContactShadow(parts, bank.axisCoord, seg.mid, bank.depth, seg.len, 0.24, Y_L1);
            }
            const clearOfWide = bank.wideLanes.every((wl) => Math.abs(seg.mid - wl) >= 1.95);
            if (seg.len >= 1.5 && clearOfWide && l1Signs.gateEntry) {
                const sx = bank.orientation === 'ew' ? seg.mid : bank.axisCoord;
                const sz = bank.orientation === 'ew' ? bank.axisCoord : seg.mid;
                addClonedModel(group, l1Signs.gateEntry, sx, Y_L1 + 2.66, sz, signRot);
            }
        });

        for (const laneCenter of bank.wideLanes) {
            if (!l1Signs.gateWide) continue;
            const wx = bank.orientation === 'ew' ? laneCenter : bank.axisCoord;
            const wz = bank.orientation === 'ew' ? bank.axisCoord : laneCenter;
            addClonedModel(group, l1Signs.gateWide, wx, Y_L1 + 2.66, wz, signRot);
        }
    }

    addInstancedModelGroup(group, models.fareGate, placements, 'L1');
}

// Freestanding NE Ticket+AVM Island (walkable behind against crimson wall, NO phantom navy canopy!) + 3 compact wall banks.
function addL1TicketAndAvmBanks(ctx) {
    const { group, parts, cz, resources, station } = ctx;
    const { models } = resources;
    const ticketPlacements = [];
    const avmPlacements = [];

    for (const bank of station.l1.ticketBanks) {
        if (bank.cz !== cz) continue;
        const rotY = bank.facing === '-x' ? -Math.PI / 2 : Math.PI / 2;
        const count = bank.units.length;
        const pitch = Math.min(0.84, (bank.sz - 0.36) / Math.max(1, count - 1));
        const startZ = bank.z - ((count - 1) * pitch) / 2;

        bank.units.forEach((unitType, idx) => {
            const uz = startZ + idx * pitch;
            if (unitType === 'avm' && models.avmMachine) {
                avmPlacements.push([bank.x, Y_L1, uz, rotY]);
            } else {
                ticketPlacements.push([bank.x, Y_L1, uz, rotY]);
            }
        });

        parts.plinth.push(new THREE.BoxGeometry(bank.sx + 0.04, 0.04, bank.sz).translate(bank.x, Y_L1 + 0.02, bank.z));
        addContactShadow(parts, bank.x, bank.z, bank.sx + 0.16, bank.sz + 0.18, 0.28, Y_L1);
    }

    addInstancedModelGroup(group, models.ticketMachine, ticketPlacements, 'L1');
    addInstancedModelGroup(group, models.avmMachine, avmPlacements, 'L1');
}

// Unpaid-Only Retail & Banking Clusters (ZERO shops in Paid Area; prototypes pre-scaled flush to CONCOURSE_CEILING_OFFSET = 3.05 m).
function addL1ShopsAndBanks(ctx) {
    const { group, parts, cz, resources, station } = ctx;
    const { models } = resources;
    for (const shop of station.l1.shopPlacements) {
        if (shop.cz !== cz) continue;
        const spec = getShopModelSpec(shop.tenant);
        const model = models[spec.key] || models.shopfrontBank;
        const x = shop.side * CONCOURSE_HALF_WIDTH;
        const rotY = shop.side < 0 ? Math.PI / 2 : -Math.PI / 2;
        addClonedModel(group, model, x, Y_L1, shop.z, rotY);
        addContactShadow(parts, shop.side * (CONCOURSE_HALF_WIDTH - 0.36), shop.z, 0.72, spec.width, 0.3, Y_L1);
    }
}

// Two curved yellow-band East CSCs straddling x = +6.0 + white 乘客資訊 QR Totem + Wall AED + overhead 客務中心 ? ↑ signs.
function addL1CscBooths(ctx) {
    const { group, parts, cz, resources, station } = ctx;
    const { models } = resources;
    const l1Signs = models.concourseSignsL1 || {};
    const ceilScaleY = CONCOURSE_CEILING_OFFSET / 3;

    for (const csc of station.l1.cscBooths) {
        if (csc.cz !== cz) continue;
        const booth = addClonedModel(group, models.customerService, csc.x, Y_L1, csc.z, Math.PI / 2, true);
        if (booth) {
            booth.scale.set(csc.shape === 'circular' ? 0.66 : 0.84, ceilScaleY, 0.96);
        }
        addContactShadow(parts, csc.x, csc.z, csc.sx + 0.35, csc.sz + 0.35, 0.4, Y_L1);

        if (csc.hasInfoTotem && csc.totemPos && models.infoTotem) {
            addClonedModel(group, models.infoTotem, csc.totemPos.x, Y_L1, csc.totemPos.z, -Math.PI / 2);
            addContactShadow(parts, csc.totemPos.x, csc.totemPos.z, 0.34, 0.72, 0.22, Y_L1);
        }
        if (csc.hasAed && csc.aedPos) {
            parts.plinth.push(new THREE.BoxGeometry(0.18, 0.14, 0.6).translate(csc.aedPos.x, Y_L1 + 0.07, csc.aedPos.z));
            parts.brushedStainless.push(new THREE.BoxGeometry(0.14, 1.9, 0.56).translate(csc.aedPos.x, Y_L1 + 1.09, csc.aedPos.z));
            parts.steel.push(new THREE.BoxGeometry(0.16, 0.036, 0.58).translate(csc.aedPos.x, Y_L1 + 2.05, csc.aedPos.z));
            addWallAedCabinet(parts, csc.aedPos.x - 0.072, Y_L1 + 1.46, csc.aedPos.z, '-x');
            addWallAedCabinet(parts, csc.aedPos.x + 0.072, Y_L1 + 1.46, csc.aedPos.z, '+x');
            addContactShadow(parts, csc.aedPos.x, csc.aedPos.z, 0.24, 0.66, 0.16, Y_L1);
        }
        if (l1Signs.cscDir) {
            addClonedModel(group, l1Signs.cscDir, csc.x - 2.2, Y_L1 + 2.66, csc.z, 0);
        }
    }
}

// Authentic Paid-Area Public Toilets tucked inside NW Paid corner (cz = -4, flush to 3.05 m ceiling, recessed privacy vestibule baffles).
function addL1PaidToilets(ctx) {
    const { group, parts, resources } = ctx;
    const { models } = resources;
    const t = ctx.station.l1.paidToiletBox;
    const h = CONCOURSE_CEILING_OFFSET;
    const frontX = t.x + t.sx / 2; // -3.80
    const backX = t.x - t.sx / 2; // -5.90
    const zMin = t.z - t.sz / 2; // -4.05
    const zMax = t.z + t.sz / 2; // -0.55

    parts.greyMosaic.push(
        createMosaicBox(backX + 0.12, Y_L1 + h / 2, t.z, 0.24, h, t.sz, MOSAIC_TILE),
        createMosaicBox(t.x, Y_L1 + h / 2, zMin + 0.1, t.sx - 0.48, h, 0.2, MOSAIC_TILE),
        createMosaicBox(t.x, Y_L1 + h / 2, zMax - 0.1, t.sx - 0.48, h, 0.2, MOSAIC_TILE),
        createMosaicBox(frontX - 0.12, Y_L1 + 2.19 + (h - 2.19) / 2, t.z, 0.24, h - 2.19, t.sz, MOSAIC_TILE),
    );
    parts.soffitPlain.push(createSubdividedPlane(t.x + 0.1, Y_L1 + 2.52, t.z, t.sx - 0.4, t.sz - 0.4, false, 2));
    parts.lightPanel.push(
        new THREE.PlaneGeometry(0.28, t.sz - 0.56).rotateX(Math.PI / 2).translate(t.x + 0.18, Y_L1 + 2.5, t.z),
        new THREE.PlaneGeometry(0.18, t.sz - 0.56).rotateX(Math.PI / 2).translate(t.x - 0.55, Y_L1 + 2.5, t.z),
    );
    // Internal privacy vestibule baffle screen resting cleanly atop its 0.14 m floor plinth (zero bottom Z-fighting, N22)
    parts.smoothConcreteGrey.push(
        new THREE.BoxGeometry(0.08, 2.24, t.sz - 0.64).translate(t.x - 0.26, Y_L1 + 1.26, t.z),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(0.1, 0.14, t.sz - 0.62).translate(t.x - 0.26, Y_L1 + 0.07, t.z),
    );

    const piers = [
        [zMin + 0.13, 0.26],
        [t.z - 0.54, 0.26],
        [t.z + 0.54, 0.26],
        [zMax - 0.13, 0.26],
    ];
    for (const [pz, pw] of piers) {
        parts.greyMosaic.push(createMosaicBox(frontX - 0.12, Y_L1 + 1.08, pz, 0.24, 2.16, pw, MOSAIC_TILE));
        parts.plinth.push(new THREE.BoxGeometry(0.026, 0.14, pw - 0.004).translate(frontX + 0.013, Y_L1 + 0.07, pz));
    }
    const doorSpecs = [
        [t.z - 1.08, 'mtrNavy'],
        [t.z, 'ktlLineGreen'],
        [t.z + 1.08, 'concourseEnamel'],
    ];
    for (const [doorZ, accentKey] of doorSpecs) {
        parts.steel.push(
            new THREE.BoxGeometry(0.265, 2.16, 0.036).translate(frontX - 0.12, Y_L1 + 1.08, doorZ - 0.39),
            new THREE.BoxGeometry(0.265, 2.16, 0.036).translate(frontX - 0.12, Y_L1 + 1.08, doorZ + 0.39),
            new THREE.BoxGeometry(0.275, 0.055, 0.82).translate(frontX - 0.12, Y_L1 + 2.16, doorZ),
        );
        // Color-coded HK MTR doorway lintel plaque (Male navy / Accessible green / Female crimson)
        parts[accentKey].push(new THREE.BoxGeometry(0.026, 0.085, 0.52).translate(frontX + 0.015, Y_L1 + 2.25, doorZ));
        // Subtle recessed inner stainless door silhouette behind privacy baffle
        parts.brushedStainless.push(new THREE.BoxGeometry(0.03, 2.08, 0.62).translate(t.x - 0.21, Y_L1 + 1.04, doorZ));
    }

    // Authentic dark charcoal MTR backlit `洗手間 Toilets` fascia (exit-signs-atlas Row 2 Col 1, 3.18:1 -> 1.78x0.56m exact 1:1!)
    parts.plinth.push(new THREE.BoxGeometry(0.1, 0.6, 1.86).translate(frontX + 0.05, Y_L1 + 2.6, t.z));
    parts.steel.push(
        new THREE.BoxGeometry(0.12, 0.022, 1.9).translate(frontX + 0.055, Y_L1 + 2.91, t.z),
        new THREE.BoxGeometry(0.12, 0.022, 1.9).translate(frontX + 0.055, Y_L1 + 2.29, t.z),
    );
    parts.toiletFascia.push(createVerticalQuad(frontX + 0.106, Y_L1 + 2.6, t.z, 1.78, 0.56, '+x', [0.5, 0.25, 1, 0.5]));
    addTactileRunClipped(parts, t.z, frontX + 0.1, -0.6, Y_L1, false, [], 'tactileCharcoal');
    addContactShadow(parts, t.x, t.z, t.sx, t.sz, 0.32, Y_L1);

    if (models.exitSigns?.toilets) {
        addClonedModel(group, models.exitSigns.toilets, -1.6, Y_L1 + 2.66, t.z, Math.PI / 2);
    }
}

// Exit A1 Street Lift Alcove + Authentic Hongkong Post Emerald Green Post Box in NW Unpaid Corridor (cz = -4, -X).
function addL1StreetLiftAlcove(ctx) {
    const { group, parts, resources } = ctx;
    const { models } = resources;
    const s = ctx.station.l1.streetLiftAlcove;
    const h = CONCOURSE_CEILING_OFFSET;
    const frontX = s.x + s.sx / 2; // -9.90

    parts.greyMosaic.push(createMosaicBox(s.x, Y_L1 + h / 2, s.z, s.sx, h, s.sz, MOSAIC_TILE));
    parts.plinth.push(new THREE.BoxGeometry(s.sx - 0.016, 0.14, s.sz + 0.032).translate(s.x + 0.024, Y_L1 + 0.07, s.z));
    parts.liftDoors.push(createVerticalQuad(frontX + 0.026, Y_L1 + 1.08, s.z, 1.38, 2.16, '+x'));
    // Stop flank frosted-mint panels cleanly at y = 2.18 beneath the full-width top transom (zero double-pane Z-fighting!)
    parts.liftFrostedMint.push(
        createVerticalQuad(frontX + 0.02, Y_L1 + 1.16, s.z - 1.12, 0.78, 2.02, '+x'),
        createVerticalQuad(frontX + 0.02, Y_L1 + 1.16, s.z + 1.12, 0.78, 2.02, '+x'),
        createVerticalQuad(frontX + 0.02, Y_L1 + 2.18 + (h - 2.22) / 2, s.z, 3.08, h - 2.22, '+x'),
    );
    // 3 Horizontal crimson safety stripes & vertical brushed-stainless mullions matching L1 Lift glazing (N21)
    for (const flankZ of [s.z - 1.12, s.z + 1.12]) {
        for (const stripeY of [1.03, 1.09, 1.15]) {
            parts.redMosaic.push(new THREE.BoxGeometry(0.014, 0.026, 0.74).translate(frontX + 0.03, Y_L1 + stripeY, flankZ));
        }
    }
    for (const mz of [s.z - s.sz / 2, s.z + s.sz / 2]) {
        parts.steel.push(new THREE.BoxGeometry(0.045, h, 0.045).translate(frontX + 0.01, Y_L1 + h / 2, mz));
    }
    parts.steel.push(new THREE.BoxGeometry(0.045, 0.045, s.sz + 0.04).translate(frontX + 0.01, Y_L1 + h - 0.022, s.z));
    addClonedModel(group, models.liftPanel, frontX + 0.005, Y_L1, s.z, Math.PI / 2);
    addContactShadow(parts, s.x, s.z, s.sx + 0.12, s.sz + 0.12, 0.3, Y_L1);

    // Cylindrical Hongkong Post emerald-green street-concourse Post Box at Exit A1 alcove shoulder (N21)
    if (s.postBoxPos) {
        const { x: px, z: pz } = s.postBoxPos;
        parts.plinth.push(new THREE.CylinderGeometry(0.24, 0.26, 0.18, 12).translate(px, Y_L1 + 0.09, pz));
        parts.ktlLineGreen.push(
            new THREE.CylinderGeometry(0.22, 0.22, 1.18, 12).translate(px, Y_L1 + 0.77, pz),
            new THREE.CylinderGeometry(0.25, 0.23, 0.12, 12).translate(px, Y_L1 + 1.4, pz),
        );
        parts.whiteEnamel.push(new THREE.BoxGeometry(0.03, 0.22, 0.26).translate(px + 0.21, Y_L1 + 1.14, pz));
        parts.plinth.push(new THREE.BoxGeometry(0.014, 0.055, 0.2).translate(px + 0.234, Y_L1 + 1.19, pz));
        addContactShadow(parts, px, pz, 0.56, 0.56, 0.2, Y_L1);
    }

    if (models.concourseSignsL1?.exitLift) {
        addClonedModel(group, models.concourseSignsL1.exitLift, -8.35, Y_L1 + 2.66, s.z, Math.PI / 2);
    }
}

// 90°-Corrected Translucent Frosted-Mint Glass 3-Level L1 Lift Shaft (cz = -1, flush to CONCOURSE_CEILING_OFFSET = 3.05 m):
// Doors face SOUTH (+Z) & NORTH (-Z) matching L2/L3; full frosted pale-mint glass & 3 red safety stripes on ±X flanks (c48, ref_mongkok_lift.jpg).
function addConcourseLiftEnclosure(parts, group, models, liftShaft) {
    const l = liftShaft;
    const h = CONCOURSE_CEILING_OFFSET;
    const hx = l.sx / 2; // 2.05
    const hz = l.sz / 2; // 1.75

    // Inner core structural frame cleanly tucked 0.06 m under the top steel cap (zero roof coplanar overlap!)
    parts.greyMosaic.push(createMosaicBox(0, Y_L1 + (h - 0.06) / 2, 0, l.sx - 0.14, h - 0.06, l.sz - 0.14, MOSAIC_TILE));
    parts.plinth.push(new THREE.BoxGeometry(l.sx + 0.032, 0.14, l.sz + 0.032).translate(0, Y_L1 + 0.07, 0));
    parts.steel.push(
        new THREE.BoxGeometry(l.sx + 0.04, 0.06, l.sz + 0.04).translate(0, Y_L1 + h - 0.03, 0),
        new THREE.BoxGeometry(l.sx + 0.02, 0.05, l.sz + 0.02).translate(0, Y_L1 + 2.72, 0),
    );
    addContactShadow(parts, 0, 0, l.sx, l.sz, 0.4, Y_L1);

    // Full translucent frosted pale-mint glass side walls on ±X with brushed-stainless vertical mullions & 3 horizontal red stripes
    for (const sideX of [-1, 1]) {
        const fx = sideX * hx;
        const facingX = sideX > 0 ? '+x' : '-x';
        parts.liftFrostedMint.push(createVerticalQuad(fx, Y_L1 + 1.58, 0, l.sz - 0.08, h - 0.16, facingX));
        for (const stripeY of [1.03, 1.09, 1.15]) {
            parts.redMosaic.push(new THREE.BoxGeometry(0.014, 0.028, l.sz - 0.12).translate(fx + sideX * 0.008, Y_L1 + stripeY, 0));
        }
        for (const mz of [-hz, -0.58, 0.58, hz]) {
            parts.steel.push(new THREE.BoxGeometry(0.048, h, 0.048).translate(fx, Y_L1 + h / 2, mz));
        }
        parts.steel.push(
            new THREE.CylinderGeometry(0.02, 0.02, l.sz - 0.18, 8).rotateX(Math.PI / 2).translate(fx + sideX * 0.06, Y_L1 + 0.14, 0),
        );
    }

    // SOUTH (+Z) & NORTH (-Z) Lift Door Portals + Left Frosted-Mint Flank + Right Crimson Priority Directory + Priority/Others Floor Tiles
    for (const sideZ of [-1, 1]) {
        const fz = sideZ * hz;
        const facingZ = sideZ > 0 ? '+z' : '-z';
        const rotY = sideZ > 0 ? 0 : Math.PI;
        const leftX = -sideZ * 1.42;
        const rightX = sideZ * 1.42;

        parts.liftDoors.push(createVerticalQuad(0, Y_L1 + 1.08, fz + sideZ * 0.026, 1.44, 2.16, facingZ));
        addClonedModel(group, models.liftPanel, 0, Y_L1, fz + sideZ * 0.005, rotY);

        // Non-overlapping frosted-mint glass panels split cleanly around the 2.72 m horizontal steel bar & 2.94 m top steel cap
        parts.liftFrostedMint.push(
            createVerticalQuad(leftX, Y_L1 + 1.41, fz + sideZ * 0.014, 1.14, 2.54, facingZ),
            createVerticalQuad(0, Y_L1 + 2.425, fz + sideZ * 0.014, 1.64, 0.53, facingZ),
            createVerticalQuad(0, Y_L1 + 2.84, fz + sideZ * 0.014, l.sx - 0.08, 0.185, facingZ),
        );
        for (const stripeY of [1.03, 1.09, 1.15]) {
            parts.redMosaic.push(new THREE.BoxGeometry(1.1, 0.028, 0.014).translate(leftX, Y_L1 + stripeY, fz + sideZ * 0.024));
        }
        // Right flank: Crimson "優先使用 Priority" + L1 directory panel (Col 0 = L1)
        parts.liftPriorityPanel.push(createVerticalQuad(rightX, Y_L1 + 1.41, fz + sideZ * 0.014, 1.14, 2.54, facingZ, [0, 0, 1 / 3, 1]));

        parts.steel.push(
            new THREE.BoxGeometry(0.044, 2.69, 0.042).translate(-0.84, Y_L1 + 1.35, fz + sideZ * 0.018),
            new THREE.BoxGeometry(0.044, 2.69, 0.042).translate(0.84, Y_L1 + 1.35, fz + sideZ * 0.018),
            new THREE.CylinderGeometry(0.02, 0.02, 1.04, 8).rotateZ(Math.PI / 2).translate(leftX, Y_L1 + 0.14, fz + sideZ * 0.065),
            new THREE.CylinderGeometry(0.02, 0.02, 1.04, 8).rotateZ(Math.PI / 2).translate(rightX, Y_L1 + 0.14, fz + sideZ * 0.065),
        );

        // Charcoal threshold mat + crimson 優先使用 Priority (BL) & navy 其他乘客 Others (BR) queue tiles
        parts.plinth.push(new THREE.BoxGeometry(1.56, 0.008, 0.52).translate(0, Y_L1 + 0.004, fz + sideZ * 0.28));
        parts.concourseFloorDecals.push(
            createFloorDecalQuad(rightX * 0.45, Y_L1 + 0.01, fz + sideZ * 1.02, 0.84, 0.84, [0, 0, 0.5, 0.5], rotY),
            createFloorDecalQuad(leftX * 0.45, Y_L1 + 0.01, fz + sideZ * 1.02, 0.84, 0.84, [0.5, 0, 1, 0.5], rotY),
        );
    }

    if (models.concourseSignsL1?.liftTrain) {
        addClonedModel(group, models.concourseSignsL1.liftTrain, 0, Y_L1 + 2.66, 4.2, 0);
        addClonedModel(group, models.concourseSignsL1.liftTrain, 0, Y_L1 + 2.66, -4.2, Math.PI);
    }
}

const L1_CURVED_HYDRANT_SPOTS = [
    { cz: -2, x: 5.4, z: 8 + PILLAR_SIZE_Z / 2 + 0.01, rotY: 0 },
    { cz: 0, x: -5.4, z: -8 - PILLAR_SIZE_Z / 2 - 0.01, rotY: Math.PI },
    { cz: 1, x: 5.4, z: -8 - PILLAR_SIZE_Z / 2 - 0.01, rotY: Math.PI },
];

function addConcourseColumnPropsL1(ctx, zMin, zMax, floorOpenings, beamSoffitH) {
    const { group, parts, cz, resources } = ctx;
    const { models } = resources;

    // Curved brushed-stainless Fire Hydrant cabinets hugging escalator-end / paid-aisle columns (c44)
    for (const spot of L1_CURVED_HYDRANT_SPOTS) {
        if (spot.cz !== cz || !models.hydrantCurved) continue;
        addClonedModel(group, models.hydrantCurved, spot.x, Y_L1, spot.z, spot.rotY);
        addContactShadow(parts, spot.x, spot.z + (spot.rotY === 0 ? 0.2 : -0.2), 0.84, 0.44, 0.22, Y_L1);
    }

    for (const [cxPos, czPos] of [[-5.4, -3], [5.4, -3], [-5.4, 5], [5.4, 5]]) {
        if (czPos > zMin + 1 && czPos < zMax - 1) {
            addClonedModel(group, models.cctv, cxPos, Y_L1 + beamSoffitH, czPos, 0);
        }
    }
    const l1Bin = models.trashBinStainless || models.trashBin;
    for (const [tx, tz] of [[-4.5, -8], [4.5, -8], [-4.5, 8], [4.5, 8]]) {
        if (tz > zMin + 1 && tz < zMax - 1 && !overlapsAnyOpening(tx - 0.4, tx + 0.4, tz - 0.4, tz + 0.4, floorOpenings)) {
            addClonedModel(group, l1Bin, tx, Y_L1, tz, 0);
            addContactShadow(parts, tx, tz, 0.46, 0.46, 0.22, Y_L1);
        }
    }

    // Blue-bar 14°C 15:29 Concourse Weather/Service Info LCDs (flush into 3.05 m ceiling!)
    const infoLcd = models.concourseInfoLcd || models.pidMonitor;
    addClonedModel(group, infoLcd, -4.15, Y_L1 + 2.64, -6.2, 0);
    addClonedModel(group, infoLcd, 4.15, Y_L1 + 2.64, 6.2, 0);
}

function addSingleConcourseColumnL1(parts, px, pz, beamSoffitH, useTwoTone, boardUvs) {
    const faceZ = PILLAR_SIZE_Z / 2;
    if (useTwoTone) {
        addTwoTonePillarWithPlinth(parts, px, pz, Y_L1, PILLAR_SIZE_X, PILLAR_SIZE_Z, beamSoffitH);
    } else {
        addPillarWithPlinth(parts, px, pz, Y_L1, PILLAR_SIZE_X, PILLAR_SIZE_Z, beamSoffitH);
    }
    const frontUv = pz < 0 ? boardUvs.exit : boardUvs.plat;
    const backUv = px > 0 ? boardUvs.esc : boardUvs.exit;
    addFramedPanel(parts, px, Y_L1 + 1.66, pz + faceZ, 0.58, 0.88, '+z', frontUv, 0.022, 0.02, 'concourseSignsL1');
    addFramedPanel(parts, px, Y_L1 + 1.66, pz - faceZ, 0.56, 0.84, '-z', backUv, 0.022, 0.02, 'concourseSignsL1');
    parts.concourseSignsL1.push(createVerticalQuad(px, Y_L1 + 2.34, pz + faceZ + 0.012, 0.22, 0.22, '+z', boardUvs.wifi));
    addPillarMicroFixtures(parts, px, pz - faceZ, -1, Y_L1);
}

function addConcourseColumnsL1(ctx, zMin, zMax, floorOpenings) {
    const { parts, cz } = ctx;
    const beamSoffitH = CONCOURSE_CEILING_OFFSET - 0.014;
    const useTwoTone = cz >= -2 && cz <= 2;
    const boardUvs = {
        exit: cz <= -1 ? [0.65625, 0.25, 0.828125, 0.5] : [0.828125, 0.25, 1, 0.5],
        plat: [0.5, 0.25, 0.65625, 0.5],
        esc: [0.828125, 0, 1, 0.25],
        wifi: [0.25, 0, 0.375, 0.125],
    };

    for (const px of [-5.4, 5.4]) {
        for (const pz of [-8, 8]) {
            if (pz < zMin + 0.9 || pz > zMax - 0.9) continue;
            if (overlapsAnyOpening(px - 0.7, px + 0.7, pz - 0.8, pz + 0.8, floorOpenings, 0.3)) continue;
            addSingleConcourseColumnL1(parts, px, pz, beamSoffitH, useTwoTone, boardUvs);
        }
    }

    addConcourseColumnPropsL1(ctx, zMin, zMax, floorOpenings, beamSoffitH);
}

const L1_WALL_AD_UVS = [
    [0, 0.5, 0.5, 1],
    [0.5, 0.5, 1, 1],
    [0, 0, 0.5, 0.5],
    [0.5, 0, 1, 0.5],
];

const L1_EXIT_MURAL_SPOTS = [
    { cz: -3, side: -1, z: -8.2 },
    { cz: -1, side: 1, z: 3.5 },
    { cz: 0, side: 1, z: -2.5 },
    { cz: 2, side: -1, z: -6.8 },
];

function addConcourseWallSlot(parts, cz, side, wz, exitOpenings, l1) {
    if (!isWallSpotClear(cz, side, wz, 1.35, exitOpenings, l1)) return;
    if (cz === -4 && side === 1 && wz < 0) return;
    if (wz === 0 && Math.abs(cz) % 2 === 1) {
        addFramedPanel(
            parts,
            side * (CONCOURSE_HALF_WIDTH - 0.04),
            Y_L1 + 1.55,
            wz,
            1.48,
            1.48,
            side < 0 ? '+x' : '-x',
            [0, 0, 1, 1],
            0.028,
            0.026,
            'stationLayoutMap',
        );
        return;
    }
    const uv = L1_WALL_AD_UVS[Math.abs(cz * 3 + wz + (side > 0 ? 1 : 0)) % L1_WALL_AD_UVS.length];
    addConcourseWallAd(parts, side, wz, 2.4, 1.2, uv);
}

function addConcourseWallAdsAndMaps(parts, cz, exitOpenings, l1) {
    for (const m of L1_EXIT_MURAL_SPOTS) {
        if (m.cz === cz && isWallSpotClear(cz, m.side, m.z, 2.5, exitOpenings, l1)) {
            addConcourseExitMural(parts, m.side, m.z);
        }
    }
    for (const side of [-1, 1]) {
        for (const wz of [-8, 0, 8]) {
            addConcourseWallSlot(parts, cz, side, wz, exitOpenings, l1);
        }
    }
}

function addConcourseCorridorWayfinding(group, cz, models) {
    const exitSigns = models.exitSigns || {};
    const fallback = models.hangingSigns?.[5];
    switch (cz) {
        case -4: {
            addClonedModel(group, exitSigns.A || fallback, -8.4, Y_L1 + 2.66, 3.8, 0);
            addClonedModel(group, exitSigns.B || fallback, 8.4, Y_L1 + 2.66, 3.8, 0);
            break;
        }
        case -3: {
            addClonedModel(group, exitSigns.B || fallback, 8.4, Y_L1 + 2.66, -5.5, 0);
            addClonedModel(group, exitSigns.A || fallback, -8.4, Y_L1 + 2.66, -5.5, 0);
            addClonedModel(group, exitSigns.toilets || fallback, -3.6, Y_L1 + 2.66, -7.8, 0);
            break;
        }
        case 2: {
            addClonedModel(group, exitSigns.C || fallback, -8.4, Y_L1 + 2.66, 0, Math.PI / 2);
            addClonedModel(group, exitSigns.D || fallback, 8.4, Y_L1 + 2.66, 0, -Math.PI / 2);
            break;
        }
        case 3:
        case 4: {
            addClonedModel(group, exitSigns.E || fallback, 0, Y_L1 + 2.66, cz === 3 ? 2.5 : -2.5, 0);
            break;
        }
        default: {
            break;
        }
    }
}

function addConcourseWallExtrasAndWayfinding(ctx, exitOpenings) {
    addConcourseWallAdsAndMaps(ctx.parts, ctx.cz, exitOpenings, ctx.station.l1);
    addConcourseCorridorWayfinding(ctx.group, ctx.cz, ctx.resources.models);
}

function addL1FloorMarkingsAndHatches(parts, cz, zMin, zMax, tactileBlocked, stationMinCz, stationMaxCz) {
    // Warm Mong Kok rose-terracotta inlaid terrazzo border bands framing Paid/Unpaid boundaries & column axes
    addTerrazzoBorderBand(parts, -6.24, -5.76, zMin, zMax, Y_L1, tactileBlocked, 'terrazzoRoseBorder');
    addTerrazzoBorderBand(parts, 5.76, 6.24, zMin, zMax, Y_L1, tactileBlocked, 'terrazzoRoseBorder');
    for (const tz of [-8, 8]) {
        if (tz > zMin + 0.35 && tz < zMax - 0.35) {
            addTerrazzoBorderBand(parts, -5.76, 5.76, tz - 0.22, tz + 0.22, Y_L1, tactileBlocked, 'terrazzoRoseBorder');
        }
    }

    // Continuous dark-charcoal BFA-2008 tactile guide strips (flush edge-to-edge across interior chunk borders — ZERO 1.2 m seam gaps!)
    const tacStart = cz === stationMinCz ? zMin + 0.6 : zMin;
    const tacEnd = cz === stationMaxCz ? zMax - 0.6 : zMax;
    addTactileRunClipped(parts, -8.4, tacStart, tacEnd, Y_L1, true, tactileBlocked, 'tactileCharcoal');
    addTactileRunClipped(parts, 8.4, tacStart, tacEnd, Y_L1, true, tactileBlocked, 'tactileCharcoal');
    if (cz >= -3 && cz <= 2) {
        const paidStart = cz === -3 ? zMin + 0.6 : zMin;
        const paidEnd = cz === 2 ? zMax - 0.6 : zMax;
        addTactileRunClipped(parts, -3.5, paidStart, paidEnd, Y_L1, true, tactileBlocked, 'tactileCharcoal');
        addTactileRunClipped(parts, 3.5, paidStart, paidEnd, Y_L1, true, tactileBlocked, 'tactileCharcoal');
    }

    // Orange diagonal cross-hatched Keep-Clear floor zones (transparent alpha TR quad [0.5, 0.5, 1, 1], c48-c59)
    if (cz === -2 || cz === -1) {
        for (const hz of [-7.5, -2.5, 2.5, 7.5]) {
            parts.concourseFloorDecals.push(createFloorDecalQuad(-6.8, Y_L1 + 0.01, hz, 1.3, 4.6, [0.5, 0.5, 1, 1], 0));
        }
    }
    if (cz === 0) {
        // Keep-clear orange cross-hatch directly outside Central Twin Escalators L1 mouth (c57-c59)
        parts.concourseFloorDecals.push(createFloorDecalQuad(0, Y_L1 + 0.01, -8.98, 3.9, 1.6, [0.5, 0.5, 1, 1], 0));
    }

    for (const [hx, hz] of [[1.4, -1.2], [-1.8, 3.8]]) {
        if (!overlapsAnyOpening(hx - 0.5, hx + 0.5, hz - 0.5, hz + 0.5, tactileBlocked)) {
            addFloorAccessHatch(parts, hx, hz, Y_L1, 0.72);
        }
    }
}

export function buildConcourseLevel(ctx) {
    const { group, parts, cx, cz, resources, station } = ctx;
    const { stationMinCz, stationMaxCz, getFloorOpenings, getExitOpenings, l1 } = station;
    const { zMin, zMax } = getStationZBounds(cz, stationMinCz, stationMaxCz);
    const floorOpenings = getFloorOpenings(cx, cz, Y_L1) || [];
    const exitOpenings = getExitOpenings(cx, cz) || [];

    addSlottedHorizontalSlab(parts, -CONCOURSE_HALF_WIDTH, CONCOURSE_HALF_WIDTH, zMin, zMax, Y_L1, 0, floorOpenings, 'terrazzo', {
        facingUp: true,
        tileScale: TERRAZZO_TILE,
    });
    const tactileBlocked = [...floorOpenings];
    if (cz === l1.liftShaft.cz) {
        tactileBlocked.push({ xMin: -2.2, xMax: 2.2, zMin: -2, zMax: 2 });
    }
    if (cz === l1.paidToiletBox.cz) {
        tactileBlocked.push({ xMin: -6, xMax: -3.7, zMin: -4.2, zMax: -0.4 });
    }

    addL1FloorMarkingsAndHatches(parts, cz, zMin, zMax, tactileBlocked, stationMinCz, stationMaxCz);
    addConcourseCeilingL1(ctx, zMin, zMax);
    addConcourseOuterWallsL1(ctx, zMin, zMax, exitOpenings);
    addConcourseColumnsL1(ctx, zMin, zMax, floorOpenings);
    addL1PerimeterBarriers(parts, cz, l1.barrierSegments);
    addL1FareGateBanks(ctx);
    addL1TicketAndAvmBanks(ctx);
    addL1ShopsAndBanks(ctx);
    addL1CscBooths(ctx);

    if (cz === l1.paidToiletBox.cz) {
        addL1PaidToilets(ctx);
        addL1StreetLiftAlcove(ctx);
    }
    if (cz === l1.liftShaft.cz) {
        addConcourseLiftEnclosure(parts, group, resources.models, l1.liftShaft);
    }
    addConcourseWallExtrasAndWayfinding(ctx, exitOpenings);
}

