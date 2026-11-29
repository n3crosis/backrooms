# Hong Kong MTR Cut-and-Cover Station Component Kit (`src/levels/mtr-kit`)

Reusable, station-agnostic Three.js architectural building blocks modeled to 1979–2025 Hong Kong MTR cut-and-cover engineering standards (ICE Paper 8390: 4.60 m floor pitch, 13.50 m island platforms, 21.60 m concourse halls, 22 mm micro glass mosaic tiles, 600 mm terrazzo slabs, 4.50 m Gilgen PSD pitch, OTIS/Schindler curved escalators).

## Component Modules

| Module | Reusable Architectural Subsystem |
| :--- | :--- |
| [`constants.js`](./constants.js) | Standard HK MTR structural dimensions, tile scales, PSD bay pitch, ceiling rhythm, and `isExpressLink` / `getStationZBounds` helpers. |
| [`geometry.js`](./geometry.js) | `createMtrParts`, 2D opening CSG (`splitRectAroundOpenings`), slotted floor slabs, bullnose chamfered columns/piers (`addPillarWithPlinth`, `addGreyMosaicPierWithPlinth`), framed panels, circular floor/wall decals, AEDs, pelmet-lit street maps, HVAC grilles, instanced/batched GLB props, and `flushMergedParts`. |
| [`escalator.js`](./escalator.js) | Smoothly curved 180° tubular black rubber handrails (`createIndexedSweptHandrail`), solid brushed-stainless curved bullnose balustrades, solid grey-mosaic parapets, 2-bar tubular guardrails, escalator steps & landing mats, silver portrait ad lightboxes, express pass-through U-parapets, overhead `↑`/`×` status boxes, and `buildEscalatorLink`. |
| [`stairwell.js`](./stairwell.js) | Granite stair flights with yellow traffic dividers & nosings, enclosed two-flight mid-landing stairwells with charcoal blister tactile pads & circular directional arrows, side-by-side open granite stairs with sloped parapets & compact green `出 EXIT` cubes (`buildOpenStairwellLink`, `buildStairwellLink`). |
| [`platform-shell.js`](./platform-shell.js) | 6-zone platform edge strips, BFA-2008 dark charcoal tactile network, slatted ivory aluminum transverse baffle ceilings, column soffit HVAC return troughs, PA speakers, sprinklers, luminous PSD cove valances, opening well throats, dark subterranean track tunnels, backlit track ads, and flush end headwalls. |
| [`platform-furniture.js`](./platform-furniture.js) | Through-car 3-level KONE lift surrounds, L2 North 3-tier stainless/mint-glass bulkheads, flush double-bay Fire Cabinets, bullnose columns with route boards/posters/phones/benches, Gilgen PSD bays, PID monitors, Rado clocks, platform fans, CCTV domes, wayfinding signs, and `buildPlatformLevel`. |
| [`concourse.js`](./concourse.js) | L1 ticket hall slatted ceilings & transverse fluorescent luminaires, enamel outer walls, paid/unpaid glass barriers & 3-bar railings, fare gate banks, ticket/AVM banks, station shops & CSC booths, paid toilets, street lift alcoves, L1 lift enclosures, and `buildConcourseLevel`. |
| [`exit-subway.js`](./exit-subway.js) | Street exit subway tunnels (`buildExitSubwayChunk`), sloped stairs, subway escalator lanes, crimson traffic dividers, twin wall handrails, and ceiling tube lighting. |
| [`index.js`](./index.js) | Unified barrel export plus generic multi-floor `registerStationChunkFixtures` and `createStationLightingContext`. |

## Adding a Second HK MTR Station (e.g. Prince Edward 太子 / Yau Ma Tei 油麻地 / Admiralty 金鐘)

Zero geometry code needs to be duplicated to build a new station:

1. **Station Blueprint (`src/levels/<station>/layout.js`)**: Re-export standard dimensions from `../mtr-kit/constants.js` and declare the new station's `STATION_MIN_CZ..STATION_MAX_CZ`, `VERTICAL_LINKS` (escalators, express chutes, stairs), `L1_*` concourse arrays (fare gates, shops, CSCs, exits), and `getCollisionBlocks`.
2. **Station Materials & Signage (`src/levels/<station>/resources.js`)**: Swap the station signature mosaic/enamel hue (e.g. Prince Edward lilac-violet, Yau Ma Tei light grey, Admiralty royal blue, Tsim Sha Tsui black), station calligraphy (`signMongKok` slot), and line route diagrams while reusing all shared MTR GLB props.
3. **Station-Unique Landmarks (`src/levels/<station>/landmarks.js`)**: Implement only station-specific art/bulkheads/piers and pass them via `station.hooks` (`onExpressEscalatorLandmarks`, `onPlatformZoneStructuralPiers`, `onPlatformAlcoves`, `onEscalatorCustomSigns`, etc.).
4. **Slim Chunk Orchestrator (`src/levels/<station>/chunk.js`)**: Assemble the `STATION` descriptor object (~100 lines, mirroring [`src/levels/mongkok/chunk.js`](../mongkok/chunk.js)) and delegate directly to `buildPlatformLevel`, `buildConcourseLevel`, `buildExitSubwayChunk`, `buildEscalatorLink`, `buildOpenStairwellLink`, `buildStairwellLink`, and `createStationLightingContext`.
