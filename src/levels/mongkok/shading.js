import * as THREE from 'three';

/**
 * Level 79 (Mong Kok Station) custom PBR IBL & surface shader patches:
 * - Procedural Station PMREM environment map (`createStationEnvMap`) built as a
 *   high-contrast photographic station light-box: deep charcoal walls (#0c0e12,
 *   0.95x) for crisp dark negative space in mirror chrome, warm slate ceiling
 *   shell (#363430, 0.52x), 6 overhead neutral-white fluorescent strips
 *   (#f4f6fa, 1.62x) and central spine strip (1.40x), continuous PSD cove strips
 *   (#f8f9fc, 1.92x), 4 discrete narrow cherry-crimson pillar reflection bands
 *   per side (#8c161e, 0.48x), and warm cream-champagne terrazzo floor bounce
 *   (#9c8260, 0.46x) at sigma=0.02 so mirror chrome gleams without white bloom.
 * - Preserves MeshStandardMaterial/MeshPhysicalMaterial lighting, normal maps,
 *   roughness maps, and engine baked fixtureIrradiance while injecting:
 *   1. Wet-glaze 22mm convex glass mosaic reflections & micro-tile sparkle
 *      masked strictly to glazed tile faces (0.16–0.22) while keeping grout matte.
 *   2. Mirror-like horizontal fluorescent tube bands & grazing glare on glossy
 *      crimson concourse vitreous enamel panels.
 *   3. Waxed/polished terrazzo specular reflections (transverse 2.67m-pitch
 *      overhead fluorescent bars, continuous PSD coves, concourse ceiling strip rows,
 *      crimson pillar-base bounce at PILLAR_X=3.3 / 8m pitch, and subtle concourse ceiling reflection).
 *   4. Restrained, headroom-aware warm floor-bounce lift onto linear aluminium ceilings & soffits.
 *   5. Crystal-clear mirror-reflective Gilgen PSD safety glass (`applyPsdGlassShading` /
 *      `createPsdGlassMaterial`) with ultra-clear straight-on transmittance (0.14) and
 *      crisp grazing Fresnel reflections (0.60) without milky grey haze.
 *   6. Entity local darkness uniforms compatible with `src/entity.js`.
 */

export const mongKokUniforms = {
    mkTime: { value: 0 },
    mkUnease: { value: 0 },
    mkReflections: { value: 1 },
};

function addEnvPlane(scene, geometries, materials, width, height, position, rotation, hexColor, intensity = 1) {
    const geom = new THREE.PlaneGeometry(width, height);
    const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(hexColor).multiplyScalar(intensity),
        side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(position[0], position[1], position[2]);
    if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
    scene.add(mesh);
    geometries.push(geom);
    materials.push(mat);
}

/**
 * Generates a high-contrast photographic PMREM environment map from an architectural
 * station light-box so mirror-chrome railings & sculpture, brushed stainless steel,
 * glazed mosaic, lacquered enamel, terrazzo, and PSD glass catch crisp dark-and-silver
 * liquid-metal highlights without pushing specular chrome over the bloom threshold.
 * Caller owns the returned WebGLRenderTarget (`.texture` is the PMREM envMap).
 */
export function createStationEnvMap(renderer) {
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0c0e12);
    const geometries = [];
    const materials = [];

    // 1. Upper ceiling shell: warm architectural slate for rich metallic contrast
    addEnvPlane(envScene, geometries, materials, 12.6, 22, [0, 1.58, 0], [Math.PI / 2, 0, 0], 0x363430, 0.52);

    // 2. Side & end walls: deep charcoal negative space so mirror chrome reads as dark-and-silver liquid metal
    for (const side of [-1, 1]) {
        const rotY = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        addEnvPlane(envScene, geometries, materials, 22, 3.16, [side * 6.28, 0, 0], [0, rotY, 0], 0x0c0e12, 0.95);
    }
    for (const ez of [-10.8, 10.8]) {
        const rotY = ez > 0 ? Math.PI : 0;
        const inset = ez > 0 ? ez - 0.12 : ez + 0.12;
        addEnvPlane(envScene, geometries, materials, 12.6, 3.16, [0, 0, ez], [0, rotY, 0], 0x16181e, 0.95);
        // Upper fluorescent reflection bands + warm terrazzo bounce strip so -Z/+Z brushed stainless bulkheads & headwall doors gleam (p_20b, p_26)
        addEnvPlane(envScene, geometries, materials, 11.4, 0.28, [0, 1.08, inset], [0, rotY, 0], 0xf4f6fa, 1.48);
        addEnvPlane(envScene, geometries, materials, 11.4, 0.2, [0, 0.56, inset], [0, rotY, 0], 0xd8dce4, 0.72);
        addEnvPlane(envScene, geometries, materials, 11.4, 0.9, [0, -0.98, inset], [0, rotY, 0], 0x8e7454, 0.42);
    }

    // 3. Floor shell: bright warm cream-champagne terrazzo bounce grounding downward-facing chrome & brushed steel curves
    addEnvPlane(envScene, geometries, materials, 12.6, 22, [0, -1.55, 0], [-Math.PI / 2, 0, 0], 0x9c8260, 0.46);

    // 4. Central continuous overhead neutral-white fluorescent spine strip (1.40x, safely below bloom explosion)
    addEnvPlane(envScene, geometries, materials, 0.52, 21.2, [0, 1.52, 0], [Math.PI / 2, 0, 0], 0xf4f6fa, 1.4);

    // 5. Six crisp overhead neutral-white fluorescent strips running across Z (1.62x)
    for (const fz of [-8.5, -5.1, -1.7, 1.7, 5.1, 8.5]) {
        addEnvPlane(envScene, geometries, materials, 5.4, 0.34, [0, 1.49, fz], [Math.PI / 2, 0, 0], 0xf4f6fa, 1.62);
    }

    // 6. Continuous crisp white PSD cove light strips left & right (1.92x)
    //    plus 4 discrete narrow vertical cherry-crimson pillar reflection bands per side (1.1 m wide, 0.48x)
    for (const side of [-1, 1]) {
        const rotY = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        addEnvPlane(envScene, geometries, materials, 21.6, 0.36, [side * 6.02, 1.2, 0], [0, rotY, 0], 0xf8f9fc, 1.92);
        for (const pz of [-7.8, -2.6, 2.6, 7.8]) {
            addEnvPlane(envScene, geometries, materials, 1.1, 2.86, [side * 6.14, -0.08, pz], [0, rotY, 0], 0x8c161e, 0.48);
        }
    }

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileCubemapShader();
    const renderTarget = pmrem.fromScene(envScene, 0.02);
    pmrem.dispose();
    for (const geom of geometries) geom.dispose();
    for (const mat of materials) mat.dispose();
    return renderTarget;
}

function attachDarknessUniforms(material) {
    if (!material.userData.darknessUniforms) {
        material.userData.darknessUniforms = {
            entityWorldPos: { value: new THREE.Vector3() },
            entityVisible: { value: 0.0 },
            darknessRadius: { value: 5.5 },
            darknessIntensity: { value: 0.0 },
        };
    }
    return material.userData.darknessUniforms;
}

function buildMosaicGlazeGlsl() {
    return `
    if (mkReflections > 0.5) {
        vec3 mkMosView = normalize(cameraPosition - vMkWorldPos);
        vec3 mkMosNorm = normalize(vec3(
            dot(viewMatrix[0].xyz, normal),
            dot(viewMatrix[1].xyz, normal),
            dot(viewMatrix[2].xyz, normal)
        ));
        vec3 mkMosRefl = reflect(-mkMosView, mkMosNorm);
        // Mask wet-glaze highlights strictly to 22mm convex glass tile faces (0.16-0.22) while keeping grout (0.78) matte
        float mkTileGlaze = smoothstep(0.6, 0.23, roughnessFactor);
        float mkMosNdotV = max(dot(mkMosView, mkMosNorm), 0.0);
        float mkMosFresnel = pow(max(1.0 - mkMosNdotV, 0.0001), 3.0);
        // Broad luminous ceiling-wash sheen across upper mosaic zones without washing out cherry-crimson or olive-pewter albedo
        float mkWashBand = smoothstep(1.45, 2.08, mkLocalY) * (1.0 - smoothstep(2.8, 3.04, mkLocalY) * 0.28);
        float mkBroadCeil = pow(clamp(mkMosRefl.y * 0.85 + 0.4, 0.0001, 1.0), 3.0);
        // Crisp wet-glaze vertical fluorescent reflections aligned to the 8.0m station lighting rhythm
        float mkDyU = (mkLocalY - 2.34) * 1.75;
        float mkUpperBand = exp(-(mkDyU * mkDyU));
        float mkVertFluor = pow(clamp(mkMosRefl.y * 0.9 + 0.32, 0.0001, 1.0), 7.5);
        float mkVertRibbon = pow(max(1.0 - abs(mkMosRefl.x) * 0.55, 0.0001), 3.5);
        float mkSpineMod = 0.62 + 0.38 * cos(vMkWorldPos.z * 0.7854);
        float mkCeilSpec = (mkUpperBand * (0.2 + mkVertFluor * 1.45) + mkWashBand * (0.24 + mkBroadCeil * 0.68) * mkVertRibbon) * mkSpineMod;
        // Continuous white PSD cove reflection catching outward/angled convex mosaic tiles
        float mkDyC = (mkLocalY - 2.16) * 1.35;
        float mkCoveHeight = exp(-(mkDyC * mkDyC));
        float mkCoveAlign = pow(clamp(abs(mkMosRefl.x) * 0.92 + max(mkMosRefl.y, 0.0) * 0.44, 0.0001, 1.0), 8.5);
        float mkCoveSpec = mkCoveHeight * mkCoveAlign * 0.72;
        // Dual-lobe micro-tile specular sparkle driven by individual 22mm convex tile normal tilt
        vec3 mkSparkleDirA = normalize(vec3(sign(mkMosNorm.x + 0.001) * 0.44, 0.78, sign(mkMosNorm.z + 0.001) * 0.36));
        vec3 mkSparkleDirB = normalize(vec3(-sign(mkMosNorm.x + 0.001) * 0.32, 0.86, -sign(mkMosNorm.z + 0.001) * 0.28));
        float mkMicroSparkle = (
            pow(max(dot(mkMosRefl, mkSparkleDirA), 0.0001), 46.0) * 1.15 +
            pow(max(dot(mkMosRefl, mkSparkleDirB), 0.0001), 30.0) * 0.55
        ) * (0.48 + mkUpperBand * 0.95);
        // Restrained fill preserving deep cherry-crimson & warm olive-pewter ceramic mosaic contrast
        gl_FragColor.rgb += diffuseColor.rgb * vec3(0.06, 0.06, 0.06) * (0.5 + mkWashBand * 0.65);
        vec3 mkGlazeSpec = vec3(1.0, 0.985, 0.965) * (mkCeilSpec * 0.21 + mkCoveSpec * 0.13 + mkMicroSparkle * 0.24 + mkMosFresnel * 0.08);
        gl_FragColor.rgb += mkGlazeSpec * mkTileGlaze;
    } else {
        gl_FragColor.rgb += diffuseColor.rgb * 0.05;
    }
    `;
}

function buildEnamelGlareGlsl() {
    return `
    if (mkReflections > 0.5) {
        vec3 mkEnView = normalize(cameraPosition - vMkWorldPos);
        vec3 mkEnNorm = normalize(vec3(
            dot(viewMatrix[0].xyz, normal),
            dot(viewMatrix[1].xyz, normal),
            dot(viewMatrix[2].xyz, normal)
        ));
        vec3 mkEnRefl = reflect(-mkEnView, mkEnNorm);
        float mkEnNdotV = max(dot(mkEnView, mkEnNorm), 0.0);
        float mkEnFresnel = pow(max(1.0 - mkEnNdotV, 0.0001), 2.6);
        float mkEnGloss = 1.0 - smoothstep(0.22, 0.55, roughnessFactor);
        float mkEnUpperWash = smoothstep(1.2, 2.25, mkLocalY);
        // Vibrant vitreous crimson ambient fill keeps Ticket Hall walls fire-engine red instead of dark maroon
        gl_FragColor.rgb += diffuseColor.rgb * vec3(0.16, 0.14, 0.13) * (0.58 + mkEnUpperWash * 0.62);
        // Sharp elongated mirror-like horizontal fluorescent tube reflection bands (local y ~ 2.15-2.45m)
        float mkDyTube = (mkLocalY - 2.3) * 8.2;
        float mkDyHalo = (mkLocalY - 2.26) * 3.3;
        float mkTubeCore = exp(-(mkDyTube * mkDyTube));
        float mkTubeHalo = exp(-(mkDyHalo * mkDyHalo));
        // Concourse 8.0m fixture rhythm + subtle 1.20m vertical enamel panel modulation on both side & end walls
        float mkEnCoord = mix(vMkWorldPos.z, vMkWorldPos.x, step(0.5, abs(mkEnNorm.z)));
        float mkEnFixtureMod = 0.64 + 0.36 * pow(max(0.5 + 0.5 * cos(mkEnCoord * 0.7854), 0.0001), 1.3);
        float mkEnPanelMod = 0.92 + 0.08 * sin(mkEnCoord * 5.236);
        float mkTubeSpec = (mkTubeCore * 0.42 + mkTubeHalo * 0.08) * mkEnFixtureMod * mkEnPanelMod * (0.48 + mkEnFresnel * 0.96);
        // Crisp Fresnel grazing lacquer glare catching overhead fluorescent reflections across vitreous enamel panels
        float mkGrazingGlare = mkEnFresnel * (0.05 + 0.14 * pow(clamp(mkEnRefl.y * 0.85 + 0.48, 0.0001, 1.0), 2.6))
            * (0.42 + 0.58 * smoothstep(0.5, 2.35, mkLocalY));
        gl_FragColor.rgb += vec3(1.0, 0.98, 0.95) * (mkTubeSpec + mkGrazingGlare) * mkEnGloss;
    } else {
        gl_FragColor.rgb += diffuseColor.rgb * 0.14;
    }
    `;
}

function buildFloorHighlightGlsl() {
    return `
    if (mkReflections > 0.5) {
        vec3 mkViewDir = normalize(cameraPosition - vMkWorldPos);
        vec3 mkFloorNorm = normalize(vec3(
            dot(viewMatrix[0].xyz, normal),
            dot(viewMatrix[1].xyz, normal),
            dot(viewMatrix[2].xyz, normal)
        ));
        vec3 mkFlatRefl = reflect(-mkViewDir, vec3(0.0, 1.0, 0.0));
        vec3 mkFloorRefl = reflect(-mkViewDir, mkFloorNorm);
        vec3 mkTraceRefl = normalize(mix(mkFlatRefl, mkFloorRefl, 0.38));
        float mkPolish = smoothstep(0.76, 0.16, roughnessFactor);
        float mkFloorNdotV = max(dot(mkViewDir, mkFloorNorm), 0.0);
        float mkGrazing = pow(max(1.0 - mkFloorNdotV, 0.0001), 2.3);
        // Distinguish L1 Concourse (y >= 8.5m) from L2/L3 Platforms (y < 8.5m) in the 3-story vertical stack
        float mkIsConcourse = step(8.5, vMkWorldPos.y);
        float mkIsPlatform = 1.0 - mkIsConcourse;
        float mkLocalX = vMkWorldPos.x;
        // Planar ceiling-height ray projection creates authentic elongated light streaks down the aisles
        float mkCeilT = min(2.95 / max(mkTraceRefl.y, 0.09), 16.0);
        float mkHitX = mkLocalX + mkTraceRefl.x * mkCeilT;
        float mkHitZ = vMkWorldPos.z + mkTraceRefl.z * mkCeilT;
        // Platform continuous crisp white PSD cove reflections (x = ±5.95) + soft natural hall sheen (no stark white laser streaks!)
        float mkDxCL = (mkHitX + 5.95) * 0.98;
        float mkDxCR = (mkHitX - 5.95) * 0.98;
        float mkCoveCore = exp(-(mkDxCL * mkDxCL)) + exp(-(mkDxCR * mkDxCR));
        float mkDxCLSoft = (mkHitX + 5.95) * 0.54;
        float mkDxCRSoft = (mkHitX - 5.95) * 0.54;
        float mkCoveHalo = exp(-(mkDxCLSoft * mkDxCLSoft)) + exp(-(mkDxCRSoft * mkDxCRSoft));
        float mkEdgeDx = (abs(mkLocalX) - 5.9) * 1.05;
        float mkEdgeBounce = exp(-(mkEdgeDx * mkEdgeDx)) * 0.036;
        // Platform center-aisle transverse recessed fluorescent light bars (soft natural reflections matching p_31 & hd_27)
        float mkBarWave = max(0.5 + 0.5 * cos(mkHitZ * 2.3562), 0.0001);
        float mkBarCore = pow(mkBarWave, 2.8);
        float mkBarHalo = pow(mkBarWave, 1.3);
        float mkBarSpanX = 1.0 - smoothstep(1.85, 2.75, abs(mkHitX));
        float mkBarSpanHalo = 1.0 - smoothstep(2.15, 3.25, abs(mkHitX));
        float mkTransverseBars = mkBarCore * 0.085 * mkBarSpanX + mkBarHalo * 0.024 * mkBarSpanHalo;
        float mkPlatStrip = ((mkCoveCore * 0.11 + mkCoveHalo * 0.028 + mkEdgeBounce) + mkTransverseBars) * mkIsPlatform;
        // Concourse ceiling fluorescent strip rows at x = ±2.8, ±8.4 (8.0m Z rhythm)
        float mkConcRowDist = min(abs(abs(mkHitX) - 2.8), abs(abs(mkHitX) - 8.4));
        float mkConcCore = exp(-(mkConcRowDist * mkConcRowDist * 1.55));
        float mkConcHalo = exp(-(mkConcRowDist * mkConcRowDist * 0.48));
        float mkConcPulse = 0.6 + 0.4 * pow(max(0.5 + 0.5 * cos(mkHitZ * 0.7854), 0.0001), 1.3);
        float mkConcStrip = (mkConcCore * 0.13 + mkConcHalo * 0.028) * mkConcPulse * mkIsConcourse;
        float mkWaxBoost = (0.26 + mkGrazing * 0.88) * (0.42 + 0.58 * mkPolish);
        gl_FragColor.rgb += vec3(1.0, 0.975, 0.93) * (mkPlatStrip + mkConcStrip) * mkWaxBoost;
        // Subtle cool-grey ceiling reflection on concourse floor + warm waxed soffit sheen on platform floor
        vec3 mkCeilTint = mix(vec3(0.028, 0.025, 0.02), vec3(0.035, 0.038, 0.044), mkIsConcourse);
        gl_FragColor.rgb += mkCeilTint * mkGrazing * (0.42 + 0.58 * mkPolish);
        // Vibrant cherry-crimson bounce reflections around red pillar bases (PILLAR_X = 3.3, Z spacing = 8.0m)
        float mkPillarZ = abs(mod(vMkWorldPos.z + 4.0, 8.0) - 4.0);
        float mkPlatPillarX = min(abs(mkLocalX - 3.3), abs(mkLocalX + 3.3));
        float mkNearPlatPillar = exp(-((mkPlatPillarX * mkPlatPillarX + mkPillarZ * mkPillarZ) * 0.44)) * mkIsPlatform;
        float mkConcPillarX = min(abs(mkLocalX - 5.4), abs(mkLocalX + 5.4));
        float mkConcWallDist = abs(10.8 - abs(mkLocalX));
        float mkNearConcRed = (
            exp(-((mkConcPillarX * mkConcPillarX + mkPillarZ * mkPillarZ) * 0.42)) +
            exp(-(mkConcWallDist * mkConcWallDist * 0.34)) * 0.52
        ) * mkIsConcourse;
        gl_FragColor.rgb += vec3(0.084, 0.012, 0.009) * (mkNearPlatPillar + mkNearConcRed) * (0.62 + mkGrazing * 0.62);
    }
    `;
}

function buildSoffitLiftGlsl() {
    return `
    // Restrained warm floor-bounce lift onto linear aluminium ceilings and stairwell sloped soffits,
    // preserving crisp architectural silver-champagne tone instead of blowing out to white
    float mkSoffitHeight = clamp(mkLocalY / 3.0, 0.42, 1.0);
    float mkPeakRad = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
    float mkHeadroom = clamp(1.0 - mkPeakRad * 0.85, 0.15, 1.0);
    float mkSoffitUp = mkSoffitHeight * mkHeadroom;
    gl_FragColor.rgb += diffuseColor.rgb * vec3(0.28, 0.275, 0.265) * mkSoffitUp;
    `;
}

// Adds entity darkness + station-specific PBR reflections, mosaic glaze, terrazzo polish, and soffit lift.
export function applyStationSurfaceShading(
    material,
    { warmBounce = false, glossyFloor = false, glossyEnamel = false, glossyMosaic = false, soffitLift = false } = {},
) {
    const dark = attachDarknessUniforms(material);
    const cacheTag = [
        'mongkok-surface-v16',
        warmBounce ? 'b' : 'n',
        glossyFloor ? 'f' : 'w',
        glossyEnamel ? 'e' : 'm',
        glossyMosaic ? 'g' : 'p',
        soffitLift ? 's' : 'd',
    ].join('-');
    const prevCompile = material.onBeforeCompile;

    material.onBeforeCompile = function (shader, renderer) {
        prevCompile.call(this, shader, renderer);
        shader.uniforms.entityWorldPos = dark.entityWorldPos;
        shader.uniforms.entityVisible = dark.entityVisible;
        shader.uniforms.darknessRadius = dark.darknessRadius;
        shader.uniforms.darknessIntensity = dark.darknessIntensity;
        shader.uniforms.mkTime = mongKokUniforms.mkTime;
        shader.uniforms.mkUnease = mongKokUniforms.mkUnease;
        shader.uniforms.mkReflections = mongKokUniforms.mkReflections;

        shader.vertexShader = shader.vertexShader
            .replace(
                '#include <common>',
                `#include <common>
                varying vec3 vMkWorldPos;`,
            )
            .replace(
                '#include <begin_vertex>',
                `#include <begin_vertex>
                vMkWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
            );

        const floorHighlightGlsl = glossyFloor ? buildFloorHighlightGlsl() : '';
        const mosaicGlazeGlsl = glossyMosaic ? buildMosaicGlazeGlsl() : '';
        const soffitLiftGlsl = soffitLift ? buildSoffitLiftGlsl() : '';
        const enamelGlareGlsl = glossyEnamel ? buildEnamelGlareGlsl() : '';

        const wallShadeGlsl = warmBounce
            ? `
            vec3 mkWallView = normalize(cameraPosition - vMkWorldPos);
            float mkBaseDip = smoothstep(-0.04, 0.02, mkLocalY) * (1.0 - smoothstep(0.02, 0.28, mkLocalY));
            float mkTopDip = smoothstep(2.74, 3.00, mkLocalY) * (1.0 - smoothstep(3.04, 3.28, mkLocalY));
            float mkShaftClear = clamp(smoothstep(1.92, 2.24, abs(vMkWorldPos.x)) + smoothstep(0.45, 0.95, abs(vMkWorldPos.y - 9.2)), 0.0, 1.0);
            gl_FragColor.rgb *= (1.0 - 0.12 * mkBaseDip * mkShaftClear) * (1.0 - 0.08 * mkTopDip * mkShaftClear);
            float mkDyW = (mkLocalY - 2.18) * 1.5;
            float mkUpperGlint = exp(-(mkDyW * mkDyW)) * (1.0 - abs(mkWallView.y));
            gl_FragColor.rgb += vec3(0.014, 0.013, 0.012) * mkUpperGlint;
            `
            : '';

        // Inject in linear HDR space right after opaque_fragment (before tone mapping & station fog!)
        shader.fragmentShader = shader.fragmentShader
            .replace(
                '#include <common>',
                `#include <common>
                uniform vec3 entityWorldPos;
                uniform float entityVisible;
                uniform float darknessRadius;
                uniform float darknessIntensity;
                uniform float mkTime;
                uniform float mkUnease;
                uniform float mkReflections;
                varying vec3 vMkWorldPos;`,
            )
            .replace(
                '#include <opaque_fragment>',
                `#include <opaque_fragment>
                float mkLocalY = mod(max(vMkWorldPos.y + 0.25, 0.0), 4.6) - 0.25;
                ${soffitLiftGlsl}
                ${wallShadeGlsl}
                ${mosaicGlazeGlsl}
                ${enamelGlareGlsl}
                ${floorHighlightGlsl}
                if (entityVisible > 0.5) {
                    float mkDist = distance(vMkWorldPos, entityWorldPos);
                    float mkDark = mix(1.0 - darknessIntensity, 1.0, smoothstep(0.0, darknessRadius, mkDist));
                    gl_FragColor.rgb *= mkDark;
                }`,
            );
    };

    material.customProgramCacheKey = () => cacheTag;
    material.needsUpdate = true;
    return material;
}

// Patches a MeshPhysicalMaterial with crystal-clear mirror-reflective Gilgen PSD glass shading:
// Ultra-clear straight-on transmittance (opacity 0.14, zero milky grey haze) so illuminated
// trackside billboards, concrete tunnel depth, and M-Train cars read clearly, rising smoothly via
// glass Fresnel to 0.60 at grazing angles with crisp vertical/diagonal architectural reflection bands
// (warm champagne floor bounce, 8m-pitch cherry-crimson pillars, overhead cove & ceiling light bars).
export function applyPsdGlassShading(material) {
    const dark = attachDarknessUniforms(material);
    material.onBeforeCompile = function (shader) {
        shader.uniforms.entityWorldPos = dark.entityWorldPos;
        shader.uniforms.entityVisible = dark.entityVisible;
        shader.uniforms.darknessRadius = dark.darknessRadius;
        shader.uniforms.darknessIntensity = dark.darknessIntensity;
        shader.uniforms.mkReflections = mongKokUniforms.mkReflections;

        shader.vertexShader = shader.vertexShader
            .replace(
                '#include <common>',
                `#include <common>
                varying vec3 vGlassWorldPos;
                varying vec3 vGlassWorldNormal;`,
            )
            .replace(
                '#include <begin_vertex>',
                `#include <begin_vertex>
                vec4 mkGlassPos = vec4(transformed, 1.0);
                vec3 mkGlassNorm = objectNormal;
                #ifdef USE_INSTANCING
                    mkGlassPos = instanceMatrix * mkGlassPos;
                    mkGlassNorm = mat3(instanceMatrix) * mkGlassNorm;
                #endif
                vGlassWorldPos = (modelMatrix * mkGlassPos).xyz;
                vGlassWorldNormal = normalize(mat3(modelMatrix) * mkGlassNorm);`,
            );

        shader.fragmentShader = shader.fragmentShader
            .replace(
                '#include <common>',
                `#include <common>
                uniform vec3 entityWorldPos;
                uniform float entityVisible;
                uniform float darknessRadius;
                uniform float darknessIntensity;
                uniform float mkReflections;
                varying vec3 vGlassWorldPos;
                varying vec3 vGlassWorldNormal;`,
            )
            .replace(
                '#include <opaque_fragment>',
                `#include <opaque_fragment>
                if (mkReflections > 0.5) {
                    vec3 gView = normalize(cameraPosition - vGlassWorldPos);
                    vec3 gNorm = normalize(vGlassWorldNormal);
                    float gNdotV = clamp(abs(dot(gView, gNorm)), 0.0, 1.0);
                    // Physical glass Fresnel keeps straight-on transmittance crystal clear while oblique angles gleam
                    float gFresnel = pow(max(1.0 - gNdotV, 0.0001), 2.7);
                    vec3 gRefl = reflect(-gView, gNorm);
                    float gLocalY = mod(max(vGlassWorldPos.y + 0.25, 0.0), 4.6) - 0.25;
                    // Ray projection from PSD plane (±6.75m) to crimson pillar row (±3.30m, d = 3.45m) and ceiling (y = 3.0m)
                    float gRayDist = min(3.45 / max(abs(gRefl.x), 0.16), 16.0);
                    float gHitZ = vGlassWorldPos.z + gRefl.z * gRayDist;
                    float gHitY = gLocalY + gRefl.y * gRayDist;
                    float gCeilRayT = clamp((3.0 - gLocalY) / max(gRefl.y, 0.07), 0.0, 18.0);
                    float gCeilHitX = vGlassWorldPos.x + gRefl.x * gCeilRayT;
                    float gCeilHitZ = vGlassWorldPos.z + gRefl.z * gCeilRayT;

                    // Crisp vertical/diagonal architectural reflections: champagne floor + 8m crimson pillars + cove & ceiling bars
                    float gFloorMask = 1.0 - smoothstep(-0.22, 0.05, gRefl.y);
                    float gPillarBand = smoothstep(0.78, 0.91, cos(gHitZ * 0.7854))
                        * smoothstep(0.06, 0.26, gHitY)
                        * (1.0 - smoothstep(2.75, 3.0, gHitY));
                    float gDyCove = (gLocalY - 2.04) * 5.2;
                    float gCoveBand = exp(-(gDyCove * gDyCove));
                    float gOppCoveDx = (abs(gCeilHitX) - 5.95) * 1.45;
                    float gOppCove = exp(-(gOppCoveDx * gOppCoveDx)) * smoothstep(0.05, 0.22, gRefl.y);
                    float gBarWave = max(0.5 + 0.5 * cos(gCeilHitZ * 2.3562), 0.0001);
                    float gCeilBars = pow(gBarWave, 5.0)
                        * smoothstep(0.06, 0.24, gRefl.y)
                        * (1.0 - smoothstep(2.4, 4.0, abs(gCeilHitX)));
                    float gCoveMask = clamp(
                        gCoveBand * 0.95 + gOppCove * 0.65 + gCeilBars * 0.78 + smoothstep(0.2, 0.48, gRefl.y) * 0.28,
                        0.0,
                        1.0
                    );
                    // Subtle glass-pane specular modulation across 1.6m PSD door leaves
                    float gPaneMod = 0.88 + 0.12 * cos(vGlassWorldPos.z * 3.927);

                    // Dark crystal base eliminates milky grey haze straight-on while letting bright architectural reflections gleam
                    vec3 gStationRefl = vec3(0.014, 0.02, 0.026);
                    gStationRefl = mix(gStationRefl, vec3(0.68, 0.55, 0.37), gFloorMask * 0.68);
                    gStationRefl = mix(gStationRefl, vec3(0.72, 0.1, 0.09), gPillarBand * 0.66);
                    gStationRefl = mix(gStationRefl, vec3(1.12, 1.1, 1.06), gCoveMask * 0.86);

                    float gReflGain = (0.04 + gFresnel * 0.92) * gPaneMod;
                    gl_FragColor.rgb += gStationRefl * gReflGain;
                    gl_FragColor.a = clamp(0.06 + gFresnel * 0.38, 0.06, 0.44);
                } else {
                    gl_FragColor.a = 0.14;
                }
                if (entityVisible > 0.5) {
                    float gDist = distance(vGlassWorldPos, entityWorldPos);
                    gl_FragColor.rgb *= mix(1.0 - darknessIntensity, 1.0, smoothstep(0.0, darknessRadius, gDist));
                }`,
            );
    };
    material.customProgramCacheKey = () => 'mongkok-psd-glass-v14';
    material.needsUpdate = true;
    return material;
}

export function createPsdGlassMaterial(overrides = {}) {
    const material = new THREE.MeshPhysicalMaterial({
        color: 0x202830,
        roughness: 0.04,
        metalness: 0.05,
        transparent: true,
        opacity: 0.16,
        reflectivity: 0.98,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        envMapIntensity: 1.65,
        depthWrite: false,
        ...overrides,
    });
    return applyPsdGlassShading(material);
}

