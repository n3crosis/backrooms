import * as THREE from 'three';
import {
    CEILING_HEIGHT,
    CONCOURSE_CEILING_OFFSET,
    ESCALATOR_POSTER_UVS,
    FLOOR_PITCH,
    MOSAIC_TILE,
    SOFFIT_BOTTOM,
    Y_L1,
    Y_L2,
    Y_L3,
    isExpressLink,
} from './constants.js';
import {
    addClonedModel,
    addContactShadow,
    addFramedPanel,
    addHvacLouvreGrille,
    addWallAedCabinet,
    createFloorDecalQuad,
    createMosaicBox,
    createVerticalQuad,
    stripBoxBottomFace,
} from './geometry.js';

/**
 * Reusable Hong Kong MTR OTIS/Schindler Escalator, Curved 180° Tubular Handrail,
 * Brushed-Stainless Bullnose Balustrade, Parapet, Portrait Lightbox & Status Box Component.
 */


function addParapetCapAndRail(parts, x, z, len, toY, alongZ, omitRail) {
    const totalWallH = omitRail ? 1.04 : 1.0;
    const copingW = 0.22;
    const copingH = omitRail ? 0.032 : 0.045;
    const copingY = toY + totalWallH + copingH / 2;
    const railH = 0.12;
    const railY = toY + totalWallH + copingH + railH;
    const stanchionCount = Math.max(2, Math.round(len / 1.5));

    if (omitRail) {
        const cylLen = Math.max(0.06, len - 0.016);
        const cyl = new THREE.CylinderGeometry(0.082, 0.082, cylLen, 10);
        if (alongZ) cyl.rotateX(Math.PI / 2);
        else cyl.rotateZ(Math.PI / 2);
        parts.greyMosaic.push(cyl.translate(x, toY + totalWallH, z));
        return;
    }

    const copingLen = alongZ ? len + 0.04 : Math.max(0.1, len);
    const railLen = alongZ ? len : copingLen;
    parts.steel.push(
        alongZ
            ? new THREE.BoxGeometry(copingW, copingH, copingLen).translate(x, copingY, z)
            : new THREE.BoxGeometry(copingLen, copingH, copingW).translate(x, copingY, z),
        (alongZ
            ? new THREE.CylinderGeometry(0.022, 0.022, railLen, 8).rotateX(Math.PI / 2)
            : new THREE.CylinderGeometry(0.022, 0.022, railLen, 8).rotateZ(Math.PI / 2)
        ).translate(x, railY, z),
    );
    for (let k = 0; k <= stanchionCount; k++) {
        const offset = -railLen / 2 + 0.08 + (k / stanchionCount) * Math.max(0.1, railLen - 0.16);
        const px = alongZ ? x : x + offset;
        const pz = alongZ ? z + offset : z;
        parts.steel.push(
            new THREE.CylinderGeometry(0.032, 0.032, 0.012, 8).translate(px, copingY + copingH / 2 + 0.006, pz),
            new THREE.CylinderGeometry(0.015, 0.015, railH, 8).translate(px, copingY + copingH / 2 + railH / 2, pz),
        );
    }
}

export function addSolidParapetSegment(parts, x, z, len, toY, alongZ, outerDir = 0, omitRail = false, railsOnly = false) {
    const wallW = 0.18;
    const plinthH = 0.12;
    const totalWallH = omitRail ? 1.04 : 1.0;

    if (!railsOnly) {
        if (outerDir !== 0) {
            const plinthGeom = alongZ
                ? new THREE.BoxGeometry(0.024, plinthH, len).translate(x + outerDir * (wallW / 2 + 0.008), toY + plinthH / 2, z)
                : new THREE.BoxGeometry(len, plinthH, 0.024).translate(x, toY + plinthH / 2, z + outerDir * (wallW / 2 + 0.008));
            parts.plinth.push(plinthGeom);
        }
        parts.greyMosaic.push(
            alongZ
                ? createMosaicBox(x, toY + totalWallH / 2, z, wallW, totalWallH, len, MOSAIC_TILE)
                : createMosaicBox(x, toY + totalWallH / 2, z, len, totalWallH, wallW, MOSAIC_TILE),
        );
    }
    addParapetCapAndRail(parts, x, z, len, toY, alongZ, omitRail);
    if (outerDir !== 0 && !railsOnly) {
        const shadowX = alongZ ? x + outerDir * (wallW / 2 + 0.14) : x;
        const shadowZ = alongZ ? z : z + outerDir * (wallW / 2 + 0.14);
        const shadowW = alongZ ? 0.24 : Math.max(0.2, len - 0.1);
        const shadowD = alongZ ? Math.max(0.2, len - 0.1) : 0.24;
        addContactShadow(parts, shadowX, shadowZ, shadowW, shadowD, 0.04, toY);
    }
}

function addUpperPrivacyGlass(parts, x, toY, midZ, sideLen, facing) {
    parts.blackPrivacyGlass.push(createVerticalQuad(x, toY + 1.38, midZ, sideLen - 0.24, 0.62, facing));
    parts.plinth.push(new THREE.BoxGeometry(0.036, 0.045, sideLen - 0.2).translate(x, toY + 1.07, midZ));
    parts.steel.push(new THREE.BoxGeometry(0.032, 0.022, sideLen - 0.22).translate(x, toY + 1.7, midZ));
}

function addFullHeightSideWallSegment(parts, wallX, zMin, zMax, dir, toY, outerSign) {
    // Zone 4 L2 outer full-height 3.0 m grey-mosaic wall (X[±1.79, ±2.03] flush with piers, p_06 / hd_07 / p_12)
    const wallZ0 = dir > 0 ? zMin - 0.25 : zMin - 0.18;
    const wallZ1 = dir > 0 ? zMax + 0.18 : zMax + 0.25;
    const wallLen = wallZ1 - wallZ0;
    const wallMidZ = (wallZ0 + wallZ1) / 2;
    parts.greyMosaic.push(createMosaicBox(wallX, toY + SOFFIT_BOTTOM / 2, wallMidZ, 0.24, SOFFIT_BOTTOM, wallLen, MOSAIC_TILE));
    parts.plinth.push(new THREE.BoxGeometry(0.026, 0.14, wallLen).translate(wallX + outerSign * 0.125, toY + 0.07, wallMidZ));
    addContactShadow(parts, wallX + outerSign * 0.26, wallMidZ, 0.24, Math.max(0.2, wallLen - 0.1), 0.04, toY);
}

function addUpperSideGuard(parts, wallX, zMin, zMax, midZ, sideLen, dir, toY, sideSign, fullHeight, omitSideRail, addGlass, railsOnly = false) {
    if (fullHeight) {
        addFullHeightSideWallSegment(parts, wallX, zMin, zMax, dir, toY, sideSign);
        return;
    }
    addSolidParapetSegment(parts, wallX, midZ, sideLen, toY, true, sideSign, omitSideRail, railsOnly);
    if (addGlass) addUpperPrivacyGlass(parts, wallX, toY, midZ, sideLen, sideSign < 0 ? '-x' : '+x');
}

// Authentic Mong Kok 1.05 m solid 22 mm grey-mosaic parapet wall (L1 uses smooth rounded bullnose except Like Water rail)
export function addUpperOpeningBalustrade(
    parts,
    xMin,
    xMax,
    zStart,
    zEnd,
    toY,
    pairedSide = null,
    {
        keepBackRail = false,
        keepAllRails = false,
        withBlackPrivacyGlass = false,
        fullHeightEastWall = false,
        fullHeightWestWall = false,
        skipEastSide = false,
        skipWestSide = false,
        leftXOverride = null,
        rightXOverride = null,
        railsOnly = false,
    } = {},
) {
    const dir = Math.sign(zEnd - zStart) || 1;
    const zMin = Math.min(zStart, zEnd);
    const zMax = Math.max(zStart, zEnd);
    const midZ = (zMin + zMax) / 2;
    const sideLen = zMax - zMin + 0.36;
    const isL1 = toY >= Y_L1 - 0.1;
    const omitSideRail = isL1 && !keepAllRails;
    const addGlass = withBlackPrivacyGlass && isL1;

    const leftX = leftXOverride ?? xMin - 0.16;
    if (pairedSide !== 'east' && !skipWestSide) {
        addUpperSideGuard(parts, leftX, zMin, zMax, midZ, sideLen, dir, toY, -1, fullHeightWestWall, omitSideRail, addGlass, railsOnly);
    }
    const rightX = rightXOverride ?? xMax + 0.16;
    if (pairedSide !== 'west' && !skipEastSide) {
        addUpperSideGuard(parts, rightX, zMin, zMax, midZ, sideLen, dir, toY, 1, fullHeightEastWall, omitSideRail, addGlass, railsOnly);
    }

    const backZ = zStart - dir * 0.16;
    const leftInset = fullHeightWestWall || skipWestSide || railsOnly || !omitSideRail ? 0.12 : 0.095;
    const rightInset = fullHeightEastWall || skipEastSide || railsOnly || !omitSideRail ? 0.12 : 0.095;
    let backX0 = leftX + leftInset;
    if (pairedSide === 'east') backX0 = 0;
    let backX1 = rightX - rightInset;
    if (pairedSide === 'west') backX1 = 0;
    const omitBackRail = (isL1 || skipWestSide || skipEastSide) && !keepBackRail && !keepAllRails;
    addSolidParapetSegment(parts, (backX0 + backX1) / 2, backZ, Math.max(0.1, backX1 - backX0), toY, false, -dir, omitBackRail, railsOnly);
}

export function addEscalatorSilverLightbox(parts, x, y, z, width, height, facing, uvRect) {
    const sign = facing === '+x' ? 1 : -1;
    const depth = 0.045;
    const bezel = 0.028;
    const outerW = width + bezel * 2;
    const outerH = height + bezel * 2;
    parts.steel.push(
        new THREE.BoxGeometry(depth, bezel, outerW).translate(x + sign * (depth / 2), y + height / 2 + bezel / 2, z),
        new THREE.BoxGeometry(depth, bezel, outerW).translate(x + sign * (depth / 2), y - height / 2 - bezel / 2, z),
        new THREE.BoxGeometry(depth, outerH, bezel).translate(x + sign * (depth / 2), y, z - width / 2 - bezel / 2),
        new THREE.BoxGeometry(depth, outerH, bezel).translate(x + sign * (depth / 2), y, z + width / 2 + bezel / 2),
    );
    parts.plinth.push(new THREE.BoxGeometry(depth * 0.5, height, width).translate(x + sign * (depth * 0.25), y, z));
    parts.escalatorPosters.push(createVerticalQuad(x + sign * (depth * 0.85), y, z, width, height, facing, uvRect));
}

function pushArcPoints(pts, cs, ch, radius, a0, a1, segs, skipFirst = false) {
    for (let i = skipFirst ? 1 : 0; i <= segs; i++) {
        const a = a0 + (i / segs) * (a1 - a0);
        pts.push([cs + Math.cos(a) * radius, ch + Math.sin(a) * radius]);
    }
}

function sampleEscalatorDeckCurve(run, rise, slopeAngle, railHeight, sNoseStart = 0.68, sNoseEnd = 0.68) {
    const rElbow = 0.9;
    const tElbow = rElbow * Math.tan(slopeAngle / 2);
    const pts = [[-sNoseStart, railHeight]];
    pushArcPoints(pts, -tElbow, railHeight + rElbow, rElbow, -Math.PI / 2, -Math.PI / 2 + slopeAngle, 6, false);
    pushArcPoints(pts, run + tElbow, rise + railHeight - rElbow, rElbow, Math.PI / 2 + slopeAngle, Math.PI / 2, 6, false);
    pts.push([run + sNoseEnd, rise + railHeight]);
    return pts;
}

function sampleEscalatorHandrailPath(run, rise, slopeAngle, sNoseStart = 0.68, sNoseEnd = 0.68, rNose = 0.24) {
    const railH = 0.9;
    const pts = [[-Math.max(0.22, sNoseStart - 0.22), railH - rNose * 2]];
    // Smooth 180° rounded front newel nose curving around lower entry up onto landing deck
    pushArcPoints(pts, -sNoseStart, railH - rNose, rNose, -Math.PI / 2, -1.5 * Math.PI, 8, false);
    const deckPts = sampleEscalatorDeckCurve(run, rise, slopeAngle, railH, sNoseStart, sNoseEnd);
    for (let i = 1; i < deckPts.length; i++) pts.push(deckPts[i]);
    // Smooth 180° rounded upper newel nose curving back underneath into upper entry guard
    pushArcPoints(pts, run + sNoseEnd, rise + railH - rNose, rNose, Math.PI / 2, -Math.PI / 2, 8, true);
    pts.push([run + Math.max(0.14, sNoseEnd - 0.14), rise + railH - rNose * 2]);
    return pts;
}

function createIndexedSweptHandrail(bx, fromY, zStart, dir, pts, halfW = 0.044, halfH = 0.026) {
    const ringSegs = 8;
    const cols = ringSegs + 1;
    const rows = pts.length;
    const positions = new Float32Array(rows * cols * 3);
    const normals = new Float32Array(rows * cols * 3);
    const uvs = new Float32Array(rows * cols * 2);
    const indices = [];
    let arcLen = 0;

    for (let k = 0; k < rows; k++) {
        const [s, h] = pts[k];
        if (k > 0) arcLen += Math.hypot(s - pts[k - 1][0], h - pts[k - 1][1]);
        const pPrev = pts[Math.max(0, k - 1)];
        const pNext = pts[Math.min(rows - 1, k + 1)];
        const ds = pNext[0] - pPrev[0];
        const dh = pNext[1] - pPrev[1];
        const len = Math.hypot(ds, dh) || 1;
        const ts = ds / len;
        const th = dh / len;
        const ns = -th;
        const nh = ts;

        for (let j = 0; j < cols; j++) {
            const phi = (j / ringSegs) * Math.PI * 2;
            const cp = Math.cos(phi);
            const sp = Math.sin(phi);
            const lx = cp * halfW;
            const ln = sp * halfH;
            const idx = k * cols + j;
            positions[idx * 3] = bx + lx;
            positions[idx * 3 + 1] = fromY + h + ln * nh;
            positions[idx * 3 + 2] = zStart + dir * (s + ln * ns);

            const nx = cp / halfW;
            const ny = (sp / halfH) * nh;
            const nz = dir * (sp / halfH) * ns;
            const nLen = Math.hypot(nx, ny, nz) || 1;
            normals[idx * 3] = nx / nLen;
            normals[idx * 3 + 1] = ny / nLen;
            normals[idx * 3 + 2] = nz / nLen;
            uvs[idx * 2] = j / ringSegs;
            uvs[idx * 2 + 1] = arcLen;
        }
    }
    for (let k = 0; k < rows - 1; k++) {
        for (let j = 0; j < ringSegs; j++) {
            const a = k * cols + j;
            const b = a + cols;
            if (dir > 0) {
                indices.push(a, a + 1, b + 1, a, b + 1, b);
            } else {
                indices.push(a, b + 1, a + 1, a, b, b + 1);
            }
        }
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    return geom;
}

function pushQuadStripVertex(buf, x, y, z, nx, ny, nz, u, v) {
    buf.pos.push(x, y, z);
    buf.norm.push(nx, ny, nz);
    buf.uv.push(u, v);
}

function createIndexedBalustradeBody(bx, fromY, zStart, dir, topPts, botPts, halfW = 0.094) {
    const n = topPts.length;
    const buf = { pos: [], norm: [], uv: [], idx: [] };

    // Left (-X) & Right (+X) solid brushed-stainless balustrade side panels
    for (const side of [-1, 1]) {
        const base = buf.pos.length / 3;
        const x = bx + side * halfW;
        for (let k = 0; k < n; k++) {
            const [s, hTop] = topPts[k];
            const [, hBot] = botPts[k];
            const z = zStart + dir * s;
            pushQuadStripVertex(buf, x, fromY + hBot, z, side, 0, 0, s * 0.5, hBot * 0.5);
            pushQuadStripVertex(buf, x, fromY + hTop, z, side, 0, 0, s * 0.5, hTop * 0.5);
        }
        const flip = (side > 0) === (dir > 0);
        for (let k = 0; k < n - 1; k++) {
            const b0 = base + k * 2;
            const t0 = b0 + 1;
            const b1 = b0 + 2;
            const t1 = b0 + 3;
            if (flip) {
                buf.idx.push(b0, t0, t1, b0, t1, b1);
            } else {
                buf.idx.push(b0, t1, t0, b0, b1, t1);
            }
        }
    }

    // Continuous brushed-stainless top decking crown directly beneath curved black handrail
    const topBase = buf.pos.length / 3;
    for (let k = 0; k < n; k++) {
        const [s, hTop] = topPts[k];
        const pPrev = topPts[Math.max(0, k - 1)];
        const pNext = topPts[Math.min(n - 1, k + 1)];
        const ds = pNext[0] - pPrev[0];
        const dh = pNext[1] - pPrev[1];
        const len = Math.hypot(ds, dh) || 1;
        const ny = ds / len;
        const nz = -dir * (dh / len);
        const z = zStart + dir * s;
        pushQuadStripVertex(buf, bx - halfW, fromY + hTop, z, 0, ny, nz, 0, s * 0.5);
        pushQuadStripVertex(buf, bx + halfW, fromY + hTop, z, 0, ny, nz, 1, s * 0.5);
    }
    for (let k = 0; k < n - 1; k++) {
        const l0 = topBase + k * 2;
        const r0 = l0 + 1;
        const l1 = l0 + 2;
        const r1 = l0 + 3;
        if (dir > 0) {
            buf.idx.push(l0, l1, r1, l0, r1, r0);
        } else {
            buf.idx.push(l0, r1, l1, l0, r0, r1);
        }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(buf.norm, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
    geom.setIndex(buf.idx);
    return geom;
}

// Authentic Mong Kok OTIS/Schindler curved brushed-stainless balustrades + smoothly rounded 180° tubular black handrails (hd_01, hd_03, p_09, hd_16)
export function addEscalatorBalustradeLine(
    parts,
    bx,
    fromY,
    toY,
    zStart,
    zEnd,
    dir,
    slopeAngle,
    slopeLen,
    arrivesL1 = false,
    lowerIsAllow = true,
    withEmergencyStop = true,
    innerSign = 0,
) {
    const run = Math.abs(zEnd - zStart);
    const rise = toY - fromY;
    const midY = (fromY + toY) / 2;
    const midZ = (zStart + zEnd) / 2;
    const rotX = -dir * slopeAngle;

    // 1. Smooth continuous curved black rubber handrail (180° rounded front/rear bullnose + smooth circular elbow transitions)
    const handrailPts = sampleEscalatorHandrailPath(run, rise, slopeAngle);
    parts.handrailBlack.push(createIndexedSweptHandrail(bx, fromY, zStart, dir, handrailPts, 0.044, 0.026));

    // 2. Solid brushed-stainless curved balustrade body + rounded semicircular stainless bullnose newel drums
    const deckTopPts = sampleEscalatorDeckCurve(run, rise, slopeAngle, 0.872);
    const tanSlope = Math.tan(slopeAngle);
    const deckBotPts = deckTopPts.map(([s]) => [s, Math.max(0.08, Math.min(rise + 0.08, s * tanSlope + 0.04))]);
    parts.brushedStainless.push(
        createIndexedBalustradeBody(bx, fromY, zStart, dir, deckTopPts, deckBotPts, 0.094),
        // Smooth semicircular brushed-stainless bullnose drums nested cleanly inside the 0.172 m lower plinth housing
        new THREE.CylinderGeometry(0.214, 0.214, 0.156, 12).rotateZ(Math.PI / 2).translate(bx, fromY + 0.66, zStart - dir * 0.68),
        new THREE.CylinderGeometry(0.214, 0.214, 0.156, 12).rotateZ(Math.PI / 2).translate(bx, toY + 0.66, zEnd + dir * 0.68),
        // Grounded stainless newel lower plinth housings tucked cleanly inside balustrade cheeks (zero coplanar Z-fighting!)
        new THREE.BoxGeometry(0.172, 0.44, 0.56).translate(bx, fromY + 0.3, zStart - dir * 0.52),
        new THREE.BoxGeometry(0.172, 0.44, 0.56).translate(bx, toY + 0.3, zEnd + dir * 0.52),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(0.204, 0.18, slopeLen + 0.16, 1, 1, 8).rotateX(rotX).translate(bx, midY + 0.08, midZ),
        new THREE.BoxGeometry(0.202, 0.062, 0.62).translate(bx, fromY + 0.049, zStart - dir * 0.5),
        new THREE.BoxGeometry(0.202, 0.062, 0.62).translate(bx, toY + 0.049, zEnd + dir * 0.5),
        // Black rubber handrail entry-guard collars where the curved loop tucks cleanly back inside the newel
        new THREE.BoxGeometry(0.11, 0.09, 0.06).translate(bx, fromY + 0.42, zStart - dir * 0.68),
        new THREE.BoxGeometry(0.11, 0.09, 0.06).translate(bx, toY + 0.42, zEnd + dir * 0.68),
    );

    // 3. Compact flush 0.064 m boarding LED indicators synced with overhead ↑/✕ status boxes + recessed inner skirt amber strip
    parts[lowerIsAllow ? 'escalatorGreenLed' : 'escalatorRedLed'].push(
        new THREE.BoxGeometry(0.064, 0.064, 0.02).translate(bx, fromY + 0.34, zStart - dir * 0.805),
    );
    let upperLedPart = 'lightPanel';
    if (!arrivesL1) {
        upperLedPart = lowerIsAllow ? 'escalatorRedLed' : 'escalatorGreenLed';
    }
    parts[upperLedPart].push(
        new THREE.BoxGeometry(0.064, 0.064, 0.02).translate(bx, toY + 0.34, zEnd + dir * 0.805),
    );
    const amberX = innerSign === 0 ? bx : bx + innerSign * 0.107;
    const amberW = innerSign === 0 ? 0.22 : 0.01;
    parts.escalatorAmberLed.push(
        new THREE.BoxGeometry(amberW, 0.014, slopeLen, 1, 1, 8).rotateX(rotX).translate(amberX, midY + 0.06, midZ),
    );
    // Authentic yellow top-deck caution stickers & compact red emergency stop housings on horizontal stainless deck (hd_03!)
    parts.stairYellow.push(
        new THREE.BoxGeometry(0.056, 0.008, 0.32).translate(bx, fromY + 0.878, zStart - dir * 0.46),
        new THREE.BoxGeometry(0.056, 0.008, 0.32).translate(bx, toY + 0.878, zEnd + dir * 0.46),
    );
    if (withEmergencyStop) {
        parts.concourseEnamel.push(
            new THREE.BoxGeometry(0.055, 0.046, 0.055).translate(bx, fromY + 0.896, zStart - dir * 0.24),
            new THREE.BoxGeometry(0.055, 0.046, 0.055).translate(bx, toY + 0.896, zEnd + dir * 0.24),
        );
    }
    // Crisp 6-icon MTR Escalator Safety Decal Plates cleanly 8 mm proud of 0.094 m balustrade cheeks
    for (const faceSign of [-1, 1]) {
        const decalX = bx + faceSign * 0.102;
        const decalFacing = faceSign > 0 ? '+x' : '-x';
        parts.platformExtraSigns.push(
            createVerticalQuad(decalX, fromY + 0.46, zStart - dir * 0.46, 0.24, 0.24, decalFacing, [0, 0.75, 0.25, 1]),
            createVerticalQuad(decalX, toY + 0.46, zEnd + dir * 0.46, 0.24, 0.24, decalFacing, [0, 0.75, 0.25, 1]),
        );
    }
}

// Reusable OTIS/Schindler curved 180° handrail & brushed-stainless balustrade oriented along +/-X for L1 Exit Subways (c14, c20)
export function addEscalatorBalustradeLineAlongX(parts, bz, fromY, toY, xStart, dirX, run, slopeAngle, slopeLen) {
    const rise = toY - fromY;
    const sNoseStart = 0.62;
    const sNoseEnd = 0.26;
    const rNose = 0.22;
    const rotY = dirX > 0 ? Math.PI / 2 : -Math.PI / 2;
    const place = (geom) => geom.rotateY(rotY).translate(xStart, fromY, bz);

    const handrailPts = sampleEscalatorHandrailPath(run, rise, slopeAngle, sNoseStart, sNoseEnd, rNose);
    parts.handrailBlack.push(place(createIndexedSweptHandrail(0, 0, 0, 1, handrailPts, 0.044, 0.026)));

    const deckTopPts = sampleEscalatorDeckCurve(run, rise, slopeAngle, 0.872, sNoseStart, sNoseEnd);
    const tanSlope = Math.tan(slopeAngle);
    const deckBotPts = deckTopPts.map(([s]) => [s, Math.max(0.08, Math.min(rise + 0.08, s * tanSlope + 0.04))]);
    parts.brushedStainless.push(
        place(createIndexedBalustradeBody(0, 0, 0, 1, deckTopPts, deckBotPts, 0.086)),
        place(new THREE.CylinderGeometry(rNose - 0.024, rNose - 0.024, 0.156, 12).rotateZ(Math.PI / 2).translate(0, 0.68, -sNoseStart)),
        place(new THREE.CylinderGeometry(rNose - 0.024, rNose - 0.024, 0.156, 12).rotateZ(Math.PI / 2).translate(0, rise + 0.68, run + sNoseEnd)),
        place(new THREE.BoxGeometry(0.156, 0.46, 0.52).translate(0, 0.31, -0.46)),
        place(new THREE.BoxGeometry(0.156, 0.46, 0.34).translate(0, rise + 0.31, run + 0.18)),
    );
    parts.plinth.push(
        place(new THREE.BoxGeometry(0.19, 0.18, slopeLen + 0.16).rotateX(-slopeAngle).translate(0, rise / 2 + 0.08, run / 2)),
        place(new THREE.BoxGeometry(0.188, 0.08, 0.58).translate(0, 0.04, -0.45)),
        place(new THREE.BoxGeometry(0.188, 0.08, 0.36).translate(0, rise + 0.04, run + 0.18)),
        place(new THREE.BoxGeometry(0.105, 0.085, 0.058).translate(0, 0.46, -sNoseStart)),
        place(new THREE.BoxGeometry(0.105, 0.085, 0.058).translate(0, rise + 0.46, run + sNoseEnd)),
    );
    parts.escalatorGreenLed.push(
        place(new THREE.BoxGeometry(0.06, 0.06, 0.02).translate(0, 0.34, -0.73)),
    );
    parts.escalatorAmberLed.push(
        place(new THREE.BoxGeometry(0.208, 0.016, slopeLen).rotateX(-slopeAngle).translate(0, rise / 2 + 0.06, run / 2)),
    );
    parts.stairYellow.push(
        place(new THREE.BoxGeometry(0.052, 0.008, 0.28).translate(0, 0.878, -0.42)),
    );
    parts.concourseEnamel.push(
        place(new THREE.BoxGeometry(0.052, 0.044, 0.052).translate(0, 0.896, -0.22)),
    );
}

export function addSingleEscalatorStatusBox(parts, cx, ceilingY, boxZ, isAllow, dropY = 0.42) {
    const boxY = ceilingY - dropY;
    const rodLen = Math.max(0.08, dropY - 0.14);
    const rodY = boxY + (dropY + 0.14) / 2;

    if (isAllow) {
        // Sleek brushed-stainless casing + recessed matte-black dual-sided upward arrow (↑)
        parts.steel.push(
            new THREE.BoxGeometry(0.56, 0.3, 0.11).translate(cx, boxY, boxZ),
            new THREE.CylinderGeometry(0.012, 0.012, rodLen, 8).translate(cx - 0.18, rodY, boxZ),
            new THREE.CylinderGeometry(0.012, 0.012, rodLen, 8).translate(cx + 0.18, rodY, boxZ),
        );
        parts.plinth.push(new THREE.BoxGeometry(0.5, 0.24, 0.126).translate(cx, boxY, boxZ));
        for (const faceSign of [-1, 1]) {
            const faceZ = boxZ + faceSign * 0.068;
            parts.lightPanel.push(
                new THREE.BoxGeometry(0.036, 0.15, 0.006).translate(cx, boxY - 0.01, faceZ),
                new THREE.BoxGeometry(0.036, 0.105, 0.006).rotateZ(-Math.PI / 4).translate(cx - 0.036, boxY + 0.036, faceZ + faceSign * 0.002),
                new THREE.BoxGeometry(0.036, 0.105, 0.006).rotateZ(Math.PI / 4).translate(cx + 0.036, boxY + 0.036, faceZ + faceSign * 0.002),
            );
        }
        return;
    }

    // Authentic 1080p wide ~0.96 m dark matte-charcoal RED ✕ status box with red ✕ on viewer's RIGHT half ([      ✕ ], p_04, p_09, p_16, p_25, hd_12, p_38)
    parts.plinth.push(new THREE.BoxGeometry(0.96, 0.3, 0.115).translate(cx, boxY, boxZ));
    parts.steel.push(
        new THREE.BoxGeometry(0.97, 0.014, 0.126).translate(cx, boxY + 0.15, boxZ),
        new THREE.BoxGeometry(0.97, 0.014, 0.126).translate(cx, boxY - 0.15, boxZ),
        new THREE.CylinderGeometry(0.012, 0.012, rodLen, 8).translate(cx - 0.34, rodY, boxZ),
        new THREE.CylinderGeometry(0.012, 0.012, rodLen, 8).translate(cx + 0.34, rodY, boxZ),
    );
    const armOff = 0.04;
    for (const faceSign of [-1, 1]) {
        const faceZ = boxZ + faceSign * 0.064;
        const iconX = cx + faceSign * 0.24;
        // Split opposing diagonal arm into two halves perpendicular to main +45° bar so the red ✕ is symmetric with zero center overlap
        parts.escalatorRedLed.push(
            new THREE.BoxGeometry(0.038, 0.19, 0.006).rotateZ(Math.PI / 4).translate(iconX, boxY, faceZ),
            new THREE.BoxGeometry(0.038, 0.076, 0.006).rotateZ(-Math.PI / 4).translate(iconX + armOff, boxY + armOff, faceZ),
            new THREE.BoxGeometry(0.038, 0.076, 0.006).rotateZ(-Math.PI / 4).translate(iconX - armOff, boxY - armOff, faceZ),
        );
    }
}

const DOWN_LOWER_ESCALATOR_IDS = new Set([
    'esc_nmid_express_l3_l1',
    'esc_central_west_l2_l1',
    'esc_south_s_l2_l1',
    'esc_south_s_l3_l2',
]);

function isLowerEscalatorAllow(link, hooks = {}) {
    if (link.id === 'esc_nmid_express_l3_l1') return false;
    return hooks.isLowerEscalatorAllow
        ? hooks.isLowerEscalatorAllow(link)
        : !DOWN_LOWER_ESCALATOR_IDS.has(link.id);
}

export function addEscalatorOverheadStatusBoxes(parts, link, dir, hooks = {}) {
    const { fromY, toY, xMin, xMax, zStart, zEnd } = link;
    const width = xMax - xMin;
    const midX = (xMin + xMax) / 2;
    const lowerIsAllow = isLowerEscalatorAllow(link, hooks);
    const lanes = width < 2.2 ? [[midX, lowerIsAllow]] : [[midX - width / 4, true], [midX + width / 4, false]];
    // Only Zone 4 South L2 (esc_south_s_l2_l1) pulls its red ✕ box cleanly in front of the grey-mosaic overhead lintel (p_09)
    const pullInFrontOfLintel = link.id === 'esc_south_s_l2_l1';
    const lowerOffset = pullInFrontOfLintel ? 0.65 : 0.26;
    const lowerDrop = pullInFrontOfLintel ? 0.66 : 0.54;
    const upperCeilH = toY >= Y_L1 - 0.1 ? CONCOURSE_CEILING_OFFSET : CEILING_HEIGHT;
    const skipLowerStatus =
        link.id === 'esc_central_express_l3_l1' ||
        link.id === 'esc_south_n_l2_l1' ||
        link.id === 'esc_south_n_l3_l2' ||
        link.id === 'esc_c2_2017_l2_l1' ||
        Boolean(link.openOuterBalustrade);
    const skipUpperStatus = link.id === 'esc_south_s_l3_l2' || link.id === 'esc_central_west_l2_l1';

    let upperOffset = 0.12;
    let upperDrop = 0.42;
    if (link.id === 'esc_north_2016_l3_l2') {
        // Align Zone 1 L2 Red ✕ flush at lz = +7.95 beside lowerStairCompact anchored into solid slatted ceiling (p_25 / hd_12)
        upperOffset = 0.45;
        upperDrop = 0.62;
    } else if (link.id === 'esc_south_n_l3_l2') {
        // Zone 4 North West L2 arriving mouth (zEnd = -6.0): pull wide RED ✕ forward to z = -9.95 flush beside East green EXIT (t_03)
        upperOffset = 3.95;
        upperDrop = 0.68;
    }

    for (const [laneX, isAllow] of lanes) {
        if (!skipLowerStatus) {
            addSingleEscalatorStatusBox(parts, laneX, fromY + CEILING_HEIGHT, zStart - dir * lowerOffset, isAllow, lowerDrop);
        }
        if (!skipUpperStatus) {
            addSingleEscalatorStatusBox(parts, laneX, toY + upperCeilH, zEnd + dir * upperOffset, !isAllow, upperDrop);
        }
    }
}

function addBrushedAluminumPitCover(parts, midX, floorY, centerZ, coverW = 1.45, coverD = 1.02) {
    const rim = 0.02;
    const h = 0.018;
    const yMid = floorY + h / 2;
    // Outer 4-bar dark plinth border frame cleanly surrounding segmented aluminum plates (zero underside overlap!)
    parts.plinth.push(
        new THREE.BoxGeometry(coverW + rim * 2, h, rim).translate(midX, yMid, centerZ - coverD / 2 - rim / 2),
        new THREE.BoxGeometry(coverW + rim * 2, h, rim).translate(midX, yMid, centerZ + coverD / 2 + rim / 2),
        new THREE.BoxGeometry(rim, h, coverD).translate(midX - coverW / 2 - rim / 2, yMid, centerZ),
        new THREE.BoxGeometry(rim, h, coverD).translate(midX + coverW / 2 + rim / 2, yMid, centerZ),
    );
    const seamD = 0.016;
    const segD = (coverD - seamD * 3) / 4;
    for (let i = 0; i < 4; i++) {
        const segZ = centerZ - coverD / 2 + segD / 2 + i * (segD + seamD);
        parts.brushedStainless.push(new THREE.BoxGeometry(coverW, h, segD).translate(midX, yMid, segZ));
        if (i < 3) {
            parts.steel.push(new THREE.BoxGeometry(coverW, h, seamD).translate(midX, yMid, segZ + (segD + seamD) / 2));
        }
    }
}

// Sloped white/light-grey segmented belly soffit + bright transverse fluorescent strips on undersides of stacked upper L2->L1 escalators (p_25, hd_12, p_09)
function addStackedUpperEscalatorBellyLights(parts, midX, midY, midZ, width, dir, slopeAngle, slopeLen) {
    const rotX = -dir * slopeAngle;
    const placeBelly = (geom) => geom.rotateX(rotX).translate(midX, midY - 0.36, midZ);
    const bellyW = width + 0.16;
    const bellyLen = slopeLen + 0.32;

    parts.soffitPlain.push(placeBelly(new THREE.BoxGeometry(bellyW, 0.032, bellyLen, 1, 1, 8).translate(0, -0.256, 0)));
    for (let i = -3; i <= 3; i++) {
        parts.plinth.push(placeBelly(new THREE.BoxGeometry(bellyW, 0.012, 0.024).translate(0, -0.274, i * 1.25)));
    }
    for (const lightS of [-0.2, 2]) {
        parts.ceilingGroove.push(placeBelly(new THREE.BoxGeometry(width - 0.34, 0.022, 0.14).translate(0, -0.278, lightS)));
        parts.lightPanel.push(placeBelly(new THREE.BoxGeometry(width - 0.42, 0.018, 0.09).translate(0, -0.288, lightS)));
    }
}

// Sloped smooth-concrete underside & vertical grey-mosaic North rear bulkhead on esc_c2_2017_l2_l1 (p_01)
function addC2EscalatorConcreteUnderside(parts, link, dir, slopeAngle, slopeLen) {
    const { fromY, toY, xMin, xMax, zStart, zEnd } = link;
    const width = xMax - xMin;
    const midX = (xMin + xMax) / 2;
    const midY = (fromY + toY) / 2;
    const midZ = (zStart + zEnd) / 2;
    // Fit bulkhead cleanly between solid West cheek (-1.99) and shared center spine (-0.22) with zero stray corner guard protruding through West cheek!
    const bulkX = -1.105;
    const capW = 1.77;
    const rearZ = zEnd - dir * 0.1;
    const faceZ = rearZ + dir * 0.135;
    const facing = dir > 0 ? '+z' : '-z';
    const bulkH = 2.38;

    // Smooth-concrete underside cladding along the rising truss belly
    parts.smoothConcreteGrey.push(
        new THREE.BoxGeometry(width - 0.04, 0.04, slopeLen + 0.32, 1, 1, 8)
            .translate(0, -0.26, 0)
            .rotateX(-dir * slopeAngle)
            .translate(midX, midY - 0.36, midZ),
    );
    // Vertical 22 mm grey-mosaic North rear bulkhead + HVAC louvre beneath sloped concrete overhang (p_01)
    parts.greyMosaic.push(createMosaicBox(bulkX, fromY + bulkH / 2, rearZ, capW, bulkH, 0.24, MOSAIC_TILE));
    parts.plinth.push(new THREE.BoxGeometry(capW, 0.14, 0.025).translate(bulkX, fromY + 0.07, faceZ));
    addHvacLouvreGrille(parts, bulkX, fromY + 1.96, faceZ + dir * 0.012, 0.56, 0.38, facing);
    addContactShadow(parts, bulkX, rearZ + dir * 0.22, capW, 0.28, 0.08, fromY);

    // Sloped smooth-grey concrete overhang soffit rising cleanly from bulkhead top (2.36 m) to ceiling (3.02 m)
    const ovRun = 0.88;
    const ovRise = SOFFIT_BOTTOM - bulkH + 0.04;
    const ovAngle = Math.atan2(ovRise, ovRun);
    const ovLen = Math.hypot(ovRise, ovRun);
    const ovMidZ = rearZ + dir * (0.12 + ovRun / 2);
    const ovMidY = fromY + bulkH + ovRise / 2;
    parts.smoothConcreteGrey.push(
        new THREE.BoxGeometry(capW, 0.08, ovLen).rotateX(-dir * ovAngle).translate(bulkX, ovMidY, ovMidZ),
        new THREE.BoxGeometry(capW, ovRise, 0.24).translate(bulkX, ovMidY, rearZ),
    );
}

function addEscalatorMouthLandingHardware(parts, link, dir, width, midX) {
    const { fromY, toY, zStart, zEnd, cz = 0 } = link;
    const matW = Math.min(1.42, width - 0.24);
    const matDepth = cz === 2 ? 0.36 : 0.44;
    const hasPitCoverLower = cz === -4 || cz === 0;
    const hasPitCoverUpper = link.id === 'esc_north_2016_l3_l2';
    const hasHoldHandrailMat = link.id === 'esc_c2_2017_l2_l1' || link.id === 'esc_south_n_l2_l1';
    const defaultMatOff = 1.08;
    const lowerMatOff = hasPitCoverLower ? 1.44 : defaultMatOff;
    const upperMatOff = hasPitCoverUpper ? 1.44 : defaultMatOff;

    if (hasPitCoverLower) {
        addBrushedAluminumPitCover(parts, midX, fromY, zStart - dir * 0.65, Math.min(1.45, width - 0.18), 1.02);
    }
    if (hasHoldHandrailMat) {
        // Yellow "緊握扶手 Hold the handrail" floor mat at UP L2 lower mouths (p_04, p_14)
        const matRot = dir > 0 ? Math.PI : 0;
        parts.platformHdSigns.push(
            createFloorDecalQuad(midX, fromY + 0.01, zStart - dir * 1.2, Math.min(1.42, width - 0.16), 0.68, [0, 0.5, 0.25, 0.625], matRot),
        );
    } else {
        parts.tactileCharcoal.push(
            new THREE.PlaneGeometry(width - 0.14, matDepth).rotateX(-Math.PI / 2).translate(midX, fromY + 0.008, zStart - dir * lowerMatOff),
        );
    }

    const upperRot = dir > 0 ? 0 : Math.PI;
    if (toY >= Y_L1 - 0.1) {
        parts.concourseFloorDecals.push(
            createFloorDecalQuad(midX, toY + 0.01, zEnd + dir * 1.18, matW, 0.56, [0, 0.5, 0.5, 1], upperRot),
        );
        parts.plinth.push(
            new THREE.PlaneGeometry(0.036, 1.35).rotateX(-Math.PI / 2).translate(midX - width / 2 + 0.04, toY + 0.01, zEnd + dir * 1.18),
            new THREE.PlaneGeometry(0.036, 1.35).rotateX(-Math.PI / 2).translate(midX + width / 2 - 0.04, toY + 0.01, zEnd + dir * 1.18),
        );
    } else {
        if (hasPitCoverUpper) {
            addBrushedAluminumPitCover(parts, midX, toY, zEnd + dir * 0.65, Math.min(1.45, width - 0.18), 1.02);
        }
        parts.tactileCharcoal.push(
            new THREE.PlaneGeometry(width - 0.14, matDepth).rotateX(-Math.PI / 2).translate(midX, toY + 0.008, zEnd + dir * upperMatOff),
        );
    }
}

export function addEscalatorStepsAndDecks(parts, link, dir, run, rise, slopeAngle, slopeLen) {
    const { fromY, toY, xMin, xMax, zStart, zEnd, cz = 0 } = link;
    const width = xMax - xMin;
    const midX = (xMin + xMax) / 2;
    const midY = (fromY + toY) / 2;
    const midZ = (zStart + zEnd) / 2;
    const steps = Math.max(24, Math.round(24 * (rise / FLOOR_PITCH)));
    const stepRun = run / steps;
    const stepRise = rise / steps;
    const singleLane = width < 2.2;
    const flightW = singleLane ? Math.max(0.95, width - 0.44) : Math.max(0.85, (width - 0.62) / 2);
    const flightOffsets = singleLane ? [midX] : [midX - width / 4, midX + width / 4];

    for (let s = 0; s < steps; s++) {
        const sz = zStart + dir * (s + 0.5) * stepRun;
        const zFront = zStart + dir * s * stepRun;
        const yTop = fromY + (s + 1) * stepRise;
        for (const fx of flightOffsets) {
            parts.escalatorStep.push(
                new THREE.BoxGeometry(flightW, 0.036, stepRun + 0.015).translate(fx, yTop - 0.018, sz),
            );
            parts.stairNosingDark.push(
                new THREE.BoxGeometry(flightW - 0.01, Math.max(0.04, stepRise - 0.012), 0.032).translate(fx, yTop - stepRise / 2 - 0.022, zFront + dir * 0.016),
            );
            // Authentic HK MTR escalator steps: crisp yellow demarcation ONLY along left & right step borders (exact hd_03, hd_11, p_27, hd_27!)
            parts.stairYellow.push(
                new THREE.BoxGeometry(0.026, 0.008, stepRun).translate(fx - flightW / 2 + 0.018, yTop + 0.003, sz),
                new THREE.BoxGeometry(0.026, 0.008, stepRun).translate(fx + flightW / 2 - 0.018, yTop + 0.003, sz),
            );
        }
    }

    const hasPitCoverLower = cz === -4 || cz === 0;
    const hasPitCoverUpper = link.id === 'esc_north_2016_l3_l2';
    parts.steel.push(
        new THREE.BoxGeometry(width - 0.06, 0.48, slopeLen + 0.4, 1, 1, 8).rotateX(-dir * slopeAngle).translate(midX, midY - 0.36, midZ),
    );
    // Landing steel decks butt cleanly behind the 0..0.11 m yellow comb plate (skipped when brushed-aluminum pit cover replaces deck)
    if (!hasPitCoverLower) {
        parts.steel.push(new THREE.BoxGeometry(width - 0.08, 0.018, 0.72).translate(midX, fromY + 0.009, zStart - dir * 0.48));
    }
    if (!hasPitCoverUpper) {
        parts.steel.push(new THREE.BoxGeometry(width - 0.08, 0.018, 0.72).translate(midX, toY + 0.009, zEnd + dir * 0.48));
    }
    parts.stairYellow.push(
        new THREE.BoxGeometry(width - 0.36, 0.018, 0.11).translate(midX, fromY + 0.009, zStart - dir * 0.055),
        new THREE.BoxGeometry(width - 0.36, 0.018, 0.11).translate(midX, toY + 0.009, zEnd + dir * 0.055),
    );

    if (link.id === 'esc_north_2016_l2_l1' || link.id === 'esc_south_s_l2_l1' || link.id === 'esc_south_n_l2_l1') {
        addStackedUpperEscalatorBellyLights(parts, midX, midY, midZ, width, dir, slopeAngle, slopeLen);
    } else if (link.id === 'esc_c2_2017_l2_l1') {
        addC2EscalatorConcreteUnderside(parts, link, dir, slopeAngle, slopeLen);
    }

    addEscalatorMouthLandingHardware(parts, link, dir, width, midX);
}

// Dress outer platform-facing 22 mm grey-mosaic escalator/stair walls cleanly: compact Mong Kok lettering + vertical expansion-joint seams ONLY (no clutter spam!)
export function addEscalatorOuterWallDetails(
    parts,
    wx,
    outerFacing,
    baseY,
    wallMidZ,
    wallLen,
    withAed = false,
    _withLowerTransferBoard = false,
    { withLayoutMap = false, omitCalligraphy = false } = {},
) {
    const outerSign = outerFacing === '+x' ? 1 : -1;
    const faceX = wx + outerSign * 0.125;
    const halfLen = wallLen / 2;

    parts.plinth.push(new THREE.BoxGeometry(0.026, 0.14, wallLen + 0.04).translate(faceX, baseY + 0.07, wallMidZ));
    parts.steel.push(
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(faceX, baseY + SOFFIT_BOTTOM / 2, wallMidZ - halfLen),
        new THREE.BoxGeometry(0.036, SOFFIT_BOTTOM, 0.036).translate(faceX, baseY + SOFFIT_BOTTOM / 2, wallMidZ + halfLen),
    );
    // Crisp dark architectural vertical expansion-joint seams every ~2.4 m along the 22 mm grey-mosaic wall
    const seamCount = Math.floor(wallLen / 2.4);
    for (let i = 1; i <= seamCount; i++) {
        const seamZ = wallMidZ - halfLen + (i / (seamCount + 1)) * wallLen;
        parts.plinth.push(new THREE.BoxGeometry(0.008, SOFFIT_BOTTOM - 0.14, 0.012).translate(faceX + outerSign * 0.002, baseY + 0.14 + (SOFFIT_BOTTOM - 0.14) / 2, seamZ));
    }
    if (wallLen < 2.6) return;

    if (!omitCalligraphy) {
        parts.signMongKok.push(
            createVerticalQuad(faceX + outerSign * 0.012, baseY + 2.04, wallMidZ, 1.05, 0.55, outerFacing),
        );
    }
    if (withLayoutMap && wallLen >= 5.2) {
        addFramedPanel(parts, faceX, baseY + 1.44, wallMidZ + halfLen - 1.35, 1.08, 1.08, outerFacing, [0, 0, 1, 1], 0.026, 0.022, 'stationLayoutMap');
    }
    if (withAed && wallLen >= 5.2) {
        addWallAedCabinet(parts, faceX, baseY + 1.46, wallMidZ - halfLen + 0.55, outerFacing);
    }
}

export function addEscalatorWallSegmentWithPosters(
    parts,
    wx,
    innerX,
    facing,
    baseY,
    zA,
    dir,
    segRun,
    segRise,
    withAed = false,
    withLowerTransferBoard = false,
    innerConcrete = false,
    { omitPosters = false, omitCalligraphy = false, withLayoutMap = false, backedByCore = false, wallInset = 0.55, wallHOverride = null } = {},
) {
    const wallH = wallHOverride ?? FLOOR_PITCH - 0.015;
    const wallLen = Math.max(1, segRun - wallInset);
    const wallMidZ = zA + dir * (wallInset + (segRun - wallInset) / 2);
    const innerSign = facing === '+x' ? 1 : -1;
    if (innerConcrete) {
        // Express chute interior walls use smooth painted architectural grey concrete (hd_03, hd_10, hd_11)
        if (!backedByCore) {
            parts.greyMosaic.push(createMosaicBox(wx - innerSign * 0.06, baseY + wallH / 2, wallMidZ, 0.12, wallH, wallLen, MOSAIC_TILE));
        }
        parts.smoothConcreteGrey.push(
            stripBoxBottomFace(new THREE.BoxGeometry(0.11, wallH, wallLen, 1, 2, 8)).translate(wx + innerSign * 0.065, baseY + wallH / 2, wallMidZ),
        );
    } else if (backedByCore) {
        // Solid core already forms outer wall: emit flush 0.12 m inner chute liner tucked inside core (zero outer wafer protrusion!)
        parts.greyMosaic.push(createMosaicBox(wx + innerSign * 0.06, baseY + wallH / 2, wallMidZ, 0.12, wallH, wallLen, MOSAIC_TILE));
    } else {
        parts.greyMosaic.push(createMosaicBox(wx, baseY + wallH / 2, wallMidZ, 0.24, wallH, wallLen, MOSAIC_TILE));
    }
    if (!omitPosters) {
        for (let i = 0; i < 4; i++) {
            const dist = 1.25 + i * 1.5;
            if (dist > segRun - 0.85) break;
            const pz = zA + dir * dist;
            const py = baseY + 1.54 + (dist / segRun) * segRise;
            if (py < baseY + wallH - 0.55) {
                addEscalatorSilverLightbox(parts, innerX, py, pz, 0.78, 0.78, facing, ESCALATOR_POSTER_UVS[i]);
            }
        }
    }
    // Dress outer aisle-facing side ONLY when exposed to open platform (not core-backed and not center divider)
    if (!backedByCore && Math.abs(wx) > 0.3) {
        const outerFacing = facing === '+x' ? '-x' : '+x';
        addEscalatorOuterWallDetails(parts, wx, outerFacing, baseY, wallMidZ, wallLen, withAed, withLowerTransferBoard, {
            withLayoutMap,
            omitCalligraphy,
        });
    }
}

// 1080p-exact bullnose 22 mm grey-mosaic U-shaped parapet wrapping a direct L3 -> L1 express escalator passing through L2 (hd_03, p_24b)
export function addExpressPassThroughParapet(parts, link, dir, halfRun) {
    const { xMin, xMax, zStart, pairedSide = null } = link;
    const leftX = pairedSide === 'east' ? 0 : xMin - 0.16;
    const rightX = pairedSide === 'west' ? 0 : xMax + 0.16;
    const zNose = zStart + dir * 1.4;
    const zPassEnd = zStart + dir * (halfRun - 0.01);
    const passLen = Math.abs(zPassEnd - zNose);
    const passMidZ = (zNose + zPassEnd) / 2;
    const capX = (leftX + rightX) / 2;
    const capW = Math.max(0.2, rightX - leftX - 0.19);

    addSolidParapetSegment(parts, leftX, passMidZ, passLen, Y_L2, true, pairedSide === 'east' ? 0 : -1, true);
    addSolidParapetSegment(parts, rightX, passMidZ, passLen, Y_L2, true, pairedSide === 'west' ? 0 : 1, true);
    addSolidParapetSegment(parts, capX, zNose, capW, Y_L2, false, -dir, true);
    // Smooth rounded bullnose corner spheres joining front parapet cap flush with side parapets (p_23, p_24b)
    parts.greyMosaic.push(
        new THREE.SphereGeometry(0.082, 10, 8).translate(leftX, Y_L2 + 1.04, zNose),
        new THREE.SphereGeometry(0.082, 10, 8).translate(rightX, Y_L2 + 1.04, zNose),
    );

    // Smooth painted architectural grey concrete lining the front nose drop & parapet inner cheeks cleanly clear of L3/L2 chute walls & balustrades
    const dropBotY = Y_L3 + SOFFIT_BOTTOM + 0.032;
    const dropTopY = Y_L2 + 1.02;
    const dropH = dropTopY - dropBotY;
    const dropMidY = (dropBotY + dropTopY) / 2;
    const parapetInnerBotY = Y_L2 + 0.01;
    const parapetInnerH = dropTopY - parapetInnerBotY;
    const parapetInnerMidY = parapetInnerBotY + parapetInnerH / 2;
    const linerStartZ = zNose + dir * 0.1;
    const linerEndZ = zStart + dir * (halfRun - 0.02);
    const linerLen = Math.max(0.2, Math.abs(linerEndZ - linerStartZ));
    const linerMidZ = (linerStartZ + linerEndZ) / 2;
    const innerSpanX = rightX - leftX - 0.24;
    parts.smoothConcreteGrey.push(
        createVerticalQuad(leftX + 0.098, parapetInnerMidY, linerMidZ, linerLen, parapetInnerH, '+x'),
        createVerticalQuad(rightX - 0.098, parapetInnerMidY, linerMidZ, linerLen, parapetInnerH, '-x'),
        new THREE.BoxGeometry(innerSpanX + 0.04, dropH, 0.014).translate(capX, dropMidY, zNose + dir * 0.112),
    );

    // Offset tan/bronze parapet access hatch on esc_nmid_express_l3_l1 (cz = -3) ONLY, w/ silver top edge trim & staggered 8-hole pattern (p_24b)
    if (link.id !== 'esc_nmid_express_l3_l1') return;
    const hatchX = -0.35;
    const hatchZ = zNose - dir * 0.094;
    parts.soffit.push(new THREE.BoxGeometry(0.38, 0.36, 0.012).translate(hatchX, Y_L2 + 0.48, hatchZ));
    parts.brushedStainless.push(
        new THREE.BoxGeometry(0.404, 0.018, 0.018).translate(hatchX, Y_L2 + 0.665, hatchZ - dir * 0.002),
    );
    parts.steel.push(
        new THREE.BoxGeometry(0.396, 0.008, 0.015).translate(hatchX, Y_L2 + 0.296, hatchZ - dir * 0.001),
        new THREE.BoxGeometry(0.008, 0.376, 0.015).translate(hatchX - 0.194, Y_L2 + 0.48, hatchZ - dir * 0.001),
        new THREE.BoxGeometry(0.008, 0.376, 0.015).translate(hatchX + 0.194, Y_L2 + 0.48, hatchZ - dir * 0.001),
    );
    const holeOffsets = [
        [-0.08, 0.56],
        [0, 0.56],
        [0.08, 0.56],
        [-0.04, 0.48],
        [0.04, 0.48],
        [-0.08, 0.4],
        [0, 0.4],
        [0.08, 0.4],
    ];
    for (const [hx, hy] of holeOffsets) {
        parts.plinth.push(
            new THREE.CylinderGeometry(0.007, 0.007, 0.014, 6).rotateX(Math.PI / 2).translate(hatchX + hx, Y_L2 + hy, hatchZ - dir * 0.004),
        );
    }
}

function addExpressRearBulkheadDetails(parts, capX, rearZ, dir, baseY = Y_L2) {
    const faceZ = rearZ + dir * 0.125;
    const facing = dir > 0 ? '+z' : '-z';
    // Clean closed 22 mm grey-mosaic express rear bulkhead + high aluminium HVAC louvre grille ONLY
    addHvacLouvreGrille(parts, capX, baseY + 2.48, faceZ, 0.58, 0.34, facing);
}

function addNmidExpressL2PostersAndParapet(parts) {
    // 3 foreground stepped portrait backlit posters on East concrete chute wall (X = +0.105 facing -x, lz ∈ [-12, -8], hd_10/hd_11)
    const foregroundStops = [
        [-11.6, Y_L2 + 1.56, 0],
        [-10.2, Y_L2 + 1.98, 1],
        [-8.8, Y_L2 + 2.4, 2],
    ];
    for (const [pz, py, idx] of foregroundStops) {
        addEscalatorSilverLightbox(parts, 0.105, py, pz, 0.66, 0.92, '-x', ESCALATOR_POSTER_UVS[idx]);
    }
    // Continuous shared L1 center bullnose parapet flush at +0.12 on East & clear of Express #3 -0.12 on West (l1_09 / l1_11)
    addSolidParapetSegment(parts, 0.03, -3, 10, Y_L1, true, 0, true);
}

function addExpressEscalatorEnclosure(ctx, link, dir, run) {
    const { parts } = ctx;
    const { xMin, xMax, zStart, zEnd, pairedSide = null } = link;
    const halfRun = run / 2;
    const zMid = zStart + dir * halfRun;
    const leftX = pairedSide === 'east' ? 0 : xMin - 0.16;
    const rightX = pairedSide === 'west' ? 0 : xMax + 0.16;
    const capX = (leftX + rightX) / 2;
    const capW = rightX - leftX + 0.24;
    const isCentralHero = link.id === 'esc_central_express_l3_l1';
    const isNmidExpress = link.id === 'esc_nmid_express_l3_l1';

    // 1. L3 lower ascending half: smooth grey concrete interior chute; core-backed flanks skip outer 0.24 m wafers & buried decals
    // Central Hero East wall posters are emitted cleanly by landmarks.js deepExpressStops (skip here to avoid duplicate overlapping frames!)
    addEscalatorWallSegmentWithPosters(parts, leftX, leftX + 0.12, '+x', Y_L3, zStart, dir, halfRun - 0.012, FLOOR_PITCH, false, false, true, {
        backedByCore: isNmidExpress || isCentralHero,
    });
    addEscalatorWallSegmentWithPosters(parts, rightX, rightX - 0.12, '-x', Y_L3, zStart, dir, halfRun - 0.012, FLOOR_PITCH, false, false, true, {
        backedByCore: isCentralHero,
        omitPosters: isCentralHero,
        omitCalligraphy: isNmidExpress,
    });
    // Seal L3 rear under-belly bulkhead behind ascending truss on non-hero express escalators (inset cleanly between flanking concrete chute walls!)
    if (!isCentralHero) {
        const l3RearZ = zMid - dir * 0.12;
        const rearX = isNmidExpress ? -0.98 : capX;
        const rearW = isNmidExpress ? 1.7 : capW;
        parts.greyMosaic.push(createMosaicBox(rearX, Y_L3 + SOFFIT_BOTTOM / 2, l3RearZ, rearW, SOFFIT_BOTTOM, 0.24, MOSAIC_TILE));
        parts.plinth.push(new THREE.BoxGeometry(rearW, 0.14, 0.025).translate(rearX, Y_L3 + 0.07, l3RearZ + dir * 0.125));
        addExpressRearBulkheadDetails(parts, rearX, l3RearZ, dir, Y_L3);
        addContactShadow(parts, rearX, l3RearZ + dir * 0.22, rearW, 0.28, 0.08, Y_L3);
    }

    // 2. L2 pass-through bullnose U-shaped parapet wrapping the floor cutout (s ∈ [1.4 .. 8.8 m])
    addExpressPassThroughParapet(parts, link, dir, halfRun);

    // 3. L2 upper rising half: smooth grey concrete interior chute cleanly inset 12 mm at zMid & core faces (ZERO vertical notch or Z-fighting!)
    if (pairedSide !== 'east') {
        const westStart = isNmidExpress ? zMid - dir * 0.5 : zMid;
        const westRun = isNmidExpress ? halfRun + 0.5 : halfRun;
        addEscalatorWallSegmentWithPosters(parts, leftX, leftX + 0.12, '+x', Y_L2, westStart, dir, westRun, FLOOR_PITCH, false, false, true, {
            backedByCore: isNmidExpress,
            omitCalligraphy: isNmidExpress,
            wallInset: 0.012,
        });
    }
    if (pairedSide !== 'west' || isNmidExpress) {
        addEscalatorWallSegmentWithPosters(parts, rightX, rightX - 0.12, '-x', Y_L2, zMid, dir, halfRun, FLOOR_PITCH, false, false, true, {
            backedByCore: isNmidExpress || isCentralHero,
            omitPosters: isCentralHero || isNmidExpress,
            wallInset: 0.012,
            wallHOverride: isCentralHero ? SOFFIT_BOTTOM : null,
        });
    }
    if (isNmidExpress) {
        addNmidExpressL2PostersAndParapet(parts);
    }
    // Emit L2 rear bulkhead ONLY when not already sealed by landmarks.js solid apex/North bulkheads
    if (!isNmidExpress && !isCentralHero) {
        const rearZ = zEnd - dir * 0.2;
        parts.greyMosaic.push(createMosaicBox(capX, Y_L2 + SOFFIT_BOTTOM / 2, rearZ, capW, SOFFIT_BOTTOM, 0.24, MOSAIC_TILE));
        parts.plinth.push(new THREE.BoxGeometry(capW, 0.14, 0.025).translate(capX, Y_L2 + 0.07, rearZ + dir * 0.125));
        addExpressRearBulkheadDetails(parts, capX, rearZ, dir, Y_L2);
    }

    // 4. L1 arrival parapet wrapping only the upper half [zMid .. zEnd] (Like Water uses railsOnly atop addLikeWaterShaftLandmarks walls!)
    addUpperOpeningBalustrade(parts, xMin, xMax, zMid, zEnd, Y_L1, pairedSide, {
        keepAllRails: isCentralHero,
        railsOnly: isCentralHero,
        withBlackPrivacyGlass: false,
    });

    if (ctx.station?.hooks?.onExpressEscalatorLandmarks) {
        ctx.station.hooks.onExpressEscalatorLandmarks(ctx, link, dir);
    }
}

function addZone4L2EscalatorWalls(parts, id, plenumMidY, plenumH) {
    // Outer flanks stay 100% OPEN below L2 ceiling over twin-bench alcoves; seal ONLY upper L2->L1 slab plenum (Y[7.74..9.185]) along full opening |z| ∈ [1.5, 9.0]
    const isEast = id === 'esc_south_n_l2_l1';
    const outerX = isEast ? 1.99 : -1.99;
    const innerX = isEast ? 1.855 : -1.855;
    const facing = isEast ? '-x' : '+x';
    const coreMidZ = isEast ? -5.25 : 5.25;
    parts.greyMosaic.push(createMosaicBox(outerX, plenumMidY, coreMidZ, 0.24, plenumH, 7.5, MOSAIC_TILE));
    const posterStops = isEast
        ? [[-4.7, Y_L2 + 2.75, 0], [-3.2, Y_L2 + 3.42, 1]]
        : [[4.7, Y_L2 + 2.75, 2], [3.2, Y_L2 + 3.42, 3]];
    for (const [pz, py, idx] of posterStops) {
        addEscalatorSilverLightbox(parts, innerX, py, pz, 0.72, 0.72, facing, ESCALATOR_POSTER_UVS[idx]);
    }
    // Emit ONE shared L2 center divider wall (X[-0.12, +0.12], z ∈ [-6.1, +6.1]) with stepped posters visible over BOTH half-wall alcoves (t_09 & w_17!)
    if (!isEast) return;
    const wallH = FLOOR_PITCH - 0.015;
    parts.greyMosaic.push(createMosaicBox(0, Y_L2 + wallH / 2, 0, 0.24, wallH, 12.2, MOSAIC_TILE));
    const eastCenterStops = [[-5.4, Y_L2 + 2.15, 1], [-3.9, Y_L2 + 2.85, 2], [-2.4, Y_L2 + 3.55, 3]];
    const westCenterStops = [[5.4, Y_L2 + 2.15, 0], [3.9, Y_L2 + 2.85, 1], [2.4, Y_L2 + 3.55, 2]];
    for (const [pz, py, idx] of eastCenterStops) {
        addEscalatorSilverLightbox(parts, 0.12, py, pz, 0.72, 0.72, '+x', ESCALATOR_POSTER_UVS[idx]);
    }
    for (const [pz, py, idx] of westCenterStops) {
        addEscalatorSilverLightbox(parts, -0.12, py, pz, 0.72, 0.72, '-x', ESCALATOR_POSTER_UVS[idx]);
    }
}

function addZone4L3EscalatorWalls(ctx, link, dir) {
    const { group, parts, resources } = ctx;
    const isWest = link.id === 'esc_south_n_l3_l2';
    const innerX = isWest ? -1.855 : 1.855;
    const facing = isWest ? '+x' : '-x';
    // Monolithic full-height 22 mm grey-mosaic shaft-end bulkhead sealing y ∈ [3.032..7.38] cleanly above L3 baffles up into stacked upper escalator belly soffit
    const bulkX = isWest ? -0.935 : 0.935;
    const bulkZ = isWest ? 3.82 : -3.82;
    const bulkBotY = Y_L3 + SOFFIT_BOTTOM + 0.032;
    const bulkTopY = Y_L2 + 2.78;
    const bulkH = bulkTopY - bulkBotY;
    parts.greyMosaic.push(createMosaicBox(bulkX, bulkBotY + bulkH / 2, bulkZ, 1.88, bulkH, 0.24, MOSAIC_TILE));

    for (let i = 0; i < 3; i++) {
        const dist = 2 + i * 1.8;
        const pz = link.zStart + dir * dist;
        const py = Y_L3 + 1.56 + (dist / 11) * FLOOR_PITCH;
        addEscalatorSilverLightbox(parts, innerX, py, pz, 0.74, 0.74, facing, ESCALATOR_POSTER_UVS[i]);
    }
    // Emit ONE shared L3 center divider wall (X[-0.12, +0.12], z ∈ [-6.1, +6.1], stopped 15 mm below L2 terrazzo!) with stepped posters on BOTH scissor lanes
    if (isWest) {
        const wallH = FLOOR_PITCH - 0.015;
        parts.greyMosaic.push(createMosaicBox(0, Y_L3 + wallH / 2, 0, 0.24, wallH, 12.2, MOSAIC_TILE));
        for (let i = 0; i < 3; i++) {
            const dist = 2 + i * 1.8;
            const py = Y_L3 + 1.56 + (dist / 11) * FLOOR_PITCH;
            addEscalatorSilverLightbox(parts, -0.12, py, 5 - dist, 0.74, 0.74, '-x', ESCALATOR_POSTER_UVS[(i + 1) % 4]);
            addEscalatorSilverLightbox(parts, 0.12, py, -5 + dist, 0.74, 0.74, '+x', ESCALATOR_POSTER_UVS[(i + 2) % 4]);
        }
        return;
    }
    // Authentic w_05 L2 South East descending throat recessed pewter soffit + 2 flush horizontal light bars (z ∈ [+6.10, +9.05], slats cut cleanly around!)
    parts.pewterBeam.push(new THREE.BoxGeometry(1.9, 0.04, 2.95).translate(0.96, Y_L2 + SOFFIT_BOTTOM + 0.04, 7.575));
    for (const lz of [6.8, 8.2]) {
        parts.lightPanel.push(new THREE.BoxGeometry(1.38, 0.018, 0.11).translate(0.96, Y_L2 + SOFFIT_BOTTOM + 0.014, lz));
    }
    // Authentic n_04 L3 North East throat flush recessed pewter soffit + 3 crisp horizontal tubes + mini CCTV dome (z ∈ [-6.85, -4.95], slats cut cleanly around!)
    parts.pewterBeam.push(new THREE.BoxGeometry(1.9, 0.04, 1.9).translate(0.96, Y_L3 + SOFFIT_BOTTOM + 0.04, -5.9));
    for (const lz of [-6.5, -5.9, -5.3]) {
        parts.lightPanel.push(new THREE.BoxGeometry(1.42, 0.018, 0.1).translate(0.96, Y_L3 + SOFFIT_BOTTOM + 0.014, lz));
    }
    if (resources?.models?.cctv) {
        addClonedModel(group, resources.models.cctv, 0.925, Y_L3 + SOFFIT_BOTTOM + 0.01, -5.7, 0);
    }
}

function addZone4EscalatorWallsAndSoffits(ctx, link, dir) {
    const plenumBot = SOFFIT_BOTTOM + 0.14;
    const plenumH = FLOOR_PITCH - plenumBot - 0.015;
    const plenumMidY = link.fromY + plenumBot + plenumH / 2;
    if (Math.abs(link.fromY - Y_L2) < 0.1) {
        addZone4L2EscalatorWalls(ctx.parts, link.id, plenumMidY, plenumH);
        return;
    }
    addZone4L3EscalatorWalls(ctx, link, dir);
}

const CORE_BACKED_SINGLE_WALL_IDS = new Set([
    'esc_north_2016_l2_l1',
    'esc_nmid_south_l2_l1',
    'esc_central_west_l2_l1',
    'esc_c2_2017_l2_l1',
]);

function addC2EscalatorPlenumAndPosters(parts, link, side, dir, effectiveRun, rise) {
    const { fromY, zStart } = link;
    const plenumBot = fromY + SOFFIT_BOTTOM + 0.032;
    const plenumH = FLOOR_PITCH - SOFFIT_BOTTOM - 0.04;
    const isEast = side > 0;
    const wallX = isEast ? -0.16 : -2.05;
    const innerX = isEast ? -0.22 : -1.99;
    const facing = isEast ? '-x' : '+x';
    const wallLen = Math.max(1, effectiveRun - 0.55);
    const wallMidZ = zStart + dir * (0.55 + wallLen / 2);
    parts.greyMosaic.push(createMosaicBox(wallX, plenumBot + plenumH / 2, wallMidZ, 0.12, plenumH, wallLen, MOSAIC_TILE));
    for (let i = 0; i < 4; i++) {
        const dist = 1.25 + i * 1.5;
        if (dist > effectiveRun - 0.85) break;
        const pz = zStart + dir * dist;
        const py = fromY + 1.54 + (dist / effectiveRun) * rise;
        if (py < fromY + FLOOR_PITCH - 0.55) {
            addEscalatorSilverLightbox(parts, innerX, py, pz, 0.78, 0.78, facing, ESCALATOR_POSTER_UVS[i]);
        }
    }
}

function addEscalatorSingleSideWall(parts, link, side, dir, effectiveRun, rise) {
    const { fromY, xMin, xMax, zStart, id } = link;
    // Zone 1 L2 solid West cheek already spans X[-3.15, -2.07], y ∈ [4.6..7.6]: seal only upper plenum flush at x = -2.07 (ZERO vertical step!)
    if (id === 'esc_north_2016_l2_l1' && side < 0) {
        const plenumBot = fromY + SOFFIT_BOTTOM + 0.032;
        const plenumH = FLOOR_PITCH - SOFFIT_BOTTOM - 0.04;
        parts.greyMosaic.push(createMosaicBox(-2.13, plenumBot + plenumH / 2, 3.5, 0.12, plenumH, 8.3, MOSAIC_TILE));
        return;
    }
    // Zone 3B L2 solid West cheek (X[-2.85, -1.99]) & shared center spine (X[-0.22, +0.22]) already seal Y[4.6..7.6]: emit ONLY upper plenum + posters!
    if (id === 'esc_c2_2017_l2_l1') {
        addC2EscalatorPlenumAndPosters(parts, link, side, dir, effectiveRun, rise);
        return;
    }
    const wx = side < 0 ? xMin - 0.16 : xMax + 0.16;
    const innerX = side < 0 ? xMin - 0.04 : xMax + 0.04;
    const facing = side < 0 ? '+x' : '-x';
    const backedByCore = CORE_BACKED_SINGLE_WALL_IDS.has(id);
    const runLen = id === 'esc_nmid_south_l2_l1' ? effectiveRun - 0.02 : effectiveRun;
    addEscalatorWallSegmentWithPosters(parts, wx, innerX, facing, fromY, zStart, dir, runLen, rise, false, false, false, {
        omitPosters: id === 'esc_north_2016_l2_l1' || id === 'esc_central_west_l2_l1',
        backedByCore,
        wallHOverride: id === 'esc_central_west_l2_l1' ? SOFFIT_BOTTOM : null,
    });
}

function addEscalatorSideWallsAndPosters(ctx, link, dir, run, rise) {
    const { parts } = ctx;
    const { pairedSide = null, openOuterBalustrade = false, stackedAbove = false, cz = 0 } = link;
    // Paired Zone 1 open-stair escalator (f_08_06 / u_098) keeps an open West balustrade facing the crimson column
    if (openOuterBalustrade) return;
    if (cz === 2) {
        addZone4EscalatorWallsAndSoffits(ctx, link, dir);
        return;
    }
    const effectiveRun = stackedAbove ? Math.max(1.5, run - 0.25) : run;
    if (pairedSide !== 'east') {
        addEscalatorSingleSideWall(parts, link, -1, dir, effectiveRun, rise);
    }
    if (pairedSide !== 'west') {
        addEscalatorSingleSideWall(parts, link, 1, dir, effectiveRun, rise);
    }
    // Seal Zone 2 East L2->L1 center divider plenum above L2 ceiling (Y[7.615..9.185]) flush at X=+0.12 (ZERO exposed Express #3 concrete back!)
    if (link.id === 'esc_nmid_south_l2_l1') {
        const plenumBot = Y_L2 + SOFFIT_BOTTOM + 0.015;
        const plenumH = FLOOR_PITCH - SOFFIT_BOTTOM - 0.03;
        parts.greyMosaic.push(createMosaicBox(0.06, plenumBot + plenumH / 2, -2, 0.12, plenumH, 8.2, MOSAIC_TILE));
    }
}

const L1_PARAPET_X_OVERRIDES = {
    esc_north_2016_l2_l1: { leftXOverride: -2.16 },
    esc_nmid_south_l2_l1: { rightXOverride: 1.93 },
    esc_central_west_l2_l1: { leftXOverride: -2.01 },
    esc_c2_2017_l2_l1: { leftXOverride: -2.08, rightXOverride: -0.14 },
    esc_south_n_l2_l1: { leftXOverride: 0.03, rightXOverride: 1.96 },
    esc_south_s_l2_l1: { leftXOverride: -1.96, rightXOverride: -0.03 },
};

function resolveUpperEscalatorSign(models, link) {
    const signs = models.hangingSigns || [];
    const extra = models.hangingSignsExtra || {};
    if (link.toY < Y_L1 - 0.1) return extra.lowerStairCompact || extra.lowerPlatform || signs[4];
    const l1Signs = models.concourseSignsL1 || {};
    const l1DownSign = isExpressLink(link) ? l1Signs.escDownL3 : l1Signs.escDownL2;
    return l1DownSign || models.exitSigns?.platforms || signs[6];
}

function addEscalatorUpperHangingSign(group, models, link, midX, dir) {
    const extra = models.hangingSignsExtra || {};
    const { toY, zEnd, pairedSide = null, stackedBelow = false } = link;
    const upperRot = dir > 0 ? Math.PI : 0;
    const upperSignY = toY >= Y_L1 - 0.1 ? toY + 2.66 : toY + 2.58;

    // Zone 4 South L3->L2 East downwards lane arriving at L2 (zEnd = +6.0): pull [train | ② 中環 | ④ 黃埔] forward to z = +10.15 flush w/ West RED ✕ + center CCTV dome (w_05)
    if (link.id === 'esc_south_s_l3_l2' && extra.lowerStairCompact) {
        addClonedModel(group, extra.lowerStairCompact, midX, toY + 2.5, 10.15, upperRot);
        if (models.cctv) addClonedModel(group, models.cctv, 0, toY + SOFFIT_BOTTOM, 10.08, 0);
        return;
    }
    if (!stackedBelow && pairedSide !== 'east' && link.id !== 'esc_south_n_l3_l2') {
        addClonedModel(group, resolveUpperEscalatorSign(models, link), midX, upperSignY, zEnd + dir * 1.65, upperRot);
    }
}

function addEscalatorLowerHangingSign(ctx, link, midX, dir, lowerIsAllow) {
    const { group, resources } = ctx;
    const { models } = resources;
    const signs = models.hangingSigns || [];
    const extra = models.hangingSignsExtra || {};
    const { fromY, zStart, pairedSide = null, openOuterBalustrade = false, cz = 0 } = link;
    const lowerRot = dir > 0 ? 0 : Math.PI;

    if (link.id === 'esc_south_n_l2_l1' || link.id === 'esc_south_n_l3_l2' || link.id === 'esc_c2_2017_l2_l1') {
        // Zone 4 North East L2 (t_03), Zone 4 South West L3 (s_16), & Zone 3B West L2 (p_14) UP escalator mouths: crisp 1024x512 [出 EXIT | esc] (p_12)
        const northExitSign = extra.exitEscOnly || extra.exitUpArrow || extra.exitEscStair || signs[4];
        const s = addClonedModel(group, northExitSign, midX, fromY + 2.52, zStart - dir * 0.55, lowerRot, true);
        if (s) s.scale.set(0.84, 0.82, 0.9);
        return;
    }
    if (openOuterBalustrade) {
        // Zone 1 2016 escalator: crisp 1024x512 [出 EXIT | esc] box matching real MTR wayfinding clarity
        const openExitSign = extra.exitEscOnly || extra.exitUpArrow || extra.exitEscStair || signs[4];
        const s = addClonedModel(group, openExitSign, midX, fromY + 2.58, zStart - dir * 0.82, lowerRot, true);
        if (s) s.scale.set(0.84, 0.82, 0.9);
        return;
    }
    // Skip lower hanging sign on DOWN-only mouths (esc_nmid_express_l3_l1 p_28/hd_20, esc_central_west_l2_l1 hd_03, Zone 4)
    if (!lowerIsAllow || cz === 2 || link.id === 'esc_central_west_l2_l1' || openOuterBalustrade) return;
    const express = isExpressLink(link);
    if (pairedSide !== 'east' || express || link.id === 'esc_nmid_south_l2_l1') {
        const lowerSign = express
            ? (extra.expressConcourse || signs[4])
            : (extra.exitEscOnly || extra.exitUpArrow || extra.exitEscStair || signs[4]);
        addClonedModel(group, lowerSign, midX, fromY + 2.58, zStart - dir * 2.35, lowerRot);
    }
}

function addEscalatorHangingSigns(ctx, link, midX, dir, lowerIsAllow) {
    const { group, resources } = ctx;
    const { models } = resources;
    const signs = models.hangingSigns || [];
    if (signs.length < 7) return;
    addEscalatorUpperHangingSign(group, models, link, midX, dir);
    if (ctx.station?.hooks?.onEscalatorCustomSigns?.(ctx, link, midX, dir)) return;
    addEscalatorLowerHangingSign(ctx, link, midX, dir, lowerIsAllow);
}

export function buildEscalatorLink(ctx, link) {
    const { parts } = ctx;
    const { fromY, toY, xMin, xMax, zStart, zEnd, pairedSide = null, stackedBelow = false } = link;
    const dir = Math.sign(zEnd - zStart) || 1;
    const run = Math.abs(zEnd - zStart);
    const rise = toY - fromY;
    const slopeAngle = Math.atan2(rise, run);
    const slopeLen = Math.hypot(rise, run);
    const width = xMax - xMin;
    const midX = (xMin + xMax) / 2;
    const arrivesL1 = toY >= Y_L1 - 0.1;
    const lowerIsAllow = isLowerEscalatorAllow(link, ctx.station?.hooks);
    const isCentralWest = link.id === 'esc_central_west_l2_l1';

    addEscalatorStepsAndDecks(parts, link, dir, run, rise, slopeAngle, slopeLen);
    const balustradeXs = width < 2.2 ? [xMin + 0.1, xMax - 0.1] : [xMin + 0.1, midX, xMax - 0.1];
    for (let i = 0; i < balustradeXs.length; i++) {
        const bx = balustradeXs[i];
        const laneAllow = width < 2.2 ? lowerIsAllow : i !== balustradeXs.length - 1;
        // Central West L2 escalator (hd_03): emergency stop button on right (-X) balustrade ONLY
        const withEmergencyStop = !isCentralWest || i === 0;
        let innerSign = 0;
        if (i === 0) innerSign = 1;
        else if (i === balustradeXs.length - 1) innerSign = -1;
        addEscalatorBalustradeLine(parts, bx, fromY, toY, zStart, zEnd, dir, slopeAngle, slopeLen, arrivesL1, laneAllow, withEmergencyStop, innerSign);
    }

    if (isExpressLink(link)) {
        addExpressEscalatorEnclosure(ctx, link, dir, run);
    } else {
        addEscalatorSideWallsAndPosters(ctx, link, dir, run, rise);
        const isZone4L2Arrival = link.cz === 2 && Math.abs(toY - Y_L2) < 0.1;
        if (!stackedBelow && !isZone4L2Arrival) {
            const upperPairedSide = link.cz === 2 && arrivesL1 ? null : pairedSide;
            const xOv = arrivesL1 ? L1_PARAPET_X_OVERRIDES[link.id] : null;
            addUpperOpeningBalustrade(parts, xMin, xMax, zStart, zEnd, toY, upperPairedSide, {
                keepAllRails: isCentralWest,
                railsOnly: isCentralWest,
                withBlackPrivacyGlass: false,
                ...xOv,
            });
        }
    }
    addEscalatorOverheadStatusBoxes(parts, link, dir, ctx.station?.hooks);
    addEscalatorHangingSigns(ctx, link, midX, dir, lowerIsAllow);
    addContactShadow(parts, midX, zStart - dir * 0.4, width, 1, 0.26, fromY);
    addContactShadow(parts, midX, zEnd + dir * 0.72, width, 0.68, 0.12, toY);
}
