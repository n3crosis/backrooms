// Complete 160-frame chronological route mapping of the full 13:18 Mong Kok MTR Station
// walkthrough video (`ref.mp4`, u_001.png -> u_160.png at 5 s intervals) onto the real
// 3-level stacked Level 79 blueprint (`cx = 0, cz ∈ [-4..+4]` + Street Exit Subways A–E).
//
// Coordinate conventions (matching src/levels/mongkok/layout.js):
// - Y_L3 = 0.0 m (Lower island platform: Platforms 2 & 4)
// - Y_L2 = 4.6 m (Upper island platform: Platforms 1 & 3)
// - Y_L1 = 9.2 m (Main concourse & Street Exits A–E)
// - World Z center of chunk cz is cz * 24 (-96 North -> +96 South); chunk X center is cx * 24.
// - Three.js yaw: 0 faces -Z (North), +PI/2 faces -X (West), -PI/2 faces +X (East), PI faces +Z (South).

const Y_L2 = 4.6;
const Y_L1 = 9.2;
const PI = Math.PI;

function formatTimestamp(frameIndex) {
    const totalSec = (frameIndex - 1) * 5;
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function lerp(a, b, t) {
    return a + (b - a) * t;
}

function lerpAngle(a, b, t) {
    let diff = ((b - a + PI) % (2 * PI)) - PI;
    if (diff < -PI) diff += 2 * PI;
    return a + diff * t;
}

// Continuous walking segments anchored directly to verified landmarks across u_007..u_154.
// Every anchor is checked against layout.js 3D colliders so zero cameras clip into geometry.
const WALK_SEGMENTS = [
    // --- ZONE A: EXIT D STREET DESCENT & RUBY-MOSAIC SUBWAY (00:30 - 01:25, u_007..u_018) ---
    {
        zone: 'Exit D Subway (L1)',
        level: 'L1',
        anchors: [
            { f: 7, x: 33.4, y: Y_L1 + 3.45, z: 47.4, yaw: PI / 2, pitch: -0.2, fov: 64, label: 'Exit D2/D3 red-mosaic street staircase top' },
            { f: 10, x: 28.6, y: Y_L1 + 1.9, z: 47.4, yaw: PI / 2, pitch: -0.14, fov: 64, label: 'Exit D ruby-mosaic street staircase foot' },
            { f: 13, x: 22.5, y: Y_L1 + 1.62, z: 48, yaw: PI / 2, pitch: -0.02, fov: 68, label: 'Exit D ruby-mosaic subway corridor & billboards' },
        ],
    },
    {
        zone: 'Exit D Escalator (L1)',
        level: 'L1',
        anchors: [
            { f: 14, x: 33.1, y: Y_L1 + 3.3, z: 49.38, yaw: PI / 2, pitch: -0.18, fov: 64, label: 'Exit D street escalator upper descent' },
            { f: 17, x: 28.3, y: Y_L1 + 1.82, z: 49.38, yaw: PI / 2, pitch: -0.1, fov: 64, label: 'Exit D street escalator lower comb arrival' },
            { f: 18, x: 14.5, y: Y_L1 + 1.6, z: 48, yaw: PI / 2, pitch: -0.02, fov: 68, label: 'Exit D subway portal entering Argyle Hall' },
        ],
    },

    // --- ZONE B: L1 ARGYLE HALL, TICKET MACHINES, 2025 GATES & L1->L2 ESCALATOR (01:30 - 03:15, u_019..u_040) ---
    {
        zone: 'L1 Argyle Unpaid Hall',
        level: 'L1',
        anchors: [
            { f: 19, x: 9.2, y: Y_L1 + 1.58, z: 48.8, yaw: -2.42, pitch: 0, fov: 66, label: 'Argyle Unpaid Concourse entry & linear slatted ceiling' },
            { f: 21, x: 7.9, y: Y_L1 + 1.56, z: 51.2, yaw: -2.18, pitch: 0.02, fov: 62, label: 'Flush crimson enamel wall & 4 recessed Ticket Machines' },
            { f: 22, x: 6.4, y: Y_L1 + 1.56, z: 46.2, yaw: 0.45, pitch: 0, fov: 66, label: 'Argyle Unpaid Concourse ads & turning toward fare gates' },
        ],
    },
    {
        zone: 'L1 2025 Fare Gates & Paid Concourse',
        level: 'L1',
        anchors: [
            { f: 23, x: 1.6, y: Y_L1 + 1.52, z: 38.5, yaw: 0.28, pitch: -0.04, fov: 70, label: 'Approaching South-Central 2025 Octopus fare gate bank' },
            { f: 24, x: 0.4, y: Y_L1 + 1.44, z: 35.4, yaw: 0.24, pitch: -0.07, fov: 72, label: '2025 Teal/Purple Contactless Octopus Fare Gates & CSC' },
            { f: 25, x: 0.4, y: Y_L1 + 1.48, z: 33, yaw: 0.22, pitch: -0.04, fov: 70, label: 'Passing through accessible fare gate into Paid Concourse' },
            { f: 27, x: 3.1, y: Y_L1 + 1.6, z: 19.5, yaw: 0.08, pitch: -0.02, fov: 68, label: 'L1 Paid Concourse East aisle beside Exit C2 escalator parapet' },
            { f: 30, x: 3.35, y: Y_L1 + 1.6, z: 5.5, yaw: 0.04, pitch: -0.04, fov: 68, label: 'L1 Paid Concourse along 1.05 m grey-mosaic parapet (left) & red columns (right)' },
            { f: 32, x: 3.45, y: Y_L1 + 1.62, z: -3.5, yaw: -0.32, pitch: -0.02, fov: 70, label: 'L1 Central Paid Hall beside red column & illuminated shops' },
            { f: 34, x: 3.35, y: Y_L1 + 1.62, z: -8.6, yaw: 0.36, pitch: -0.02, fov: 68, label: 'L1 Central Paid Concourse approaching central escalator end' },
            { f: 36, x: 1.6, y: Y_L1 + 1.6, z: -8.8, yaw: 2.15, pitch: -0.04, fov: 68, label: 'Rounding L1 central escalator balustrade toward descent' },
            { f: 37, x: -0.85, y: Y_L1 + 1.56, z: -8.2, yaw: PI - 0.14, pitch: -0.16, fov: 68, label: 'Entering Central L1 -> L2/L3 twin escalator well (cz=0)' },
        ],
    },
    {
        zone: 'L1 -> L2/L3 Central Twin Escalator Well (cz=0)',
        level: 'L1->L2',
        anchors: [
            { f: 38, x: -0.82, y: Y_L1 + 1.56, z: -7.8, yaw: PI - 0.08, pitch: -0.2, fov: 68, label: 'L1 -> L2/L3 Central Escalator top & Like Water starburst sculpture' },
            { f: 39, x: -0.82, y: Y_L2 + 3.85, z: -3.8, yaw: PI, pitch: -0.24, fov: 66, label: 'Riding down West L1 -> L2 lane beside East direct L3 express lane' },
            { f: 40, x: -0.82, y: Y_L2 + 1.62, z: 1.4, yaw: PI + 0.34, pitch: -0.22, fov: 68, label: 'Arriving on L2 beside grey-mosaic parapet of East L1 -> L3 express well' },
        ],
    },

    // --- ZONE C: L2 UPPER ISLAND PLATFORM — PLATFORMS 1 & 3 FULL LOOP (03:20 - 07:25, u_041..u_090) ---
    {
        zone: 'L2 Platforms 1 & 3 (Northbound)',
        level: 'L2',
        anchors: [
            { f: 41, x: -1.4, y: Y_L2 + 1.6, z: 2.6, yaw: PI - 0.18, pitch: -0.02, fov: 68, label: 'L2 central interchange stepping off escalator' },
            { f: 42, x: 2, y: Y_L2 + 1.6, z: -13.2, yaw: 0.14, pitch: -0.01, fov: 58, label: 'L2 grey-mosaic core wall & foreground red column (right)' },
            { f: 43, x: -4.65, y: Y_L2 + 1.6, z: -10.5, yaw: 0.04, pitch: -0.01, fov: 68, label: 'L2 Platform 1 rounding West red column into aisle' },
            { f: 44, x: -4.85, y: Y_L2 + 1.6, z: -6, yaw: 0.04, pitch: -0.01, fov: 68, label: 'L2 Platform 1 (Tsuen Wan Line) crystal PSDs & cove' },
            { f: 46, x: -4.85, y: Y_L2 + 1.62, z: -15.5, yaw: -0.14, pitch: 0.01, fov: 64, label: 'L2 Platform 1 corner approaching central core' },
            { f: 47, x: -2.2, y: Y_L2 + 1.6, z: 3.4, yaw: -0.35, pitch: -0.02, fov: 66, label: 'L2 central escalator mouth, glass balustrade & green exit sign' },
            { f: 48, x: -4.85, y: Y_L2 + 1.6, z: -19.5, yaw: 0.02, pitch: -0.01, fov: 66, label: 'L2 Platform 1 passing grey-mosaic core wall' },
            { f: 49, x: -4.85, y: Y_L2 + 1.6, z: -21.5, yaw: 0.02, pitch: -0.01, fov: 66, label: 'L2 Platform 1 narrow aisle (PSDs left, grey core right, PID ahead)' },
            { f: 50, x: -4.55, y: Y_L2 + 1.6, z: -26.4, yaw: -0.38, pitch: -0.01, fov: 60, label: 'L2 NW stainless service door & grey core wall oblique' },
        ],
    },
    {
        zone: 'L2 North Platform 1 & Core Benches',
        level: 'L2',
        anchors: [
            { f: 51, x: -4.85, y: Y_L2 + 1.6, z: -32.2, yaw: 0.03, pitch: -0.01, fov: 66, label: 'L2 Platform 1 narrow aisle (PSDs & PID left, grey core right)' },
            { f: 52, x: 4.55, y: Y_L2 + 1.52, z: -26.2, yaw: 0.92, pitch: -0.06, fov: 62, label: 'L2 Twin white cantilevered benches against East grey core' },
            { f: 53, x: -4.85, y: Y_L2 + 1.6, z: -38, yaw: 0.03, pitch: -0.01, fov: 68, label: 'L2 Platform 1 (Tsuen Wan Line) vanishing aisle North' },
            { f: 57, x: -4.85, y: Y_L2 + 1.6, z: -66, yaw: 0.03, pitch: -0.01, fov: 68, label: 'L2 North Platform 1 past bullnose red columns & PSDs' },
            { f: 59, x: -4.85, y: Y_L2 + 1.6, z: -78, yaw: 0.04, pitch: -0.01, fov: 66, label: 'L2 North Platform 1 approaching North headwall' },
            { f: 60, x: -4.45, y: Y_L2 + 1.68, z: -76.2, yaw: PI + 0.14, pitch: 0.02, fov: 56, label: 'L2 Bullnose red mosaic column detail & Platform 1 PSDs' },
        ],
    },
    {
        zone: 'L2 Cross-Platform & Core Bulkhead',
        level: 'L2',
        anchors: [
            { f: 61, x: 0, y: Y_L2 + 1.6, z: -65.5, yaw: PI, pitch: 0.01, fov: 68, label: 'L2 Center hall framing North-Mid Express Escalator parapet & twin platform coves' },
            { f: 62, x: -4.85, y: Y_L2 + 1.6, z: -56, yaw: 0.03, pitch: -0.01, fov: 68, label: 'L2 Platform 1 aisle heading North past escalator piers' },
            { f: 65, x: -4.85, y: Y_L2 + 1.6, z: -20.5, yaw: 0.02, pitch: -0.01, fov: 68, label: 'L2 Platform 1 passing grey core wall (PSDs left, grey core right)' },
            { f: 66, x: -4.85, y: Y_L2 + 1.6, z: -23.5, yaw: 0.02, pitch: -0.01, fov: 66, label: 'L2 Platform 1 green exit & lift directional sign beside grey core' },
            { f: 67, x: -4.65, y: Y_L2 + 1.56, z: 5.4, yaw: 0.04, pitch: -0.01, fov: 66, label: 'L2 Platform 1 approaching bullnose red pillar & chrome railing' },
            { f: 68, x: -4.55, y: Y_L2 + 1.54, z: 3.25, yaw: -0.24, pitch: -0.02, fov: 66, label: 'L2 Bullnose red pillar, 7-picket chrome railing & Platform 1 PSDs' },
            { f: 69, x: 2, y: Y_L2 + 1.58, z: 3.6, yaw: -0.58, pitch: 0, fov: 66, label: 'L2 Cross-platform hall toward Platform 3 PSDs & transverse ceiling lights' },
            { f: 70, x: -4.55, y: Y_L2 + 1.58, z: 3.3, yaw: -0.22, pitch: -0.01, fov: 66, label: 'L2 Platform 1 red column, white panel & open hall right' },
            { f: 73, x: -4.9, y: Y_L2 + 1.6, z: -6, yaw: 0.04, pitch: -0.01, fov: 68, label: 'L2 Platform 1 signage & PSD perspective' },
            { f: 74, x: 2.65, y: Y_L2 + 1.6, z: 25.4, yaw: -0.18, pitch: 0.01, fov: 66, label: 'L2 Grey escalator pier (left) & Platform 3 PSD cove (right)' },
            { f: 76, x: 4.95, y: Y_L2 + 1.6, z: -48, yaw: PI + 0.04, pitch: -0.01, fov: 68, label: 'L2 Platform 3 aisle passing grey escalator shaft wall' },
            { f: 78, x: -4.85, y: Y_L2 + 1.6, z: -42, yaw: 0.03, pitch: -0.01, fov: 68, label: 'L2 Platform 1 aisle past bullnose red columns' },
            { f: 79, x: -1.95, y: Y_L2 + 1.6, z: -37.5, yaw: PI + 0.22, pitch: -0.01, fov: 66, label: 'L2 Approaching North brushed-stainless core bulkhead' },
            { f: 80, x: -1.65, y: Y_L2 + 1.56, z: -35.8, yaw: PI + 0.18, pitch: 0, fov: 64, label: 'L2 Ribbed brushed-stainless machinery bulkhead, kiosk, red column & bench' },
        ],
    },
    {
        zone: 'L2 North-Mid Express Pass-Through & Car 1 Stairwell Entry',
        level: 'L2',
        anchors: [
            { f: 81, x: -4.85, y: Y_L2 + 1.6, z: 22, yaw: 0.03, pitch: -0.01, fov: 68, label: 'L2 Platform 1 aisle (PSDs left, grey escalator wall right)' },
            { f: 84, x: -4.35, y: Y_L2 + 1.6, z: 12.2, yaw: -0.14, pitch: -0.01, fov: 68, label: 'L2 Platform 1 PSDs (left), exit sign & red bullnose column (right)' },
            { f: 85, x: 1.65, y: Y_L2 + 1.6, z: -64.4, yaw: PI - 0.32, pitch: -0.06, fov: 64, label: 'L2 Solid 1.05 m grey-mosaic Express Escalator pass-through parapet (Zone 2)' },
            { f: 86, x: 4.55, y: Y_L2 + 1.6, z: -62.2, yaw: PI - 0.05, pitch: -0.01, fov: 66, label: 'L2 Platform 3 aisle (Express parapet left, PSDs right)' },
            { f: 88, x: 0, y: Y_L2 + 1.6, z: -36.5, yaw: 0, pitch: 0.04, fov: 56, label: 'L2 Ascending L2 -> L1 North-Mid escalator framed by twin grey piers (cz=-2)' },
            { f: 89, x: 0, y: Y_L2 + 1.55, z: -64.4, yaw: PI, pitch: -0.04, fov: 66, label: 'L2 Express L3 -> L1 pass-through well parapet & warning plaque (f_07_22)' },
            { f: 90, x: 1.05, y: Y_L2 + 1.6, z: -86.2, yaw: 0, pitch: -0.04, fov: 64, label: 'L2 Approaching Car 1 North paired stair/2016 escalator mouth (cz=-4)' },
        ],
    },

    // --- ZONE D: L2 -> L3 CAR 1 NORTH STAIRWELL DESCENT (07:30 - 07:45, u_091..u_094, cz=-4) ---
    {
        zone: 'L2 -> L3 Car 1 North Stairwell (cz=-4)',
        level: 'L2->L3',
        anchors: [
            { f: 91, x: 1.05, y: Y_L2 + 1.35, z: -88.7, yaw: 0, pitch: -0.32, fov: 62, label: 'Car 1 North stairwell top entry' },
            { f: 92, x: 1.05, y: 4.45, z: -91.2, yaw: 0, pitch: -0.3, fov: 58, label: 'Car 1 North stairwell upper descent' },
            { f: 93, x: 1.05, y: 3.1, z: -93.2, yaw: 0, pitch: -0.28, fov: 60, label: 'Car 1 North stairwell mid-descent toward L3' },
            { f: 94, x: 1.05, y: 1.9, z: -95.4, yaw: 0, pitch: -0.12, fov: 62, label: 'Emerging onto L3 Car 1 North platform' },
        ],
    },

    // --- ZONE E: L3 LOWER ISLAND PLATFORM — PLATFORMS 2 & 4 FULL LOOP (07:50 - 12:45, u_095..u_154) ---
    {
        zone: 'L3 South Lift Lobby & Car 1 North Open Stair Bank',
        level: 'L3',
        anchors: [
            { f: 95, x: -1.1, y: 1.6, z: -11.4, yaw: -0.14, pitch: 0.01, fov: 66, label: 'L3 Approaching South 3-Level Lift Lobby & twin columns (cz=-1)' },
            { f: 96, x: 0, y: 1.6, z: -12.6, yaw: 0, pitch: 0.01, fov: 66, label: 'L3 Symmetrical South Lift Lobby — Red 2 Left, Green 4 Right & twin column benches' },
        ],
    },
    {
        zone: 'L3 Car 1 North Open Staircase & 2016 Escalator Bank (cz=-4)',
        level: 'L3',
        anchors: [
            { f: 97, x: -4.15, y: 1.62, z: 2.35, yaw: 0.24, pitch: 0.02, fov: 56, label: 'L3 Bullnose red column close-up (right), Platform 2 PSDs & 3D baffles (left)' },
            { f: 98, x: 0, y: 1.62, z: -101.8, yaw: PI, pitch: 0.02, fov: 66, label: 'L3 Car 1 North Side-by-Side Open Granite Staircase (East) & 2016 Escalator (West) (f_08_06)' },
            { f: 99, x: 4.5, y: 1.62, z: -98.8, yaw: PI - 0.06, pitch: -0.01, fov: 66, label: 'L3 Platform 4 East aisle beside widened 0.78 m grey-mosaic entrance pier' },
        ],
    },
    {
        zone: 'L3 Grey Core & Wide Interchange Hall',
        level: 'L3',
        anchors: [
            { f: 100, x: -5, y: 1.6, z: -14, yaw: 0.04, pitch: -0.01, fov: 68, label: 'L3 Platform 2 aisle heading North toward central core' },
            { f: 102, x: -4.45, y: 1.6, z: -13.2, yaw: -0.44, pitch: -0.01, fov: 66, label: 'L3 South Lift Lobby oblique — Platform 2 PSDs left & KONE lift doors right' },
            { f: 104, x: -4.25, y: 1.88, z: -25.7, yaw: -0.96, pitch: 0.04, fov: 56, label: 'L3 Grey-mosaic core 旺角 Mong Kok calligraphy' },
            { f: 105, x: -4.45, y: 1.62, z: -22.2, yaw: -0.78, pitch: 0, fov: 62, label: 'L3 Backlit MTR Station & District Map lightbox' },
        ],
    },
    {
        zone: 'L3 Hero Hall, Air Cooler & Crimson Bullnose Column',
        level: 'L3',
        anchors: [
            { f: 106, x: -4.2, y: 1.58, z: 5.5, yaw: -0.34, pitch: -0.02, fov: 68, label: 'L3 Wide Cross-Platform Interchange Hall & red columns' },
            { f: 108, x: 1.35, y: 1.58, z: -3.6, yaw: -0.24, pitch: -0.02, fov: 66, label: 'L3 Wide Platform Hall, Air Cooler & white pillar bench' },
            { f: 111, x: -1.1, y: 1.58, z: 0.6, yaw: 0.28, pitch: -0.02, fov: 66, label: 'L3 Portable Evaporative Air Cooler beside bullnose pillar' },
            { f: 113, x: 5.05, y: 1.72, z: 1.65, yaw: 0.72, pitch: 0.02, fov: 56, label: 'L3 Crimson Bullnose Column 旺角 Mong Kok & Wide Platform Hall' },
            { f: 114, x: -4.85, y: 1.66, z: 1.85, yaw: -0.58, pitch: 0.01, fov: 60, label: 'L3 Crimson Bullnose Column, Portable Air Cooler & Open Hall' },
        ],
    },
    {
        zone: 'L3 Platform 2 Aisle, NW Service Door & South Turnaround',
        level: 'L3',
        anchors: [
            { f: 115, x: -5.05, y: 1.6, z: 9.5, yaw: 0.04, pitch: -0.01, fov: 70, label: 'L3 Platform 2 (Central TWL) long vanishing perspective' },
            { f: 118, x: -5.05, y: 1.6, z: 6.8, yaw: 0.04, pitch: -0.01, fov: 70, label: 'L3 Platform 2 Vanishing Point — Bullnose Pillars & PSDs' },
            { f: 119, x: 3.65, y: 1.6, z: -13.2, yaw: 0.24, pitch: -0.01, fov: 66, label: 'L3 Bullnose red column center, grey core (left) & Platform 4 PSDs (right)' },
            { f: 120, x: -4.65, y: 1.58, z: -32.2, yaw: PI + 0.1, pitch: 0, fov: 64, label: 'L3 NW brushed-stainless service door (left) & Platform 2 PSDs (right)' },
            { f: 121, x: -4.65, y: 1.58, z: -27.4, yaw: PI + 0.12, pitch: 0, fov: 64, label: 'L3 West grey core wide illuminated Station Map (left) & Platform 2 PSDs' },
            { f: 122, x: -4.85, y: 1.6, z: -10, yaw: PI - 0.04, pitch: -0.01, fov: 68, label: 'L3 Platform 2 southbound returning to central hall' },
            { f: 124, x: 2.05, y: 1.6, z: -5.8, yaw: 0.12, pitch: 0.01, fov: 66, label: 'L3 Foreground red column (right) framing open center hall & overhead signs' },
            { f: 125, x: 0, y: 1.62, z: -3.2, yaw: 0, pitch: 0.02, fov: 66, label: 'L3 Center spine looking under twin overhead platform signs' },
            { f: 127, x: 2.1, y: 1.6, z: -1.5, yaw: -0.35, pitch: -0.02, fov: 66, label: 'L3 Bullnose crimson column & open terrazzo platform hall' },
        ],
    },
    {
        zone: 'L3 Platform 4 Side Aisle, Lift Vista & Hero Angle',
        level: 'L3',
        anchors: [
            { f: 128, x: 5.15, y: 1.6, z: 16, yaw: 0.03, pitch: -0.01, fov: 68, label: 'L3 Platform 4 (Whampoa KTL) South side aisle entry' },
            { f: 130, x: 5.15, y: 1.6, z: 7.2, yaw: 0.03, pitch: -0.01, fov: 68, label: 'L3 Platform 4 Side Aisle — PID, Tactile & Crystal PSDs' },
            { f: 133, x: 5.05, y: 1.6, z: -4, yaw: 0.04, pitch: -0.01, fov: 68, label: 'L3 Platform 4 PSDs approaching central core' },
            { f: 134, x: 4.9, y: 1.6, z: -12, yaw: 0.55, pitch: -0.01, fov: 68, label: 'L3 Platform 4 rounding South-East corner toward Lift Lobby' },
            { f: 135, x: 0, y: 1.6, z: -12.6, yaw: 0, pitch: 0.01, fov: 66, label: 'L3 Symmetrical South Lift Lobby framed by twin red columns & benches' },
            { f: 136, x: -4.25, y: 1.6, z: -13.5, yaw: -0.24, pitch: -0.01, fov: 66, label: 'L3 Platform 2 PSDs (left), red pillar bench (right) & KONE lift door ahead' },
            { f: 137, x: 4.95, y: 1.6, z: -12, yaw: PI + 0.04, pitch: -0.01, fov: 68, label: 'L3 Platform 4 southbound beside PSDs' },
            { f: 138, x: 4.5, y: 1.62, z: 5.4, yaw: -0.18, pitch: -0.02, fov: 66, label: 'L3 Platform 4 approaching Hero pillar & chrome rail' },
            { f: 139, x: 4.18, y: 1.62, z: 3.65, yaw: -0.24, pitch: -0.02, fov: 66, label: 'L3 Platform 4 Hero Angle — Bullnose Pillar, Rail, PSDs & Clock' },
            { f: 141, x: 4.95, y: 1.6, z: -2.5, yaw: 0.02, pitch: -0.01, fov: 68, label: 'L3 Platform 4 vanishing perspective along KTL PSDs' },
            { f: 142, x: 4.75, y: 1.72, z: 1.9, yaw: 0.72, pitch: 0.04, fov: 56, label: 'L3 Bullnose red column side face 旺角 Mong Kok calligraphy' },
        ],
    },
    {
        zone: 'L3 South Core Lift, Open Stair Vista & Closing Loop',
        level: 'L3',
        anchors: [
            { f: 143, x: -4.4, y: 1.6, z: -13.6, yaw: -0.58, pitch: 0, fov: 66, label: 'L3 Rounding SW red column into South Lift Lobby' },
            { f: 144, x: -2.05, y: 1.58, z: -13.6, yaw: -0.32, pitch: 0, fov: 64, label: 'L3 South Lift Lobby oblique — KONE Lift Doors, PSD opening & red column' },
            { f: 145, x: -2.35, y: 1.62, z: 3.2, yaw: 0.18, pitch: 0.05, fov: 64, label: 'L3 Overhead Platform 2 Central hanging sign & bullnose red column' },
            { f: 146, x: -0.4, y: 1.62, z: 32, yaw: 0.04, pitch: 0, fov: 66, label: 'L3 Wide hall framing twin red columns & Direct L3 -> L1 Express Escalator #5' },
            { f: 147, x: 4.85, y: 1.6, z: 32, yaw: 0.04, pitch: -0.01, fov: 68, label: 'L3 Platform 4 East aisle heading North past open Car 5-6 hall' },
            { f: 148, x: -4.85, y: 1.6, z: -18.5, yaw: 0.04, pitch: -0.01, fov: 66, label: 'L3 Platform 2 PSDs (left), green exit sign & grey core pier (right)' },
            { f: 149, x: -4.65, y: 1.6, z: -18.2, yaw: -0.06, pitch: 0, fov: 66, label: 'L3 West core aisle approaching District Street Map' },
            { f: 150, x: -4.55, y: 1.62, z: -21.2, yaw: -0.14, pitch: 0.01, fov: 62, label: 'L3 West grey core wide backlit District Map (right) & Platform 2 PSDs (left)' },
            { f: 151, x: -4.35, y: 1.6, z: 5.2, yaw: -0.16, pitch: -0.01, fov: 66, label: 'L3 Platform 2 PSDs (left), red bullnose pillar bench & air cooler (right)' },
            { f: 152, x: 1.65, y: 1.56, z: -2.8, yaw: -0.48, pitch: -0.02, fov: 66, label: 'L3 Pure-white cantilevered fiberglass pillar bench & red column' },
            { f: 154, x: -5.1, y: 1.6, z: 8.6, yaw: 0.04, pitch: -0.01, fov: 68, label: 'L3 Platform 2 closing PSD, navy tactile border & bright cove perspective' },
        ],
    },
];

function createInterpolatedFrame(frameNumber, anchorA, anchorB, zone, level) {
    const target = anchorB || anchorA;
    const span = anchorB ? Math.max(1, anchorB.f - anchorA.f) : 1;
    const t = anchorB ? (frameNumber - anchorA.f) / span : 0;
    const x = Number(lerp(anchorA.x, target.x, t).toFixed(2));
    const y = Number(lerp(anchorA.y, target.y, t).toFixed(2));
    const z = Number(lerp(anchorA.z, target.z, t).toFixed(2));
    const yaw = Number(lerpAngle(anchorA.yaw, target.yaw, t).toFixed(3));
    const pitch = Number(lerp(anchorA.pitch, target.pitch, t).toFixed(3));
    const fov = Math.round(lerp(anchorA.fov, target.fov, t));
    const isAnchor = frameNumber === anchorA.f;
    const id = String(frameNumber).padStart(3, '0');
    return {
        index: frameNumber,
        id,
        refFile: `u_${id}.png`,
        timestamp: formatTimestamp(frameNumber),
        inStation: true,
        isAnchor,
        level,
        zone,
        label: isAnchor ? anchorA.label : `${zone} (walk step ${anchorA.f}->${target.f})`,
        cx: Math.round(x / 24),
        cz: Math.round(z / 24),
        x,
        y,
        z,
        yaw,
        pitch,
        fov,
    };
}

function buildInterpolatedStationFrames() {
    const map = new Map();
    for (const seg of WALK_SEGMENTS) {
        const { anchors, zone, level } = seg;
        for (let index = 0; index < anchors.length; index++) {
            const anchorA = anchors[index];
            const anchorB = anchors[index + 1];
            const endF = anchorB ? anchorB.f - 1 : anchorA.f;
            for (let frameNumber = anchorA.f; frameNumber <= endF; frameNumber++) {
                map.set(frameNumber, createInterpolatedFrame(frameNumber, anchorA, anchorB, zone, level));
            }
        }
    }
    return map;
}

export function buildFullVideoRoute() {
    const stationMap = buildInterpolatedStationFrames();
    const all = [];
    for (let f = 1; f <= 160; f++) {
        if (stationMap.has(f)) {
            all.push(stationMap.get(f));
            continue;
        }
        let category = 'outro';
        let label = 'Video outro montage & tunnel credits';
        if (f === 1) {
            category = 'intro';
            label = 'MetroCheck intro title card';
        } else if (f <= 6) {
            category = 'street_exterior';
            label = 'Nathan Rd / Argyle St street exterior approaching Exit D2/D3';
        }
        all.push({
            index: f,
            id: String(f).padStart(3, '0'),
            refFile: `u_${String(f).padStart(3, '0')}.png`,
            timestamp: formatTimestamp(f),
            inStation: false,
            isAnchor: false,
            category,
            level: f <= 6 ? 'Street' : 'Outro',
            zone: f <= 6 ? 'Street Entrance (Exit D2/D3)' : 'Video Intro/Outro',
            label,
            cx: 1,
            cz: 2,
            x: 35,
            y: Y_L1 + 3.6,
            z: 48,
            yaw: PI / 2,
            pitch: 0,
            fov: 66,
        });
    }
    return all;
}

export const FULL_VIDEO_ROUTE = buildFullVideoRoute();
export const IN_STATION_FRAMES = FULL_VIDEO_ROUTE.filter((entry) => entry.inStation);
