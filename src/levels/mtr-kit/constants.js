import { CHUNK_SIZE } from '../../constants.js';

/**
 * Shared 1979-2025 Hong Kong MTR Cut-and-Cover Station Architectural Constants
 * (ICE Paper 8390 standards shared across Tsuen Wan / Kwun Tong / Island Line stations:
 * Mong Kok, Prince Edward, Yau Ma Tei, Tsim Sha Tsui, Admiralty, Central, etc.)
 */

export const HALF_CHUNK = CHUNK_SIZE / 2; // 12 m
export const FLOOR_PITCH = 4.6; // Exact 4.60 m floor-to-floor vertical pitch (ICE Paper 8390)
export const Y_L3 = 0; // Lower island platform deck
export const Y_L2 = 4.6; // Upper island platform deck
export const Y_L1 = 9.2; // Main concourse deck (Paid / Unpaid Ticket Halls & Street Exits)

export const PLATFORM_HALF_WIDTH = 6.75; // 13.50 m clear PSD-to-PSD island platform
export const TRACK_WALL_X = 11.0; // Exact 22.0 m structural cut-and-cover box inside walls
export const CONCOURSE_HALF_WIDTH = 10.8; // 21.60 m clear L1 Concourse width

export const PILLAR_X = 3.3; // 6.60 m c/c platform column rows
export const PILLAR_SIZE_X = 0.95; // Transverse width: 800 mm steel box + mosaic cladding
export const PILLAR_SIZE_Z = 1.15; // Longitudinal length: 1,000 mm steel box + mosaic cladding
export const PILLAR_SIZE = PILLAR_SIZE_X;
export const PILLAR_Z_POSITIONS = [-8, 0, 8]; // 3 bays / 24 m = 8.0 m pitch

export const SOFFIT_BOTTOM = 3.0; // Exact 3.00 m FFL-to-louvre clear headroom (ICE Fig. 11)
export const CEILING_HEIGHT = 3.2; // 200 mm louvre ceiling depth (3.00 -> 3.20 m)
export const PLENUM_HEIGHT = 3.65; // Upper HVAC duct plenum above louvers
export const SLAB_THICKNESS = 1.4; // Structural slab + ceiling service plenum (4.6 - 3.2 = 1.4 m)
export const CONCOURSE_CEILING_OFFSET = SOFFIT_BOTTOM;

export const STAIR_MAX_HEIGHT = FLOOR_PITCH; // 4.6 m full-floor climb
export const STAIRWELL_LOWER_RUN = 3.3; // Lower 12-step enclosed stairwell flight (s ∈ [0..3.3 m], rise 2.3 m)
export const STAIRWELL_LANDING_END = 4.7; // Flat bright-granite mid-landing end (s ∈ [3.3..4.7 m], 1.4 m deep)
export const TRANSFER_HALF_Z = 2.0; // Legacy export; L1 street exit subways are 4.4 m wide (half-width 2.2 m)
export const EXIT_HALF_Z = 2.2;

export const PSD_BAY_WIDTH = 4.5; // Exact 4.50 m Gilgen PSD pitch (5 bays = 22.50 m = 1 M-Train car)
export const PSD_BAYS_PER_CHUNK = 5;
export const PSD_END_PIER_LEN = (CHUNK_SIZE - PSD_BAY_WIDTH * PSD_BAYS_PER_CHUNK) / 2; // 0.75 m each end
export const TRACK_CENTER_OFFSET = PLATFORM_HALF_WIDTH + 1.72; // 1.65 m CL-to-edge + 0.07 m PSD setback = 8.47 m
export const TRACK_CEILING_HEIGHT = 3.4; // Leaves clean 0.11 m structural slab between L3 tunnel roof and L2 track bed

export const MOSAIC_TILE = 0.88; // 40 tiles / 0.88 m = 22.0 mm authentic HK MTR micro glass mosaic pitch
export const TERRAZZO_TILE = 1.2; // 2x2 slabs / 1.20 m = 600 mm HK MTR terrazzo slabs
export const ENAMEL_TILE = 2.4; // 2 panels / 2.40 m = 1.20 m wide glossy concourse enamel sheets

export const END_WALL_Z = 10.5;
export const EXIT_RAMP_START_X = 4.0;
export const EXIT_RAMP_RUN = 6.0;
export const EXIT_RAMP_RISE = 2.0;
export const EXIT_SHUTTER_X = 10.55;
export const TRANSVERSE_BAR_PITCH = CHUNK_SIZE / 9; // 2.6667 m authentic HK MTR ceiling rhythm
export const TRANSVERSE_BAR_Z = Array.from({ length: 9 }, (_, i) => -HALF_CHUNK + (i + 0.5) * TRANSVERSE_BAR_PITCH);
export const EXIT_ARCHETYPES = new Set(['exit_a', 'exit_b', 'exit_c', 'exit_d', 'exit_e']);

export const MTR_DEFAULT_LIGHT = { range: 11.0, intensity: 6.4, drop: 0.25, upward: 0.45 };

export const ESCALATOR_POSTER_UVS = [
    [0, 0, 0.25, 0.5],
    [0.25, 0, 0.5, 0.5],
    [0.5, 0, 0.75, 0.5],
    [0.75, 0, 1, 0.5],
];

export function isExpressLink(link) {
    return Boolean(link.express) || Math.abs((link.toY - link.fromY) - FLOOR_PITCH * 2) < 0.05;
}

export function getStationZBounds(cz, stationMinCz = -4, stationMaxCz = 4) {
    return {
        zMin: cz === stationMinCz ? -END_WALL_Z : -HALF_CHUNK,
        zMax: cz === stationMaxCz ? END_WALL_Z : HALF_CHUNK,
    };
}
