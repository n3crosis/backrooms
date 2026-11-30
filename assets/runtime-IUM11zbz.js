import{D as he,P as He,a as un,b as an,C as x,R as xa,c as ba,d as Ma,e as Da,E as bn,l as Aa,f as Ea,T as Io,W as Bo,s as Pa,g as Ca,h as Ra,i as wt,F as ut,G as ka}from"./models-D2JbEBtX.js";import{r as Ee,a as d,b as ve,S as La,s as Y,g as Ia,l as Ba,c as _a,d as _o,e as Na,f as Gn,h as Un,i as No,j as sn,u as Fa,k as Va,p as za,D as Oa,m as Ga,n as Ua,T as qa,o as Ha,R as Wa}from"./index-uH75LrtA.js";import{U as Fo,R as Ya,d as Xa,e as ja,L as Ka,f as Qa,g as Za,h as Vo,i as $a,j as Ja,a as zo,k as Rt,l as ei,b as P,m as ye,G as qn,c as ti,D as Oo,P as io,M as st,S as ni,n as Ie,o as oi,p as ai,q as ii,r as si,V as Go,s as ri,t as li,u as ci,C as ui}from"./three-BYXXdaid.js";import{P as fi,F as di,E as pi,R as mi,U as hi,S as fn}from"./three-postprocessing-C7dkBIxt.js";const vi={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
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

		}`};class gi extends fi{constructor(){super();const t=vi;this.uniforms=Fo.clone(t.uniforms),this.material=new Ya({name:t.name,uniforms:this.uniforms,vertexShader:t.vertexShader,fragmentShader:t.fragmentShader}),this.fsQuad=new di(this.material),this._outputColorSpace=null,this._toneMapping=null}render(t,n,o){this.uniforms.tDiffuse.value=o.texture,this.uniforms.toneMappingExposure.value=t.toneMappingExposure,(this._outputColorSpace!==t.outputColorSpace||this._toneMapping!==t.toneMapping)&&(this._outputColorSpace=t.outputColorSpace,this._toneMapping=t.toneMapping,this.material.defines={},Xa.getTransfer(this._outputColorSpace)===ja&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===Ka?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===Qa?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===Za?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===Vo?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===$a?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===Ja&&(this.material.defines.NEUTRAL_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(t.setRenderTarget(null),this.fsQuad.render(t)):(t.setRenderTarget(n),this.clear&&t.clear(t.autoClearColor,t.autoClearDepth,t.autoClearStencil),this.fsQuad.render(t))}dispose(){this.material.dispose(),this.fsQuad.dispose()}}const yi={uniforms:{tDiffuse:{value:null},time:{value:0},sanity:{value:1}},vertexShader:`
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
    `},Ti={uniforms:{tDiffuse:{value:null},fadeAmount:{value:0}},vertexShader:`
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
    `},wi={uniforms:{tDiffuse:{value:null},eyeOpen:{value:0},blurAmount:{value:1},effectOpacity:{value:1}},vertexShader:`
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
    `};new zo(11118693);const dn={uniforms:{time:{value:0},glitchIntensity:{value:1}},vertexShader:`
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
    `};let i=null,We=null,Mn=null,Vt=null,Ze=null,k=null,F=null,$e=null,z=null,M=null,ze=null,Hn=.7,K=null,H=null,be=null,G=null,Oe=null,Ge=null,Re=!1,re=null,U=null,Pe=null,Ce=null,ke=null,R=null,de=0;const pn=new Map,Uo={ambientBell:!1,ambientDoor:!0,ambientSteps:!0,humGain:1,humRate:1,lowSanityVoice:"laugh",music:null,reverb:null,stepLowpass:0,stepSprite:null,steps:"shoes",water:!1};let T={...Uo};const Ue=new Map;let rn=!1,ee=null,Me=null,so=null,De=null,oe=null,ro=null,te=null,Z=null,Fe=null,Ve=null,kt=null,Lt=0,rt=0,Te=null,St=null;const mn=new Map,lt=new Map;let lo=-1,xt=null,Dn=0;function Si(){if(!i){const e=globalThis.AudioContext||globalThis.webkitAudioContext;i=new e,xi()}return i}function xi(){!i||R||(R=i.createGain(),R.gain.value=Hn,R.connect(i.destination),ke=i.createGain(),ke.gain.value=1,ke.connect(R),re=i.createWaveShaper(),re.curve=gt(0),re.oversample="4x",U=i.createBiquadFilter(),U.type="lowpass",U.frequency.value=22e3,U.Q.value=1,Pe=i.createDelay(),Pe.delayTime.value=0,Ce=i.createGain(),Ce.gain.value=0,re.connect(U),U.connect(R),U.connect(Pe),Pe.connect(Ce),Ce.connect(R))}function bi(){return ke||(i?i.destination:null)}function B(){return re||bi()}function Mi(e,t){if(!i||!re)return;const n=t>=0?he[t]:e;de=n>50?0:1-n/50;const o=de*30;re.curve=gt(o);const a=22e3-de*18e3;U.frequency.setTargetAtTime(a,i.currentTime,.1),U.Q.setTargetAtTime(1+de*8,i.currentTime,.1),Pe.delayTime.setTargetAtTime(.05+de*.12,i.currentTime,.1),Ce.gain.setTargetAtTime(de*.35,i.currentTime,.1),ke.gain.setTargetAtTime(1-de*.3,i.currentTime,.1)}function Ye(){i&&i.state==="suspended"&&i.resume()}async function Di(){try{const[e,t,n,o]=await Promise.all([fetch(Ee("/sounds/footsteps.mp3")),fetch(Ee("/sounds/door-close.mp3")),fetch(Ee("/sounds/light-hum.mp3")),fetch(Ee("/sounds/phone-ring.mp3"))]),[a,s,r,l]=await Promise.all([e.arrayBuffer(),t.arrayBuffer(),n.arrayBuffer(),o.arrayBuffer()]);We=await i.decodeAudioData(a),Mn=await i.decodeAudioData(s),Ze=await i.decodeAudioData(r),$e=await i.decodeAudioData(l),Ai(),Ei(),rn=!0,Wn(),Qo()}catch(e){console.warn("Failed to load ambient sounds:",e)}}function Ai(){!Ze||!i||(F=i.createBufferSource(),F.buffer=Ze,F.loop=!0,F.playbackRate.value=T.humRate,k=i.createGain(),k.gain.value=.12*T.humGain,F.connect(k),k.connect(B()),F.start())}function Ei(){!$e||!i||(z=i.createBufferSource(),z.buffer=$e,z.loop=!0,M=i.createGain(),M.gain.value=0,z.connect(M),ze??=i.createStereoPanner(),ze.disconnect(),M.connect(ze),ze.connect(B()),z.start())}function Pi(){!Ze||!i||(ln(F),F=i.createBufferSource(),F.buffer=Ze,F.loop=!0,F.playbackRate.value=T.humRate,k||(k=i.createGain(),k.connect(B())),k.gain.value=.12*T.humGain,F.connect(k),F.start())}function Ci(){!$e||!i||(ln(z),z=i.createBufferSource(),z.buffer=$e,z.loop=!0,M||(M=i.createGain(),M.connect(B())),M.gain.value=0,z.connect(M),z.start())}async function Ri(){try{const t=await(await fetch(Ee("/sounds/kids-laugh.mp3"))).arrayBuffer();Vt=await i.decodeAudioData(t)}catch(e){console.warn("Failed to load kids laughing sound:",e)}}function ki(e,t){if(!k||!e)return;if(T.humGain===0){k.gain.setTargetAtTime(0,i.currentTime,.1);return}if(t.length===0)return;let n=1/0;const o=e.position,a=5,s=a*a;for(const c of t){if(!c.userData.powered)continue;const f=c.userData.worldPosition,p=o.distanceToSquared(f);if(p<n&&(n=p),n<=s*.04)break}const r=Math.sqrt(n),u=(.015+Math.max(0,1-r/a)*.45)*T.humGain;k.gain.setTargetAtTime(u,i.currentTime,.1)}function Li(e,t){if(!M||!e||t.length===0)return M&&M.gain.setTargetAtTime(0,i.currentTime,.1),1/0;let n=1/0,o=null;const a=e.position,s=He*He;for(const u of t){const c=a.distanceToSquared(u);c<n&&(n=c,o=u)}const r=n>s?He:Math.sqrt(n),l=qi(r);if(o&&ze){const u=Math.atan2(o.x-a.x,-(o.z-a.z))+e.rotation.y;ze.pan.setTargetAtTime(Math.sin(u)*.85,i.currentTime,.1)}return M.gain.setTargetAtTime(l,i.currentTime,.1),r}function Ii(){ln(z),z=null,M&&(M.gain.value=0)}function qo(e){if(!i)return;const t=i.currentTime,n=t+e;k&&(k.gain.setValueAtTime(k.gain.value,t),k.gain.linearRampToValueAtTime(0,n)),M&&(M.gain.setValueAtTime(M.gain.value,t),M.gain.linearRampToValueAtTime(0,n)),H&&(H.gain.setValueAtTime(H.gain.value,t),H.gain.linearRampToValueAtTime(0,n));for(const o of[oe,Z])o&&(o.gain.cancelScheduledValues(t),o.gain.setValueAtTime(o.gain.value,t),o.gain.linearRampToValueAtTime(0,n));R&&(R.gain.setValueAtTime(R.gain.value,t),R.gain.linearRampToValueAtTime(0,n)),setTimeout(()=>{Ho()},e*1e3)}function Ho(){F=Le(F),z=Le(z),K=Le(K),Re=!1,rn=!1,$o(),Yn(),k&&(k.gain.value=0),M&&(M.gain.value=0),H&&(H.gain.value=0),R&&(R.gain.value=0)}function Wo(){i&&(Ho(),de=0,re&&(re.curve=gt(0)),U&&(U.frequency.value=22e3,U.Q.value=1),Pe&&(Pe.delayTime.value=0),Ce&&(Ce.gain.value=0),ke&&(ke.gain.value=1))}function Bi(){i&&(R&&(R.gain.value=Hn),Ze&&Pi(),$e&&Ci(),rn=!0,Wn(),Qo())}function _i(){if(i)for(const[e,t]of[[480,0],[620,.16],[440,.32]]){const n=i.createOscillator(),o=i.createGain();n.frequency.value=e;const a=i.currentTime+t;o.gain.setValueAtTime(0,a),o.gain.linearRampToValueAtTime(.08,a+.01),o.gain.exponentialRampToValueAtTime(.001,a+.15),n.connect(o),o.connect(B()),n.start(a),n.stop(a+.16),n.addEventListener("ended",()=>{n.disconnect(),o.disconnect()})}}function Ni(e,t=0){if(!i||i.state!=="running")return;if(t>.05){$i(e,Math.min(1,t));return}if(T.steps==="barefoot"){Zi(e);return}if(!We)return;const n=i.createBufferSource(),o=i.createGain();n.buffer=We,n.playbackRate.value=e?1.15:.9,o.gain.setValueAtTime(e?.16:.1,i.currentTime),o.gain.exponentialRampToValueAtTime(.001,i.currentTime+.23);let a=null;T.stepLowpass>0?(a=i.createBiquadFilter(),a.type="lowpass",a.frequency.value=T.stepLowpass,n.connect(a),a.connect(o)):n.connect(o),o.connect(B()),n.start(0,0,Math.min(.25,We.duration)),n.addEventListener("ended",()=>{n.disconnect(),a?.disconnect(),o.disconnect()})}function Fi(e){Hn=e,R&&i&&R.gain.setTargetAtTime(e,i.currentTime,.05)}function Yo(){i?.state==="running"&&i.suspend()}function Vi(e){if(!e||!i||!We||!T.ambientSteps)return;i.state==="suspended"&&i.resume();const t=i.createBufferSource();t.buffer=We;const n=i.createStereoPanner();n.pan.value=d(-1,1);const o=i.createGain();o.gain.value=d(.3,.8);const a=i.createBiquadFilter();a.type="lowpass",a.frequency.value=d(600,1400),t.connect(a),a.connect(o),o.connect(n),n.connect(B()),t.start()}function gt(e){const t=Math.round(e);if(pn.has(t))return pn.get(t);const n=44100,o=new Float32Array(n),a=Math.PI/180;for(let s=0;s<n;s++){const r=s*2/n-1;o[s]=(3+e)*r*20*a/(Math.PI+e*Math.abs(r))}return pn.set(t,o),o}function zi(){!Vt||!i||Re||(Re=!0,K=i.createBufferSource(),K.buffer=Vt,K.loop=!0,H=i.createGain(),H.gain.value=.15,be=i.createWaveShaper(),be.curve=gt(0),be.oversample="4x",G=i.createBiquadFilter(),G.type="bandpass",G.frequency.value=1e3,G.Q.value=2,Oe=i.createDelay(),Oe.delayTime.value=.1,Ge=i.createGain(),Ge.gain.value=.2,K.connect(be),be.connect(G),G.connect(H),G.connect(Oe),Oe.connect(Ge),Ge.connect(H),H.connect(B()),K.start())}function Xo(){K&&(K=Le(K)),Re=!1}function Oi(e,t){const n=t>=0?he[t]:e;if(os(n),T.lowSanityVoice!=="none"){if(T.lowSanityVoice==="whispers"){ss(n);return}Gi(n)}}function Gi(e){if(e<=50&&Vt&&!Re&&zi(),e>50&&Re&&Xo(),!Re||!i)return;const t=1-e/50;if(H){const n=.15+t*.5;H.gain.setTargetAtTime(n,i.currentTime,.3)}if(be){const n=t*50;be.curve=gt(n)}if(G&&(e<=20?(G.type="lowpass",G.frequency.setTargetAtTime(600+(1-t)*400,i.currentTime,.3),G.Q.setTargetAtTime(5+t*10,i.currentTime,.3)):(G.type="bandpass",G.frequency.setTargetAtTime(800+(1-t)*400,i.currentTime,.3),G.Q.setTargetAtTime(2+t*5,i.currentTime,.3))),Oe&&Oe.delayTime.setTargetAtTime(.1+t*.15,i.currentTime,.3),Ge&&Ge.gain.setTargetAtTime(.2+t*.3,i.currentTime,.3),K){const n=1-t*.3;K.playbackRate.setTargetAtTime(n,i.currentTime,.3)}}function Ui(e,t,n){if(!e||!i||!Mn)return d(15e3,4e4);i.state==="suspended"&&i.resume();const o=n>=0?he[n]:t;if(T.ambientBell&&ve()<.3)return rs(),d(15e3,4e4);if(!T.ambientDoor)return d(15e3,4e4);const a=i.createBufferSource();a.buffer=Mn;const s=i.createStereoPanner();s.pan.value=d(-1,1);const r=i.createGain();r.gain.value=d(.2,.6);const l=i.createBiquadFilter();return l.type="lowpass",l.frequency.value=d(400,1e3),a.connect(l),l.connect(r),r.connect(s),s.connect(B()),a.start(),o<=50?d(25e3,6e4):d(15e3,4e4)}function ln(e){if(e)try{e.stop()}catch(t){console.warn("Failed to stop audio source cleanly:",t)}}function Le(e){return ln(e),null}function qi(e){return e>He?0:e<=un?1:(1-(e-un)/(He-un))**3}function Hi(e={}){$o(),Yn(),Xo(),T={...Uo,...e},T.music&&i&&Zo(T.music.url),T.stepSprite&&i&&Yi(T.stepSprite),Ki()}function Wi(e,{count:t,slot:n}){const o=e.getChannelData(0),a=Math.floor(n*e.sampleRate),s=[];for(let r=0;r<t;r++){const l=r*a,u=Math.min(o.length,l+a);let c=0;for(let p=l;p<u;p++)c=Math.max(c,Math.abs(o[p]));let f=l;for(;f<u&&Math.abs(o[f])<c*.08;)f++;s.push(Math.max(l,f-Math.floor(.004*e.sampleRate))/e.sampleRate)}return s}async function Yi(e){if(!lt.has(e.url)){lt.set(e.url,null);try{const t=await fetch(Ee(e.url)),n=await i.decodeAudioData(await t.arrayBuffer());lt.set(e.url,{buffer:n,onsets:Wi(n,e)})}catch(t){lt.delete(e.url),console.warn("Failed to load footstep recordings:",t)}}}function Xi(e,t,{buffer:n,onsets:o}){let a=Math.floor(d(0,o.length));a===lo&&(a=(a+1)%o.length),lo=a;const s=i.createBufferSource(),r=i.createGain(),l=i.createStereoPanner();s.buffer=n,s.playbackRate.value=e?d(1.04,1.14):d(.94,1.05),r.gain.value=(e?.34:.25)*d(.8,1.1),l.pan.value=Xe*d(.05,.14),Xe=-Xe,s.connect(r),r.connect(l),l.connect(B()),s.start(i.currentTime,o[a],(a+1)*t.slot-o[a]-.005),s.addEventListener("ended",()=>{s.disconnect(),r.disconnect(),l.disconnect()})}function jo(e){let t=e>>>0||1;return()=>(t^=t<<13,t>>>=0,t^=t>>>17,t^=t<<5,t>>>=0,t/2147483648-1)}function ji(e){const t=Math.floor(i.sampleRate*e),n=i.createBuffer(2,t,i.sampleRate);for(let o=0;o<2;o++){const a=n.getChannelData(o),s=jo(2654435769+o*7919);let r=0;for(let l=0;l<t;l++){const u=l/t;r+=(s()-r)*(.8-u*.62),a[l]=r*Math.exp(-6.4*u)}for(const[l,u]of[[.043,.5],[.071,.38],[.118,.3],[.163,.2]]){const c=Math.floor((l+o*.009)*i.sampleRate);c<t&&(a[c]+=u)}}return n}function Ki(){if(!i||!U)return;const e=T.reverb;if(!e){Te&&(Te.gain.value=0);return}Te||(Te=i.createGain(),St=i.createConvolver(),U.connect(Te),Te.connect(St),St.connect(R)),mn.has(e.seconds)||mn.set(e.seconds,ji(e.seconds)),St.buffer=mn.get(e.seconds),Te.gain.value=e.gain??.4}function Ko(){if(!xt){const e=i.sampleRate;xt=i.createBuffer(1,e,i.sampleRate);const t=xt.getChannelData(0),n=jo(1374496523);for(let o=0;o<e;o++)t[o]=n()}return xt}function Qo(){i&&T.water&&(Dn=i.currentTime+d(1,4))}function co(e,{type:t,from:n,to:o=n,q:a=1,level:s,attack:r,length:l,pan:u=0}){const c=i.createBufferSource(),f=i.createBiquadFilter(),p=i.createGain(),v=i.createStereoPanner();c.buffer=Ko(),f.type=t,f.Q.value=a,f.frequency.setValueAtTime(n,e),o!==n&&f.frequency.exponentialRampToValueAtTime(o,e+l),p.gain.setValueAtTime(1e-4,e),p.gain.exponentialRampToValueAtTime(s,e+r),p.gain.exponentialRampToValueAtTime(1e-4,e+l),v.pan.value=u,c.connect(f),f.connect(p),p.connect(v),v.connect(B()),c.start(e,d(0,.4),l+.05),c.addEventListener("ended",()=>{c.disconnect(),f.disconnect(),p.disconnect(),v.disconnect()})}function Qi(e,{from:t,to:n,level:o,attack:a,length:s,pan:r=0}){const l=i.createOscillator(),u=i.createGain(),c=i.createStereoPanner();l.frequency.setValueAtTime(t,e),l.frequency.exponentialRampToValueAtTime(n,e+s),u.gain.setValueAtTime(1e-4,e),u.gain.exponentialRampToValueAtTime(o,e+a),u.gain.exponentialRampToValueAtTime(1e-4,e+s),c.pan.value=r,l.connect(u),u.connect(c),c.connect(B()),l.start(e),l.stop(e+s+.02),l.addEventListener("ended",()=>{l.disconnect(),u.disconnect(),c.disconnect()})}let Xe=1;function uo(e,t,n,o,a){co(e,{type:"lowpass",from:n,q:.9,level:t,attack:.008,length:.12,pan:a}),co(e,{type:"bandpass",from:o,q:1,level:t*.42,attack:.004,length:.06,pan:a})}function Zi(e){const t=T.stepSprite&&lt.get(T.stepSprite.url);if(t){Xi(e,T.stepSprite,t);return}const n=i.currentTime,o=(e?1.35:1)*d(.8,1.1),a=Xe*d(.05,.14);Xe=-Xe;const s=e?d(.03,.045):d(.055,.085);uo(n,.55*o,d(230,300),d(650,850),a),uo(n+s,.8*o,d(320,420),d(900,1250),a)}function $i(e,t){const n=i.currentTime,o=e?1.4:1,a=d(-.3,.3);Ji(n,.12*o*(.65+t*.4),a,d(2200,2900)-t*1200,.16+t*.1);const s=Math.round(d(4,7)+t*3);for(let r=0;r<s;r++){const l=d(420,1300)*(1-t*.35);Qi(n+d(.04,.3+t*.18),{from:l,to:l*d(1.35,1.9),level:d(.02,.045)*o,attack:.004,length:d(.025,.06),pan:a+d(-.2,.2)})}zt(n+d(.22,.36),.5),ve()<.6&&zt(n+d(.38,.6),.4)}function zt(e,t=1){const n=i.createOscillator(),o=i.createGain(),a=i.createStereoPanner(),s=d(650,1900),r=d(.05,.11);n.frequency.setValueAtTime(s,e),n.frequency.exponentialRampToValueAtTime(s*d(1.5,2.4),e+r*.6),o.gain.setValueAtTime(1e-4,e),o.gain.exponentialRampToValueAtTime(d(.02,.06)*t,e+.004),o.gain.exponentialRampToValueAtTime(1e-4,e+r),a.pan.value=d(-.9,.9),n.connect(o),o.connect(a),a.connect(B()),n.start(e),n.stop(e+r+.02),n.addEventListener("ended",()=>{n.disconnect(),o.disconnect(),a.disconnect()})}function Ji(e,t,n,o,a){const s=i.createBufferSource(),r=i.createBiquadFilter(),l=i.createGain(),u=i.createStereoPanner();s.buffer=Ko(),r.type="bandpass",r.Q.value=.7,r.frequency.setValueAtTime(o,e),r.frequency.exponentialRampToValueAtTime(o*.3,e+a),l.gain.setValueAtTime(1e-4,e),l.gain.exponentialRampToValueAtTime(t,e+.018),l.gain.exponentialRampToValueAtTime(1e-4,e+a),u.pan.value=n,s.connect(r),r.connect(l),l.connect(u),u.connect(B()),s.start(e,d(0,.5),a+.05),s.addEventListener("ended",()=>{s.disconnect(),r.disconnect(),l.disconnect(),u.disconnect()});const c=i.createOscillator(),f=i.createGain();c.frequency.setValueAtTime(150,e),c.frequency.exponentialRampToValueAtTime(60,e+.16),f.gain.setValueAtTime(1e-4,e),f.gain.exponentialRampToValueAtTime(t*.7,e+.02),f.gain.exponentialRampToValueAtTime(1e-4,e+.2),c.connect(f),f.connect(u),c.start(e),c.stop(e+.22),c.addEventListener("ended",()=>{c.disconnect(),f.disconnect()})}function es(){if(!i||!T.water||i.state!=="running")return;const e=i.currentTime;e<Dn||(zt(e+.02),ve()<.35&&zt(e+d(.12,.3)),Dn=e+d(1.2,6.5))}async function Zo(e){if(!Ue.has(e)){Ue.set(e,null);try{const t=await fetch(Ee(e));Ue.set(e,await i.decodeAudioData(await t.arrayBuffer())),Wn()}catch(t){Ue.delete(e),console.warn("Failed to load level music:",t)}}}function ts(){const e=i.sampleRate*4,t=i.createBuffer(1,e,i.sampleRate),n=t.getChannelData(0);for(let o=0;o<e;o++){const a=(ve()-.5)*.05,s=ve()<6e-4?(ve()-.5)*1.6:0;n[o]=a+s}return t}function ns(){if(De)return;De=i.createBiquadFilter(),De.type="highpass",De.frequency.value=260;const e=i.createBiquadFilter();e.type="lowpass",e.frequency.value=3400,e.Q.value=.9,oe=i.createGain(),oe.gain.value=0,De.connect(e),e.connect(oe),oe.connect(B())}function Wn(){if(!i||!rn||ee||!T.music)return;const e=Ue.get(T.music.url);if(!e){Ue.has(T.music.url)||Zo(T.music.url);return}ns(),so??=ts(),ee=i.createBufferSource(),ee.buffer=e,ee.loop=!0,ee.connect(De),Me=i.createBufferSource(),Me.buffer=so,Me.loop=!0,Me.connect(De);const t=i.currentTime;oe.gain.cancelScheduledValues(t),oe.gain.setValueAtTime(0,t),oe.gain.linearRampToValueAtTime(T.music.gain??.2,t+3),ee.start(t,d(0,e.duration*.8)),Me.start(t)}function $o(){ee=Le(ee),Me=Le(Me),oe&&(oe.gain.value=0)}function os(e){if(!ee)return;const t=e>50?0:1-e/50;ee.playbackRate.setTargetAtTime(1-t*.16,i.currentTime,1.2)}function as(){const e=i.sampleRate*2,t=i.createBuffer(1,e,i.sampleRate),n=t.getChannelData(0);let o=0;for(let a=0;a<e;a++){const s=ve()*2-1;o=(o+s*.08)*.97,n[a]=s*.65+o}return t}function is(){ro??=as(),te=i.createBufferSource(),te.buffer=ro,te.loop=!0,Fe=i.createBiquadFilter(),Fe.type="bandpass",Fe.Q.value=4,Ve=i.createBiquadFilter(),Ve.type="bandpass",Ve.Q.value=6,Z=i.createGain(),Z.gain.value=0,kt=i.createStereoPanner(),te.connect(Fe),te.connect(Ve),Fe.connect(Z),Ve.connect(Z),Z.connect(kt),kt.connect(B()),te.start(),Lt=i.currentTime+d(1,3),rt=0}function Yn(){te=Le(te),Z?.disconnect(),Z=null}function ss(e){if(!i)return;if(e>50){te&&Yn();return}te||is();const t=i.currentTime;if(t<Lt)return;const n=1-e/50;if(rt<=0){rt=Math.floor(d(3,10));const u=ve()<.5?-1:1;kt.pan.setValueAtTime(u*d(.45,.95),t)}const o=Math.max(t,Lt),a=d(.03,.08),s=d(.1,.32),r=(.06+n*.14)*d(.6,1);Fe.frequency.setValueAtTime(d(700,1500),o),Ve.frequency.setValueAtTime(d(2200,4200),o),Z.gain.setValueAtTime(1e-4,o),Z.gain.linearRampToValueAtTime(r,o+a),Z.gain.exponentialRampToValueAtTime(1e-4,o+a+s),rt--;const l=rt>0?d(.04,.16):d(2.5,9)*(1-n*.6);Lt=o+a+s+l}function rs(){const e=i.currentTime,t=i.createStereoPanner();t.pan.value=d(-.9,.9);const n=i.createBiquadFilter();n.type="lowpass",n.frequency.value=d(1800,3200);const o=d(.05,.11);n.connect(t),t.connect(B());for(const[a,s]of[[1046.5,1],[2093,.35],[2637,.2]]){const r=i.createOscillator(),l=i.createGain();r.frequency.value=a,l.gain.setValueAtTime(1e-4,e),l.gain.exponentialRampToValueAtTime(o*s,e+.01),l.gain.exponentialRampToValueAtTime(1e-4,e+2.4),r.connect(l),l.connect(n),r.start(e),r.stop(e+2.5),r.addEventListener("ended",()=>{r.disconnect(),l.disconnect()})}setTimeout(()=>{n.disconnect(),t.disconnect()},2600)}let An=null,En=null,ae=null,Xn=!1,fo=!1;function ls(){const e=document.getElementById("field-hud"),t=document.createElement("div");t.className="field-sanity",t.innerHTML='<label>SANITY <meter id="sanity-meter" min="0" max="100" value="100"></meter><span id="sanity-value">100%</span></label>',ae=document.createElement("div"),ae.className="phone-prompt",ae.hidden=!0,e.append(t,ae),An=document.getElementById("sanity-meter"),En=document.getElementById("sanity-value"),ea(!1)}function jn(e){An&&(An.value=e,En.textContent=`${Math.ceil(e)}%`,En.classList.toggle("critical",e<30))}function cs(e,t){ae&&(ae.hidden=!Xn||e>an||t)}function us(){Xn=!0}function Jo(){Xn=!1,ae&&(ae.hidden=!0)}function ea(e){fo=e,ae&&(ae.textContent=fo?"Tap ANSWER to connect this line":"[ E ]  CONNECT THIS LINE")}function fs(e){jn(e)}const ta=new ei,po=new Rt,je=new ye,Ot=new P,Gt=new P,we=new ye,ds=[],ps=3,ms=x/3,hs=1.2;function vs(e,t,n){const o=new qn,a=new ti({color:16711680,transparent:!0,opacity:.15,side:Oo,depthWrite:!1}),s=3,r=x/2,l=new io(x,s),u=new io(x,s),c=new st(l,a);c.position.set(0,s/2,r),o.add(c);const f=new st(l,a);f.position.set(0,s/2,-r),f.rotation.y=Math.PI,o.add(f);const p=new st(u,a);p.position.set(r,s/2,0),p.rotation.y=-Math.PI/2,o.add(p);const v=new st(u,a);v.position.set(-r,s/2,0),v.rotation.y=Math.PI/2,o.add(v);for(const g of o.children)g.userData.ownsGeometry=!0,g.userData.ownsMaterial=!0;return o.position.set(e*x,0,t*x),o.visible=n,o}function gs(e,t,n){e.userData.border=n,e.userData.lightPanels=t.lightPanels,e.userData.phoneMeshes=t.phoneMeshes,e.userData.phonePositions=t.phonePositions,e.userData.raycastTargets=t.raycastTargets,e.userData.walls=t.walls}function ys(e,t,n,o,a){t.push(...e.walls),n.push(...e.lightPanels),o.push(...e.phonePositions),a.push(...e.raycastTargets)}function Ts(e,t,n,o,a,s,r,l,u,c,f,p=0){const v=new qn,g=Ma();e.buildChunk({cx:t,cz:n,group:v,state:g,debugMode:a,debugNormals:s,phoneSeed:p}),v.position.set(t*x,0,n*x),o.add(v),v.userData.fixtureLighting=e.createLightingContext(t,n),Da(v,v.userData.fixtureLighting);const y=vs(t,n,a);return o.add(y),r.push(y),gs(v,g,y),ys(g,l,u,c,f),v}function ws(e,t){const n=e*x,o=t*x,a=x/2;return Ot.set(n-a,0,o-a),Gt.set(n+a,3,o+a),je.min.copy(Ot),je.max.copy(Gt),ta.intersectsBox(je)}function Ss(e,t,n,o,a){const s=Math.abs(e-n),r=Math.abs(t-o);return s<=a&&r<=a}function xs(e,t,n,o,a){const s=Math.abs(e-n),r=Math.abs(t-o);return s<=a&&r<=a}function bs(e,t,n,o){const a=new Set;for(let s=e-o;s<=e+o;s++)for(let r=t-o;r<=t+o;r++){const l=Ss(s,r,e,t,n),u=ws(s,r),c=xs(s,r,e,t,o);(l||u&&c)&&a.add(`${s},${r}`)}return a}function Ms(e,t,n,o,a,s,r,l,u,c,f,p){let v=!1;for(const g of e){if(o.has(g))continue;const[y,h]=g.split(",").map(Number);o.set(g,Ts(t,y,h,n,a,s,r,l,u,c,f,p)),v=!0}return v}function tt(e,t){for(const n of t){const o=e.indexOf(n);o!==-1&&e.splice(o,1)}}function mo(e){e.isInstancedMesh&&e.dispose(),e.userData.ownsGeometry&&e.geometry.dispose(),e.userData.ownsMaterial&&e.material.dispose()}function na(e){e.traverse(mo),e.userData.border&&e.userData.border.traverse(mo)}function Ds(e,t,n,o,a,s,r,l,u){e.remove(n),o.delete(t),na(n),tt(s,n.userData.walls||[]),tt(r,n.userData.lightPanels||[]),tt(l,n.userData.phonePositions||[]),tt(u,n.userData.raycastTargets||[]),n.userData.border&&(e.remove(n.userData.border),tt(a,[n.userData.border]))}function As(e,t,n,o,a,s,r,l,u,c,f,p={}){const v=Math.floor((t.position.x+x/2)/x),g=Math.floor((t.position.z+x/2)/x),y=p.renderDist??xa,h=p.preloadDist??ba;let b=!1;t.updateMatrixWorld(),po.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),ta.setFromProjectionMatrix(po);const A=bs(v,g,y,h);b=Ms(A,e,n,o,a,s,r,l,u,c,f,p.phoneSeed??0);for(const[L,Q]of o.entries())if(!A.has(L)){const fe=new Set;Q.traverse(O=>{(O.isLine||O.isLineSegments)&&fe.add(O)});for(let O=s.length-1;O>=0;O--)fe.has(s[O])&&s.splice(O,1);Ds(n,L,Q,o,r,l,u,c,f),b=!0}return{changed:b,playerChunkX:v,playerChunkZ:g}}function oa(e,t){return`${e},${t}`}function me(e,t){return Math.floor(e/t)}function Es(e,t,n,o){const a=oa(t,n);let s=e.cells.get(a);s||(s=[],e.cells.set(a,s)),s.push(o)}function Ps(e=ms){return{cellSize:e,cells:new Map}}function aa(e,t){e.cells.clear();for(const n of t){const o=n.userData.worldBox,a=me(o.min.x,e.cellSize),s=me(o.max.x,e.cellSize),r=me(o.min.z,e.cellSize),l=me(o.max.z,e.cellSize);for(let u=a;u<=s;u++)for(let c=r;c<=l;c++)Es(e,u,c,n)}}function Kn(e,t,n=[]){n.length=0;const o=new Set,a=me(t.min.x,e.cellSize),s=me(t.max.x,e.cellSize),r=me(t.min.z,e.cellSize),l=me(t.max.z,e.cellSize);for(let u=a;u<=s;u++)for(let c=r;c<=l;c++){const f=e.cells.get(oa(u,c));if(f)for(const p of f)o.has(p)||(o.add(p),n.push(p))}return n}function Cs(e,t,n,o,a,s=[],r=0,l=ps){return Ot.set(Math.min(t,o),r,Math.min(n,a)),Gt.set(Math.max(t,o),l,Math.max(n,a)),je.min.copy(Ot),je.max.copy(Gt),Kn(e,je,s)}function Qn(e,t,n,o,a,s=null,r=hs){const l=n-e,u=o-t,c=Math.hypot(l,u);if(c<.01)return!0;const f=l/c,p=u/c,v=s?Cs(s,e,t,n,o,ds,Math.max(0,r-1.7),r+1.6):a;for(const g of v){if(we.copy(g.userData.worldBox),we.max.y<r-.15||we.min.y>r+.25)continue;const y=we.min.x,h=we.max.x,b=we.min.z,A=we.max.z;let L=0,Q=c;if(Math.abs(f)>1e-4){const fe=(y-e)/f,O=(h-e)/f;L=Math.max(L,Math.min(fe,O)),Q=Math.min(Q,Math.max(fe,O))}else if(e<y||e>h)continue;if(Math.abs(p)>1e-4){const fe=(b-t)/p,O=(A-t)/p;L=Math.max(L,Math.min(fe,O)),Q=Math.min(Q,Math.max(fe,O))}else if(t<b||t>A)continue;if(L<=Q&&L<c&&Q>0)return!1}return!0}const ia=2.2,bt=new ye,Mt=new P,hn=new P;function Rs(e){return/Leg/.test(e)?"legs":/LeftArm|LeftFinger|LeftHand/.test(e)?"leftArm":/RightArm|RightFinger/.test(e)?"rightArm":/Head/.test(e)?"head":"torso"}function ks(e){e.updateMatrixWorld(!0),bt.setFromObject(e,!0),bt.getSize(Mt),bt.getCenter(hn);const t=ia/Mt.y,n=new Rt().makeScale(t,t,t);n.multiply(new Rt().makeTranslation(-hn.x,-bt.min.y,-hn.z));const o=new ni({uniforms:Fo.clone(dn.uniforms),vertexShader:dn.vertexShader,fragmentShader:dn.fragmentShader,side:Oo}),a=new qn,s=[];return e.traverse(r=>{if(!r.isMesh)return;const l=r.geometry.clone();l.applyMatrix4(new Rt().multiplyMatrices(n,r.matrixWorld));const u=new st(l,o);u.name=r.name,u.castShadow=!0,l.computeBoundingSphere(),l.boundingSphere.radius+=.4,a.add(u),s.push({mesh:u,region:Rs(r.name),rest:Float32Array.from(l.attributes.position.array)})}),a.userData.parts=s,a.userData.distortionMaterial=o,a.userData.halfWidth=Math.hypot(Mt.x*t/2,Mt.z*t/2)+.4,a.userData.animation="idle",a.userData.walkBlend=0,a.userData.stride=0,a.visible=!1,a}function Ls(e,t,n,o){const{mesh:a,region:s,rest:r}=e,l=a.geometry.attributes.position,u=s==="leftArm"||s==="rightArm",f=(s==="leftArm"?1:-1)*(Math.sin(n)*.13*o+Math.sin(t*1.2)*.016),p=Math.sin(t*.72)*.09,v=Math.sin(t*1.2)*.012;for(let g=0;g<l.count;g++){let y=r[g*3],h=r[g*3+1],b=r[g*3+2];if(u){const L=h-1.84;h=1.84+L*Math.cos(f)-b*Math.sin(f),b=L*Math.sin(f)+b*Math.cos(f)}else if(s==="legs"){const A=Ie.clamp(1-h/1.04,0,1),L=n+(y<-.055?0:Math.PI);b+=Math.sin(L)*.21*A*o,h+=Math.max(0,Math.cos(L))*.1*A*o}else if(s==="head"){const A=h-1.88;y=y*Math.cos(p)-A*Math.sin(p),h=1.88+r[g*3]*Math.sin(p)+A*Math.cos(p)}y+=v*Ie.clamp(h/ia,0,1),l.setXYZ(g,y,Math.max(0,h),b)}l.needsUpdate=!0,a.geometry.computeVertexNormals()}function Is(e,t,n,o){const a=e.userData;a.walkBlend=Ie.damp(a.walkBlend,o>0?1:0,7,n),a.stride+=o*n*9,a.animation=o>0?"walk":"idle";for(const s of a.parts)Ls(s,t,a.stride,a.walkBlend);a.distortionMaterial.uniforms.time.value=t}const ho=La,Bs=8e3;let q=null,ft=!1,It=!1,ct=0,Ut=0,Pn=0,Cn=0;const _s=new P,Ns=new ye,Rn=new P,Fs=new ye,Vs=new P,zs=[],Be=new P,Os=new P(0,1,0);function Gs(e=[]){qt(e),It=!1,ct=0,Ut=0,Pn=0,Cn=0}function kn(e,t,n,o,a){const r=n+.3,l=e-r,u=e+r,c=t-r,f=t+r,p=a?Kn(a,Fs.setFromCenterAndSize(Rn.set(e,1.5,t),Vs.set(r*2,3,r*2)),zs):o;for(const v of p){const g=v.userData.worldBox??Ns.setFromObject(v);if(u>g.min.x&&l<g.max.x&&f>g.min.z&&c<g.max.z)return!0}return!1}function sa(e,t,n,o,a){a.forEach(s=>{s&&s.userData.darknessUniforms&&(s.userData.darknessUniforms.entityWorldPos.value.copy(e),s.userData.darknessUniforms.entityVisible.value=t?1:0,s.userData.darknessUniforms.darknessRadius.value=n,s.userData.darknessUniforms.darknessIntensity.value=o)})}function qt(e){q&&(q.visible=!1),ft=!1,sa(_s,!1,0,0,e)}function Us(e,t,n,o,a,s,r,l){q||(q=ks(n)),q.parent!==a&&a.add(q);const u=o.position;for(let c=0;c<24;c++){if(o.getWorldDirection(Be),Be.y=0,Be.lengthSq()<.001)return!1;Be.normalize().applyAxisAngle(Os,d(-.45,.45));const f=d(e,t),p=u.x+Be.x*f,v=u.z+Be.z*f;if(Qn(u.x,u.z,p,v,s,r)&&!kn(p,v,q.userData.halfWidth,s,r))return q.position.set(p,l?l(p,v):0,v),q.rotation.set(0,Math.atan2(u.x-p,u.z-v),0),q.userData.walkBlend=0,q.userData.stride=0,q.visible=!0,ft=!0,!0}return!1}function vo(e,t,n,o,a,s,r,l){const u=o.position,c=q,f=u.x-c.position.x,p=u.z-c.position.z,v=Math.hypot(f,p);if(v<bn||!Qn(u.x,u.z,c.position.x,c.position.z,a,r)||kn(c.position.x,c.position.z,c.userData.halfWidth,a,r)){qt(s);return}let g=e-Ut>1800?.35+n*.5:0;const y=Math.min(g*t,Math.max(0,v-bn-.1)),h=c.position.x+f/v*y,b=c.position.z+p/v*y;y===0||kn(h,b,c.userData.halfWidth,a,r)?g=0:(c.position.x=h,c.position.z=b,l&&(c.position.y=l(h,b))),c.rotation.set(0,Math.atan2(f,p),0),Is(c,e/1e3,t,g),c.userData.distortionMaterial.uniforms.glitchIntensity.value=.3+n*.4,Rn.set(c.position.x,c.position.y+1,c.position.z),sa(Rn,!0,4+n*3,.5+n*.4,s)}function qs(e,t,n,o,a,s,r,l,u,c=performance.now(),f=null){if(!e||!t||!r)return;const p=u>=0?he[u]:l,v=Ie.clamp((c-Cn)/1e3,0,.1);if(Cn=c,p>ho){ft&&qt(s),It=!1;return}It||(It=!0,ct=c+Bs);const g=Ie.clamp(1-p/ho,0,1);if(ft){c-Ut>=Pn?qt(s):vo(c,v,g,t,o,s,a,f),ft||(ct=c+d(1e4,18e3)*(1-g*.55));return}if(c<ct)return;ct=c+d(3e3,5e3);const y=bn+3+(1-g)*4;Us(y,y+10,e,t,n,o,a,f)&&(Ut=c,Pn=d(6e3,9e3)+g*3e3,vo(c,0,g,t,o,s,a,f))}let Ht=!1,Wt=!1,Yt=!1,Xt=!1,jt=!1,Kt=!1,Je={x:0,y:0},dt=!1,Se=null,xe=null,Dt={x:0,y:0},go=!1,yo=!1,vn=!0,To=!1,wo=null;function Hs(){return{moveForward:Ht,moveBackward:Wt,moveLeft:Yt,moveRight:Xt,sprint:jt}}function Ws(){return Je}function Ys(){return dt}function ge(){return Kt}function mt(){jt=!1,Se=null,xe=null,Ht=!1,Wt=!1,Yt=!1,Xt=!1,Je={x:0,y:0},dt=!1}function Xs(){return Kt=window.matchMedia("(pointer: coarse)").matches||/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent),Kt}function js(e,t,n,o){go||(go=!0,document.addEventListener("keydown",a=>{a.target.closest("input, select, button")||((a.code==="ShiftLeft"||a.code==="ShiftRight")&&(jt=!0),a.code==="KeyF"&&!a.repeat&&o?.(),(a.code==="KeyW"||a.code==="ArrowUp")&&(Ht=!0),a.code==="KeyA"&&(Yt=!0),a.code==="KeyS"&&(Wt=!0),a.code==="KeyD"&&(Xt=!0),a.code==="KeyO"&&e&&e(),a.code==="KeyN"&&t&&t(-1),a.code==="KeyM"&&t&&t(1),a.code==="KeyE"&&!a.repeat&&n&&n())}),document.addEventListener("keyup",a=>{(a.code==="ShiftLeft"||a.code==="ShiftRight")&&(jt=!1),(a.code==="KeyW"||a.code==="ArrowUp")&&(Ht=!1),a.code==="KeyA"&&(Yt=!1),a.code==="KeyS"&&(Wt=!1),a.code==="KeyD"&&(Xt=!1)}))}function Ks(e,t,n){yo||(yo=!0,globalThis.addEventListener("blur",mt),document.addEventListener("pointerlockchange",()=>{mt(),vn=!0}),e.domElement.addEventListener("mousedown",()=>{Kt||e.domElement.requestPointerLock()?.catch(o=>console.warn("Mouse capture unavailable.",o)),n&&n()}),document.addEventListener("mousemove",o=>{if(document.pointerLockElement===e.domElement){if(vn){vn=!1;return}t.rotation.order="YXZ",t.rotation.y-=o.movementX*.002*Y.sensitivity,t.rotation.x-=o.movementY*.002*Y.sensitivity,t.rotation.x=Math.max(-Math.PI/2,Math.min(Math.PI/2,t.rotation.x))}}))}function Qs(e,t,n){const o=document.getElementById("touch-controls"),a=document.getElementById("joystick-zone"),s=document.getElementById("joystick-stick"),r=document.getElementById("joystick-base"),l=document.getElementById("look-zone");if(!o||(o.classList.add("active"),To))return;To=!0;const c=r.getBoundingClientRect().width/2-25;wo=()=>{t&&t()},document.addEventListener("touchstart",wo,{once:!0}),a.addEventListener("touchstart",y=>{if(y.preventDefault(),Se!==null)return;const h=y.changedTouches[0];Se=h.identifier,dt=!0,s.classList.add("active"),So(h.clientX,h.clientY,r,s,c)},{passive:!1}),a.addEventListener("touchmove",y=>{y.preventDefault();for(const h of y.changedTouches)if(h.identifier===Se){So(h.clientX,h.clientY,r,s,c);break}},{passive:!1}),a.addEventListener("touchend",y=>{for(const h of y.changedTouches)if(h.identifier===Se){Se=null,dt=!1,Je={x:0,y:0},s.classList.remove("active"),s.style.transform="translate(-50%, -50%)";break}}),a.addEventListener("touchcancel",()=>{Se=null,dt=!1,Je={x:0,y:0},s.classList.remove("active"),s.style.transform="translate(-50%, -50%)"});let f={x:0,y:0},p=0;const v=15,g=300;l.addEventListener("touchstart",y=>{if(y.preventDefault(),xe!==null)return;const h=y.changedTouches[0];xe=h.identifier,Dt={x:h.clientX,y:h.clientY},f={x:h.clientX,y:h.clientY},p=Date.now()},{passive:!1}),l.addEventListener("touchmove",y=>{y.preventDefault();for(const h of y.changedTouches)if(h.identifier===xe){const b=h.clientX-Dt.x,A=h.clientY-Dt.y;e&&(e.rotation.order="YXZ",e.rotation.y-=b*.003,e.rotation.x-=A*.003,e.rotation.x=Math.max(-Math.PI/2,Math.min(Math.PI/2,e.rotation.x))),Dt={x:h.clientX,y:h.clientY};break}},{passive:!1}),l.addEventListener("touchend",y=>{for(const h of y.changedTouches)if(h.identifier===xe){const b=h.clientX-f.x,A=h.clientY-f.y,L=Math.hypot(b,A),Q=Date.now()-p;L<v&&Q<g&&n&&n(h.clientX,h.clientY),xe=null;break}}),l.addEventListener("touchcancel",()=>{xe=null})}function So(e,t,n,o,a){const s=n.getBoundingClientRect(),r=s.left+s.width/2,l=s.top+s.height/2;let u=e-r,c=t-l;const f=Math.hypot(u,c);f>a&&(u=u/f*a,c=c/f*a),o.style.transform=`translate(calc(-50% + ${u}px), calc(-50% + ${c}px))`,Je.x=u/a,Je.y=c/a}let W,m,D,j,ra,Ae=null,ne=null,E=null,Ke=-1,V=null,ht=-1;const Qt=new P,Ln=new Map,yt=Ps();let et=[],Zn=[],$n=[],Zt=[],I=100,N=!1,ie=!1,Jn=[],eo=[],_=-1,pe=1/0,ce=!1,ue=!1,gn=Ia(Oa),S=null,In=null,pt=null,se=null,w=_o(),J=!0,to=!1,$=null,yn=0,Bt=0,Bn=0,$t=null,qe=0,vt=0,no=0;const la=1.7,Zs=3.6,$s=6.6,Jt=80,Js=85,_e={sanity:100,elapsed:0,camera:null,waterDepth:0,speed:0},_n=[],Tn=new P;function Nn(){return S?.player?.eyeHeight??la}const xo=new ci,nt=new ye,At=new P,wn=new ye,bo=new ye,ot=new P,at=new P,er=[],Mo=new Go,X=new P,Et=new P,Pt=new P,Do=new P,Ne=new P,tr=new Go;let en=null,ca=null,Qe=null,cn=null,tn=null,Tt=null,Sn=0,xn=performance.now(),Ao=0,C=null,le=ua(),Eo=performance.now();const Fn=new Map,oo=new URLSearchParams(window.location.search).has("profile"),Po=.18,it={desktop:{audioProximityInterval:150,bloom:!0,postEffects:!0,preloadDist:4,reflections:!0,renderDist:2,renderScale:1,shadows:!0},mobile:{audioProximityInterval:200,bloom:!1,postEffects:!0,preloadDist:3,reflections:!1,renderDist:2,renderScale:.85,shadows:!0},low:{audioProximityInterval:250,bloom:!1,postEffects:!1,preloadDist:2,reflections:!1,renderDist:1,renderScale:.75,shadows:!1}};function ua(){return{chunkX:Number.NaN,chunkZ:Number.NaN,pitch:Number.NaN,yaw:Number.NaN}}function fa(e){const t=new URLSearchParams(window.location.search).get("quality")||Y.quality,n=window.matchMedia("(prefers-reduced-motion: reduce)").matches,a=(navigator.connection??navigator.mozConnection??navigator.webkitConnection)?.saveData===!0;return t&&it[t]?it[t]:n||a?it.low:e?it.mobile:it.desktop}function Co(e,t){return Number.isFinite(t)?Math.abs(Math.atan2(Math.sin(e-t),Math.cos(e-t))):1/0}function nr(){const e=Math.floor((m.position.x+x/2)/x),t=Math.floor((m.position.z+x/2)/x);return e!==le.chunkX||t!==le.chunkZ||Co(m.rotation.y,le.yaw)>=Po||Co(m.rotation.x,le.pitch)>=Po}function or(){le.chunkX=Math.floor((m.position.x+x/2)/x),le.chunkZ=Math.floor((m.position.z+x/2)/x),le.yaw=m.rotation.y,le.pitch=m.rotation.x}function da(){le=ua()}function nn(){return oo||ie?performance.now():0}function on(e,t){if(t<=0)return;const n=performance.now()-t,o=Fn.get(e)??{average:n,samples:0};o.average=o.samples===0?n:o.average*.9+n*.1,o.samples++,Fn.set(e,o)}function ar(e){const t=qe+.9;At.set(e.x,t,e.z),nt.setFromCenterAndSize(At,at.set(wt*2,1.65,wt*2));const n=Kn(yt,nt,er);for(const o of n)wn.copy(o.userData.worldBox),nt.intersectsBox(wn)&&(bo.copy(nt).intersect(wn),bo.getSize(ot),at.copy(o.userData.worldCenter),ot.x<ot.z?e.x+=(e.x>at.x?1:-1)*ot.x:e.z+=(e.z>at.z?1:-1)*ot.z,At.set(e.x,t,e.z),nt.setFromCenterAndSize(At,at.set(wt*2,1.65,wt*2)))}function ir(){ie=!ie,Jn.forEach(e=>{e.visible=ie}),eo.forEach(e=>{e.visible=ie}),ie||(_=-1)}function sr(e){ie&&(_===-1?_=0:(_+=e,_<0&&(_=he.length-1),_>=he.length&&(_=0)),I=he[_])}function Vn(){if(!N||J||ce||ue||w.elapsed<Bn||(zn(),!$||pe>an)||!Ua(w,$))return;_i();const e=S.copy.transmissions??qa;Gn(e[w.calls.size-1],9),I=Ha(I,w.calls.size),Bn=w.elapsed+3,w.calls.size===Wa&&(ce=!0,Ii(),qo(ut),V.enabled=!0,ht=performance.now()+3500),zn()}function zn(){$=null,pe=1/0,_n.length=0;for(const e of $n){if(w.calls.has(za(e)))continue;_n.push(e);const t=m.position.distanceTo(e);t<pe&&($=e,pe=t)}$&&pe<=an&&!Qn(m.position.x,m.position.z,$.x,$.z,et,yt,m.position.y)&&(pe=1/0)}function rr(e,t){if(!m||!D||Zt.length===0)return!1;const n=D.domElement.getBoundingClientRect(),o=(e-n.left)/n.width*2-1,a=-((t-n.top)/n.height)*2+1;Mo.set(o,a),xo.setFromCamera(Mo,m);const s=xo.intersectObjects(Zt,!1);return s.length>0&&s[0].distance<=an?(Vn(),!0):!1}function lr(){N=!1,J=!0,clearTimeout($t),No(),sn(!1),en.style.display="none",cn.style.display="none",Tt?.classList.remove("active"),tn.style.display="grid",document.title="Backrooms",In?.showSelection(),document.pointerLockElement&&document.exitPointerLock(),N=!1,ce=!1,ue=!1,I=100,ht=-1,Wo(),m&&(m.position.set(0,la,0),m.rotation.set(0,0,0),m.fov=Jt,m.updateProjectionMatrix()),mt(),Qt.set(0,0,0),pa(),Jo(),V&&(V.enabled=!1,V.uniforms.fadeAmount.value=0),E&&(E.enabled=!1,E.uniforms.eyeOpen.value=0,E.uniforms.blurAmount.value=1,E.uniforms.effectOpacity.value=1),mr(),Sa(),Gs(ma())}function pa(){qe=0,vt=0,no=0}function ma(){return S?S.getDarkenableMaterials():[]}let _t=null;function ha(){Ta();const e=Ui(N&&!J,I,_);N&&(_t=setTimeout(ha,e||d(12e3,25e3)))}let Nt=null;function va(){wa(),Vi(N&&!J);const e=d(8e3,25e3);Nt=setTimeout(va,e)}function ga(){requestAnimationFrame(ga);const e=Math.min(ra.getDelta(),.05);N&&(hr(),J||(!ce&&!ue&&(gr(e,ge()),Tr(e)),jn(I),wr(),xr(),yn+=e,yn>.1&&(yn=0,Fa(w,cr(),ur()))),S.beforeRender?.(D,W,m,C),j.render())}function cr(){if(!$)return 1/0;const e=m.position.distanceTo($);return e<=He?e:1/0}function ur(){if(!$)return"";Tn.subVectors($,m.position);const e=Math.atan2(Tn.x,-Tn.z)+m.rotation.y,t=Math.atan2(Math.sin(e),Math.cos(e));return Math.abs(t)<.5?"AHEAD":Math.abs(t)>2.5?"BEHIND":t>0?"RIGHT":"LEFT"}function Ct(){!N||J||ce||ue||(J=!0,mt(),to=!1,Qt.set(0,0,0),Yo(),Un("pause",w),sn(!1),Tt?.classList.remove("active"),document.pointerLockElement&&document.exitPointerLock())}function fr(){if(N){if(Ye(),!ge()){D.domElement.requestPointerLock()?.catch(()=>Gn("Click the room to capture your mouse."));return}ao()}}function ao(){N&&(w.elapsed===0&&(Ke=performance.now()),J=!1,document.activeElement?.blur(),No(),sn(!0,ge()),ge()&&Tt?.classList.add("active"),Ye())}function Ro(){N&&!J&&w.battery>2&&(w.flashlight=!w.flashlight)}function ya(){Fi(Y.volume),C=fa(ge()),Ft(),D&&(D.shadowMap.enabled=C.shadows!==!1),se&&(se.castShadow=C.shadows!==!1),Ae&&(Ae.enabled=C.bloom),ne&&(ne.enabled=C.postEffects&&Y.motion),da()}function dr(){const e=ue?"lost":"escaped";N=!1,J=!0,clearTimeout($t),Sa(),mt(),Wo(),Jo(),sn(!1),Tt?.classList.remove("active"),cn.style.display="none",document.pointerLockElement&&document.exitPointerLock(),Un(e,w)}async function Rr(e=gn,t=null){tn||pr(),In=t??In,Si(),Ye();const[n]=await Promise.all([Ba(e),Aa()]);gn=e,S=n,_a(n.copy),Hi(n.audio),tn.style.display="none",en.style.display=oo?"block":"none",document.title=`Backrooms - ${gn.detailTitle}`,ce=!1,ue=!1,J=!0,w=_o(),Bn=0,pe=1/0,Bt=0,I=100,pa();const o=!!(D&&j&&V),a=Xs();if(C=fa(a),a||(cn.style.display="block"),o){Lo(S),Ft(),D.shadowMap.enabled=C.shadows!==!1,se&&(se.castShadow=C.shadows!==!1),Ae&&(Ae.enabled=C.bloom),ne&&(ne.enabled=C.postEffects&&Y.motion),m.fov=S.player?.fov??Jt,m.updateProjectionMatrix(),m.position.set(0,Nn(),0),m.rotation.set(0,S.spawnYaw??0,0),E.uniforms.eyeOpen.value=0,E.uniforms.blurAmount.value=1,E.uniforms.effectOpacity.value=1,E.enabled=!0,Ke=performance.now(),V.enabled=!1,V.uniforms.fadeAmount.value=0,Ye(),Bi(),N=!0,On(!0),ko();return}W=new oi,m=new ai(S.player?.fov??Jt,window.innerWidth/window.innerHeight,.1,400),m.position.set(0,Nn(),0),m.rotation.set(0,S.spawnYaw??0,0),D=new ii({antialias:!1,powerPreference:"high-performance"}),Ft(),D.toneMapping=Vo,D.shadowMap.enabled=C.shadows!==!1,D.shadowMap.type=si,document.body.append(D.domElement),j=new pi(D),j.addPass(new mi(W,m)),Ae=new hi(tr.set(window.innerWidth,window.innerHeight),.4,.5,.7),Ae.enabled=C.bloom,j.addPass(Ae),ne=new fn(yi),ne.enabled=C.postEffects&&Y.motion,j.addPass(ne),E=new fn(wi),E.uniforms.eyeOpen.value=0,E.uniforms.blurAmount.value=1,E.uniforms.effectOpacity.value=1,j.addPass(E),V=new fn(Ti),V.uniforms.fadeAmount.value=0,V.enabled=!1,j.addPass(V),j.addPass(new gi),Ke=performance.now(),ra=new ui,pt=new ri,W.add(pt),Lo(S),W.add(m),se=Ea(m),se.castShadow=C.shadows!==!1,se.color.setHex(S.environment.torchColor??Io),ls(),js(ir,sr,Vn,Ro),Ks(D,m,Ye),Di(),Ri(),Na({resume:fr,leave:lr,pause:Ct,torch:Ro,answer:Vn,sprint:s=>{to=s},settings:ya}),document.addEventListener("pointerlockchange",()=>{document.pointerLockElement===D.domElement?ao():Ct()}),document.addEventListener("visibilitychange",()=>{document.hidden&&Ct()}),globalThis.addEventListener("blur",Ct),globalThis.addEventListener("resize",()=>{m.aspect=window.innerWidth/window.innerHeight,m.updateProjectionMatrix(),Ft(),fs(I)}),N=!0,On(!0),ko(),ga()}function ko(){clearTimeout($t),$t=setTimeout(()=>{N&&(us(),jn(I),ea(ge()))},Bo*1e3),ge()&&Qs(m,Ye,rr),ya(),va(),ha(),Gn(S.copy.arrival,12),ge()?ao():(Un("ready",w),Yo())}function pr(){en=document.getElementById("fps-counter"),ca=document.getElementById("fps-val"),Qe=document.createElement("div"),Qe.style.display="none",en.append(Qe),cn=document.getElementById("crosshair"),tn=document.getElementById("start-screen"),Tt=document.getElementById("touch-controls")}function Ft(){if(!D)return;const e=Math.min(window.devicePixelRatio*C.renderScale,1);D.setPixelRatio(e),D.setSize(window.innerWidth,window.innerHeight),j&&(j.setPixelRatio?.(e),j.setSize(window.innerWidth,window.innerHeight))}function mr(){if(W){for(const[e,t]of Ln.entries())W.remove(t),t.userData.border&&W.remove(t.userData.border),Ln.delete(e),na(t);et=[],Zn=[],$n=[],Zt=[],eo=[],Jn=[],aa(yt,et),da()}}function Ta(){_t&&(clearTimeout(_t),_t=null)}function wa(){Nt&&(clearTimeout(Nt),Nt=null)}function Sa(){Ta(),wa()}function hr(){Sn++;const e=performance.now();e>=xn+1e3&&(ca.textContent=String(Math.round(Sn*1e3/(e-xn))),Sn=0,xn=e,vr(e))}function vr(e){if(!Qe)return;const t=oo||ie;Qe.style.display=t?"block":"none",!(!t||e<Eo+1e3)&&(Qe.textContent=[...Fn.entries()].map(([n,o])=>`${n}: ${o.average.toFixed(1)}ms`).join(" | "),Eo=e)}function gr(e,t){X.set(0,0,0);const{moveForward:n,moveBackward:o,moveLeft:a,moveRight:s,sprint:r}=Hs();if(n&&(X.z-=1),o&&(X.z+=1),a&&(X.x-=1),s&&(X.x+=1),t&&Ys()){const A=Ws();X.x+=A.x,X.z+=A.y}X.lengthSq()>1&&X.normalize();const l=Va(w,e,X.lengthSq()>.01,r||to),u=S.player?.walkSpeed??Zs,c=S.player?.sprintSpeed??$s,f=(l?c:u)*(1-Math.min(.5,vt*.5));Et.set(0,0,-1).applyQuaternion(m.quaternion),Et.y=0,Et.normalize(),Pt.set(1,0,0).applyQuaternion(m.quaternion),Pt.y=0,Pt.normalize(),Do.copy(Et).multiplyScalar(-X.z).addScaledVector(Pt,X.x),Qt.lerp(Do.multiplyScalar(f),1-Math.exp(-12*e)),Ne.copy(m.position).addScaledVector(Qt,e),Ne.y=Nn(),ar(Ne);const p=Math.hypot(Ne.x-m.position.x,Ne.z-m.position.z);w.distance+=p,Bt+=p;const v=S.audio?.stride;Bt>(l?v?.sprint??2.1:v?.walk??1.65)&&(Ni(l,vt),Bt=0),m.position.copy(Ne),no=e>0?p/e:0,yr(e),Y.motion&&p>.001&&(m.position.y+=Math.sin(w.distance*3.6)*(l?.045:.018));const g=S.player?.fov??Jt,y=S.player?.sprintFov??Js,h=Y.motion&&l?y:g;Math.abs(m.fov-h)>.01&&(m.fov=Ie.lerp(m.fov,h,1-Math.exp(-e*6)),m.updateProjectionMatrix());const b=S.environment.torchIntensity??Ca;se.intensity=w.flashlight?b*Math.min(1,w.battery/12):0}function yr(e){const t=S.ground;if(!t)return;const n=t.heightAt(m.position.x,m.position.z,qe);qe=Ie.damp(qe,n,t.damp??11,e),vt=Math.max(0,t.waterLevel-n),m.position.y+=qe}function Tr(e){_!==-1||Y.difficulty==="explore"||(I=Ga(I,e),I<=0&&!ue&&!ce&&(ue=!0,qo(ut),V&&(V.enabled=!0,ht=performance.now())))}function wr(){const e=nn();Mi(I,_),Oi(I,_),es(),on("audio fx",e),On(!1),Sr(performance.now()),cs(pe,ce);const t=nn();qs(Ra(),m,W,et,yt,ma(),N,Y.difficulty==="explore"?100:I,Y.difficulty==="explore"?-1:_,w.elapsed*1e3,S.ground?.heightAt),on("entity",t),_e.sanity=_>=0?he[_]:I,_e.elapsed=w.elapsed,_e.camera=m,_e.waterDepth=vt,_e.speed=no,S.update?.(_e),ne&&(ne.uniforms.time.value=w.elapsed,ne.uniforms.sanity.value=Y.motion?I/100:1)}function On(e){if(!e&&!nr())return;const t=nn();As(S,m,W,Ln,ie,Jn,eo,et,Zn,$n,Zt,{...C,phoneSeed:w.phoneSeed}).changed&&aa(yt,et),or(),on("chunk",t)}function Sr(e){if(e-Ao<C.audioProximityInterval)return;const t=nn();ki(m,Zn),zn(),ce||Li(m,_n),Ao=e,on("proximity",t)}function xr(){br(),Dr()}function br(){if(!E||Ke<0)return;const e=(performance.now()-Ke)/1e3,t=Math.min(e/Bo,1),n=Mr(t),o=t>.7?1-(t-.7)/.3:1;E.uniforms.eyeOpen.value=n,E.uniforms.blurAmount.value=Math.max(0,1-t*1.5)*o,E.uniforms.effectOpacity.value=o,t>=1&&(E.enabled=!1,Ke=-1)}function Mr(e){if(e<.12)return Math.sin(e/.12*Math.PI)*.2;if(e<.25){const t=(e-.12)/.13;return Math.sin(t*Math.PI)*.35}if(e<.45){const t=(e-.25)/.2;return .25+Math.sin(t*Math.PI)*.35}return e<.85?.5+(1-(1-(e-.45)/.4)**3)*.5:1}function Dr(){if(!V||ht<0)return;const e=Math.max(0,(performance.now()-ht)/1e3),t=ue?ut+ka:ut,n=Math.min(e/ut,1);V.uniforms.fadeAmount.value=n**2,e>=t&&dr()}function Lo(e){if(!W)return;const{environment:t}=e;W.background=new zo(t.background),W.fog=new li(t.fogColor,t.fogDensity),D.toneMappingExposure=t.exposure??1.15,Pa(t.fixtureLight?.color),se?.color.setHex(t.torchColor??Io),pt&&(pt.color.setHex(t.ambientColor),pt.intensity=t.ambientIntensity)}export{Rr as initGame};
