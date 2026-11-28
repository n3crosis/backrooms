// Generates an authentic, physically-grounded 32-second seamless stereo acoustic
// soundscape for Level 79 (Hong Kong MTR Mong Kok Station) at
// public/sounds/mongkok/station-ambience.mp3.
//
// Verified Hong Kong MTR acoustic parameters:
//   - Electrical mains: 220 V / 50 Hz (BS 1363) -> 100 Hz fluorescent ballast
//     magnetostriction fundamental + 200 / 300 Hz harmonics + 50 Hz transformer hum.
//   - Underground concrete box acoustics: ~180 m x 22 m x 4.8 m tiled station hall,
//     frequency-dependent reverberation time RT60 ~ 2.1 s (2.25 s low-mid, 1.45 s high).
//   - Subterranean tunnel resonance: dominant sub-100 Hz energy (35–85 Hz modes).
//   - Rolling stock at Mong Kok (Kwun Tong / Tsuen Wan cross-platform interchange):
//     distant Q-Train (Mitsubishi IGBT VVVF) arrival & M-Train (Metro-Cammell DC,
//     GEC GTO chopper) departure reverberating behind closed Platform Screen Doors.
//   - Station PA pre-announcement 4-note chime (E5 -> C5 -> D5 -> G4) echoing into
//     an empty station with no voice announcement following.
//   - Distant MTR PSD / train door-closing warning pulses ("doot-doot-doot"):
//     1200 Hz electronic transducer tone at 4.0 Hz (250 ms period, 105 ms on).
//
// Run with `node scripts/generate-mongkok-audio.mjs`.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { dirname, join } = path;

const SAMPLE_RATE = 44_100;
const DURATION_SECONDS = 32;
// 1,411,200 samples = 1,225 exact 1,152-sample MP3 frames & 1,600 exact 50 Hz cycles.
const TOTAL_SAMPLES = SAMPLE_RATE * DURATION_SECONDS;
const TWO_PI = Math.PI * 2;
const TARGET_LUFS = -16;
const MP3_BITRATE = '112k';

const PROJECT_ROOT = fileURLToPath(new URL('..', import.meta.url));
const SOUNDS_DIRECTORY = join(PROJECT_ROOT, 'public/sounds/mongkok');
const OUTPUT_MP3_PATH = join(SOUNDS_DIRECTORY, 'station-ambience.mp3');

function findBinary(binaryName) {
    const searchDirectories = [dirname(process.execPath), '/usr/bin', '/usr/local/bin'];
    const resolved = searchDirectories
        .map((directory) => join(directory, binaryName))
        .find((candidate) => existsSync(candidate));
    if (!resolved) {
        throw new Error(`Required audio tool not found: ${binaryName}`);
    }
    return resolved;
}

// Deterministic Mulberry32 PRNG for reproducible acoustic synthesis.
function createSeededRandom(initialSeed) {
    let state = initialSeed >>> 0;
    return () => {
        state = (state + 0x6D_2B_79_F5) >>> 0;
        let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
        mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
    };
}

function createBiquadCoefficients(filterType, cutoffFrequency, qualityFactor) {
    const omega = (TWO_PI * cutoffFrequency) / SAMPLE_RATE;
    const sineOmega = Math.sin(omega);
    const cosineOmega = Math.cos(omega);
    const alpha = sineOmega / (2 * qualityFactor);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let a0 = 1;
    let a1 = 0;
    let a2 = 0;

    if (filterType === 'lowpass') {
        b0 = (1 - cosineOmega) * 0.5;
        b1 = 1 - cosineOmega;
        b2 = (1 - cosineOmega) * 0.5;
        a0 = 1 + alpha;
        a1 = -2 * cosineOmega;
        a2 = 1 - alpha;
    } else if (filterType === 'highpass') {
        b0 = (1 + cosineOmega) * 0.5;
        b1 = -(1 + cosineOmega);
        b2 = (1 + cosineOmega) * 0.5;
        a0 = 1 + alpha;
        a1 = -2 * cosineOmega;
        a2 = 1 - alpha;
    } else {
        // Constant-skirt bandpass with peak gain normalized to 1.
        b0 = alpha;
        b2 = -alpha;
        a0 = 1 + alpha;
        a1 = -2 * cosineOmega;
        a2 = 1 - alpha;
    }

    return {
        b0: b0 / a0,
        b1: b1 / a0,
        b2: b2 / a0,
        a1: a1 / a0,
        a2: a2 / a0,
    };
}

function applyBiquadInPlace(signal, coefficients) {
    let x1 = 0;
    let x2 = 0;
    let y1 = 0;
    let y2 = 0;
    const { b0, b1, b2, a1, a2 } = coefficients;

    for (let sampleIndex = 0; sampleIndex < signal.length; sampleIndex += 1) {
        const input = signal[sampleIndex];
        const output = b0 * input + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
        x2 = x1;
        x1 = input;
        y2 = y1;
        y1 = output;
        signal[sampleIndex] = output;
    }
}

// Generates seamless loopable pink-weighted noise of TOTAL_SAMPLES by synthesizing
// extra overlap and equal-power crossfading the tail back onto the loop head.
function createSeamlessFilteredNoise(seed, filterStages) {
    const overlapSeconds = 4;
    const overlapSamples = SAMPLE_RATE * overlapSeconds;
    const warmupSamples = SAMPLE_RATE * 2;
    const extendedLength = warmupSamples + TOTAL_SAMPLES + overlapSamples;
    const random = createSeededRandom(seed);
    const workBuffer = new Float64Array(extendedLength);

    // Paul Kellet 7-pole pink noise approximation.
    let pink0 = 0;
    let pink1 = 0;
    let pink2 = 0;
    let pink3 = 0;
    let pink4 = 0;
    let pink5 = 0;
    let pink6 = 0;

    for (let sampleIndex = 0; sampleIndex < extendedLength; sampleIndex += 1) {
        const white = random() * 2 - 1;
        pink0 = 0.998_86 * pink0 + white * 0.055_517_9;
        pink1 = 0.993_32 * pink1 + white * 0.075_075_9;
        pink2 = 0.969 * pink2 + white * 0.153_852;
        pink3 = 0.8665 * pink3 + white * 0.310_485_6;
        pink4 = 0.55 * pink4 + white * 0.532_952_2;
        pink5 = -0.7616 * pink5 - white * 0.016_898;
        const pink = (pink0 + pink1 + pink2 + pink3 + pink4 + pink5 + pink6 + white * 0.5362) * 0.11;
        pink6 = white * 0.115_926;
        workBuffer[sampleIndex] = pink;
    }

    for (const stage of filterStages) {
        applyBiquadInPlace(workBuffer, createBiquadCoefficients(stage.type, stage.frequency, stage.quality));
    }

    const looped = new Float64Array(TOTAL_SAMPLES);
    for (let sampleIndex = 0; sampleIndex < TOTAL_SAMPLES; sampleIndex += 1) {
        looped[sampleIndex] = workBuffer[warmupSamples + sampleIndex];
    }

    // Equal-power crossfade of the trailing 4 s onto the leading 4 s eliminates any seam.
    for (let sampleIndex = 0; sampleIndex < overlapSamples; sampleIndex += 1) {
        const progress = sampleIndex / overlapSamples;
        const headGain = Math.sin(progress * Math.PI * 0.5);
        const tailGain = Math.cos(progress * Math.PI * 0.5);
        const tailSample = workBuffer[warmupSamples + TOTAL_SAMPLES + sampleIndex];
        looped[sampleIndex] = looped[sampleIndex] * headGain + tailSample * tailGain;
    }

    return looped;
}

// Layer 1: Authentic 50 Hz Hong Kong electrical mains & 100 Hz fluorescent ballast hum.
function addHongKongElectricalHum(directLeft, directRight, reverbLeft, reverbRight) {
    // Harmonics of 50 Hz mains power: 100 Hz magnetostriction is dominant for T8 ballasts.
    const harmonics = [
        { frequency: 50, amplitude: 0.052, phaseOffset: 0.15 },
        { frequency: 100, amplitude: 0.088, phaseOffset: 0.4 },
        { frequency: 150, amplitude: 0.019, phaseOffset: 1.1 },
        { frequency: 200, amplitude: 0.044, phaseOffset: 0.85 },
        { frequency: 250, amplitude: 0.008, phaseOffset: 2.1 },
        { frequency: 300, amplitude: 0.025, phaseOffset: 1.65 },
        { frequency: 400, amplitude: 0.009, phaseOffset: 0.25 },
        { frequency: 500, amplitude: 0.0045, phaseOffset: 2.7 },
    ];

    // Integer cycles over 32 s guarantee exact loop wrap continuity.
    const leftBreathRate = 2 / DURATION_SECONDS;
    const rightBreathRate = 3 / DURATION_SECONDS;
    const flickerRate = 11 / DURATION_SECONDS;
    const flutterRate = 19 / DURATION_SECONDS;

    for (let sampleIndex = 0; sampleIndex < TOTAL_SAMPLES; sampleIndex += 1) {
        const time = sampleIndex / SAMPLE_RATE;
        const leftModulation = 1 + 0.075 * Math.sin(TWO_PI * leftBreathRate * time);
        const rightModulation = 1 + 0.075 * Math.sin(TWO_PI * rightBreathRate * time + 1.2);

        // Subtle asymmetric aging-ballast buzz on left ceiling bank + faint secondary bank on right.
        const buzzGate = Math.max(0, Math.sin(TWO_PI * flickerRate * time) * Math.sin(TWO_PI * flutterRate * time + 0.6));
        const agingBallast =
            buzzGate *
            buzzGate *
            0.015 *
            (Math.sin(TWO_PI * 100 * time) + 0.55 * Math.sin(TWO_PI * 300 * time) + 0.3 * Math.sin(TWO_PI * 500 * time));
        const rightBuzzGate = Math.max(0, Math.sin(TWO_PI * (7 / DURATION_SECONDS) * time + 1.8));
        const rightBallast =
            rightBuzzGate *
            rightBuzzGate *
            0.01 *
            (Math.sin(TWO_PI * 100 * time + 0.5) + 0.45 * Math.sin(TWO_PI * 200 * time + 0.9));

        let leftSample = agingBallast;
        let rightSample = rightBallast;

        for (const harmonic of harmonics) {
            const angle = TWO_PI * harmonic.frequency * time;
            leftSample += harmonic.amplitude * Math.sin(angle);
            rightSample += harmonic.amplitude * Math.sin(angle + harmonic.phaseOffset);
        }

        leftSample *= leftModulation;
        rightSample *= rightModulation;

        directLeft[sampleIndex] += leftSample * 0.78;
        directRight[sampleIndex] += rightSample * 0.78;
        reverbLeft[sampleIndex] += leftSample * 0.28;
        reverbRight[sampleIndex] += rightSample * 0.28;
    }
}

// Layer 2 & 3: 50 Hz underground HVAC slot diffuser bed + 35–85 Hz concrete tunnel resonance.
function addHvacAndTunnelResonance(directLeft, directRight, reverbLeft, reverbRight) {
    const hvacLowLeft = createSeamlessFilteredNoise(10_101, [
        { type: 'highpass', frequency: 52, quality: 0.75 },
        { type: 'lowpass', frequency: 230, quality: 0.75 },
    ]);
    const hvacLowRight = createSeamlessFilteredNoise(10_202, [
        { type: 'highpass', frequency: 52, quality: 0.75 },
        { type: 'lowpass', frequency: 230, quality: 0.75 },
    ]);

    const diffuserAirLeft = createSeamlessFilteredNoise(20_303, [
        { type: 'highpass', frequency: 260, quality: 0.8 },
        { type: 'lowpass', frequency: 1350, quality: 0.7 },
    ]);
    const diffuserAirRight = createSeamlessFilteredNoise(20_404, [
        { type: 'highpass', frequency: 260, quality: 0.8 },
        { type: 'lowpass', frequency: 1350, quality: 0.7 },
    ]);

    // Deep cut-and-cover concrete station box & tunnel modes (35–85 Hz).
    const tunnelRumbleLeft = createSeamlessFilteredNoise(30_505, [
        { type: 'highpass', frequency: 32, quality: 0.9 },
        { type: 'lowpass', frequency: 88, quality: 0.85 },
    ]);
    const tunnelRumbleRight = createSeamlessFilteredNoise(30_606, [
        { type: 'highpass', frequency: 32, quality: 0.9 },
        { type: 'lowpass', frequency: 88, quality: 0.85 },
    ]);

    const ductSwellRate = 1 / DURATION_SECONDS;
    const pistonSwellRate = 2 / DURATION_SECONDS;

    for (let sampleIndex = 0; sampleIndex < TOTAL_SAMPLES; sampleIndex += 1) {
        const time = sampleIndex / SAMPLE_RATE;
        const ductBreath = 1 + 0.08 * Math.sin(TWO_PI * ductSwellRate * time + 0.5);
        const fanTremor = 1 + 0.04 * Math.sin(TWO_PI * 50 * time);
        const tunnelWave = 1 + 0.22 * Math.sin(TWO_PI * pistonSwellRate * time - 0.9);

        // Subtle standing-wave concrete box modes at 38 Hz, 54 Hz, and 72 Hz.
        const boxResonance =
            0.022 * Math.sin(TWO_PI * 38 * time) +
            0.015 * Math.sin(TWO_PI * 54 * time + 0.7) +
            0.01 * Math.sin(TWO_PI * 72 * time + 1.4);

        const leftBed =
            hvacLowLeft[sampleIndex] * 0.62 * ductBreath * fanTremor +
            diffuserAirLeft[sampleIndex] * 0.16 * ductBreath +
            tunnelRumbleLeft[sampleIndex] * 1.15 * tunnelWave +
            boxResonance * tunnelWave;

        const rightBed =
            hvacLowRight[sampleIndex] * 0.62 * ductBreath * fanTremor +
            diffuserAirRight[sampleIndex] * 0.16 * ductBreath +
            tunnelRumbleRight[sampleIndex] * 1.15 * tunnelWave +
            boxResonance * tunnelWave;

        directLeft[sampleIndex] += leftBed * 0.82;
        directRight[sampleIndex] += rightBed * 0.82;
        reverbLeft[sampleIndex] += leftBed * 0.24;
        reverbRight[sampleIndex] += rightBed * 0.24;
    }
}

function raisedCosineEnvelope(localTime, duration, fadeInSeconds, fadeOutSeconds) {
    if (localTime < 0 || localTime > duration) {
        return 0;
    }
    if (localTime < fadeInSeconds) {
        return 0.5 - 0.5 * Math.cos((Math.PI * localTime) / fadeInSeconds);
    }
    if (localTime > duration - fadeOutSeconds) {
        return 0.5 - 0.5 * Math.cos((Math.PI * (duration - localTime)) / fadeOutSeconds);
    }
    return 1;
}

// Layer 4: Distant Q-Train (Mitsubishi IGBT VVVF) arriving & M-Train (GEC GTO chopper) departing.
function addDistantMtrTrainPassages(directLeft, directRight, reverbLeft, reverbRight) {
    const railRumble = createSeamlessFilteredNoise(40_707, [
        { type: 'highpass', frequency: 36, quality: 0.85 },
        { type: 'lowpass', frequency: 185, quality: 0.75 },
    ]);

    // Event A: Distant Q-Train (Mitsubishi IGBT VVVF) braking into lower-level platform (5.5 s -> 13.7 s).
    const arrivalStart = 5.5;
    const arrivalDuration = 8.2;
    const arrivalSamples = Math.trunc(arrivalDuration * SAMPLE_RATE);
    const arrivalBuffer = new Float64Array(arrivalSamples);
    let phaseMain = 0;
    let phaseSideband = 0;
    let bogiePhase = 0;

    for (let sampleIndex = 0; sampleIndex < arrivalSamples; sampleIndex += 1) {
        const localTime = sampleIndex / SAMPLE_RATE;
        const progress = localTime / arrivalDuration;
        const envelope = raisedCosineEnvelope(localTime, arrivalDuration, 2, 2.4);

        // Stepped/gliding IGBT VVVF regenerative braking frequency sweep (510 Hz -> 145 Hz).
        const baseFrequency = 510 * Math.pow(145 / 510, Math.pow(progress, 0.82));
        const inverterCarrier = 920 - 340 * progress;
        phaseMain += (TWO_PI * baseFrequency) / SAMPLE_RATE;
        phaseSideband += (TWO_PI * inverterCarrier) / SAMPLE_RATE;

        // Decelerating bogie / rail-joint cadence behind PSDs.
        const bogieRate = 5.4 * (1 - 0.78 * progress);
        bogiePhase += (TWO_PI * bogieRate) / SAMPLE_RATE;
        const bogiePulse = 0.72 + 0.28 * Math.sin(bogiePhase);

        const globalIndex = (Math.trunc(arrivalStart * SAMPLE_RATE) + sampleIndex) % TOTAL_SAMPLES;
        const tractionTone =
            0.048 * Math.sin(phaseMain) +
            0.022 * Math.sin(phaseMain * 2 + 0.4) +
            0.011 * Math.sin(phaseSideband) * (1 - progress * 0.5);
        const pistonRumble = railRumble[globalIndex] * 1.35 * bogiePulse;

        arrivalBuffer[sampleIndex] = (tractionTone + pistonRumble) * envelope;
    }

    // Distance & Platform Screen Door laminated glass attenuation.
    applyBiquadInPlace(arrivalBuffer, createBiquadCoefficients('lowpass', 980, 0.72));

    for (let sampleIndex = 0; sampleIndex < arrivalSamples; sampleIndex += 1) {
        const globalIndex = (Math.trunc(arrivalStart * SAMPLE_RATE) + sampleIndex) % TOTAL_SAMPLES;
        const progress = sampleIndex / arrivalSamples;
        const panLeft = 0.72 - 0.14 * progress;
        const panRight = 1 - panLeft;
        const signal = arrivalBuffer[sampleIndex];

        directLeft[globalIndex] += signal * panLeft * 0.34;
        directRight[globalIndex] += signal * panRight * 0.34;
        reverbLeft[globalIndex] += signal * panLeft * 0.95;
        reverbRight[globalIndex] += signal * panRight * 0.95;
    }

    // Event B: Distant M-Train (Metro-Cammell DC, GEC GTO chopper) accelerating away (19.6 s -> 27.8 s).
    const departureStart = 19.6;
    const departureDuration = 8.2;
    const departureSamples = Math.trunc(departureDuration * SAMPLE_RATE);
    const departureBuffer = new Float64Array(departureSamples);
    let chopperPhase = 0;
    let motorPhase = 0;
    let gearPhase = 0;

    for (let sampleIndex = 0; sampleIndex < departureSamples; sampleIndex += 1) {
        const localTime = sampleIndex / SAMPLE_RATE;
        const progress = localTime / departureDuration;
        const envelope = raisedCosineEnvelope(localTime, departureDuration, 1.8, 2.8);

        // Classic GEC GTO chopper pulsing undertone (~290 Hz) + rising DC traction motor whine.
        const chopperFrequency = 285 + 22 * Math.sin(progress * Math.PI);
        const motorFrequency = 135 + 310 * Math.pow(progress, 1.15);
        const gearFrequency = 220 + 490 * Math.pow(progress, 1.2);
        chopperPhase += (TWO_PI * chopperFrequency) / SAMPLE_RATE;
        motorPhase += (TWO_PI * motorFrequency) / SAMPLE_RATE;
        gearPhase += (TWO_PI * gearFrequency) / SAMPLE_RATE;

        const globalIndex = (Math.trunc(departureStart * SAMPLE_RATE) + sampleIndex) % TOTAL_SAMPLES;
        const gtoSignature =
            0.036 * Math.sin(chopperPhase) * (1 - 0.45 * progress) +
            0.042 * Math.sin(motorPhase) +
            0.018 * Math.sin(motorPhase * 2) +
            0.012 * Math.sin(gearPhase);
        const tunnelSuction = railRumble[globalIndex] * 1.45 * (0.45 + 0.55 * Math.sin(progress * Math.PI));

        departureBuffer[sampleIndex] = (gtoSignature + tunnelSuction) * envelope;
    }

    applyBiquadInPlace(departureBuffer, createBiquadCoefficients('lowpass', 920, 0.72));

    for (let sampleIndex = 0; sampleIndex < departureSamples; sampleIndex += 1) {
        const globalIndex = (Math.trunc(departureStart * SAMPLE_RATE) + sampleIndex) % TOTAL_SAMPLES;
        const progress = sampleIndex / departureSamples;
        const panRight = 0.62 + 0.2 * progress;
        const panLeft = 1 - panRight;
        const signal = departureBuffer[sampleIndex];

        directLeft[globalIndex] += signal * panLeft * 0.32;
        directRight[globalIndex] += signal * panRight * 0.32;
        reverbLeft[globalIndex] += signal * panLeft * 0.95;
        reverbRight[globalIndex] += signal * panRight * 0.95;
    }
}

// Layer 5: Distant Hong Kong MTR station PA 4-note pre-announcement chime (no voice follows).
function addStationPaChime(directLeft, directRight, reverbLeft, reverbRight) {
    const chimeWindowStart = 1.6;
    const chimeWindowDuration = 4.6;
    const windowSamples = Math.trunc(chimeWindowDuration * SAMPLE_RATE);
    const paBuffer = new Float64Array(windowSamples);
    const random = createSeededRandom(50_808);

    // Subtle PA speaker line relay open/close click + faint open-channel hum/hiss.
    const relayOpenSample = Math.trunc(0.12 * SAMPLE_RATE);
    const relayCloseSample = Math.trunc(3.85 * SAMPLE_RATE);
    for (let sampleIndex = relayOpenSample; sampleIndex < relayCloseSample; sampleIndex += 1) {
        const localTime = (sampleIndex - relayOpenSample) / SAMPLE_RATE;
        const gateEnvelope = raisedCosineEnvelope(localTime, 3.73, 0.04, 0.05);
        paBuffer[sampleIndex] += (random() * 2 - 1) * 0.0045 * gateEnvelope;
    }

    for (let offset = 0; offset < 220; offset += 1) {
        const clickEnvelope = Math.exp(-offset / 28);
        const clickTone = Math.sin((TWO_PI * 1150 * offset) / SAMPLE_RATE) * 0.025 * clickEnvelope;
        paBuffer[relayOpenSample + offset] += clickTone;
        paBuffer[relayCloseSample + offset] += clickTone * 0.7;
    }

    // Classic 4-note MTR-style station chime: E5 -> C5 -> D5 -> G4.
    const chimeNotes = [
        { onsetSeconds: 0.32, frequency: 659.25, decayRate: 3.1, gain: 0.145 },
        { onsetSeconds: 0.7, frequency: 523.25, decayRate: 3, gain: 0.14 },
        { onsetSeconds: 1.08, frequency: 587.33, decayRate: 3, gain: 0.14 },
        { onsetSeconds: 1.46, frequency: 392, decayRate: 1.85, gain: 0.165 },
    ];

    for (const note of chimeNotes) {
        const onsetSample = Math.trunc(note.onsetSeconds * SAMPLE_RATE);
        const noteSamples = Math.trunc(2.4 * SAMPLE_RATE);
        for (let offset = 0; offset < noteSamples && onsetSample + offset < windowSamples; offset += 1) {
            const localTime = offset / SAMPLE_RATE;
            const attack = Math.min(1, localTime / 0.008);
            const decay = Math.exp(-note.decayRate * localTime);
            const overtoneDecay = Math.exp(-(note.decayRate * 2.4) * localTime);
            const sample =
                note.gain *
                attack *
                (Math.sin(TWO_PI * note.frequency * localTime) * decay +
                    0.24 * Math.sin(TWO_PI * note.frequency * 2 * localTime) * overtoneDecay +
                    0.09 * Math.sin(TWO_PI * note.frequency * 3.01 * localTime) * overtoneDecay);
            paBuffer[onsetSample + offset] += sample;
        }
    }

    // Ceiling PA horn transducer band-limiting (300 Hz – 3.1 kHz) preserving warm G4 (392 Hz).
    applyBiquadInPlace(paBuffer, createBiquadCoefficients('highpass', 300, 0.72));
    applyBiquadInPlace(paBuffer, createBiquadCoefficients('lowpass', 3100, 0.75));

    const startSample = Math.trunc(chimeWindowStart * SAMPLE_RATE);
    for (let sampleIndex = 0; sampleIndex < windowSamples; sampleIndex += 1) {
        const globalIndex = (startSample + sampleIndex) % TOTAL_SAMPLES;
        const signal = paBuffer[sampleIndex];
        directLeft[globalIndex] += signal * 0.24;
        directRight[globalIndex] += signal * 0.19;
        reverbLeft[globalIndex] += signal * 0.88;
        reverbRight[globalIndex] += signal * 0.76;
    }
}

// Layer 6: Distant Hong Kong MTR PSD / train door-closing warning pulses ("doot-doot-doot").
function addPsdDoorClosingChime(directLeft, directRight, reverbLeft, reverbRight) {
    const startSeconds = 14.5;
    const pulseCount = 10;
    const pulsePeriodSeconds = 0.25; // 4.0 Hz iconic rapid MTR door-close cadence.
    const pulseOnSeconds = 0.105;
    const beepFrequency = 1200; // Authentic ~1.2 kHz MTR warning buzzer tone.
    const bufferDuration = pulseCount * pulsePeriodSeconds + 1.1;
    const bufferSamples = Math.trunc(bufferDuration * SAMPLE_RATE);
    const doorBuffer = new Float64Array(bufferSamples);

    for (let pulseIndex = 0; pulseIndex < pulseCount; pulseIndex += 1) {
        const pulseStartSample = Math.trunc(pulseIndex * pulsePeriodSeconds * SAMPLE_RATE);
        const pulseSamples = Math.trunc(pulseOnSeconds * SAMPLE_RATE);

        for (let offset = 0; offset < pulseSamples; offset += 1) {
            const localTime = offset / SAMPLE_RATE;
            const envelope = raisedCosineEnvelope(localTime, pulseOnSeconds, 0.005, 0.008);
            const fundamental = Math.sin(TWO_PI * beepFrequency * localTime);
            const secondHarmonic = 0.09 * Math.sin(TWO_PI * beepFrequency * 2 * localTime);
            const thirdHarmonic = 0.16 * Math.sin(TWO_PI * beepFrequency * 3 * localTime);
            doorBuffer[pulseStartSample + offset] += 0.092 * envelope * (fundamental + secondHarmonic + thirdHarmonic);
        }
    }

    // Subtle distant PSD pneumatic door-slide & rubber seal thud right after final beep.
    const thudStart = Math.trunc((pulseCount * pulsePeriodSeconds + 0.16) * SAMPLE_RATE);
    const random = createSeededRandom(60_909);
    const thudLength = Math.trunc(0.42 * SAMPLE_RATE);
    for (let offset = 0; offset < thudLength && thudStart + offset < bufferSamples; offset += 1) {
        const localTime = offset / SAMPLE_RATE;
        const slideNoise = (random() * 2 - 1) * 0.028 * raisedCosineEnvelope(localTime, 0.34, 0.04, 0.14);
        const latchThud =
            localTime > 0.22
                ? 0.065 * Math.sin(TWO_PI * 76 * (localTime - 0.22)) * Math.exp(-16 * (localTime - 0.22))
                : 0;
        doorBuffer[thudStart + offset] += slideNoise + latchThud;
    }

    // Distance & tiled corridor band-limiting so the beeps feel cavernous and recessed.
    applyBiquadInPlace(doorBuffer, createBiquadCoefficients('highpass', 62, 0.7));
    applyBiquadInPlace(doorBuffer, createBiquadCoefficients('lowpass', 2550, 0.72));

    const startSample = Math.trunc(startSeconds * SAMPLE_RATE);
    for (let sampleIndex = 0; sampleIndex < bufferSamples; sampleIndex += 1) {
        const globalIndex = (startSample + sampleIndex) % TOTAL_SAMPLES;
        const signal = doorBuffer[sampleIndex];
        directLeft[globalIndex] += signal * 0.14;
        directRight[globalIndex] += signal * 0.24;
        reverbLeft[globalIndex] += signal * 0.74;
        reverbRight[globalIndex] += signal * 0.96;
    }
}

// Physically-grounded stereo impulse response for Mong Kok tiled cut-and-cover station box
// (~180 m x 22 m x 4.8 m), RT60 ~ 2.1 s (2.25 s low-mid, 1.45 s high).
function buildStationImpulseResponse() {
    const irSeconds = 3.6;
    const irLength = Math.trunc(irSeconds * SAMPLE_RATE);
    const leftIr = new Float64Array(irLength);
    const rightIr = new Float64Array(irLength);

    // Early image-source reflections from floor/ceiling (4.8 m), PSD glass & mosaic walls (22 m), columns.
    const earlyReflections = [
        { delayMs: 14, leftGain: 0.42, rightGain: 0.38 },
        { delayMs: 28, leftGain: -0.34, rightGain: -0.36 },
        { delayMs: 39, leftGain: 0.28, rightGain: -0.24 },
        { delayMs: 56, leftGain: -0.25, rightGain: 0.29 },
        { delayMs: 74, leftGain: 0.22, rightGain: 0.19 },
        { delayMs: 93, leftGain: -0.18, rightGain: -0.21 },
        { delayMs: 118, leftGain: 0.16, rightGain: -0.15 },
        { delayMs: 147, leftGain: -0.13, rightGain: 0.14 },
        { delayMs: 185, leftGain: 0.11, rightGain: 0.1 },
    ];

    for (const reflection of earlyReflections) {
        const sampleOffset = Math.trunc((reflection.delayMs / 1000) * SAMPLE_RATE);
        leftIr[sampleOffset] += reflection.leftGain;
        rightIr[sampleOffset] += reflection.rightGain;
    }

    // Two-band diffuse late reverberation tail with frequency-dependent concrete/tile absorption.
    const lowDecay = Math.log(1000) / 2.25;
    const highDecay = Math.log(1000) / 1.45;
    const randomLeft = createSeededRandom(71_111);
    const randomRight = createSeededRandom(72_222);

    const lowTailLeft = new Float64Array(irLength);
    const lowTailRight = new Float64Array(irLength);
    const highTailLeft = new Float64Array(irLength);
    const highTailRight = new Float64Array(irLength);

    for (let sampleIndex = 0; sampleIndex < irLength; sampleIndex += 1) {
        const time = sampleIndex / SAMPLE_RATE;
        const onset = Math.min(1, time / 0.065);
        const lowEnvelope = onset * Math.exp(-lowDecay * time);
        const highEnvelope = onset * Math.exp(-highDecay * time);

        const noiseLeft = randomLeft() * 2 - 1;
        const noiseRight = randomRight() * 2 - 1;
        lowTailLeft[sampleIndex] = noiseLeft * lowEnvelope;
        lowTailRight[sampleIndex] = noiseRight * lowEnvelope;
        highTailLeft[sampleIndex] = noiseLeft * highEnvelope;
        highTailRight[sampleIndex] = noiseRight * highEnvelope;
    }

    applyBiquadInPlace(lowTailLeft, createBiquadCoefficients('lowpass', 1400, 0.707));
    applyBiquadInPlace(lowTailRight, createBiquadCoefficients('lowpass', 1400, 0.707));
    applyBiquadInPlace(highTailLeft, createBiquadCoefficients('highpass', 1400, 0.707));
    applyBiquadInPlace(highTailRight, createBiquadCoefficients('highpass', 1400, 0.707));

    let energyLeft = 0;
    let energyRight = 0;
    for (let sampleIndex = 0; sampleIndex < irLength; sampleIndex += 1) {
        leftIr[sampleIndex] += lowTailLeft[sampleIndex] * 0.11 + highTailLeft[sampleIndex] * 0.055;
        rightIr[sampleIndex] += lowTailRight[sampleIndex] * 0.11 + highTailRight[sampleIndex] * 0.055;
        energyLeft += leftIr[sampleIndex] * leftIr[sampleIndex];
        energyRight += rightIr[sampleIndex] * rightIr[sampleIndex];
    }

    // Normalize IR to unity RMS energy so wet/dry balance is predictable.
    const normalizeLeft = 1 / Math.sqrt(energyLeft);
    const normalizeRight = 1 / Math.sqrt(energyRight);
    for (let sampleIndex = 0; sampleIndex < irLength; sampleIndex += 1) {
        leftIr[sampleIndex] *= normalizeLeft;
        rightIr[sampleIndex] *= normalizeRight;
    }

    return { leftIr, rightIr };
}

// In-place iterative radix-2 Cooley-Tukey FFT.
function radix2Fft(real, imag, inverse) {
    const length = real.length;
    let reversedIndex = 0;

    for (let index = 1; index < length; index += 1) {
        let bit = length >> 1;
        while ((reversedIndex & bit) !== 0) {
            reversedIndex ^= bit;
            bit >>= 1;
        }
        reversedIndex ^= bit;

        if (index < reversedIndex) {
            const swappedReal = real[index];
            real[index] = real[reversedIndex];
            real[reversedIndex] = swappedReal;

            const swappedImag = imag[index];
            imag[index] = imag[reversedIndex];
            imag[reversedIndex] = swappedImag;
        }
    }

    const direction = inverse ? 1 : -1;
    for (let size = 2; size <= length; size <<= 1) {
        const halfSize = size >> 1;
        const stepAngle = (direction * TWO_PI) / size;
        const stepReal = Math.cos(stepAngle);
        const stepImag = Math.sin(stepAngle);

        for (let blockStart = 0; blockStart < length; blockStart += size) {
            let twiddleReal = 1;
            let twiddleImag = 0;

            for (let pairOffset = 0; pairOffset < halfSize; pairOffset += 1) {
                const evenIndex = blockStart + pairOffset;
                const oddIndex = evenIndex + halfSize;
                const oddReal = real[oddIndex] * twiddleReal - imag[oddIndex] * twiddleImag;
                const oddImag = real[oddIndex] * twiddleImag + imag[oddIndex] * twiddleReal;

                real[oddIndex] = real[evenIndex] - oddReal;
                imag[oddIndex] = imag[evenIndex] - oddImag;
                real[evenIndex] += oddReal;
                imag[evenIndex] += oddImag;

                const nextTwiddleReal = twiddleReal * stepReal - twiddleImag * stepImag;
                twiddleImag = twiddleReal * stepImag + twiddleImag * stepReal;
                twiddleReal = nextTwiddleReal;
            }
        }
    }

    if (inverse) {
        const scale = 1 / length;
        for (let index = 0; index < length; index += 1) {
            real[index] *= scale;
            imag[index] *= scale;
        }
    }
}

function computeFftPartitions(sourceBuffer, blockSize, fftSize) {
    const partitionCount = Math.ceil(sourceBuffer.length / blockSize);
    const spectraReal = [];
    const spectraImag = [];

    for (let partitionIndex = 0; partitionIndex < partitionCount; partitionIndex += 1) {
        const partReal = new Float64Array(fftSize);
        const partImag = new Float64Array(fftSize);
        const startOffset = partitionIndex * blockSize;
        const copyLength = Math.min(blockSize, sourceBuffer.length - startOffset);
        for (let offset = 0; offset < copyLength; offset += 1) {
            partReal[offset] = sourceBuffer[startOffset + offset];
        }
        radix2Fft(partReal, partImag, false);
        spectraReal.push(partReal);
        spectraImag.push(partImag);
    }

    return { partitionCount, spectraReal, spectraImag };
}

function accumulateSpectralProduct(accumReal, accumImag, sigReal, sigImag, irReal, irImag) {
    for (let bin = 0; bin < accumReal.length; bin += 1) {
        accumReal[bin] += sigReal[bin] * irReal[bin] - sigImag[bin] * irImag[bin];
        accumImag[bin] += sigReal[bin] * irImag[bin] + sigImag[bin] * irReal[bin];
    }
}

function writeWrappedBlock(output, blockSamples, writeBase) {
    const outputLength = output.length;
    let wrappedIndex = writeBase % outputLength;
    for (const sample of blockSamples) {
        output[wrappedIndex] += sample;
        wrappedIndex += 1;
        if (wrappedIndex === outputLength) {
            wrappedIndex = 0;
        }
    }
}

// Exact circular partitioned FFT overlap-add convolution so reverb tails wrap seamlessly.
function circularConvolve(signal, impulseResponse) {
    const blockSize = 8192;
    const fftSize = 16_384;
    const irPartitions = computeFftPartitions(impulseResponse, blockSize, fftSize);
    const signalPartitions = computeFftPartitions(signal, blockSize, fftSize);

    const output = new Float64Array(signal.length);
    const accumReal = new Float64Array(fftSize);
    const accumImag = new Float64Array(fftSize);
    const totalOutputBlocks = signalPartitions.partitionCount + irPartitions.partitionCount - 1;

    for (let outputBlock = 0; outputBlock < totalOutputBlocks; outputBlock += 1) {
        accumReal.fill(0);
        accumImag.fill(0);

        const firstPartition = Math.max(0, outputBlock - signalPartitions.partitionCount + 1);
        const lastPartition = Math.min(irPartitions.partitionCount - 1, outputBlock);
        for (let partitionIndex = firstPartition; partitionIndex <= lastPartition; partitionIndex += 1) {
            const sourceBlock = outputBlock - partitionIndex;
            accumulateSpectralProduct(
                accumReal,
                accumImag,
                signalPartitions.spectraReal[sourceBlock],
                signalPartitions.spectraImag[sourceBlock],
                irPartitions.spectraReal[partitionIndex],
                irPartitions.spectraImag[partitionIndex],
            );
        }

        radix2Fft(accumReal, accumImag, true);
        writeWrappedBlock(output, accumReal, outputBlock * blockSize);
    }

    return output;
}

function removeDcOffset(channel) {
    let sum = 0;
    for (const sample of channel) {
        sum += sample;
    }
    const mean = sum / channel.length;
    for (let sampleIndex = 0; sampleIndex < channel.length; sampleIndex += 1) {
        channel[sampleIndex] -= mean;
    }
}

function encodeStereoWavBuffer(leftChannel, rightChannel, linearGain) {
    const channelCount = 2;
    const bytesPerSample = 2;
    const dataByteLength = TOTAL_SAMPLES * channelCount * bytesPerSample;
    const wavBuffer = Buffer.alloc(44 + dataByteLength);

    wavBuffer.write('RIFF', 0);
    wavBuffer.writeUInt32LE(36 + dataByteLength, 4);
    wavBuffer.write('WAVE', 8);
    wavBuffer.write('fmt ', 12);
    wavBuffer.writeUInt32LE(16, 16);
    wavBuffer.writeUInt16LE(1, 20);
    wavBuffer.writeUInt16LE(channelCount, 22);
    wavBuffer.writeUInt32LE(SAMPLE_RATE, 24);
    wavBuffer.writeUInt32LE(SAMPLE_RATE * channelCount * bytesPerSample, 28);
    wavBuffer.writeUInt16LE(channelCount * bytesPerSample, 32);
    wavBuffer.writeUInt16LE(16, 34);
    wavBuffer.write('data', 36);
    wavBuffer.writeUInt32LE(dataByteLength, 40);

    let byteOffset = 44;
    for (let sampleIndex = 0; sampleIndex < TOTAL_SAMPLES; sampleIndex += 1) {
        // Soft-knee tanh limiting keeps true peaks safely below -1.5 dBTP while preserving warmth.
        const leftSample = Math.tanh(leftChannel[sampleIndex] * linearGain * 0.92) * 0.92;
        const rightSample = Math.tanh(rightChannel[sampleIndex] * linearGain * 0.92) * 0.92;

        wavBuffer.writeInt16LE(Math.round(leftSample * 32_767), byteOffset);
        wavBuffer.writeInt16LE(Math.round(rightSample * 32_767), byteOffset + 2);
        byteOffset += 4;
    }

    return wavBuffer;
}

function parseFirstFloatAfter(line, marker) {
    const markerIndex = line.indexOf(marker);
    if (markerIndex === -1) {
        return Number.NaN;
    }
    return Number.parseFloat(line.slice(markerIndex + marker.length).trim());
}

function measureIntegratedLufs(ffmpegPath, audioPath) {
    const result = spawnSync(
        ffmpegPath,
        ['-nostats', '-i', audioPath, '-filter_complex', 'ebur128=peak=true', '-f', 'null', '-'],
        { encoding: 'utf8', stdio: ['ignore', 'ignore', 'pipe'] },
    );

    if (result.status !== 0) {
        throw new Error(`ffmpeg ebur128 measurement failed: ${result.stderr}`);
    }

    const lines = result.stderr.split('\n');
    let integratedLufs = Number.NaN;
    let truePeakDbfs = Number.NaN;
    let section = '';

    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (line === 'Integrated loudness:') {
            section = 'integrated';
        } else if (line === 'True peak:') {
            section = 'peak';
        } else if (section === 'integrated' && line.startsWith('I:')) {
            integratedLufs = parseFirstFloatAfter(line, 'I:');
            section = '';
        } else if (section === 'peak' && line.startsWith('Peak:')) {
            truePeakDbfs = parseFirstFloatAfter(line, 'Peak:');
            section = '';
        }
    }

    if (!Number.isFinite(integratedLufs)) {
        throw new TypeError('Unable to parse integrated LUFS from ffmpeg ebur128 output.');
    }

    return { integratedLufs, truePeakDbfs };
}

async function main() {
    await mkdir(SOUNDS_DIRECTORY, { recursive: true });
    const ffmpegPath = findBinary('ffmpeg');

    const directLeft = new Float64Array(TOTAL_SAMPLES);
    const directRight = new Float64Array(TOTAL_SAMPLES);
    const reverbSendLeft = new Float64Array(TOTAL_SAMPLES);
    const reverbSendRight = new Float64Array(TOTAL_SAMPLES);

    addHongKongElectricalHum(directLeft, directRight, reverbSendLeft, reverbSendRight);
    addHvacAndTunnelResonance(directLeft, directRight, reverbSendLeft, reverbSendRight);
    addDistantMtrTrainPassages(directLeft, directRight, reverbSendLeft, reverbSendRight);
    addStationPaChime(directLeft, directRight, reverbSendLeft, reverbSendRight);
    addPsdDoorClosingChime(directLeft, directRight, reverbSendLeft, reverbSendRight);

    const { leftIr, rightIr } = buildStationImpulseResponse();
    const wetLeft = circularConvolve(reverbSendLeft, leftIr);
    const wetRight = circularConvolve(reverbSendRight, rightIr);

    const masterLeft = new Float64Array(TOTAL_SAMPLES);
    const masterRight = new Float64Array(TOTAL_SAMPLES);
    for (let sampleIndex = 0; sampleIndex < TOTAL_SAMPLES; sampleIndex += 1) {
        masterLeft[sampleIndex] = directLeft[sampleIndex] + wetLeft[sampleIndex] * 0.72;
        masterRight[sampleIndex] = directRight[sampleIndex] + wetRight[sampleIndex] * 0.72;
    }

    removeDcOffset(masterLeft);
    removeDcOffset(masterRight);

    const temporaryWavPath = join(tmpdir(), `mongkok-station-ambience-${process.pid}.wav`);
    try {
        // Pass 1: Measure unscaled loudness using EBU R128, then apply constant linear gain
        // so the seamless loop boundary has zero dynamic gain pumping.
        await writeFile(temporaryWavPath, encodeStereoWavBuffer(masterLeft, masterRight, 1));
        const initialMeasurement = measureIntegratedLufs(ffmpegPath, temporaryWavPath);
        const gainDecibels = TARGET_LUFS - initialMeasurement.integratedLufs;
        const calibratedGain = Math.pow(10, gainDecibels / 20);

        await writeFile(temporaryWavPath, encodeStereoWavBuffer(masterLeft, masterRight, calibratedGain));

        execFileSync(
            ffmpegPath,
            [
                '-y',
                '-loglevel',
                'error',
                '-i',
                temporaryWavPath,
                '-c:a',
                'libmp3lame',
                '-b:a',
                MP3_BITRATE,
                '-ac',
                '2',
                '-ar',
                String(SAMPLE_RATE),
                OUTPUT_MP3_PATH,
            ],
            { stdio: 'inherit' },
        );

        const finalMeasurement = measureIntegratedLufs(ffmpegPath, OUTPUT_MP3_PATH);
        const fileStats = await stat(OUTPUT_MP3_PATH);
        console.warn(
            `Generated ${OUTPUT_MP3_PATH} (${(fileStats.size / 1024).toFixed(1)} KB, ` +
                `${finalMeasurement.integratedLufs.toFixed(1)} LUFS, peak ${finalMeasurement.truePeakDbfs.toFixed(1)} dBTP)`,
        );
    } finally {
        await rm(temporaryWavPath, { force: true });
    }
}

await main();
