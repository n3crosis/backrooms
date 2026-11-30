import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addMergedMesh } from '../../chunk-kit.js';
import {
    MOSAIC_TILE,
    PILLAR_SIZE_X,
    PILLAR_SIZE_Z,
    SOFFIT_BOTTOM,
    TERRAZZO_TILE,
    Y_L1,
    Y_L2,
} from './constants.js';

/**
 * Reusable Hong Kong MTR 3D architectural primitives, 2D opening CSG,
 * bullnose mosaic columns/piers, framed signage panels, micro-fixtures,
 * instanced/batched prop helpers, and merged mesh flushing.
 */

const tempMatrix = new THREE.Matrix4();
const tempPos = new THREE.Vector3();
const tempScale = new THREE.Vector3();
const tempQuat = new THREE.Quaternion();
const instPlacementMatrix = new THREE.Matrix4();
const instFinalMatrix = new THREE.Matrix4();
const instPos = new THREE.Vector3();
const instQuat = new THREE.Quaternion();
const instScale = new THREE.Vector3(1, 1, 1);
const instYAxis = new THREE.Vector3(0, 1, 0);
export const poweredTroughColor = new THREE.Color(1.15, 1.11, 1.04);
export const poweredConcourseTubeColor = new THREE.Color(1.15, 1.11, 1.04);
const failedTroughColor = new THREE.Color(0.06, 0.06, 0.065);

export function normalizeGeometryForMerge(srcGeom, matrix, { needsUv = false, needsIrrad = false } = {}) {
    const geom = srcGeom.index ? srcGeom.toNonIndexed() : srcGeom.clone();
    if (matrix) geom.applyMatrix4(matrix);
    if (!geom.attributes.normal) geom.computeVertexNormals();
    const count = geom.attributes.position.count;
    for (const attrName of Object.keys(geom.attributes)) {
        if (attrName === 'position' || attrName === 'normal') continue;
        if (attrName === 'uv' && needsUv) continue;
        if (attrName === 'fixtureIrradiance' && needsIrrad) continue;
        geom.deleteAttribute(attrName);
    }
    if (needsUv && !geom.attributes.uv) {
        geom.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    if (needsIrrad && !geom.attributes.fixtureIrradiance) {
        geom.setAttribute('fixtureIrradiance', new THREE.BufferAttribute(new Float32Array(count).fill(1), 1));
    }
    return geom;
}


export function createMtrParts() {
    return {
        redMosaic: [],
        greyMosaic: [],
        concourseEnamel: [],
        silverEnamel: [],
        pewterBeam: [],
        blackPrivacyGlass: [],
        perforatedSteel: [],
        escalatorWall: [],
        terrazzo: [],
        terrazzoBorder: [],
        terrazzoRoseBorder: [],
        platformEdge: [],
        tactileStrip: [],
        tactileCharcoal: [],
        queueOrange: [],
        plinth: [],
        ceilingGroove: [],
        mtrNavy: [],
        ktlLineGreen: [],
        baffle: [],
        baffleLit: [],
        baffleDark: [],
        soffit: [],
        soffitPlain: [],
        concourseCeiling: [],
        plenum: [],
        steel: [],
        brushedStainless: [],
        smoothConcreteGrey: [],
        concourseGlass: [],
        liftDoors: [],
        liftFrostedMint: [],
        liftPriorityPanel: [],
        concourseExitMural: [],
        concourseSignsL1: [],
        concourseFloorDecals: [],
        stairTread: [],
        stairTreadDark: [],
        stairGranite: [],
        stairNosingDark: [],
        whiteEnamel: [],
        stairYellow: [],
        stairCeiling: [],
        escalatorStep: [],
        handrailBlack: [],
        escalatorGreenLed: [],
        escalatorAmberLed: [],
        escalatorRedLed: [],
        tunnelConcrete: [],
        tunnelCoping: [],
        tunnelYellow: [],
        railSteel: [],
        lightPanel: [],
        coveDiffuser: [],
        psdGlass: [],
        contactShadow: [],
        signMongKok: [],
        pillarPanels: [],
        pillarPanelsL2: [],
        pillarRoutesNorth: [],
        stationLayoutMap: [],
        mongkokStreetMap: [],
        ticketCanopySign: [],
        toiletFascia: [],
        platformMicrosigns: [],
        platformExtraSigns: [],
        platformHdSigns: [],
        escalatorPosters: [],
        trackAds: [],
    };
}

export function subtractOpeningFromRect(rect, hole) {
    const ix0 = Math.max(rect.xMin, hole.xMin);
    const ix1 = Math.min(rect.xMax, hole.xMax);
    const iz0 = Math.max(rect.zMin, hole.zMin);
    const iz1 = Math.min(rect.zMax, hole.zMax);
    if (ix1 - ix0 < 0.01 || iz1 - iz0 < 0.01) return [rect];

    const out = [];
    if (ix0 - rect.xMin > 0.01) {
        out.push({ xMin: rect.xMin, xMax: ix0, zMin: rect.zMin, zMax: rect.zMax });
    }
    if (rect.xMax - ix1 > 0.01) {
        out.push({ xMin: ix1, xMax: rect.xMax, zMin: rect.zMin, zMax: rect.zMax });
    }
    if (iz0 - rect.zMin > 0.01) {
        out.push({ xMin: ix0, xMax: ix1, zMin: rect.zMin, zMax: iz0 });
    }
    if (rect.zMax - iz1 > 0.01) {
        out.push({ xMin: ix0, xMax: ix1, zMin: iz1, zMax: rect.zMax });
    }
    return out;
}

export function splitRectAroundOpenings(xMin, xMax, zMin, zMax, openings) {
    let rects = [{ xMin, xMax, zMin, zMax }];
    if (!openings || openings.length === 0) return rects;
    for (const hole of openings) {
        const next = [];
        for (const r of rects) {
            next.push(...subtractOpeningFromRect(r, hole));
        }
        rects = next;
    }
    return rects;
}

export function overlapsAnyOpening(xMin, xMax, zMin, zMax, openings, pad = 0) {
    if (!openings || openings.length === 0) return false;
    for (const o of openings) {
        if (xMax + pad > o.xMin && xMin - pad < o.xMax && zMax + pad > o.zMin && zMin - pad < o.zMax) {
            return true;
        }
    }
    return false;
}

export function splitInterval1D(minVal, maxVal, gaps) {
    let segs = [[minVal, maxVal]];
    for (const [g0, g1] of gaps) {
        const next = [];
        for (const [a, b] of segs) {
            if (g1 <= a + 0.01 || g0 >= b - 0.01) {
                next.push([a, b]);
                continue;
            }
            if (g0 > a + 0.01) next.push([a, g0]);
            if (g1 < b - 0.01) next.push([g1, b]);
        }
        segs = next;
    }
    return segs;
}

export function createSubdividedPlane(x, y, z, sx, sz, facingUp, tileScale = TERRAZZO_TILE) {
    const geom = new THREE.PlaneGeometry(sx, sz, Math.max(2, Math.ceil(sx / 2.4)), Math.max(2, Math.ceil(sz / 2.4)));
    geom.rotateX(facingUp ? -Math.PI / 2 : Math.PI / 2);
    geom.translate(x, y, z);
    const pos = geom.attributes.position;
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, pos.getX(i) / tileScale, -pos.getZ(i) / tileScale);
    }
    return geom;
}

export function stripBoxBottomFace(geom) {
    const idx = geom.getIndex();
    if (!idx || !geom.groups || geom.groups.length < 6) return geom;
    const kept = [];
    for (const grp of geom.groups) {
        if (grp.materialIndex === 3) continue; // omit occluded downward -Y face
        const end = grp.start + grp.count;
        for (let i = grp.start; i < end; i++) kept.push(idx.getX(i));
    }
    geom.setIndex(kept);
    geom.clearGroups();
    return geom;
}

export function createMosaicBox(x, y, z, sx, sy, sz, tileScale = MOSAIC_TILE) {
    const segX = Math.max(1, Math.ceil(sx / 2.6));
    const segY = 2;
    const segZ = Math.max(1, Math.ceil(sz / 2.6));
    const geom = new THREE.BoxGeometry(sx, sy, sz, segX, segY, segZ);
    const pos = geom.attributes.position;
    const norm = geom.attributes.normal;
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        const px = pos.getX(i) + x;
        const py = pos.getY(i) + y;
        const pz = pos.getZ(i) + z;
        const horizontal = Math.abs(norm.getX(i)) > 0.5 ? pz : px;
        uv.setXY(i, horizontal / tileScale, py / tileScale);
    }
    const yBottom = y - sy / 2;
    const restsOnFloor = Math.abs(yBottom) < 0.02 || Math.abs(yBottom - Y_L2) < 0.02 || Math.abs(yBottom - Y_L1) < 0.02;
    if (restsOnFloor) stripBoxBottomFace(geom);
    return geom.translate(x, y, z);
}

/**
 * Splits any floor or ceiling slab cleanly around rectangular `openings`
 * so escalators and stairwells pass through real physical cutouts with zero clipping.
 */
export function addSlottedHorizontalSlab(
    parts,
    xMin,
    xMax,
    zMin,
    zMax,
    y,
    thickness,
    openings,
    materialKey,
    { facingUp = true, tileScale = TERRAZZO_TILE } = {},
) {
    const rects = splitRectAroundOpenings(xMin, xMax, zMin, zMax, openings);
    for (const r of rects) {
        const sx = r.xMax - r.xMin;
        const sz = r.zMax - r.zMin;
        if (sx < 0.02 || sz < 0.02) continue;
        const mx = (r.xMin + r.xMax) / 2;
        const mz = (r.zMin + r.zMax) / 2;
        if (thickness > 0) {
            parts[materialKey].push(createMosaicBox(mx, y, mz, sx, thickness, sz, tileScale));
        } else {
            parts[materialKey].push(createSubdividedPlane(mx, y, mz, sx, sz, facingUp, tileScale));
        }
    }
}

export function addContactShadow(parts, x, z, sx, sz, pad = 0.34, floorY = 0) {
    const geom = new THREE.PlaneGeometry(sx + pad * 2, sz + pad * 2);
    geom.rotateX(-Math.PI / 2);
    geom.translate(x, floorY + 0.005, z);
    parts.contactShadow.push(geom);
}

export function buildBullnoseRing(sizeX, sizeZ, bevel) {
    const hx = sizeX / 2;
    const hz = sizeZ / 2;
    const r = Math.min(bevel, Math.min(hx, hz) * 0.45);
    const arcSteps = 4;
    const corners = [
        [hx - r, hz - r, Math.PI / 2, 0],
        [hx - r, -hz + r, 0, -Math.PI / 2],
        [-hx + r, -hz + r, -Math.PI / 2, -Math.PI],
        [-hx + r, hz - r, -Math.PI, -1.5 * Math.PI],
    ];
    const ring = [];
    for (const [cx, cz, a0, a1] of corners) {
        for (let s = 0; s <= arcSteps; s++) {
            const ang = a0 + (s / arcSteps) * (a1 - a0);
            const nx = Math.cos(ang);
            const nz = Math.sin(ang);
            ring.push([cx + nx * r, cz + nz * r, nx, nz]);
        }
    }
    ring.push([...ring[0]]);
    return ring;
}

export function createChamferedPillar(
    px,
    pz,
    sizeX,
    sizeZ,
    height,
    tileSize = MOSAIC_TILE,
    yBase = 0,
    bevel = 0.085,
    segY = 3,
    capTop = false,
) {
    const ring = buildBullnoseRing(sizeX, sizeZ, bevel);
    const uCoords = [0];
    for (let i = 1; i < ring.length; i++) {
        uCoords.push(uCoords[i - 1] + Math.hypot(ring[i][0] - ring[i - 1][0], ring[i][1] - ring[i - 1][1]));
    }

    const cols = ring.length;
    const rows = segY + 1;
    const capVerts = capTop ? cols + 1 : 0;
    const positions = new Float32Array((cols * rows + capVerts) * 3);
    const normals = new Float32Array((cols * rows + capVerts) * 3);
    const uvs = new Float32Array((cols * rows + capVerts) * 2);
    const indices = [];

    for (let r = 0; r < rows; r++) {
        const y = yBase + (r / segY) * height;
        for (let k = 0; k < cols; k++) {
            const idx = r * cols + k;
            const [lx, lz, nx, nz] = ring[k];
            positions[idx * 3] = px + lx;
            positions[idx * 3 + 1] = y;
            positions[idx * 3 + 2] = pz + lz;
            normals[idx * 3] = nx;
            normals[idx * 3 + 1] = 0;
            normals[idx * 3 + 2] = nz;
            uvs[idx * 2] = uCoords[k] / tileSize;
            uvs[idx * 2 + 1] = (y - yBase) / tileSize;
        }
    }
    for (let r = 0; r < segY; r++) {
        for (let k = 0; k < cols - 1; k++) {
            const a = r * cols + k;
            const bIdx = a + 1;
            const d = a + cols;
            const cIdx = d + 1;
            indices.push(a, bIdx, cIdx, a, cIdx, d);
        }
    }

    if (capTop) {
        const topY = yBase + height;
        const centerIdx = cols * rows;
        positions[centerIdx * 3] = px;
        positions[centerIdx * 3 + 1] = topY;
        positions[centerIdx * 3 + 2] = pz;
        normals[centerIdx * 3 + 1] = 1;
        uvs[centerIdx * 2] = 0.5;
        uvs[centerIdx * 2 + 1] = 0.5;
        for (let k = 0; k < cols; k++) {
            const idx = centerIdx + 1 + k;
            const [lx, lz] = ring[k];
            positions[idx * 3] = px + lx;
            positions[idx * 3 + 1] = topY;
            positions[idx * 3 + 2] = pz + lz;
            normals[idx * 3 + 1] = 1;
            uvs[idx * 2] = lx / tileSize;
            uvs[idx * 2 + 1] = lz / tileSize;
        }
        for (let k = 0; k < cols - 1; k++) {
            indices.push(centerIdx, centerIdx + 1 + k, centerIdx + 2 + k);
        }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    return geom;
}

export function createVerticalQuad(x, y, z, width, height, facing, uvRect = [0, 0, 1, 1]) {
    const geom = new THREE.PlaneGeometry(width, height, 2, 2);
    const [u0, v0, u1, v1] = uvRect;
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    }
    switch (facing) {
        case '+x': {
            geom.rotateY(Math.PI / 2);
            break;
        }
        case '-x': {
            geom.rotateY(-Math.PI / 2);
            break;
        }
        case '-z': {
            geom.rotateY(Math.PI);
            break;
        }
        default: {
            break;
        }
    }
    return geom.translate(x, y, z);
}

// Circular decal mapped tightly onto the inner circular icon region of a UV tile (zero rotated square corners!)
export function createRotatedCircleDecal(x, y, z, radius, facing, uvRect = [0, 0, 1, 1], rollZ = 0) {
    const geom = new THREE.CircleGeometry(radius, 24);
    const [u0, v0, u1, v1] = uvRect;
    // Trim 10% margin around square UV slot so circle cleanly hugs the painted yellow arrow ring
    const uPad = (u1 - u0) * 0.1;
    const vPad = (v1 - v0) * 0.1;
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, u0 + uPad + uv.getX(i) * (u1 - u0 - 2 * uPad), v0 + vPad + uv.getY(i) * (v1 - v0 - 2 * vPad));
    }
    if (rollZ !== 0) geom.rotateZ(rollZ);
    switch (facing) {
        case '+x': {
            geom.rotateY(Math.PI / 2);
            break;
        }
        case '-x': {
            geom.rotateY(-Math.PI / 2);
            break;
        }
        case '-z': {
            geom.rotateY(Math.PI);
            break;
        }
        default: {
            break;
        }
    }
    return geom.translate(x, y, z);
}

export function createFloorDecalQuad(x, y, z, width, depth, uvRect, rotY = 0) {
    const geom = new THREE.PlaneGeometry(width, depth, 1, 1).rotateX(-Math.PI / 2);
    const [u0, v0, u1, v1] = uvRect;
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    }
    if (rotY !== 0) geom.rotateY(rotY);
    return geom.translate(x, y, z);
}

// Circular floor decal mapped tightly onto the inner circular icon region of a UV tile (zero rotated diamond corners!)
export function createRotatedFloorCircleDecal(x, y, z, radius, uvRect = [0, 0, 1, 1], rotY = 0) {
    const geom = new THREE.CircleGeometry(radius, 20);
    const [u0, v0, u1, v1] = uvRect;
    const uPad = (u1 - u0) * 0.1;
    const vPad = (v1 - v0) * 0.1;
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, u0 + uPad + uv.getX(i) * (u1 - u0 - 2 * uPad), v0 + vPad + uv.getY(i) * (v1 - v0 - 2 * vPad));
    }
    geom.rotateX(-Math.PI / 2);
    if (rotY !== 0) geom.rotateY(rotY);
    return geom.translate(x, y, z);
}

export function addFramedPanel(
    parts,
    x,
    y,
    z,
    width,
    height,
    facing,
    uvRect = [0, 0, 1, 1],
    frameW = 0.024,
    depth = 0.022,
    targetPart = 'pillarPanels',
) {
    const isX = facing === '+x' || facing === '-x';
    const sign = facing === '+x' || facing === '+z' ? 1 : -1;
    const frameOffset = sign * (depth / 2);
    const quadOffset = sign * (depth * 0.62);
    const outerW = width + frameW * 2;
    const outerH = height + frameW * 2;
    const halfW = width / 2 + frameW / 2;
    const halfH = height / 2 + frameW / 2;

    if (isX) {
        parts.steel.push(
            new THREE.BoxGeometry(depth, frameW, outerW).translate(x + frameOffset, y + halfH, z),
            new THREE.BoxGeometry(depth, frameW, outerW).translate(x + frameOffset, y - halfH, z),
            new THREE.BoxGeometry(depth, outerH, frameW).translate(x + frameOffset, y, z - halfW),
            new THREE.BoxGeometry(depth, outerH, frameW).translate(x + frameOffset, y, z + halfW),
        );
        parts.plinth.push(
            new THREE.BoxGeometry(depth * 0.45, height, width).translate(x + sign * (depth * 0.22), y, z),
        );
        parts[targetPart].push(createVerticalQuad(x + quadOffset, y, z, width, height, facing, uvRect));
        return;
    }

    parts.steel.push(
        new THREE.BoxGeometry(outerW, frameW, depth).translate(x, y + halfH, z + frameOffset),
        new THREE.BoxGeometry(outerW, frameW, depth).translate(x, y - halfH, z + frameOffset),
        new THREE.BoxGeometry(frameW, outerH, depth).translate(x - halfW, y, z + frameOffset),
        new THREE.BoxGeometry(frameW, outerH, depth).translate(x + halfW, y, z + frameOffset),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(width, height, depth * 0.45).translate(x, y, z + sign * (depth * 0.22)),
    );
    parts[targetPart].push(createVerticalQuad(x, y, z + quadOffset, width, height, facing, uvRect));
}

export function addFloorAccessHatch(parts, x, z, floorY = 0, size = 0.72) {
    const barW = 0.016;
    const barH = 0.003;
    const half = size / 2;
    parts.stairNosingDark.push(
        new THREE.BoxGeometry(size, barH, barW).translate(x, floorY + 0.0015, z - half),
        new THREE.BoxGeometry(size, barH, barW).translate(x, floorY + 0.0015, z + half),
        new THREE.BoxGeometry(barW, barH, size).translate(x - half, floorY + 0.0015, z),
        new THREE.BoxGeometry(barW, barH, size).translate(x + half, floorY + 0.0015, z),
    );
    parts.plinth.push(
        new THREE.BoxGeometry(0.03, 0.004, 0.012).translate(x - half + 0.08, floorY + 0.002, z - half + 0.08),
        new THREE.BoxGeometry(0.03, 0.004, 0.012).translate(x + half - 0.08, floorY + 0.002, z + half - 0.08),
    );
}

// Compact authentic Mong Kok upper-column key-switch & red break-glass indicator cluster (p_20b, p_45)
export function addPillarMicroFixtures(parts, px, faceZ, sign, floorY = 0) {
    const alarmX = px - 0.16;
    const switchX = px + 0.14;
    const y = floorY + 2.38;
    parts.concourseEnamel.push(new THREE.BoxGeometry(0.068, 0.068, 0.024).translate(alarmX, y, faceZ + sign * 0.012));
    parts.plinth.push(new THREE.BoxGeometry(0.034, 0.034, 0.008).translate(alarmX, y, faceZ + sign * 0.026));
    parts.steel.push(new THREE.BoxGeometry(0.092, 0.056, 0.01).translate(switchX, y, faceZ + sign * 0.005));
    parts.pewterBeam.push(
        new THREE.BoxGeometry(0.022, 0.026, 0.012).translate(switchX - 0.02, y, faceZ + sign * 0.012),
        new THREE.BoxGeometry(0.022, 0.026, 0.012).translate(switchX + 0.02, y, faceZ + sign * 0.012),
    );
}

export function addPillarWithPlinth(parts, x, z, floorY = 0, sizeX = PILLAR_SIZE_X, sizeZ = PILLAR_SIZE_Z, height = SOFFIT_BOTTOM, omitShadow = false) {
    const plinthH = 0.14;
    const revealH = 0.036;
    const bullnoseR = 0.085;
    parts.redMosaic.push(
        createChamferedPillar(x, z, sizeX, sizeZ, height - plinthH - revealH + 0.01, MOSAIC_TILE, floorY + plinthH - 0.005, bullnoseR, 3),
    );
    parts.plinth.push(
        createChamferedPillar(x, z, sizeX + 0.026, sizeZ + 0.026, plinthH, 1, floorY, bullnoseR + 0.006, 1, true),
        createChamferedPillar(x, z, sizeX - 0.032, sizeZ - 0.032, revealH + 0.01, 1, floorY + height - revealH, Math.max(0.03, bullnoseR - 0.012), 1),
    );
    if (!omitShadow) addContactShadow(parts, x, z, sizeX, sizeZ, 0.36, floorY);
}

// Massive 22 mm bullnose grey-mosaic structural pier (hd_03, hd_11, p_09, p_16, hd_16, hd_27, p_38)
export function addGreyMosaicPierWithPlinth(parts, x, z, floorY = 0, sizeX = 1.05, sizeZ = 1.15, height = SOFFIT_BOTTOM, bullnoseR = 0.068, omitShadow = false) {
    const plinthH = 0.14;
    const revealH = 0.036;
    parts.greyMosaic.push(
        createChamferedPillar(x, z, sizeX, sizeZ, height - plinthH - revealH + 0.01, MOSAIC_TILE, floorY + plinthH - 0.005, bullnoseR, 3),
    );
    parts.plinth.push(
        createChamferedPillar(x, z, sizeX + 0.024, sizeZ + 0.024, plinthH, 1, floorY, bullnoseR + 0.006, 1, true),
        createChamferedPillar(x, z, sizeX - 0.03, sizeZ - 0.03, revealH + 0.01, 1, floorY + height - revealH, Math.max(0.03, bullnoseR - 0.012), 1),
    );
    if (!omitShadow) addContactShadow(parts, x, z, sizeX, sizeZ, 0.32, floorY);
}

// Two-tone 1979 Mong Kok Concourse bullnose column: dark plinth + 0.92 m grey mosaic dado + brushed stainless waist + crimson upper (c41, c47, c50, c57)
export function addTwoTonePillarWithPlinth(parts, x, z, floorY = Y_L1, sizeX = PILLAR_SIZE_X, sizeZ = PILLAR_SIZE_Z, height = SOFFIT_BOTTOM) {
    const plinthH = 0.14;
    const dadoH = 0.92;
    const trimH = 0.026;
    const revealH = 0.036;
    const bullnoseR = 0.085;
    const upperStart = plinthH + dadoH + trimH;
    const upperH = Math.max(0.4, height - upperStart - revealH + 0.01);

    parts.greyMosaic.push(
        createChamferedPillar(x, z, sizeX, sizeZ, dadoH + 0.01, MOSAIC_TILE, floorY + plinthH - 0.005, bullnoseR, 3),
    );
    parts.steel.push(
        createChamferedPillar(x, z, sizeX + 0.012, sizeZ + 0.012, trimH, 1, floorY + plinthH + dadoH, bullnoseR + 0.003, 2, true),
    );
    parts.redMosaic.push(
        createChamferedPillar(x, z, sizeX, sizeZ, upperH, MOSAIC_TILE, floorY + upperStart - 0.005, bullnoseR, 3),
    );
    parts.plinth.push(
        createChamferedPillar(x, z, sizeX + 0.026, sizeZ + 0.026, plinthH, 1, floorY, bullnoseR + 0.006, 1, true),
        createChamferedPillar(x, z, sizeX - 0.032, sizeZ - 0.032, revealH + 0.01, 1, floorY + height - revealH, Math.max(0.03, bullnoseR - 0.012), 1),
    );
    addContactShadow(parts, x, z, sizeX, sizeZ, 0.36, floorY);
}

export function addTerrazzoBorderBand(parts, xMin, xMax, zMin, zMax, floorY, blocked, targetPart = 'terrazzoBorder') {
    addSlottedHorizontalSlab(parts, xMin, xMax, zMin, zMax, floorY + 0.003, 0, blocked, targetPart, {
        facingUp: true,
        tileScale: TERRAZZO_TILE,
    });
}

export function addTactileRunClipped(parts, x, zMin, zMax, floorY, alongZ, openings, targetPart = 'tactileCharcoal') {
    const stripHalf = 0.15;
    if (alongZ) {
        const rects = splitRectAroundOpenings(x - stripHalf, x + stripHalf, zMin, zMax, openings);
        for (const r of rects) {
            const len = r.zMax - r.zMin;
            if (len < 0.25) continue;
            const geom = new THREE.PlaneGeometry(len, 0.3, Math.max(2, Math.ceil(len / 3)), 1).rotateX(-Math.PI / 2);
            const uv = geom.attributes.uv;
            for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (len / 1.2), uv.getY(i));
            geom.rotateY(Math.PI / 2);
            geom.translate((r.xMin + r.xMax) / 2, floorY + 0.005, (r.zMin + r.zMax) / 2);
            parts[targetPart].push(geom);
        }
        return;
    }
    const rects = splitRectAroundOpenings(zMin, zMax, x - stripHalf, x + stripHalf, openings);
    for (const r of rects) {
        const len = r.xMax - r.xMin;
        if (len < 0.25) continue;
        const geom = new THREE.PlaneGeometry(len, 0.3, Math.max(2, Math.ceil(len / 3)), 1).rotateX(-Math.PI / 2);
        const uv = geom.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (len / 1.2), uv.getY(i));
        geom.translate((r.xMin + r.xMax) / 2, floorY + 0.005, (r.zMin + r.zMax) / 2);
        parts[targetPart].push(geom);
    }
}

export function addHvacLouvreGrille(parts, x, y, z, width, height, facing) {
    const isX = facing === '+x' || facing === '-x';
    const sign = facing === '+x' || facing === '+z' ? 1 : -1;
    const frameW = 0.022;
    const slats = 5;
    if (isX) {
        parts.plinth.push(new THREE.BoxGeometry(0.018, height, width).translate(x + sign * 0.01, y, z));
        parts.steel.push(
            new THREE.BoxGeometry(0.028, frameW, width + frameW * 2).translate(x + sign * 0.014, y + height / 2 + frameW / 2, z),
            new THREE.BoxGeometry(0.028, frameW, width + frameW * 2).translate(x + sign * 0.014, y - height / 2 - frameW / 2, z),
            new THREE.BoxGeometry(0.028, height, frameW).translate(x + sign * 0.014, y, z - width / 2 - frameW / 2),
            new THREE.BoxGeometry(0.028, height, frameW).translate(x + sign * 0.014, y, z + width / 2 + frameW / 2),
        );
        for (let i = 0; i < slats; i++) {
            const sy = y - height / 2 + ((i + 0.5) / slats) * height;
            parts.steel.push(new THREE.BoxGeometry(0.024, 0.012, width - 0.02).translate(x + sign * 0.018, sy, z));
        }
        return;
    }
    parts.plinth.push(new THREE.BoxGeometry(width, height, 0.018).translate(x, y, z + sign * 0.01));
    parts.steel.push(
        new THREE.BoxGeometry(width + frameW * 2, frameW, 0.028).translate(x, y + height / 2 + frameW / 2, z + sign * 0.014),
        new THREE.BoxGeometry(width + frameW * 2, frameW, 0.028).translate(x, y - height / 2 - frameW / 2, z + sign * 0.014),
        new THREE.BoxGeometry(frameW, height, 0.028).translate(x - width / 2 - frameW / 2, y, z + sign * 0.014),
        new THREE.BoxGeometry(frameW, height, 0.028).translate(x + width / 2 + frameW / 2, y, z + sign * 0.014),
    );
    for (let i = 0; i < slats; i++) {
        const sy = y - height / 2 + ((i + 0.5) / slats) * height;
        parts.steel.push(new THREE.BoxGeometry(width - 0.02, 0.012, 0.024).translate(x, sy, z + sign * 0.018));
    }
}

export function addWallAedCabinet(parts, x, y, z, facing) {
    const isX = facing === '+x' || facing === '-x';
    const sign = facing === '+x' || facing === '+z' ? 1 : -1;
    const depth = 0.14;
    if (isX) {
        parts.steel.push(new THREE.BoxGeometry(depth, 0.42, 0.56).translate(x + sign * (depth / 2), y, z));
        parts.platformMicrosigns.push(
            createVerticalQuad(x + sign * (depth + 0.008), y, z, 0.5, 0.25, facing, [0.5, 0.5, 0.75, 0.745]),
        );
        return;
    }
    parts.steel.push(new THREE.BoxGeometry(0.56, 0.42, depth).translate(x, y, z + sign * (depth / 2)));
    parts.platformMicrosigns.push(
        createVerticalQuad(x, y, z + sign * (depth + 0.008), 0.5, 0.25, facing, [0.5, 0.5, 0.75, 0.745]),
    );
}

// Giant Mong Kok Neighborhood Street Map with cantilevered brushed-stainless linear top light pelmet & optional white multi-slat HVAC grille (p_35, p_29)
export function addGiantMapWithPelmet(parts, x, y, z, width, height, facing, withWhiteVent = false) {
    const sign = facing === '+x' ? 1 : -1;
    addFramedPanel(parts, x, y, z, width, height, facing, [0, 0, 1, 1], 0.028, 0.024, 'mongkokStreetMap');
    const pelmetY = y + height / 2 + 0.14;
    parts.steel.push(
        new THREE.BoxGeometry(0.32, 0.042, width + 0.08).translate(x + sign * 0.16, pelmetY, z),
        new THREE.BoxGeometry(0.03, 0.08, 0.04).translate(x + sign * 0.02, pelmetY - 0.04, z - width * 0.36),
        new THREE.BoxGeometry(0.03, 0.08, 0.04).translate(x + sign * 0.02, pelmetY - 0.04, z + width * 0.36),
    );
    parts.lightPanel.push(
        new THREE.BoxGeometry(0.08, 0.014, width - 0.08).translate(x + sign * 0.22, pelmetY - 0.024, z),
    );
    if (!withWhiteVent) return;
    // Authentic white/silver multi-slat recessed ventilation louvre grille below street map (Zone 2 East p_29 ONLY)
    const ventY = y - height / 2 - 0.42;
    parts.ceilingGroove.push(new THREE.BoxGeometry(0.016, 0.28, 0.62).translate(x + sign * 0.008, ventY, z));
    parts.whiteEnamel.push(
        new THREE.BoxGeometry(0.032, 0.03, 0.68).translate(x + sign * 0.016, ventY + 0.155, z),
        new THREE.BoxGeometry(0.032, 0.03, 0.68).translate(x + sign * 0.016, ventY - 0.155, z),
        new THREE.BoxGeometry(0.032, 0.34, 0.03).translate(x + sign * 0.016, ventY, z - 0.325),
        new THREE.BoxGeometry(0.032, 0.34, 0.03).translate(x + sign * 0.016, ventY, z + 0.325),
    );
    for (let i = 0; i < 6; i++) {
        const sy = ventY - 0.115 + (i / 5) * 0.23;
        parts.whiteEnamel.push(new THREE.BoxGeometry(0.024, 0.014, 0.61).rotateZ(sign * 0.28).translate(x + sign * 0.022, sy, z));
    }
}

export function addTwoBarTubularGuardrail(parts, rx, zA, zB, floorY) {
    const len = Math.abs(zB - zA);
    const midZ = (zA + zB) / 2;
    parts.brushedStainless.push(
        new THREE.CylinderGeometry(0.02, 0.02, len, 8).rotateX(Math.PI / 2).translate(rx, floorY + 0.96, midZ),
        new THREE.CylinderGeometry(0.018, 0.018, len, 8).rotateX(Math.PI / 2).translate(rx, floorY + 0.52, midZ),
    );
    for (const pz of [zA, midZ, zB]) {
        parts.brushedStainless.push(
            new THREE.CylinderGeometry(0.02, 0.02, 0.96, 8).translate(rx, floorY + 0.48, pz),
            new THREE.CylinderGeometry(0.048, 0.052, 0.016, 10).translate(rx, floorY + 0.008, pz),
        );
    }
}

// Brushed-stainless vertical-picket crowd guardrail: top/bottom tubular rails + curved 90° end posts + dense vertical pickets every 0.15 m (p_04, p_13, hd_24)
export function addVerticalPicketGuardrail(parts, x1, z1, x2, z2, floorY, height = 1.02) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.08) return;
    const ux = dx / len;
    const uz = dz / len;
    const rotY = Math.atan2(dx, dz);
    const midX = (x1 + x2) / 2;
    const midZ = (z1 + z2) / 2;
    const rBend = Math.min(0.11, len * 0.25);
    const topY = floorY + height;
    const botY = floorY + 0.14;
    const postH = Math.max(0.1, height - rBend);
    const topRailLen = Math.max(0.02, len - rBend * 2);

    parts.brushedStainless.push(
        new THREE.CylinderGeometry(0.02, 0.02, topRailLen, 8).rotateX(Math.PI / 2).rotateY(rotY).translate(midX, topY, midZ),
        new THREE.CylinderGeometry(0.016, 0.016, len, 8).rotateX(Math.PI / 2).rotateY(rotY).translate(midX, botY, midZ),
        new THREE.TorusGeometry(rBend, 0.02, 6, 6, Math.PI / 2)
            .rotateY(Math.PI / 2)
            .translate(0, topY - rBend, rBend)
            .rotateY(rotY)
            .translate(x1, 0, z1),
        new THREE.TorusGeometry(rBend, 0.02, 6, 6, Math.PI / 2)
            .rotateY(-Math.PI / 2)
            .translate(0, topY - rBend, len - rBend)
            .rotateY(rotY)
            .translate(x1, 0, z1),
    );
    for (const [ex, ez] of [[x1, z1], [x2, z2]]) {
        parts.brushedStainless.push(
            new THREE.CylinderGeometry(0.02, 0.02, postH, 8).translate(ex, floorY + postH / 2, ez),
            new THREE.CylinderGeometry(0.048, 0.052, 0.016, 10).translate(ex, floorY + 0.008, ez),
        );
    }
    if (len > 1.8) {
        const stanchions = Math.floor(len / 1.6);
        for (let i = 1; i <= stanchions; i++) {
            const s = (i / (stanchions + 1)) * len;
            const sx = x1 + ux * s;
            const sz = z1 + uz * s;
            parts.brushedStainless.push(
                new THREE.CylinderGeometry(0.02, 0.02, height, 8).translate(sx, floorY + height / 2, sz),
                new THREE.CylinderGeometry(0.048, 0.052, 0.016, 10).translate(sx, floorY + 0.008, sz),
            );
        }
    }
    const picketCount = Math.max(1, Math.floor((len - 0.14) / 0.15));
    const picketH = Math.max(0.1, topY - botY);
    const picketMidY = (topY + botY) / 2;
    for (let k = 1; k <= picketCount; k++) {
        const s = (k / (picketCount + 1)) * len;
        parts.brushedStainless.push(
            new THREE.CylinderGeometry(0.009, 0.009, picketH, 6).translate(x1 + ux * s, picketMidY, z1 + uz * s),
        );
    }
}

function resolveFacingYaw(facing) {
    switch (facing) {
        case '+x': {
            return Math.PI / 2;
        }
        case '-x': {
            return -Math.PI / 2;
        }
        case '-z': {
            return Math.PI;
        }
        default: {
            return 0;
        }
    }
}

// Chunky ~0.14 m protruding 3D black-and-yellow diagonal hazard-striped alarm hood + red indicator above (p_17, p_06, p_11)
export function add3DHazardStrobeBox(parts, wallX, floorY, zPos, facing, yCenter = 1.88) {
    const rotY = resolveFacingYaw(facing);
    const depth = 0.14;
    const cy = floorY + yCenter;
    const place = (geom) => (rotY === 0 ? geom : geom.rotateY(rotY)).translate(wallX, cy, zPos);

    parts.steel.push(place(new THREE.BoxGeometry(0.26, 0.26, 0.016).translate(0, 0, 0.008)));
    parts.stairYellow.push(place(new THREE.BoxGeometry(0.24, 0.24, depth).translate(0, 0, depth / 2)));
    for (const sideX of [-0.122, 0.122]) {
        for (const sy of [-0.055, 0.005, 0.065]) {
            parts.plinth.push(place(new THREE.BoxGeometry(0.008, 0.12, 0.024).rotateX(Math.PI / 4).translate(sideX, sy, 0.07)));
        }
    }
    for (const capY of [-0.122, 0.122]) {
        for (const sx of [-0.06, 0, 0.06]) {
            parts.plinth.push(place(new THREE.BoxGeometry(0.024, 0.008, 0.12).rotateY(Math.PI / 4).translate(sx, capY, 0.07)));
        }
    }
    // Tiny red strobe/indicator beacon directly above the protruding hood
    parts.plinth.push(place(new THREE.BoxGeometry(0.062, 0.022, 0.062).translate(0, 0.132, 0.065)));
    parts.escalatorRedLed.push(place(new THREE.BoxGeometry(0.044, 0.036, 0.044).translate(0, 0.158, 0.065)));

    const outSign = facing === '+x' || facing === '+z' ? 1 : -1;
    const isX = facing === '+x' || facing === '-x';
    const qx = isX ? wallX + outSign * (depth + 0.004) : wallX;
    const qz = isX ? zPos : zPos + outSign * (depth + 0.004);
    parts.platformHdSigns.push(createVerticalQuad(qx, cy, qz, 0.22, 0.22, facing, [0.46875, 0.65625, 0.5, 0.6875]));
}

// Flush 3-bar brushed-stainless bumper/leaning rail frame bolted onto a pillar face (p_14)
export function addThreeBarPillarRail(parts, wallX, floorY, zCenter, facing, width = 0.88) {
    const rotY = resolveFacingYaw(facing);
    const out = 0.095;
    const halfW = width / 2;
    const place = (geom) => (rotY === 0 ? geom : geom.rotateY(rotY)).translate(wallX, floorY, zCenter);

    for (const barY of [0.42, 0.68, 0.94]) {
        parts.brushedStainless.push(
            place(new THREE.CylinderGeometry(0.018, 0.018, width, 8).rotateZ(Math.PI / 2).translate(0, barY, out)),
        );
    }
    for (const endX of [-halfW, halfW]) {
        parts.brushedStainless.push(
            place(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 8).translate(endX, 0.68, out)),
        );
        for (const mountY of [0.42, 0.94]) {
            parts.brushedStainless.push(
                place(new THREE.SphereGeometry(0.02, 8, 6).translate(endX, mountY, out)),
                place(new THREE.CylinderGeometry(0.016, 0.016, out, 8).rotateX(Math.PI / 2).translate(endX, mountY, out / 2)),
                place(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 10).rotateX(Math.PI / 2).translate(endX, mountY, 0.006)),
            );
        }
    }
}

export function getPropCullFloor(x, y) {
    if (y >= Y_L1 - 0.05) return 'L1';
    if (y < Y_L2 - 0.5) return 'L3';
    if (Math.abs(x) >= 3.2 && y < Y_L1 - 0.5) return 'L2_OUTER';
    return null;
}

export function addClonedModel(group, template, x, y, z, rotY = 0, unbatched = false) {
    if (!template) return null;
    const cullFloor = getPropCullFloor(x, y);
    const batches = !unbatched && group.userData._modelBatches;
    if (batches) {
        const bucketKey = cullFloor ?? 'any';
        let bucket = batches.get(bucketKey);
        if (!bucket) {
            bucket = new Map();
            batches.set(bucketKey, bucket);
        }
        let list = bucket.get(template);
        if (!list) {
            list = [];
            bucket.set(template, list);
        }
        list.push([x, y, z, rotY]);
        return null;
    }
    const obj = template.clone();
    obj.position.set(x, y, z);
    obj.rotation.y = rotY;
    if (cullFloor) obj.userData.cullFloor = cullFloor;
    group.add(obj);
    return obj;
}

function addInstancedSubMesh(group, child, placements, cullFloor) {
    const inst = new THREE.InstancedMesh(child.geometry, child.material, placements.length);
    inst.matrixAutoUpdate = false;
    inst.renderOrder = child.renderOrder;
    inst.userData.ownsFixtureLighting = true;
    if (cullFloor) inst.userData.cullFloor = cullFloor;
    placements.forEach(([x, y, z, rotY], index) => {
        instPos.set(x, y, z);
        instQuat.setFromAxisAngle(instYAxis, rotY);
        instPlacementMatrix.compose(instPos, instQuat, instScale);
        instFinalMatrix.multiplyMatrices(instPlacementMatrix, child.matrixWorld);
        inst.setMatrixAt(index, instFinalMatrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
}

export function addInstancedModelGroup(group, template, placements, cullFloor) {
    if (!template || placements.length === 0) return;
    template.updateMatrixWorld(true);
    template.traverse((child) => {
        if (!child.isMesh) return;
        addInstancedSubMesh(group, child, placements, cullFloor);
    });
}

function collectStaticPropPlacements(group, template, placements, cullFloor, staticBuckets) {
    template.updateMatrixWorld(true);
    template.traverse((child) => {
        if (!child.isMesh || !child.geometry?.attributes?.position) return;
        if (Array.isArray(child.material) || !child.material) {
            addInstancedSubMesh(group, child, placements, cullFloor);
            return;
        }
        const mat = child.material;
        const key = `${mat.uuid}|${child.renderOrder}`;
        let bucket = staticBuckets.get(key);
        if (!bucket) {
            const needsUv = Boolean(mat.map || mat.normalMap || mat.roughnessMap || mat.emissiveMap || mat.alphaMap);
            const needsIrrad = Boolean(mat.isMeshStandardMaterial || mat.isMeshLambertMaterial);
            bucket = { material: mat, renderOrder: child.renderOrder, needsUv, needsIrrad, geoms: [] };
            staticBuckets.set(key, bucket);
        }
        for (const [x, y, z, rotY] of placements) {
            instPos.set(x, y, z);
            instQuat.setFromAxisAngle(instYAxis, rotY);
            instPlacementMatrix.compose(instPos, instQuat, instScale);
            instFinalMatrix.multiplyMatrices(instPlacementMatrix, child.matrixWorld);
            bucket.geoms.push(
                normalizeGeometryForMerge(child.geometry, instFinalMatrix, {
                    needsUv: bucket.needsUv,
                    needsIrrad: bucket.needsIrrad,
                }),
            );
        }
    });
}

function emitStaticPropBuckets(group, staticBuckets, cullFloor) {
    for (const bucket of staticBuckets.values()) {
        if (bucket.geoms.length === 0) continue;
        const merged = bucket.geoms.length === 1 ? bucket.geoms[0] : mergeGeometries(bucket.geoms, false);
        if (bucket.geoms.length > 1) bucket.geoms.forEach((g) => g.dispose());
        if (!merged) continue;
        merged.computeBoundingSphere();
        const mesh = new THREE.Mesh(merged, bucket.material);
        mesh.matrixAutoUpdate = false;
        mesh.renderOrder = bucket.renderOrder;
        mesh.userData.ownsGeometry = true;
        if (bucket.needsIrrad) mesh.userData.ownsFixtureLighting = true;
        if (cullFloor) mesh.userData.cullFloor = cullFloor;
        group.add(mesh);
    }
}

export function flushChunkModelBatches(group) {
    const batches = group.userData._modelBatches;
    if (!batches) return;
    for (const [bucketKey, bucket] of batches) {
        const cullFloor = bucketKey === 'any' ? null : bucketKey;
        const staticBuckets = new Map();
        for (const [template, placements] of bucket) {
            if (placements.length >= 3) {
                addInstancedModelGroup(group, template, placements, cullFloor);
            } else {
                collectStaticPropPlacements(group, template, placements, cullFloor, staticBuckets);
            }
        }
        emitStaticPropBuckets(group, staticBuckets, cullFloor);
    }
    delete group.userData._modelBatches;
}

export function addInstancedLuminaireMesh(group, geometry, material, instances, litColor) {
    if (instances.length === 0) return;
    const mesh = new THREE.InstancedMesh(geometry, material, instances.length);
    mesh.matrixAutoUpdate = false;
    instances.forEach((item, index) => {
        tempPos.set(item.x, item.y, item.z);
        tempScale.set(item.sx ?? 1, 1, item.sz ?? 1);
        tempMatrix.compose(tempPos, tempQuat, tempScale);
        mesh.setMatrixAt(index, tempMatrix);
        mesh.setColorAt(index, item.powered ? litColor : failedTroughColor);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
}

export function stampStaticMeshIrradiance(mesh, baseVal, heightBoost = 0) {
    if (!mesh) return;
    const pos = mesh.geometry.getAttribute('position');
    const values = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        let localY = y;
        if (y >= Y_L1 - 0.6) {
            localY = y - Y_L1;
        } else if (y >= Y_L2 - 1.2) {
            localY = y - Y_L2;
        }
        const hNorm = Math.min(1, Math.max(0, (localY + 1.09) / 4.7));
        values[i] = baseVal + hNorm * heightBoost;
    }
    mesh.geometry.setAttribute('fixtureIrradiance', new THREE.BufferAttribute(values, 1));
    mesh.userData.ownsFixtureLighting = true;
}

function flushArchitectureMeshes(group, parts, materials, lit) {
    const irrad = (hi, lo = 0.14) => (lit ? hi : lo);
    addMergedMesh(group, parts.redMosaic, materials.redMosaic, { castShadow: true, receiveShadow: true });
    addMergedMesh(group, parts.greyMosaic, materials.greyMosaic, { castShadow: true, receiveShadow: true });
    addMergedMesh(group, parts.concourseEnamel, materials.concourseEnamel, { castShadow: true, receiveShadow: true });
    addStampedPart(group, parts.smoothConcreteGrey, materials.smoothConcreteGrey, irrad(0.95, 0.16), { castShadow: true, receiveShadow: true });
    addStampedPart(group, parts.silverEnamel, materials.silverEnamel, irrad(0.96, 0.16), { receiveShadow: true });
    addStampedPart(group, parts.pewterBeam, materials.pewterBeam, irrad(0.95, 0.16), { receiveShadow: true });
    addStampedPart(group, parts.perforatedSteel, materials.perforatedSteel, irrad(0.94, 0.16), { receiveShadow: true });
    addMergedMesh(group, parts.escalatorWall, materials.escalatorWall, { receiveShadow: true });
    addMergedMesh(group, parts.terrazzo, materials.terrazzo, { receiveShadow: true });
    if (materials.terrazzoBorder) {
        addMergedMesh(group, parts.terrazzoBorder, materials.terrazzoBorder, { receiveShadow: true });
    } else if (materials.plinth) {
        stampStaticMeshIrradiance(addMergedMesh(group, parts.terrazzoBorder, materials.plinth, { receiveShadow: true }), irrad(0.92));
    }
    addStampedPart(group, parts.terrazzoRoseBorder, materials.terrazzoRoseBorder, irrad(0.96, 0.16), { receiveShadow: true });
    stampStaticMeshIrradiance(addMergedMesh(group, parts.platformEdge, materials.platformEdge, { receiveShadow: true }), irrad(0.95));
    stampStaticMeshIrradiance(addMergedMesh(group, parts.tactileStrip, materials.tactileStrip, { receiveShadow: true }), irrad(0.94));
    addStampedPart(group, parts.tactileCharcoal, materials.tactileCharcoal, irrad(0.92, 0.14), { receiveShadow: true });
    stampStaticMeshIrradiance(addMergedMesh(group, parts.queueOrange, materials.queueOrange, { receiveShadow: true }), irrad(0.98));
    stampStaticMeshIrradiance(addMergedMesh(group, parts.plinth, materials.plinth, { receiveShadow: true }), irrad(0.92));
    stampStaticMeshIrradiance(addMergedMesh(group, parts.ceilingGroove, materials.ceilingGroove), irrad(0.72, 0.12));
    stampStaticMeshIrradiance(addMergedMesh(group, parts.mtrNavy, materials.mtrNavy, { receiveShadow: true }), irrad(0.96));
    addStampedPart(group, parts.ktlLineGreen, materials.ktlLineGreen, irrad(0.96, 0.14), { receiveShadow: true });
    stampStaticMeshIrradiance(addMergedMesh(group, parts.baffle, materials.baffle, { receiveShadow: true }), irrad(0.92));
    stampStaticMeshIrradiance(addMergedMesh(group, parts.baffleLit, lit ? materials.baffleLit : materials.baffleDark, { receiveShadow: true }), irrad(1));
    addStampedPart(group, parts.baffleDark, materials.baffleDark, irrad(0.84, 0.12), { receiveShadow: true });
    stampStaticMeshIrradiance(addMergedMesh(group, parts.soffit, materials.soffit, { receiveShadow: true }), irrad(0.92));
    stampStaticMeshIrradiance(addMergedMesh(group, parts.soffitPlain, materials.soffitPlain, { receiveShadow: true }), irrad(0.9));
    stampStaticMeshIrradiance(addMergedMesh(group, parts.concourseCeiling, materials.concourseCeiling, { receiveShadow: true }), irrad(0.94));
    stampStaticMeshIrradiance(addMergedMesh(group, parts.plenum, materials.plenum), irrad(0.52, 0.1));
    stampStaticMeshIrradiance(addMergedMesh(group, parts.steel, materials.steel, { receiveShadow: true }), irrad(0.96, 0.16));
    addStampedPart(group, parts.brushedStainless, materials.brushedStainless, irrad(0.98, 0.16), { receiveShadow: true });
    const glassBalustrades = addMergedMesh(group, parts.concourseGlass, materials.concourseGlass);
    if (glassBalustrades) {
        stampStaticMeshIrradiance(glassBalustrades, irrad(0.95, 0.16));
        glassBalustrades.renderOrder = 2;
    }
    const privacyGlass = addStampedPart(group, parts.blackPrivacyGlass, materials.blackPrivacyGlass, irrad(0.95, 0.16));
    if (privacyGlass) privacyGlass.renderOrder = 2;
}

function addStampedPart(group, geoms, material, value, opts = undefined, heightBoost = 0) {
    if (!material) return null;
    const mesh = addMergedMesh(group, geoms, material, opts);
    stampStaticMeshIrradiance(mesh, value, heightBoost);
    return mesh;
}

function addOptionalMesh(group, geoms, material, opts = undefined) {
    if (!material) return null;
    return addMergedMesh(group, geoms, material, opts);
}

function flushDetailMeshes(group, parts, materials, lit) {
    addStampedPart(group, parts.liftDoors, materials.liftDoors, lit ? 0.96 : 0.14, { receiveShadow: true });
    addStampedPart(group, parts.liftFrostedMint, materials.liftFrostedMint, lit ? 0.96 : 0.14, { receiveShadow: true });
    addStampedPart(group, parts.stairTread, materials.stairTread, lit ? 0.84 : 0.14, { receiveShadow: true });
    addStampedPart(group, parts.stairTreadDark, materials.stairTreadDark, lit ? 0.78 : 0.14, { receiveShadow: true });
    addStampedPart(group, parts.stairGranite, materials.stairGranite, lit ? 0.72 : 0.14, { receiveShadow: true });
    addStampedPart(group, parts.stairNosingDark, materials.stairNosingDark, lit ? 0.66 : 0.14, { receiveShadow: true });
    addStampedPart(group, parts.whiteEnamel, materials.whiteEnamel, lit ? 0.98 : 0.16, { receiveShadow: true });
    addStampedPart(group, parts.stairYellow, materials.stairYellow, lit ? 0.85 : 0.14, { receiveShadow: true });
    addStampedPart(group, parts.stairCeiling, materials.stairCeiling, lit ? 0.84 : 0.14, { receiveShadow: true });
    addStampedPart(group, parts.escalatorStep, materials.escalatorStep, lit ? 0.96 : 0.16, { receiveShadow: true });
    addStampedPart(group, parts.handrailBlack, materials.handrailBlack, lit ? 0.9 : 0.14);
    addOptionalMesh(group, parts.escalatorGreenLed, materials.escalatorGreenLed);
    addOptionalMesh(group, parts.escalatorAmberLed, materials.escalatorAmberLed);
    addOptionalMesh(group, parts.escalatorRedLed, materials.escalatorRedLed);
    addStampedPart(group, parts.tunnelConcrete, materials.tunnelConcrete, lit ? 0.36 : 0.08, undefined, lit ? 0.08 : 0.02);
    addStampedPart(group, parts.tunnelCoping, materials.soffitPlain, lit ? 0.32 : 0.08);
    addStampedPart(group, parts.tunnelYellow, materials.stairYellow, lit ? 0.55 : 0.1);
    addStampedPart(group, parts.railSteel, materials.railSteel, lit ? 0.58 : 0.12, undefined, lit ? 0.1 : 0.04);
    addStampedPart(group, parts.lightPanel, materials.lightPanel, 1);
    addStampedPart(group, parts.coveDiffuser, materials.coveDiffuser || materials.lightPanel, 1);
    const pierGlass = addStampedPart(group, parts.psdGlass, materials.psdGlass, lit ? 0.96 : 0.14);
    if (pierGlass) pierGlass.renderOrder = 2;
    const shadows = addStampedPart(group, parts.contactShadow, materials.contactShadow, 1);
    if (shadows) shadows.renderOrder = 1;
}

function flushSignageMeshes(group, parts, materials, lit) {
    const signVal = lit ? 0.98 : 0.14;
    addStampedPart(group, parts.signMongKok, materials.signMongKok, signVal, { receiveShadow: true });
    addStampedPart(group, parts.pillarPanels, materials.pillarPanels, signVal, { receiveShadow: true });
    addStampedPart(group, parts.pillarPanelsL2, materials.pillarPanelsL2, signVal, { receiveShadow: true });
    addStampedPart(group, parts.pillarRoutesNorth, materials.pillarRoutesNorth, signVal, { receiveShadow: true });
    addStampedPart(group, parts.stationLayoutMap, materials.stationLayoutMap, lit ? 1 : 0.14);
    addStampedPart(group, parts.mongkokStreetMap, materials.mongkokStreetMap, lit ? 1 : 0.14);
    addStampedPart(group, parts.liftPriorityPanel, materials.liftPriorityPanel, signVal);
    addStampedPart(group, parts.concourseExitMural, materials.concourseExitMural, lit ? 1 : 0.14);
    addStampedPart(group, parts.concourseSignsL1, materials.concourseSignsL1, signVal, { receiveShadow: true });
    const floorDecals = addStampedPart(group, parts.concourseFloorDecals, materials.concourseFloorDecals, lit ? 0.98 : 0.14, { receiveShadow: true });
    if (floorDecals) floorDecals.renderOrder = 1;
    addStampedPart(group, parts.ticketCanopySign, materials.ticketCanopySign, lit ? 1.02 : 0.14);
    addStampedPart(group, parts.toiletFascia, materials.toiletFascia, lit ? 1 : 0.14);
    addStampedPart(group, parts.platformMicrosigns, materials.platformMicrosigns, signVal, { receiveShadow: true });
    addStampedPart(group, parts.platformExtraSigns, materials.platformExtraSigns, signVal, { receiveShadow: true });
    addStampedPart(group, parts.platformHdSigns, materials.platformHdSigns, signVal, { receiveShadow: true });
    addStampedPart(group, parts.escalatorPosters, materials.escalatorPosters, signVal, { receiveShadow: true });
    stampStaticMeshIrradiance(addMergedMesh(group, parts.trackAds, materials.trackAds), lit ? 1.05 : 0.12);
}

export function flushMergedParts(group, parts, materials, lit) {
    flushArchitectureMeshes(group, parts, materials, lit);
    flushDetailMeshes(group, parts, materials, lit);
    flushSignageMeshes(group, parts, materials, lit);
}
