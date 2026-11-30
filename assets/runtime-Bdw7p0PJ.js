import{D as he,P as We,a as cn,b as on,C as S,R as Ta,c as wa,d as Sa,e as xa,E as xn,l as ba,f as Ma,T as ko,W as Lo,s as Da,g as Aa,h as Ea,i as wt,F as ut,G as Pa}from"./models-YXegPw2w.js";import{r as Ee,a as d,b as ve,S as Ca,s as Y,g as Ra,l as ka,c as La,d as Io,e as Ia,f as Fn,h as On,i as Bo,j as an,u as Ba,k as _a,p as Na,D as za,m as Va,n as Fa,T as Oa,o as Ga,R as Ua}from"./index-DqRiVjv5.js";import{U as _o,R as qa,d as Wa,e as Ha,L as Ya,f as Xa,g as ja,h as No,i as Ka,j as Qa,a as zo,k as Rt,l as Za,b as A,m as ye,G as Gn,c as $a,D as Vo,P as oo,M as st,S as Ja,n as Ie,o as ei,p as ti,q as ni,r as oi,V as Fo,s as ai,t as ii,u as si,C as ri}from"./three-BYXXdaid.js";import{P as li,F as ci,E as ui,R as fi,U as di,S as un}from"./three-postprocessing-C7dkBIxt.js";const pi={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`
	
		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`};class mi extends li{constructor(){super();const t=pi;this.uniforms=_o.clone(t.uniforms),this.material=new qa({name:t.name,uniforms:this.uniforms,vertexShader:t.vertexShader,fragmentShader:t.fragmentShader}),this.fsQuad=new ci(this.material),this._outputColorSpace=null,this._toneMapping=null}render(t,n,o){this.uniforms.tDiffuse.value=o.texture,this.uniforms.toneMappingExposure.value=t.toneMappingExposure,(this._outputColorSpace!==t.outputColorSpace||this._toneMapping!==t.toneMapping)&&(this._outputColorSpace=t.outputColorSpace,this._toneMapping=t.toneMapping,this.material.defines={},Wa.getTransfer(this._outputColorSpace)===Ha&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===Ya?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===Xa?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===ja?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===No?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===Ka?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===Qa&&(this.material.defines.NEUTRAL_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(t.setRenderTarget(null),this.fsQuad.render(t)):(t.setRenderTarget(n),this.clear&&t.clear(t.autoClearColor,t.autoClearDepth,t.autoClearStencil),this.fsQuad.render(t))}dispose(){this.material.dispose(),this.fsQuad.dispose()}}const hi={uniforms:{tDiffuse:{value:null},time:{value:0},sanity:{value:1}},vertexShader:`
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,fragmentShader:`
        uniform sampler2D tDiffuse;
        uniform float time;
        uniform float sanity;
        varying vec2 vUv;

        float random(vec2 p) {
            return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
        }

        float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            float a = random(i);
            float b = random(i + vec2(1.0, 0.0));
            float c = random(i + vec2(0.0, 1.0));
            float d = random(i + vec2(1.0, 1.0));
            return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
            vec2 uv = vUv;
            float sFac = clamp(1.0 - sanity, 0.0, 1.0);
            vec2 centeredUv = uv - 0.5;
            float d = length(centeredUv);

            // === LEVEL 1: sanity <= 80% - Subtle wave distortion ===
            float level1 = (1.0 - smoothstep(0.7, 0.8, sanity));
            float wave1 = sin(uv.y * 15.0 + time * 2.0) * 0.003 * level1;
            uv.x += wave1;

            // === LEVEL 2: sanity <= 50% - Chromatic aberration + stronger waves ===
            float level2 = (1.0 - smoothstep(0.4, 0.5, sanity));
            float wave2 = sin(uv.x * 20.0 + time * 3.0) * cos(uv.y * 10.0 + time) * 0.006 * level2;
            uv += vec2(wave2, wave2 * 0.5);

            // === LEVEL 3: sanity <= 30% - Tunnel vision + pulsing + heavy distortion ===
            float level3 = (1.0 - smoothstep(0.2, 0.3, sanity));
            float pulse = sin(time * 4.0) * 0.5 + 0.5;
            float tunnel = d * d * 0.15 * level3 * (1.0 + pulse * 0.3);
            uv += centeredUv * tunnel;

            // Spiral distortion
            float angle = atan(centeredUv.y, centeredUv.x);
            float spiral = sin(angle * 3.0 + time * 2.0 + d * 10.0) * 0.008 * level3;
            uv += vec2(cos(angle), sin(angle)) * spiral;

            // === LEVEL 4: sanity <= 10% - Complete insanity ===
            float level4 = (1.0 - smoothstep(0.0, 0.1, sanity));

            // Violent screen shake
            float shake = level4 * 0.02;
            uv.x += (random(vec2(time * 10.0, 0.0)) - 0.5) * shake;
            uv.y += (random(vec2(0.0, time * 10.0)) - 0.5) * shake;

            // Reality fracturing
            float fracture = sin(time * 8.0 + uv.y * 30.0) * 0.015 * level4;
            uv.x += fracture;

            // Base barrel distortion
            uv += centeredUv * d * d * 0.04;

            // Base sanity warp
            float warp = sin(uv.x * 10.0 + time) * 0.002 * sFac;
            uv.y += warp;

            // Sample the texture
            vec4 col = texture2D(tDiffuse, uv);

            // === Chromatic aberration (levels 2-4) ===
            float chromaStrength = level2 * 0.008 + level3 * 0.015 + level4 * 0.03;
            if (chromaStrength > 0.0) {
                vec2 chromaDir = centeredUv / max(length(centeredUv), 0.001) * chromaStrength;
                col.r = texture2D(tDiffuse, uv + chromaDir).r;
                col.b = texture2D(tDiffuse, uv - chromaDir).b;
            }

            // === Film grain ===
            float grain = (random(uv + time) - 0.5) * (0.012 + sFac * 0.05);
            col.rgb += grain;

            // === Color shifts ===
            float gray = dot(col.rgb, vec3(0.299, 0.587, 0.114));
            col.rgb = mix(col.rgb, vec3(gray), sFac * 0.4);
            col.g += level2 * 0.03;

            // Level 3+: Color cycling
            if (level3 > 0.0) {
                vec3 tint = vec3(
                    sin(time * 1.5) * 0.5 + 0.5,
                    sin(time * 1.5 + 2.094) * 0.5 + 0.5,
                    sin(time * 1.5 + 4.188) * 0.5 + 0.5
                );
                col.rgb = mix(col.rgb, col.rgb * tint, level3 * 0.2);
            }

            // === Vignette ===
            float vignetteBase = (1.0 - smoothstep(0.35, 1.0, d));
            float vignettePulse = level3 > 0.0 ? (sin(time * 3.0) * 0.1 + 0.9) : 1.0;
            float vignetteStrength = vignetteBase * vignettePulse;
            vignetteStrength = mix(vignetteStrength, vignetteStrength * 0.7, level4);
            col.rgb *= vignetteStrength;

            // === Scan lines (level 4) ===
            if (level4 > 0.0) {
                float scanline = sin(vUv.y * 400.0 + time * 50.0) * 0.5 + 0.5;
                col.rgb *= 1.0 - scanline * 0.15 * level4;
            }

            // === Double vision (level 3+) ===
            if (level3 > 0.0) {
                vec2 offset = vec2(0.01 + level4 * 0.02, 0.005) * (sin(time * 2.0) * 0.5 + 0.5);
                vec4 ghost = texture2D(tDiffuse, uv + offset);
                col.rgb = mix(col.rgb, ghost.rgb, level3 * 0.25);
            }

            gl_FragColor = col;
        }
    `},vi={uniforms:{tDiffuse:{value:null},fadeAmount:{value:0}},vertexShader:`
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,fragmentShader:`
        uniform sampler2D tDiffuse;
        uniform float fadeAmount;
        varying vec2 vUv;

        void main() {
            vec4 col = texture2D(tDiffuse, vUv);
            col.rgb = mix(col.rgb, vec3(0.0), fadeAmount);
            gl_FragColor = col;
        }
    `},gi={uniforms:{tDiffuse:{value:null},eyeOpen:{value:0},blurAmount:{value:1},effectOpacity:{value:1}},vertexShader:`
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,fragmentShader:`
        uniform sampler2D tDiffuse;
        uniform float eyeOpen;
        uniform float blurAmount;
        uniform float effectOpacity;
        varying vec2 vUv;

        void main() {
            vec2 uv = vUv;
            vec2 center = vec2(0.5, 0.5);
            vec2 centered = uv - center;

            // Get original color for blending at the end
            vec4 original = texture2D(tDiffuse, uv);

            // Blur effect (simple box blur approximation)
            vec4 col = vec4(0.0);
            float blurSize = blurAmount * 0.02;
            col += texture2D(tDiffuse, uv + vec2(-blurSize, -blurSize)) * 0.0625;
            col += texture2D(tDiffuse, uv + vec2(0.0, -blurSize)) * 0.125;
            col += texture2D(tDiffuse, uv + vec2(blurSize, -blurSize)) * 0.0625;
            col += texture2D(tDiffuse, uv + vec2(-blurSize, 0.0)) * 0.125;
            col += texture2D(tDiffuse, uv) * 0.25;
            col += texture2D(tDiffuse, uv + vec2(blurSize, 0.0)) * 0.125;
            col += texture2D(tDiffuse, uv + vec2(-blurSize, blurSize)) * 0.0625;
            col += texture2D(tDiffuse, uv + vec2(0.0, blurSize)) * 0.125;
            col += texture2D(tDiffuse, uv + vec2(blurSize, blurSize)) * 0.0625;

            // Eye shape - elliptical opening
            float aspectRatio = 2.5;
            vec2 eyeCoord = vec2(centered.x, centered.y * aspectRatio);
            float eyeDist = length(eyeCoord);

            // Create eyelid curve
            float eyeRadius = eyeOpen * 0.8;

            // Smooth edge for eyelids
            float edgeSoftness = 0.05 + (1.0 - eyeOpen) * 0.1;
            float eyeMask = smoothstep(eyeRadius, eyeRadius - edgeSoftness, eyeDist);

            // Darken everything outside the eye opening
            col.rgb = mix(vec3(0.0), col.rgb, eyeMask);

            // Eyelid shadow
            float shadowMask = smoothstep(eyeRadius - edgeSoftness * 2.0, eyeRadius, eyeDist);
            col.rgb *= mix(1.0, 0.7, shadowMask * (1.0 - eyeOpen * 0.5));

            // Blend between effect and original based on effectOpacity
            gl_FragColor = mix(original, col, effectOpacity);
        }
    `};new zo(11118693);const fn={uniforms:{time:{value:0},glitchIntensity:{value:1}},vertexShader:`
        uniform float time;
        uniform float glitchIntensity;

        varying vec3 vNormal;
        varying vec3 vPosition;
        varying vec3 vViewPosition;

        float random(float x) {
            return fract(sin(x * 12.9898) * 43758.5453);
        }

        void main() {
            vNormal = normalMatrix * normal;
            vPosition = position;

            vec3 pos = position;

            // Horizontal slice glitch
            float sliceY = floor(pos.y * 20.0);
            float glitchTime = floor(time * 10.0);
            float sliceRand = random(sliceY + glitchTime);

            if (sliceRand > 0.88) {
                float offset = (random(sliceY * glitchTime) - 0.5) * 0.04 * glitchIntensity;
                pos.x += offset;
            }

            // Vertical slice glitch
            float sliceX = floor(pos.x * 15.0);
            float sliceRandX = random(sliceX + glitchTime * 1.3);
            if (sliceRandX > 0.92) {
                pos.y += (random(sliceX * glitchTime) - 0.5) * 0.02 * glitchIntensity;
            }

            // Random vertex displacement
            float dispTime = floor(time * 15.0);
            float disp = step(0.95, random(dispTime + pos.y * 50.0 + pos.x * 30.0));
            pos += normal * disp * 0.015 * glitchIntensity;

            vViewPosition = -(modelViewMatrix * vec4(pos, 1.0)).xyz;

            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
    `,fragmentShader:`
        uniform float time;
        uniform float glitchIntensity;

        varying vec3 vNormal;
        varying vec3 vPosition;
        varying vec3 vViewPosition;

        float random(vec2 p) {
            return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
        }

        void main() {
            vec3 color = vec3(0.0);
            vec3 darkGray = vec3(0.03);
            vec3 midGray = vec3(0.06);

            // Subtle scan lines
            float scanLine = step(0.5, fract(vPosition.y * 60.0));
            color += darkGray * scanLine * 0.3;

            // Digital block noise
            vec2 blockUV = floor(vPosition.xy * 25.0);
            float blockNoise = random(blockUV + floor(time * 12.0));
            float block = step(0.94, blockNoise);
            color += midGray * block;

            // Glitch lines
            float glitchLine = step(0.98, random(vec2(floor(vPosition.y * 40.0), floor(time * 20.0))));
            color += vec3(0.08) * glitchLine * glitchIntensity;

            // Static noise
            float staticNoise = random(vPosition.xy * 100.0 + time * 50.0);
            color += vec3(staticNoise * 0.02);

            // Edge highlight
            vec3 viewDir = normalize(vViewPosition);
            float fresnel = pow(1.0 - max(dot(normalize(vNormal), viewDir), 0.0), 3.0);
            color += vec3(0.05) * fresnel;

            // Black-out flicker
            float blackout = step(0.98, random(vec2(floor(time * 25.0), 0.0)));
            color *= (1.0 - blackout * 0.9);

            gl_FragColor = vec4(color, 1.0);
        }
    `};let i=null,He=null,bn=null,Vt=null,Ze=null,C=null,z=null,$e=null,F=null,x=null,Fe=null,Un=.7,K=null,W=null,be=null,G=null,Oe=null,Ge=null,Re=!1,re=null,U=null,Pe=null,Ce=null,ke=null,P=null,de=0;const dn=new Map,Oo={ambientBell:!1,ambientDoor:!0,ambientSteps:!0,humGain:1,humRate:1,lowSanityVoice:"laugh",music:null,reverb:null,stepLowpass:0,stepSprite:null,steps:"shoes",water:!1};let T={...Oo};const Ue=new Map;let sn=!1,ee=null,Me=null,ao=null,De=null,oe=null,io=null,te=null,Z=null,ze=null,Ve=null,kt=null,Lt=0,rt=0,Te=null,St=null;const pn=new Map,lt=new Map;let so=-1,xt=null,Mn=0;function yi(){if(!i){const e=globalThis.AudioContext||globalThis.webkitAudioContext;i=new e,Ti()}return i}function Ti(){!i||P||(P=i.createGain(),P.gain.value=Un,P.connect(i.destination),ke=i.createGain(),ke.gain.value=1,ke.connect(P),re=i.createWaveShaper(),re.curve=gt(0),re.oversample="4x",U=i.createBiquadFilter(),U.type="lowpass",U.frequency.value=22e3,U.Q.value=1,Pe=i.createDelay(),Pe.delayTime.value=0,Ce=i.createGain(),Ce.gain.value=0,re.connect(U),U.connect(P),U.connect(Pe),Pe.connect(Ce),Ce.connect(P))}function wi(){return ke||(i?i.destination:null)}function I(){return re||wi()}function Si(e,t){if(!i||!re)return;const n=t>=0?he[t]:e;de=n>50?0:1-n/50;const o=de*30;re.curve=gt(o);const a=22e3-de*18e3;U.frequency.setTargetAtTime(a,i.currentTime,.1),U.Q.setTargetAtTime(1+de*8,i.currentTime,.1),Pe.delayTime.setTargetAtTime(.05+de*.12,i.currentTime,.1),Ce.gain.setTargetAtTime(de*.35,i.currentTime,.1),ke.gain.setTargetAtTime(1-de*.3,i.currentTime,.1)}function Ye(){i&&i.state==="suspended"&&i.resume()}async function xi(){try{const[e,t,n,o]=await Promise.all([fetch(Ee("/sounds/footsteps.mp3")),fetch(Ee("/sounds/door-close.mp3")),fetch(Ee("/sounds/light-hum.mp3")),fetch(Ee("/sounds/phone-ring.mp3"))]),[a,s,r,l]=await Promise.all([e.arrayBuffer(),t.arrayBuffer(),n.arrayBuffer(),o.arrayBuffer()]);He=await i.decodeAudioData(a),bn=await i.decodeAudioData(s),Ze=await i.decodeAudioData(r),$e=await i.decodeAudioData(l),bi(),Mi(),sn=!0,qn(),jo()}catch(e){console.warn("Failed to load ambient sounds:",e)}}function bi(){!Ze||!i||(z=i.createBufferSource(),z.buffer=Ze,z.loop=!0,z.playbackRate.value=T.humRate,C=i.createGain(),C.gain.value=.12*T.humGain,z.connect(C),C.connect(I()),z.start())}function Mi(){!$e||!i||(F=i.createBufferSource(),F.buffer=$e,F.loop=!0,x=i.createGain(),x.gain.value=0,F.connect(x),Fe??=i.createStereoPanner(),Fe.disconnect(),x.connect(Fe),Fe.connect(I()),F.start())}function Di(){!Ze||!i||(rn(z),z=i.createBufferSource(),z.buffer=Ze,z.loop=!0,z.playbackRate.value=T.humRate,C||(C=i.createGain(),C.connect(I())),C.gain.value=.12*T.humGain,z.connect(C),z.start())}function Ai(){!$e||!i||(rn(F),F=i.createBufferSource(),F.buffer=$e,F.loop=!0,x||(x=i.createGain(),x.connect(I())),x.gain.value=0,F.connect(x),F.start())}async function Ei(){try{const t=await(await fetch(Ee("/sounds/kids-laugh.mp3"))).arrayBuffer();Vt=await i.decodeAudioData(t)}catch(e){console.warn("Failed to load kids laughing sound:",e)}}function Pi(e,t){if(!C||!e)return;if(T.humGain===0){C.gain.setTargetAtTime(0,i.currentTime,.1);return}if(t.length===0)return;let n=1/0;const o=e.position,a=5,s=a*a;for(const c of t){if(!c.userData.powered)continue;const f=c.userData.worldPosition,p=o.distanceToSquared(f);if(p<n&&(n=p),n<=s*.04)break}const r=Math.sqrt(n),u=(.015+Math.max(0,1-r/a)*.45)*T.humGain;C.gain.setTargetAtTime(u,i.currentTime,.1)}function Ci(e,t){if(!x||!e||t.length===0)return x&&x.gain.setTargetAtTime(0,i.currentTime,.1),1/0;let n=1/0,o=null;const a=e.position,s=We*We;for(const u of t){const c=a.distanceToSquared(u);c<n&&(n=c,o=u)}const r=n>s?We:Math.sqrt(n),l=Oi(r);if(o&&Fe){const u=Math.atan2(o.x-a.x,-(o.z-a.z))+e.rotation.y;Fe.pan.setTargetAtTime(Math.sin(u)*.85,i.currentTime,.1)}return x.gain.setTargetAtTime(l,i.currentTime,.1),r}function Ri(){rn(F),F=null,x&&(x.gain.value=0)}function Go(e){if(!i)return;const t=i.currentTime,n=t+e;C&&(C.gain.setValueAtTime(C.gain.value,t),C.gain.linearRampToValueAtTime(0,n)),x&&(x.gain.setValueAtTime(x.gain.value,t),x.gain.linearRampToValueAtTime(0,n)),W&&(W.gain.setValueAtTime(W.gain.value,t),W.gain.linearRampToValueAtTime(0,n));for(const o of[oe,Z])o&&(o.gain.cancelScheduledValues(t),o.gain.setValueAtTime(o.gain.value,t),o.gain.linearRampToValueAtTime(0,n));P&&(P.gain.setValueAtTime(P.gain.value,t),P.gain.linearRampToValueAtTime(0,n)),setTimeout(()=>{Uo()},e*1e3)}function Uo(){z=Le(z),F=Le(F),K=Le(K),Re=!1,sn=!1,Qo(),Wn(),C&&(C.gain.value=0),x&&(x.gain.value=0),W&&(W.gain.value=0),P&&(P.gain.value=0)}function qo(){i&&(Uo(),de=0,re&&(re.curve=gt(0)),U&&(U.frequency.value=22e3,U.Q.value=1),Pe&&(Pe.delayTime.value=0),Ce&&(Ce.gain.value=0),ke&&(ke.gain.value=1))}function ki(){i&&(P&&(P.gain.value=Un),Ze&&Di(),$e&&Ai(),sn=!0,qn(),jo())}function Li(){if(i)for(const[e,t]of[[480,0],[620,.16],[440,.32]]){const n=i.createOscillator(),o=i.createGain();n.frequency.value=e;const a=i.currentTime+t;o.gain.setValueAtTime(0,a),o.gain.linearRampToValueAtTime(.08,a+.01),o.gain.exponentialRampToValueAtTime(.001,a+.15),n.connect(o),o.connect(I()),n.start(a),n.stop(a+.16),n.addEventListener("ended",()=>{n.disconnect(),o.disconnect()})}}function Ii(e,t=0){if(!i||i.state!=="running")return;if(t>.05){Ki(e,Math.min(1,t));return}if(T.steps==="barefoot"){ji(e);return}if(!He)return;const n=i.createBufferSource(),o=i.createGain();n.buffer=He,n.playbackRate.value=e?1.15:.9,o.gain.setValueAtTime(e?.16:.1,i.currentTime),o.gain.exponentialRampToValueAtTime(.001,i.currentTime+.23);let a=null;T.stepLowpass>0?(a=i.createBiquadFilter(),a.type="lowpass",a.frequency.value=T.stepLowpass,n.connect(a),a.connect(o)):n.connect(o),o.connect(I()),n.start(0,0,Math.min(.25,He.duration)),n.addEventListener("ended",()=>{n.disconnect(),a?.disconnect(),o.disconnect()})}function Bi(e){Un=e,P&&i&&P.gain.setTargetAtTime(e,i.currentTime,.05)}function Wo(){i?.state==="running"&&i.suspend()}function _i(e){if(!e||!i||!He||!T.ambientSteps)return;i.state==="suspended"&&i.resume();const t=i.createBufferSource();t.buffer=He;const n=i.createStereoPanner();n.pan.value=d(-1,1);const o=i.createGain();o.gain.value=d(.3,.8);const a=i.createBiquadFilter();a.type="lowpass",a.frequency.value=d(600,1400),t.connect(a),a.connect(o),o.connect(n),n.connect(I()),t.start()}function gt(e){const t=Math.round(e);if(dn.has(t))return dn.get(t);const n=44100,o=new Float32Array(n),a=Math.PI/180;for(let s=0;s<n;s++){const r=s*2/n-1;o[s]=(3+e)*r*20*a/(Math.PI+e*Math.abs(r))}return dn.set(t,o),o}function Ni(){!Vt||!i||Re||(Re=!0,K=i.createBufferSource(),K.buffer=Vt,K.loop=!0,W=i.createGain(),W.gain.value=.15,be=i.createWaveShaper(),be.curve=gt(0),be.oversample="4x",G=i.createBiquadFilter(),G.type="bandpass",G.frequency.value=1e3,G.Q.value=2,Oe=i.createDelay(),Oe.delayTime.value=.1,Ge=i.createGain(),Ge.gain.value=.2,K.connect(be),be.connect(G),G.connect(W),G.connect(Oe),Oe.connect(Ge),Ge.connect(W),W.connect(I()),K.start())}function Ho(){K&&(K=Le(K)),Re=!1}function zi(e,t){const n=t>=0?he[t]:e;if(es(n),T.lowSanityVoice!=="none"){if(T.lowSanityVoice==="whispers"){os(n);return}Vi(n)}}function Vi(e){if(e<=50&&Vt&&!Re&&Ni(),e>50&&Re&&Ho(),!Re||!i)return;const t=1-e/50;if(W){const n=.15+t*.5;W.gain.setTargetAtTime(n,i.currentTime,.3)}if(be){const n=t*50;be.curve=gt(n)}if(G&&(e<=20?(G.type="lowpass",G.frequency.setTargetAtTime(600+(1-t)*400,i.currentTime,.3),G.Q.setTargetAtTime(5+t*10,i.currentTime,.3)):(G.type="bandpass",G.frequency.setTargetAtTime(800+(1-t)*400,i.currentTime,.3),G.Q.setTargetAtTime(2+t*5,i.currentTime,.3))),Oe&&Oe.delayTime.setTargetAtTime(.1+t*.15,i.currentTime,.3),Ge&&Ge.gain.setTargetAtTime(.2+t*.3,i.currentTime,.3),K){const n=1-t*.3;K.playbackRate.setTargetAtTime(n,i.currentTime,.3)}}function Fi(e,t,n){if(!e||!i||!bn)return d(15e3,4e4);i.state==="suspended"&&i.resume();const o=n>=0?he[n]:t;if(T.ambientBell&&ve()<.3)return as(),d(15e3,4e4);if(!T.ambientDoor)return d(15e3,4e4);const a=i.createBufferSource();a.buffer=bn;const s=i.createStereoPanner();s.pan.value=d(-1,1);const r=i.createGain();r.gain.value=d(.2,.6);const l=i.createBiquadFilter();return l.type="lowpass",l.frequency.value=d(400,1e3),a.connect(l),l.connect(r),r.connect(s),s.connect(I()),a.start(),o<=50?d(25e3,6e4):d(15e3,4e4)}function rn(e){if(e)try{e.stop()}catch(t){console.warn("Failed to stop audio source cleanly:",t)}}function Le(e){return rn(e),null}function Oi(e){return e>We?0:e<=cn?1:(1-(e-cn)/(We-cn))**3}function Gi(e={}){Qo(),Wn(),Ho(),T={...Oo,...e},T.music&&i&&Ko(T.music.url),T.stepSprite&&i&&qi(T.stepSprite),Yi()}function Ui(e,{count:t,slot:n}){const o=e.getChannelData(0),a=Math.floor(n*e.sampleRate),s=[];for(let r=0;r<t;r++){const l=r*a,u=Math.min(o.length,l+a);let c=0;for(let p=l;p<u;p++)c=Math.max(c,Math.abs(o[p]));let f=l;for(;f<u&&Math.abs(o[f])<c*.08;)f++;s.push(Math.max(l,f-Math.floor(.004*e.sampleRate))/e.sampleRate)}return s}async function qi(e){if(!lt.has(e.url)){lt.set(e.url,null);try{const t=await fetch(Ee(e.url)),n=await i.decodeAudioData(await t.arrayBuffer());lt.set(e.url,{buffer:n,onsets:Ui(n,e)})}catch(t){lt.delete(e.url),console.warn("Failed to load footstep recordings:",t)}}}function Wi(e,t,{buffer:n,onsets:o}){let a=Math.floor(d(0,o.length));a===so&&(a=(a+1)%o.length),so=a;const s=i.createBufferSource(),r=i.createGain(),l=i.createStereoPanner();s.buffer=n,s.playbackRate.value=e?d(1.04,1.14):d(.94,1.05),r.gain.value=(e?.34:.25)*d(.8,1.1),l.pan.value=Xe*d(.05,.14),Xe=-Xe,s.connect(r),r.connect(l),l.connect(I()),s.start(i.currentTime,o[a],(a+1)*t.slot-o[a]-.005),s.addEventListener("ended",()=>{s.disconnect(),r.disconnect(),l.disconnect()})}function Yo(e){let t=e>>>0||1;return()=>(t^=t<<13,t>>>=0,t^=t>>>17,t^=t<<5,t>>>=0,t/2147483648-1)}function Hi(e){const t=Math.floor(i.sampleRate*e),n=i.createBuffer(2,t,i.sampleRate);for(let o=0;o<2;o++){const a=n.getChannelData(o),s=Yo(2654435769+o*7919);let r=0;for(let l=0;l<t;l++){const u=l/t;r+=(s()-r)*(.8-u*.62),a[l]=r*Math.exp(-6.4*u)}for(const[l,u]of[[.043,.5],[.071,.38],[.118,.3],[.163,.2]]){const c=Math.floor((l+o*.009)*i.sampleRate);c<t&&(a[c]+=u)}}return n}function Yi(){if(!i||!U)return;const e=T.reverb;if(!e){Te&&(Te.gain.value=0);return}Te||(Te=i.createGain(),St=i.createConvolver(),U.connect(Te),Te.connect(St),St.connect(P)),pn.has(e.seconds)||pn.set(e.seconds,Hi(e.seconds)),St.buffer=pn.get(e.seconds),Te.gain.value=e.gain??.4}function Xo(){if(!xt){const e=i.sampleRate;xt=i.createBuffer(1,e,i.sampleRate);const t=xt.getChannelData(0),n=Yo(1374496523);for(let o=0;o<e;o++)t[o]=n()}return xt}function jo(){i&&T.water&&(Mn=i.currentTime+d(1,4))}function ro(e,{type:t,from:n,to:o=n,q:a=1,level:s,attack:r,length:l,pan:u=0}){const c=i.createBufferSource(),f=i.createBiquadFilter(),p=i.createGain(),h=i.createStereoPanner();c.buffer=Xo(),f.type=t,f.Q.value=a,f.frequency.setValueAtTime(n,e),o!==n&&f.frequency.exponentialRampToValueAtTime(o,e+l),p.gain.setValueAtTime(1e-4,e),p.gain.exponentialRampToValueAtTime(s,e+r),p.gain.exponentialRampToValueAtTime(1e-4,e+l),h.pan.value=u,c.connect(f),f.connect(p),p.connect(h),h.connect(I()),c.start(e,d(0,.4),l+.05),c.addEventListener("ended",()=>{c.disconnect(),f.disconnect(),p.disconnect(),h.disconnect()})}function Xi(e,{from:t,to:n,level:o,attack:a,length:s,pan:r=0}){const l=i.createOscillator(),u=i.createGain(),c=i.createStereoPanner();l.frequency.setValueAtTime(t,e),l.frequency.exponentialRampToValueAtTime(n,e+s),u.gain.setValueAtTime(1e-4,e),u.gain.exponentialRampToValueAtTime(o,e+a),u.gain.exponentialRampToValueAtTime(1e-4,e+s),c.pan.value=r,l.connect(u),u.connect(c),c.connect(I()),l.start(e),l.stop(e+s+.02),l.addEventListener("ended",()=>{l.disconnect(),u.disconnect(),c.disconnect()})}let Xe=1;function lo(e,t,n,o,a){ro(e,{type:"lowpass",from:n,q:.9,level:t,attack:.008,length:.12,pan:a}),ro(e,{type:"bandpass",from:o,q:1,level:t*.42,attack:.004,length:.06,pan:a})}function ji(e){const t=T.stepSprite&&lt.get(T.stepSprite.url);if(t){Wi(e,T.stepSprite,t);return}const n=i.currentTime,o=(e?1.35:1)*d(.8,1.1),a=Xe*d(.05,.14);Xe=-Xe;const s=e?d(.03,.045):d(.055,.085);lo(n,.55*o,d(230,300),d(650,850),a),lo(n+s,.8*o,d(320,420),d(900,1250),a)}function Ki(e,t){const n=i.currentTime,o=e?1.4:1,a=d(-.3,.3);Qi(n,.12*o*(.65+t*.4),a,d(2200,2900)-t*1200,.16+t*.1);const s=Math.round(d(4,7)+t*3);for(let r=0;r<s;r++){const l=d(420,1300)*(1-t*.35);Xi(n+d(.04,.3+t*.18),{from:l,to:l*d(1.35,1.9),level:d(.02,.045)*o,attack:.004,length:d(.025,.06),pan:a+d(-.2,.2)})}Ft(n+d(.22,.36),.5),ve()<.6&&Ft(n+d(.38,.6),.4)}function Ft(e,t=1){const n=i.createOscillator(),o=i.createGain(),a=i.createStereoPanner(),s=d(650,1900),r=d(.05,.11);n.frequency.setValueAtTime(s,e),n.frequency.exponentialRampToValueAtTime(s*d(1.5,2.4),e+r*.6),o.gain.setValueAtTime(1e-4,e),o.gain.exponentialRampToValueAtTime(d(.02,.06)*t,e+.004),o.gain.exponentialRampToValueAtTime(1e-4,e+r),a.pan.value=d(-.9,.9),n.connect(o),o.connect(a),a.connect(I()),n.start(e),n.stop(e+r+.02),n.addEventListener("ended",()=>{n.disconnect(),o.disconnect(),a.disconnect()})}function Qi(e,t,n,o,a){const s=i.createBufferSource(),r=i.createBiquadFilter(),l=i.createGain(),u=i.createStereoPanner();s.buffer=Xo(),r.type="bandpass",r.Q.value=.7,r.frequency.setValueAtTime(o,e),r.frequency.exponentialRampToValueAtTime(o*.3,e+a),l.gain.setValueAtTime(1e-4,e),l.gain.exponentialRampToValueAtTime(t,e+.018),l.gain.exponentialRampToValueAtTime(1e-4,e+a),u.pan.value=n,s.connect(r),r.connect(l),l.connect(u),u.connect(I()),s.start(e,d(0,.5),a+.05),s.addEventListener("ended",()=>{s.disconnect(),r.disconnect(),l.disconnect(),u.disconnect()});const c=i.createOscillator(),f=i.createGain();c.frequency.setValueAtTime(150,e),c.frequency.exponentialRampToValueAtTime(60,e+.16),f.gain.setValueAtTime(1e-4,e),f.gain.exponentialRampToValueAtTime(t*.7,e+.02),f.gain.exponentialRampToValueAtTime(1e-4,e+.2),c.connect(f),f.connect(u),c.start(e),c.stop(e+.22),c.addEventListener("ended",()=>{c.disconnect(),f.disconnect()})}function Zi(){if(!i||!T.water||i.state!=="running")return;const e=i.currentTime;e<Mn||(Ft(e+.02),ve()<.35&&Ft(e+d(.12,.3)),Mn=e+d(1.2,6.5))}async function Ko(e){if(!Ue.has(e)){Ue.set(e,null);try{const t=await fetch(Ee(e));Ue.set(e,await i.decodeAudioData(await t.arrayBuffer())),qn()}catch(t){Ue.delete(e),console.warn("Failed to load level music:",t)}}}function $i(){const e=i.sampleRate*4,t=i.createBuffer(1,e,i.sampleRate),n=t.getChannelData(0);for(let o=0;o<e;o++){const a=(ve()-.5)*.05,s=ve()<6e-4?(ve()-.5)*1.6:0;n[o]=a+s}return t}function Ji(){if(De)return;De=i.createBiquadFilter(),De.type="highpass",De.frequency.value=260;const e=i.createBiquadFilter();e.type="lowpass",e.frequency.value=3400,e.Q.value=.9,oe=i.createGain(),oe.gain.value=0,De.connect(e),e.connect(oe),oe.connect(I())}function qn(){if(!i||!sn||ee||!T.music)return;const e=Ue.get(T.music.url);if(!e){Ue.has(T.music.url)||Ko(T.music.url);return}Ji(),ao??=$i(),ee=i.createBufferSource(),ee.buffer=e,ee.loop=!0,ee.connect(De),Me=i.createBufferSource(),Me.buffer=ao,Me.loop=!0,Me.connect(De);const t=i.currentTime;oe.gain.cancelScheduledValues(t),oe.gain.setValueAtTime(0,t),oe.gain.linearRampToValueAtTime(T.music.gain??.2,t+3),ee.start(t,d(0,e.duration*.8)),Me.start(t)}function Qo(){ee=Le(ee),Me=Le(Me),oe&&(oe.gain.value=0)}function es(e){if(!ee)return;const t=e>50?0:1-e/50;ee.playbackRate.setTargetAtTime(1-t*.16,i.currentTime,1.2)}function ts(){const e=i.sampleRate*2,t=i.createBuffer(1,e,i.sampleRate),n=t.getChannelData(0);let o=0;for(let a=0;a<e;a++){const s=ve()*2-1;o=(o+s*.08)*.97,n[a]=s*.65+o}return t}function ns(){io??=ts(),te=i.createBufferSource(),te.buffer=io,te.loop=!0,ze=i.createBiquadFilter(),ze.type="bandpass",ze.Q.value=4,Ve=i.createBiquadFilter(),Ve.type="bandpass",Ve.Q.value=6,Z=i.createGain(),Z.gain.value=0,kt=i.createStereoPanner(),te.connect(ze),te.connect(Ve),ze.connect(Z),Ve.connect(Z),Z.connect(kt),kt.connect(I()),te.start(),Lt=i.currentTime+d(1,3),rt=0}function Wn(){te=Le(te),Z?.disconnect(),Z=null}function os(e){if(!i)return;if(e>50){te&&Wn();return}te||ns();const t=i.currentTime;if(t<Lt)return;const n=1-e/50;if(rt<=0){rt=Math.floor(d(3,10));const u=ve()<.5?-1:1;kt.pan.setValueAtTime(u*d(.45,.95),t)}const o=Math.max(t,Lt),a=d(.03,.08),s=d(.1,.32),r=(.06+n*.14)*d(.6,1);ze.frequency.setValueAtTime(d(700,1500),o),Ve.frequency.setValueAtTime(d(2200,4200),o),Z.gain.setValueAtTime(1e-4,o),Z.gain.linearRampToValueAtTime(r,o+a),Z.gain.exponentialRampToValueAtTime(1e-4,o+a+s),rt--;const l=rt>0?d(.04,.16):d(2.5,9)*(1-n*.6);Lt=o+a+s+l}function as(){const e=i.currentTime,t=i.createStereoPanner();t.pan.value=d(-.9,.9);const n=i.createBiquadFilter();n.type="lowpass",n.frequency.value=d(1800,3200);const o=d(.05,.11);n.connect(t),t.connect(I());for(const[a,s]of[[1046.5,1],[2093,.35],[2637,.2]]){const r=i.createOscillator(),l=i.createGain();r.frequency.value=a,l.gain.setValueAtTime(1e-4,e),l.gain.exponentialRampToValueAtTime(o*s,e+.01),l.gain.exponentialRampToValueAtTime(1e-4,e+2.4),r.connect(l),l.connect(n),r.start(e),r.stop(e+2.5),r.addEventListener("ended",()=>{r.disconnect(),l.disconnect()})}setTimeout(()=>{n.disconnect(),t.disconnect()},2600)}let Dn=null,An=null,ae=null,Hn=!1,co=!1;function is(){const e=document.getElementById("field-hud"),t=document.createElement("div");t.className="field-sanity",t.innerHTML='<label>SANITY <meter id="sanity-meter" min="0" max="100" value="100"></meter><span id="sanity-value">100%</span></label>',ae=document.createElement("div"),ae.className="phone-prompt",ae.hidden=!0,e.append(t,ae),Dn=document.getElementById("sanity-meter"),An=document.getElementById("sanity-value"),$o(!1)}function Yn(e){Dn&&(Dn.value=e,An.textContent=`${Math.ceil(e)}%`,An.classList.toggle("critical",e<30))}function ss(e,t){ae&&(ae.hidden=!Hn||e>on||t)}function rs(){Hn=!0}function Zo(){Hn=!1,ae&&(ae.hidden=!0)}function $o(e){co=e,ae&&(ae.textContent=co?"Tap ANSWER to connect this line":"[ E ]  CONNECT THIS LINE")}function ls(e){Yn(e)}const Jo=new Za,uo=new Rt,je=new ye,Ot=new A,Gt=new A,we=new ye,cs=[],us=3,fs=S/3,ds=1.2;function ps(e,t,n){const o=new Gn,a=new $a({color:16711680,transparent:!0,opacity:.15,side:Vo,depthWrite:!1}),s=3,r=S/2,l=new oo(S,s),u=new oo(S,s),c=new st(l,a);c.position.set(0,s/2,r),o.add(c);const f=new st(l,a);f.position.set(0,s/2,-r),f.rotation.y=Math.PI,o.add(f);const p=new st(u,a);p.position.set(r,s/2,0),p.rotation.y=-Math.PI/2,o.add(p);const h=new st(u,a);h.position.set(-r,s/2,0),h.rotation.y=Math.PI/2,o.add(h);for(const g of o.children)g.userData.ownsGeometry=!0,g.userData.ownsMaterial=!0;return o.position.set(e*S,0,t*S),o.visible=n,o}function ms(e,t,n){e.userData.border=n,e.userData.lightPanels=t.lightPanels,e.userData.phoneMeshes=t.phoneMeshes,e.userData.phonePositions=t.phonePositions,e.userData.raycastTargets=t.raycastTargets,e.userData.walls=t.walls}function hs(e,t,n,o,a){t.push(...e.walls),n.push(...e.lightPanels),o.push(...e.phonePositions),a.push(...e.raycastTargets)}function vs(e,t,n,o,a,s,r,l,u,c,f,p=0){const h=new Gn,g=Sa();e.buildChunk({cx:t,cz:n,group:h,state:g,debugMode:a,debugNormals:s,phoneSeed:p}),h.position.set(t*S,0,n*S),o.add(h),h.userData.fixtureLighting=e.createLightingContext(t,n),xa(h,h.userData.fixtureLighting);const y=ps(t,n,a);return o.add(y),r.push(y),ms(h,g,y),hs(g,l,u,c,f),h}function gs(e,t){const n=e*S,o=t*S,a=S/2;return Ot.set(n-a,0,o-a),Gt.set(n+a,3,o+a),je.min.copy(Ot),je.max.copy(Gt),Jo.intersectsBox(je)}function ys(e,t,n,o,a){const s=Math.abs(e-n),r=Math.abs(t-o);return s<=a&&r<=a}function Ts(e,t,n,o,a){const s=Math.abs(e-n),r=Math.abs(t-o);return s<=a&&r<=a}function ws(e,t,n,o){const a=new Set;for(let s=e-o;s<=e+o;s++)for(let r=t-o;r<=t+o;r++){const l=ys(s,r,e,t,n),u=gs(s,r),c=Ts(s,r,e,t,o);(l||u&&c)&&a.add(`${s},${r}`)}return a}function Ss(e,t,n,o,a,s,r,l,u,c,f,p){let h=!1;for(const g of e){if(o.has(g))continue;const[y,v]=g.split(",").map(Number);o.set(g,vs(t,y,v,n,a,s,r,l,u,c,f,p)),h=!0}return h}function tt(e,t){for(const n of t){const o=e.indexOf(n);o!==-1&&e.splice(o,1)}}function fo(e){e.isInstancedMesh&&e.dispose(),e.userData.ownsGeometry&&e.geometry.dispose(),e.userData.ownsMaterial&&e.material.dispose()}function ea(e){e.traverse(fo),e.userData.border&&e.userData.border.traverse(fo)}function xs(e,t,n,o,a,s,r,l,u){e.remove(n),o.delete(t),ea(n),tt(s,n.userData.walls||[]),tt(r,n.userData.lightPanels||[]),tt(l,n.userData.phonePositions||[]),tt(u,n.userData.raycastTargets||[]),n.userData.border&&(e.remove(n.userData.border),tt(a,[n.userData.border]))}function bs(e,t,n,o,a,s,r,l,u,c,f,p={}){const h=Math.floor((t.position.x+S/2)/S),g=Math.floor((t.position.z+S/2)/S),y=p.renderDist??Ta,v=p.preloadDist??wa;let b=!1;t.updateMatrixWorld(),uo.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),Jo.setFromProjectionMatrix(uo);const B=ws(h,g,y,v);b=Ss(B,e,n,o,a,s,r,l,u,c,f,p.phoneSeed??0);for(const[R,Q]of o.entries())if(!B.has(R)){const fe=new Set;Q.traverse(O=>{(O.isLine||O.isLineSegments)&&fe.add(O)});for(let O=s.length-1;O>=0;O--)fe.has(s[O])&&s.splice(O,1);xs(n,R,Q,o,r,l,u,c,f),b=!0}return{changed:b,playerChunkX:h,playerChunkZ:g}}function ta(e,t){return`${e},${t}`}function me(e,t){return Math.floor(e/t)}function Ms(e,t,n,o){const a=ta(t,n);let s=e.cells.get(a);s||(s=[],e.cells.set(a,s)),s.push(o)}function Ds(e=fs){return{cellSize:e,cells:new Map}}function na(e,t){e.cells.clear();for(const n of t){const o=n.userData.worldBox,a=me(o.min.x,e.cellSize),s=me(o.max.x,e.cellSize),r=me(o.min.z,e.cellSize),l=me(o.max.z,e.cellSize);for(let u=a;u<=s;u++)for(let c=r;c<=l;c++)Ms(e,u,c,n)}}function Xn(e,t,n=[]){n.length=0;const o=new Set,a=me(t.min.x,e.cellSize),s=me(t.max.x,e.cellSize),r=me(t.min.z,e.cellSize),l=me(t.max.z,e.cellSize);for(let u=a;u<=s;u++)for(let c=r;c<=l;c++){const f=e.cells.get(ta(u,c));if(f)for(const p of f)o.has(p)||(o.add(p),n.push(p))}return n}function As(e,t,n,o,a,s=[],r=0,l=us){return Ot.set(Math.min(t,o),r,Math.min(n,a)),Gt.set(Math.max(t,o),l,Math.max(n,a)),je.min.copy(Ot),je.max.copy(Gt),Xn(e,je,s)}function jn(e,t,n,o,a,s=null,r=ds){const l=n-e,u=o-t,c=Math.hypot(l,u);if(c<.01)return!0;const f=l/c,p=u/c,h=s?As(s,e,t,n,o,cs,Math.max(0,r-1.7),r+1.6):a;for(const g of h){if(we.copy(g.userData.worldBox),we.max.y<r-.15||we.min.y>r+.25)continue;const y=we.min.x,v=we.max.x,b=we.min.z,B=we.max.z;let R=0,Q=c;if(Math.abs(f)>1e-4){const fe=(y-e)/f,O=(v-e)/f;R=Math.max(R,Math.min(fe,O)),Q=Math.min(Q,Math.max(fe,O))}else if(e<y||e>v)continue;if(Math.abs(p)>1e-4){const fe=(b-t)/p,O=(B-t)/p;R=Math.max(R,Math.min(fe,O)),Q=Math.min(Q,Math.max(fe,O))}else if(t<b||t>B)continue;if(R<=Q&&R<c&&Q>0)return!1}return!0}const oa=2.2,bt=new ye,Mt=new A,mn=new A;function Es(e){return/Leg/.test(e)?"legs":/LeftArm|LeftFinger|LeftHand/.test(e)?"leftArm":/RightArm|RightFinger/.test(e)?"rightArm":/Head/.test(e)?"head":"torso"}function Ps(e){e.updateMatrixWorld(!0),bt.setFromObject(e,!0),bt.getSize(Mt),bt.getCenter(mn);const t=oa/Mt.y,n=new Rt().makeScale(t,t,t);n.multiply(new Rt().makeTranslation(-mn.x,-bt.min.y,-mn.z));const o=new Ja({uniforms:_o.clone(fn.uniforms),vertexShader:fn.vertexShader,fragmentShader:fn.fragmentShader,side:Vo}),a=new Gn,s=[];return e.traverse(r=>{if(!r.isMesh)return;const l=r.geometry.clone();l.applyMatrix4(new Rt().multiplyMatrices(n,r.matrixWorld));const u=new st(l,o);u.name=r.name,u.castShadow=!0,l.computeBoundingSphere(),l.boundingSphere.radius+=.4,a.add(u),s.push({mesh:u,region:Es(r.name),rest:Float32Array.from(l.attributes.position.array)})}),a.userData.parts=s,a.userData.distortionMaterial=o,a.userData.halfWidth=Math.hypot(Mt.x*t/2,Mt.z*t/2)+.4,a.userData.animation="idle",a.userData.walkBlend=0,a.userData.stride=0,a.visible=!1,a}function Cs(e,t,n,o){const{mesh:a,region:s,rest:r}=e,l=a.geometry.attributes.position,u=s==="leftArm"||s==="rightArm",f=(s==="leftArm"?1:-1)*(Math.sin(n)*.13*o+Math.sin(t*1.2)*.016),p=Math.sin(t*.72)*.09,h=Math.sin(t*1.2)*.012;for(let g=0;g<l.count;g++){let y=r[g*3],v=r[g*3+1],b=r[g*3+2];if(u){const R=v-1.84;v=1.84+R*Math.cos(f)-b*Math.sin(f),b=R*Math.sin(f)+b*Math.cos(f)}else if(s==="legs"){const B=Ie.clamp(1-v/1.04,0,1),R=n+(y<-.055?0:Math.PI);b+=Math.sin(R)*.21*B*o,v+=Math.max(0,Math.cos(R))*.1*B*o}else if(s==="head"){const B=v-1.88;y=y*Math.cos(p)-B*Math.sin(p),v=1.88+r[g*3]*Math.sin(p)+B*Math.cos(p)}y+=h*Ie.clamp(v/oa,0,1),l.setXYZ(g,y,Math.max(0,v),b)}l.needsUpdate=!0,a.geometry.computeVertexNormals()}function Rs(e,t,n,o){const a=e.userData;a.walkBlend=Ie.damp(a.walkBlend,o>0?1:0,7,n),a.stride+=o*n*9,a.animation=o>0?"walk":"idle";for(const s of a.parts)Cs(s,t,a.stride,a.walkBlend);a.distortionMaterial.uniforms.time.value=t}const po=Ca,ks=8e3;let q=null,ft=!1,It=!1,ct=0,Ut=0,En=0,Pn=0;const Ls=new A,Is=new ye,Cn=new A,Bs=new ye,_s=new A,Ns=[],Be=new A,zs=new A(0,1,0);function Vs(e=[]){qt(e),It=!1,ct=0,Ut=0,En=0,Pn=0}function Rn(e,t,n,o,a){const r=n+.3,l=e-r,u=e+r,c=t-r,f=t+r,p=a?Xn(a,Bs.setFromCenterAndSize(Cn.set(e,1.5,t),_s.set(r*2,3,r*2)),Ns):o;for(const h of p){const g=h.userData.worldBox??Is.setFromObject(h);if(u>g.min.x&&l<g.max.x&&f>g.min.z&&c<g.max.z)return!0}return!1}function aa(e,t,n,o,a){a.forEach(s=>{s&&s.userData.darknessUniforms&&(s.userData.darknessUniforms.entityWorldPos.value.copy(e),s.userData.darknessUniforms.entityVisible.value=t?1:0,s.userData.darknessUniforms.darknessRadius.value=n,s.userData.darknessUniforms.darknessIntensity.value=o)})}function qt(e){q&&(q.visible=!1),ft=!1,aa(Ls,!1,0,0,e)}function Fs(e,t,n,o,a,s,r,l){q||(q=Ps(n)),q.parent!==a&&a.add(q);const u=o.position;for(let c=0;c<24;c++){if(o.getWorldDirection(Be),Be.y=0,Be.lengthSq()<.001)return!1;Be.normalize().applyAxisAngle(zs,d(-.45,.45));const f=d(e,t),p=u.x+Be.x*f,h=u.z+Be.z*f;if(jn(u.x,u.z,p,h,s,r)&&!Rn(p,h,q.userData.halfWidth,s,r))return q.position.set(p,l?l(p,h):0,h),q.rotation.set(0,Math.atan2(u.x-p,u.z-h),0),q.userData.walkBlend=0,q.userData.stride=0,q.visible=!0,ft=!0,!0}return!1}function mo(e,t,n,o,a,s,r,l){const u=o.position,c=q,f=u.x-c.position.x,p=u.z-c.position.z,h=Math.hypot(f,p);if(h<xn||!jn(u.x,u.z,c.position.x,c.position.z,a,r)||Rn(c.position.x,c.position.z,c.userData.halfWidth,a,r)){qt(s);return}let g=e-Ut>1800?.35+n*.5:0;const y=Math.min(g*t,Math.max(0,h-xn-.1)),v=c.position.x+f/h*y,b=c.position.z+p/h*y;y===0||Rn(v,b,c.userData.halfWidth,a,r)?g=0:(c.position.x=v,c.position.z=b,l&&(c.position.y=l(v,b))),c.rotation.set(0,Math.atan2(f,p),0),Rs(c,e/1e3,t,g),c.userData.distortionMaterial.uniforms.glitchIntensity.value=.3+n*.4,Cn.set(c.position.x,c.position.y+1,c.position.z),aa(Cn,!0,4+n*3,.5+n*.4,s)}function Os(e,t,n,o,a,s,r,l,u,c=performance.now(),f=null){if(!e||!t||!r)return;const p=u>=0?he[u]:l,h=Ie.clamp((c-Pn)/1e3,0,.1);if(Pn=c,p>po){ft&&qt(s),It=!1;return}It||(It=!0,ct=c+ks);const g=Ie.clamp(1-p/po,0,1);if(ft){c-Ut>=En?qt(s):mo(c,h,g,t,o,s,a,f),ft||(ct=c+d(1e4,18e3)*(1-g*.55));return}if(c<ct)return;ct=c+d(3e3,5e3);const y=xn+3+(1-g)*4;Fs(y,y+10,e,t,n,o,a,f)&&(Ut=c,En=d(6e3,9e3)+g*3e3,mo(c,0,g,t,o,s,a,f))}let Wt=!1,Ht=!1,Yt=!1,Xt=!1,jt=!1,Kt=!1,Je={x:0,y:0},dt=!1,Se=null,xe=null,Dt={x:0,y:0},ho=!1,vo=!1,hn=!0,go=!1,yo=null;function Gs(){return{moveForward:Wt,moveBackward:Ht,moveLeft:Yt,moveRight:Xt,sprint:jt}}function Us(){return Je}function qs(){return dt}function ge(){return Kt}function mt(){jt=!1,Se=null,xe=null,Wt=!1,Ht=!1,Yt=!1,Xt=!1,Je={x:0,y:0},dt=!1}function Ws(){return Kt=window.matchMedia("(pointer: coarse)").matches||/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent),Kt}function Hs(e,t,n,o){ho||(ho=!0,document.addEventListener("keydown",a=>{a.target.closest("input, select, button")||((a.code==="ShiftLeft"||a.code==="ShiftRight")&&(jt=!0),a.code==="KeyF"&&!a.repeat&&o?.(),(a.code==="KeyW"||a.code==="ArrowUp")&&(Wt=!0),a.code==="KeyA"&&(Yt=!0),a.code==="KeyS"&&(Ht=!0),a.code==="KeyD"&&(Xt=!0),a.code==="KeyO"&&e&&e(),a.code==="KeyN"&&t&&t(-1),a.code==="KeyM"&&t&&t(1),a.code==="KeyE"&&!a.repeat&&n&&n())}),document.addEventListener("keyup",a=>{(a.code==="ShiftLeft"||a.code==="ShiftRight")&&(jt=!1),(a.code==="KeyW"||a.code==="ArrowUp")&&(Wt=!1),a.code==="KeyA"&&(Yt=!1),a.code==="KeyS"&&(Ht=!1),a.code==="KeyD"&&(Xt=!1)}))}function Ys(e,t,n){vo||(vo=!0,globalThis.addEventListener("blur",mt),document.addEventListener("pointerlockchange",()=>{mt(),hn=!0}),e.domElement.addEventListener("mousedown",()=>{Kt||e.domElement.requestPointerLock()?.catch(o=>console.warn("Mouse capture unavailable.",o)),n&&n()}),document.addEventListener("mousemove",o=>{if(document.pointerLockElement===e.domElement){if(hn){hn=!1;return}t.rotation.order="YXZ",t.rotation.y-=o.movementX*.002*Y.sensitivity,t.rotation.x-=o.movementY*.002*Y.sensitivity,t.rotation.x=Math.max(-Math.PI/2,Math.min(Math.PI/2,t.rotation.x))}}))}function Xs(e,t,n){const o=document.getElementById("touch-controls"),a=document.getElementById("joystick-zone"),s=document.getElementById("joystick-stick"),r=document.getElementById("joystick-base"),l=document.getElementById("look-zone");if(!o||(o.classList.add("active"),go))return;go=!0;const c=r.getBoundingClientRect().width/2-25;yo=()=>{t&&t()},document.addEventListener("touchstart",yo,{once:!0}),a.addEventListener("touchstart",y=>{if(y.preventDefault(),Se!==null)return;const v=y.changedTouches[0];Se=v.identifier,dt=!0,s.classList.add("active"),To(v.clientX,v.clientY,r,s,c)},{passive:!1}),a.addEventListener("touchmove",y=>{y.preventDefault();for(const v of y.changedTouches)if(v.identifier===Se){To(v.clientX,v.clientY,r,s,c);break}},{passive:!1}),a.addEventListener("touchend",y=>{for(const v of y.changedTouches)if(v.identifier===Se){Se=null,dt=!1,Je={x:0,y:0},s.classList.remove("active"),s.style.transform="translate(-50%, -50%)";break}}),a.addEventListener("touchcancel",()=>{Se=null,dt=!1,Je={x:0,y:0},s.classList.remove("active"),s.style.transform="translate(-50%, -50%)"});let f={x:0,y:0},p=0;const h=15,g=300;l.addEventListener("touchstart",y=>{if(y.preventDefault(),xe!==null)return;const v=y.changedTouches[0];xe=v.identifier,Dt={x:v.clientX,y:v.clientY},f={x:v.clientX,y:v.clientY},p=Date.now()},{passive:!1}),l.addEventListener("touchmove",y=>{y.preventDefault();for(const v of y.changedTouches)if(v.identifier===xe){const b=v.clientX-Dt.x,B=v.clientY-Dt.y;e&&(e.rotation.order="YXZ",e.rotation.y-=b*.003,e.rotation.x-=B*.003,e.rotation.x=Math.max(-Math.PI/2,Math.min(Math.PI/2,e.rotation.x))),Dt={x:v.clientX,y:v.clientY};break}},{passive:!1}),l.addEventListener("touchend",y=>{for(const v of y.changedTouches)if(v.identifier===xe){const b=v.clientX-f.x,B=v.clientY-f.y,R=Math.hypot(b,B),Q=Date.now()-p;R<h&&Q<g&&n&&n(v.clientX,v.clientY),xe=null;break}}),l.addEventListener("touchcancel",()=>{xe=null})}function To(e,t,n,o,a){const s=n.getBoundingClientRect(),r=s.left+s.width/2,l=s.top+s.height/2;let u=e-r,c=t-l;const f=Math.hypot(u,c);f>a&&(u=u/f*a,c=c/f*a),o.style.transform=`translate(calc(-50% + ${u}px), calc(-50% + ${c}px))`,Je.x=u/a,Je.y=c/a}let H,m,M,j,ia,Ae=null,ne=null,D=null,Ke=-1,V=null,ht=-1;const Qt=new A,kn=new Map,yt=Ds();let et=[],Kn=[],Qn=[],Zt=[],L=100,N=!1,ie=!1,Zn=[],$n=[],_=-1,pe=1/0,ce=!1,ue=!1,vn=Ra(za),k=null,Ln=null,pt=null,se=null,w=Io(),J=!0,Jn=!1,$=null,gn=0,Bt=0,In=0,$t=null,qe=0,vt=0,eo=0;const _e={sanity:100,elapsed:0,camera:null,waterDepth:0,speed:0},Bn=[],yn=new A,wo=new si,nt=new ye,At=new A,Tn=new ye,So=new ye,ot=new A,at=new A,js=[],xo=new Fo,X=new A,Et=new A,Pt=new A,bo=new A,Ne=new A,Ks=new Fo;let Jt=null,sa=null,Qe=null,ln=null,en=null,Tt=null,wn=0,Sn=performance.now(),Mo=0,E=null,le=ra(),Do=performance.now();const _n=new Map,to=new URLSearchParams(window.location.search).has("profile"),Ao=.18,it={desktop:{audioProximityInterval:150,bloom:!0,postEffects:!0,preloadDist:4,reflections:!0,renderDist:2,renderScale:1,shadows:!0},mobile:{audioProximityInterval:200,bloom:!1,postEffects:!0,preloadDist:3,reflections:!1,renderDist:2,renderScale:.85,shadows:!0},low:{audioProximityInterval:250,bloom:!1,postEffects:!1,preloadDist:2,reflections:!1,renderDist:1,renderScale:.75,shadows:!1}};function ra(){return{chunkX:Number.NaN,chunkZ:Number.NaN,pitch:Number.NaN,yaw:Number.NaN}}function la(e){const t=new URLSearchParams(window.location.search).get("quality")||Y.quality,n=window.matchMedia("(prefers-reduced-motion: reduce)").matches,a=(navigator.connection??navigator.mozConnection??navigator.webkitConnection)?.saveData===!0;return t&&it[t]?it[t]:n||a?it.low:e?it.mobile:it.desktop}function Eo(e,t){return Number.isFinite(t)?Math.abs(Math.atan2(Math.sin(e-t),Math.cos(e-t))):1/0}function Qs(){const e=Math.floor((m.position.x+S/2)/S),t=Math.floor((m.position.z+S/2)/S);return e!==le.chunkX||t!==le.chunkZ||Eo(m.rotation.y,le.yaw)>=Ao||Eo(m.rotation.x,le.pitch)>=Ao}function Zs(){le.chunkX=Math.floor((m.position.x+S/2)/S),le.chunkZ=Math.floor((m.position.z+S/2)/S),le.yaw=m.rotation.y,le.pitch=m.rotation.x}function ca(){le=ra()}function tn(){return to||ie?performance.now():0}function nn(e,t){if(t<=0)return;const n=performance.now()-t,o=_n.get(e)??{average:n,samples:0};o.average=o.samples===0?n:o.average*.9+n*.1,o.samples++,_n.set(e,o)}function $s(e){const t=qe+.9;At.set(e.x,t,e.z),nt.setFromCenterAndSize(At,at.set(wt*2,1.65,wt*2));const n=Xn(yt,nt,js);for(const o of n)Tn.copy(o.userData.worldBox),nt.intersectsBox(Tn)&&(So.copy(nt).intersect(Tn),So.getSize(ot),at.copy(o.userData.worldCenter),ot.x<ot.z?e.x+=(e.x>at.x?1:-1)*ot.x:e.z+=(e.z>at.z?1:-1)*ot.z,At.set(e.x,t,e.z),nt.setFromCenterAndSize(At,at.set(wt*2,1.65,wt*2)))}function Js(){ie=!ie,Zn.forEach(e=>{e.visible=ie}),$n.forEach(e=>{e.visible=ie}),ie||(_=-1)}function er(e){ie&&(_===-1?_=0:(_+=e,_<0&&(_=he.length-1),_>=he.length&&(_=0)),L=he[_])}function Nn(){if(!N||J||ce||ue||w.elapsed<In||(zn(),!$||pe>on)||!Fa(w,$))return;Li();const e=k.copy.transmissions??Oa;Fn(e[w.calls.size-1],9),L=Ga(L,w.calls.size),In=w.elapsed+3,w.calls.size===Ua&&(ce=!0,Ri(),Go(ut),V.enabled=!0,ht=performance.now()+3500),zn()}function zn(){$=null,pe=1/0,Bn.length=0;for(const e of Qn){if(w.calls.has(Na(e)))continue;Bn.push(e);const t=m.position.distanceTo(e);t<pe&&($=e,pe=t)}$&&pe<=on&&!jn(m.position.x,m.position.z,$.x,$.z,et,yt,m.position.y)&&(pe=1/0)}function tr(e,t){if(!m||!M||Zt.length===0)return!1;const n=M.domElement.getBoundingClientRect(),o=(e-n.left)/n.width*2-1,a=-((t-n.top)/n.height)*2+1;xo.set(o,a),wo.setFromCamera(xo,m);const s=wo.intersectObjects(Zt,!1);return s.length>0&&s[0].distance<=on?(Nn(),!0):!1}function nr(){N=!1,J=!0,clearTimeout($t),Bo(),an(!1),Jt.style.display="none",ln.style.display="none",Tt?.classList.remove("active"),en.style.display="grid",document.title="Backrooms",Ln?.showSelection(),document.pointerLockElement&&document.exitPointerLock(),N=!1,ce=!1,ue=!1,L=100,ht=-1,qo(),m&&(m.position.set(0,1.7,0),m.rotation.set(0,0,0)),mt(),Qt.set(0,0,0),ua(),Zo(),V&&(V.enabled=!1,V.uniforms.fadeAmount.value=0),D&&(D.enabled=!1,D.uniforms.eyeOpen.value=0,D.uniforms.blurAmount.value=1,D.uniforms.effectOpacity.value=1),lr(),ya(),Vs(fa())}function ua(){qe=0,vt=0,eo=0}function fa(){return k?k.getDarkenableMaterials():[]}let _t=null;function da(){va();const e=Fi(N&&!J,L,_);N&&(_t=setTimeout(da,e||d(12e3,25e3)))}let Nt=null;function pa(){ga(),_i(N&&!J);const e=d(8e3,25e3);Nt=setTimeout(pa,e)}function ma(){requestAnimationFrame(ma);const e=Math.min(ia.getDelta(),.05);N&&(cr(),J||(!ce&&!ue&&(fr(e,ge()),pr(e)),Yn(L),mr(),vr(),gn+=e,gn>.1&&(gn=0,Ba(w,or(),ar()))),k.beforeRender?.(M,H,m,E),j.render())}function or(){if(!$)return 1/0;const e=m.position.distanceTo($);return e<=We?e:1/0}function ar(){if(!$)return"";yn.subVectors($,m.position);const e=Math.atan2(yn.x,-yn.z)+m.rotation.y,t=Math.atan2(Math.sin(e),Math.cos(e));return Math.abs(t)<.5?"AHEAD":Math.abs(t)>2.5?"BEHIND":t>0?"RIGHT":"LEFT"}function Ct(){!N||J||ce||ue||(J=!0,mt(),Jn=!1,Qt.set(0,0,0),Wo(),On("pause",w),an(!1),Tt?.classList.remove("active"),document.pointerLockElement&&document.exitPointerLock())}function ir(){if(N){if(Ye(),!ge()){M.domElement.requestPointerLock()?.catch(()=>Fn("Click the room to capture your mouse."));return}no()}}function no(){N&&(w.elapsed===0&&(Ke=performance.now()),J=!1,document.activeElement?.blur(),Bo(),an(!0,ge()),ge()&&Tt?.classList.add("active"),Ye())}function Po(){N&&!J&&w.battery>2&&(w.flashlight=!w.flashlight)}function ha(){Bi(Y.volume),E=la(ge()),zt(),M&&(M.shadowMap.enabled=E.shadows!==!1),se&&(se.castShadow=E.shadows!==!1),Ae&&(Ae.enabled=E.bloom),ne&&(ne.enabled=E.postEffects&&Y.motion),ca()}function sr(){const e=ue?"lost":"escaped";N=!1,J=!0,clearTimeout($t),ya(),mt(),qo(),Zo(),an(!1),Tt?.classList.remove("active"),ln.style.display="none",document.pointerLockElement&&document.exitPointerLock(),On(e,w)}async function Mr(e=vn,t=null){en||rr(),Ln=t??Ln,yi(),Ye();const[n]=await Promise.all([ka(e),ba()]);vn=e,k=n,La(n.copy),Gi(n.audio),en.style.display="none",Jt.style.display=to?"block":"none",document.title=`Backrooms - ${vn.detailTitle}`,ce=!1,ue=!1,J=!0,w=Io(),In=0,pe=1/0,Bt=0,L=100,ua();const o=!!(M&&j&&V),a=Ws();if(E=la(a),a||(ln.style.display="block"),o){Ro(k),zt(),M.shadowMap.enabled=E.shadows!==!1,se&&(se.castShadow=E.shadows!==!1),Ae&&(Ae.enabled=E.bloom),ne&&(ne.enabled=E.postEffects&&Y.motion),m.position.set(0,1.7,0),m.rotation.set(0,k.spawnYaw??0,0),D.uniforms.eyeOpen.value=0,D.uniforms.blurAmount.value=1,D.uniforms.effectOpacity.value=1,D.enabled=!0,Ke=performance.now(),V.enabled=!1,V.uniforms.fadeAmount.value=0,Ye(),ki(),N=!0,Vn(!0),Co();return}H=new ei,m=new ti(80,window.innerWidth/window.innerHeight,.1,400),m.position.set(0,1.7,0),m.rotation.set(0,k.spawnYaw??0,0),M=new ni({antialias:!1,powerPreference:"high-performance"}),zt(),M.toneMapping=No,M.shadowMap.enabled=E.shadows!==!1,M.shadowMap.type=oi,document.body.append(M.domElement),j=new ui(M),j.addPass(new fi(H,m)),Ae=new di(Ks.set(window.innerWidth,window.innerHeight),.4,.5,.7),Ae.enabled=E.bloom,j.addPass(Ae),ne=new un(hi),ne.enabled=E.postEffects&&Y.motion,j.addPass(ne),D=new un(gi),D.uniforms.eyeOpen.value=0,D.uniforms.blurAmount.value=1,D.uniforms.effectOpacity.value=1,j.addPass(D),V=new un(vi),V.uniforms.fadeAmount.value=0,V.enabled=!1,j.addPass(V),j.addPass(new mi),Ke=performance.now(),ia=new ri,pt=new ai,H.add(pt),Ro(k),H.add(m),se=Ma(m),se.castShadow=E.shadows!==!1,se.color.setHex(k.environment.torchColor??ko),is(),Hs(Js,er,Nn,Po),Ys(M,m,Ye),xi(),Ei(),Ia({resume:ir,leave:nr,pause:Ct,torch:Po,answer:Nn,sprint:s=>{Jn=s},settings:ha}),document.addEventListener("pointerlockchange",()=>{document.pointerLockElement===M.domElement?no():Ct()}),document.addEventListener("visibilitychange",()=>{document.hidden&&Ct()}),globalThis.addEventListener("blur",Ct),globalThis.addEventListener("resize",()=>{m.aspect=window.innerWidth/window.innerHeight,m.updateProjectionMatrix(),zt(),ls(L)}),N=!0,Vn(!0),Co(),ma()}function Co(){clearTimeout($t),$t=setTimeout(()=>{N&&(rs(),Yn(L),$o(ge()))},Lo*1e3),ge()&&Xs(m,Ye,tr),ha(),pa(),da(),Fn(k.copy.arrival,12),ge()?no():(On("ready",w),Wo())}function rr(){Jt=document.getElementById("fps-counter"),sa=document.getElementById("fps-val"),Qe=document.createElement("div"),Qe.style.display="none",Jt.append(Qe),ln=document.getElementById("crosshair"),en=document.getElementById("start-screen"),Tt=document.getElementById("touch-controls")}function zt(){if(!M)return;const e=Math.min(window.devicePixelRatio*E.renderScale,1);M.setPixelRatio(e),M.setSize(window.innerWidth,window.innerHeight),j&&(j.setPixelRatio?.(e),j.setSize(window.innerWidth,window.innerHeight))}function lr(){if(H){for(const[e,t]of kn.entries())H.remove(t),t.userData.border&&H.remove(t.userData.border),kn.delete(e),ea(t);et=[],Kn=[],Qn=[],Zt=[],$n=[],Zn=[],na(yt,et),ca()}}function va(){_t&&(clearTimeout(_t),_t=null)}function ga(){Nt&&(clearTimeout(Nt),Nt=null)}function ya(){va(),ga()}function cr(){wn++;const e=performance.now();e>=Sn+1e3&&(sa.textContent=String(Math.round(wn*1e3/(e-Sn))),wn=0,Sn=e,ur(e))}function ur(e){if(!Qe)return;const t=to||ie;Qe.style.display=t?"block":"none",!(!t||e<Do+1e3)&&(Qe.textContent=[..._n.entries()].map(([n,o])=>`${n}: ${o.average.toFixed(1)}ms`).join(" | "),Do=e)}function fr(e,t){X.set(0,0,0);const{moveForward:n,moveBackward:o,moveLeft:a,moveRight:s,sprint:r}=Gs();if(n&&(X.z-=1),o&&(X.z+=1),a&&(X.x-=1),s&&(X.x+=1),t&&qs()){const g=Us();X.x+=g.x,X.z+=g.y}X.lengthSq()>1&&X.normalize();const l=_a(w,e,X.lengthSq()>.01,r||Jn),u=(l?6.6:3.6)*(1-Math.min(.5,vt*.5));Et.set(0,0,-1).applyQuaternion(m.quaternion),Et.y=0,Et.normalize(),Pt.set(1,0,0).applyQuaternion(m.quaternion),Pt.y=0,Pt.normalize(),bo.copy(Et).multiplyScalar(-X.z).addScaledVector(Pt,X.x),Qt.lerp(bo.multiplyScalar(u),1-Math.exp(-12*e)),Ne.copy(m.position).addScaledVector(Qt,e),Ne.y=1.7,$s(Ne);const c=Math.hypot(Ne.x-m.position.x,Ne.z-m.position.z);w.distance+=c,Bt+=c;const f=k.audio?.stride;Bt>(l?f?.sprint??2.1:f?.walk??1.65)&&(Ii(l,vt),Bt=0),m.position.copy(Ne),eo=e>0?c/e:0,dr(e),Y.motion&&c>.001&&(m.position.y+=Math.sin(w.distance*3.6)*(l?.045:.018));const p=Y.motion&&l?85:80;Math.abs(m.fov-p)>.01&&(m.fov=Ie.lerp(m.fov,p,1-Math.exp(-e*6)),m.updateProjectionMatrix());const h=k.environment.torchIntensity??Aa;se.intensity=w.flashlight?h*Math.min(1,w.battery/12):0}function dr(e){const t=k.ground;if(!t)return;const n=t.heightAt(m.position.x,m.position.z,qe);qe=Ie.damp(qe,n,11,e),vt=Math.max(0,t.waterLevel-n),m.position.y+=qe}function pr(e){_!==-1||Y.difficulty==="explore"||(L=Va(L,e),L<=0&&!ue&&!ce&&(ue=!0,Go(ut),V&&(V.enabled=!0,ht=performance.now())))}function mr(){const e=tn();Si(L,_),zi(L,_),Zi(),nn("audio fx",e),Vn(!1),hr(performance.now()),ss(pe,ce);const t=tn();Os(Ea(),m,H,et,yt,fa(),N,Y.difficulty==="explore"?100:L,Y.difficulty==="explore"?-1:_,w.elapsed*1e3,k.ground?.heightAt),nn("entity",t),_e.sanity=_>=0?he[_]:L,_e.elapsed=w.elapsed,_e.camera=m,_e.waterDepth=vt,_e.speed=eo,k.update?.(_e),ne&&(ne.uniforms.time.value=w.elapsed,ne.uniforms.sanity.value=Y.motion?L/100:1)}function Vn(e){if(!e&&!Qs())return;const t=tn();bs(k,m,H,kn,ie,Zn,$n,et,Kn,Qn,Zt,{...E,phoneSeed:w.phoneSeed}).changed&&na(yt,et),Zs(),nn("chunk",t)}function hr(e){if(e-Mo<E.audioProximityInterval)return;const t=tn();Pi(m,Kn),zn(),ce||Ci(m,Bn),Mo=e,nn("proximity",t)}function vr(){gr(),Tr()}function gr(){if(!D||Ke<0)return;const e=(performance.now()-Ke)/1e3,t=Math.min(e/Lo,1),n=yr(t),o=t>.7?1-(t-.7)/.3:1;D.uniforms.eyeOpen.value=n,D.uniforms.blurAmount.value=Math.max(0,1-t*1.5)*o,D.uniforms.effectOpacity.value=o,t>=1&&(D.enabled=!1,Ke=-1)}function yr(e){if(e<.12)return Math.sin(e/.12*Math.PI)*.2;if(e<.25){const t=(e-.12)/.13;return Math.sin(t*Math.PI)*.35}if(e<.45){const t=(e-.25)/.2;return .25+Math.sin(t*Math.PI)*.35}return e<.85?.5+(1-(1-(e-.45)/.4)**3)*.5:1}function Tr(){if(!V||ht<0)return;const e=Math.max(0,(performance.now()-ht)/1e3),t=ue?ut+Pa:ut,n=Math.min(e/ut,1);V.uniforms.fadeAmount.value=n**2,e>=t&&sr()}function Ro(e){if(!H)return;const{environment:t}=e;H.background=new zo(t.background),H.fog=new ii(t.fogColor,t.fogDensity),M.toneMappingExposure=t.exposure??1.15,Da(t.fixtureLight?.color),se?.color.setHex(t.torchColor??ko),pt&&(pt.color.setHex(t.ambientColor),pt.intensity=t.ambientIntensity)}export{Mr as initGame};
