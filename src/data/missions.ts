import type { EventName } from "../flight/flightPlan";

/**
 * One waypoint on the trajectory = one experience or project.
 * Facts come from the 2028 resume; nothing here should outrun it.
 */
export interface Readout {
  value: string;
  label: string;
}

export interface Media {
  src: string;
  alt: string;
  caption?: string;
  /** "photo" keeps colours; "schematic" is inverted to sit on the dark card. */
  kind?: "photo" | "screen" | "schematic";
  href?: string;
}

export interface Link {
  label: string;
  href: string;
}

export interface Mission {
  id: string;
  /** Label for the timeline and the trajectory markers. */
  short: string;
  event: EventName;
  phase: string;
  /** One line on what this flight phase is, so the metaphor reads for non-rocket people. */
  phaseNote: string;
  org: string;
  role: string;
  dates: string;
  summary: string;
  bullets: string[];
  readouts: Readout[];
  tags: string[];
  media?: Media[];
  links?: Link[];
}

export const MISSIONS: Mission[] = [
  {
    id: "berkeley",
    short: "Berkeley",
    event: "liftoff",
    phase: "Liftoff",
    phaseNote: "33 engines lit, tower cleared. Everything after this builds on it.",
    org: "UC Berkeley",
    role: "M.E.T. program · EECS, Aerospace Engineering & Business",
    dates: "Class of 2028",
    summary:
      "Berkeley's Management, Entrepreneurship & Technology program: an engineering degree and a business degree at the same time.",
    bullets: [
      "Studying across EECS, Aerospace Engineering, and Business Administration",
      "National Merit Commended Scholar, USMC Scholastic Excellence Award, Henry Mayo Scholarship",
    ],
    readouts: [
      { value: "2028", label: "Graduation" },
      { value: "4.0", label: "GPA" },
      { value: "3", label: "Disciplines" },
    ],
    tags: ["EECS", "Aerospace", "Business"],
    media: [
      {
        src: "/img/apollo.jpg",
        alt: "Rajeev as a kid pointing at the Moon on a Destination Moon Apollo 11 exhibit wall",
        caption: "Where the trajectory started: a Destination Moon exhibit",
        kind: "photo",
      },
    ],
  },
  {
    id: "nasa",
    short: "NASA",
    event: "maxQ",
    phase: "Max-Q",
    phaseNote: "Peak aerodynamic pressure. The hardest part of the climb.",
    org: "NASA GeneLab",
    role: "GeneLab Intern",
    dates: "Jun – Aug 2025",
    summary: "Turned raw spaceflight genomics data into findings, then presented them at a national space-biology conference.",
    bullets: [
      "Built a 5-stage Python and Bash pipeline that turns ~9 GB of raw sequencing reads per sample into per-gene counts (QC, trimming, alignment, counting)",
      "Analyzed a 36-sample NASA spaceflight study with pandas, scikit-learn, and PyDESeq2, filtering 32,833 genes to 14,157 and modelling spaceflight and light as separate factors",
      "Found 133 genes affected by both spaceflight and light, and presented the poster at ASGSR",
    ],
    readouts: [
      { value: "36", label: "Samples" },
      { value: "14,157", label: "Genes kept" },
      { value: "133", label: "Genes hit by both" },
    ],
    tags: ["Python", "Bash", "pandas", "PyDESeq2", "scikit-learn"],
    media: [
      {
        src: "/img/nasa-poster-session.jpg",
        alt: "Rajeev in a suit standing beside his NASA research poster at the ASGSR conference",
        caption: "Poster session, ASGSR",
        kind: "photo",
      },
      {
        src: "/img/nasa-poster.jpg",
        alt: "The research poster: PCA, differential expression volcano plot, and gene set enrichment for Arabidopsis in spaceflight",
        caption: "The poster (click to enlarge)",
        kind: "photo",
        href: "/img/nasa-poster.jpg",
      },
    ],
    links: [{ label: "Pipeline notebooks", href: "https://github.com/RajH995/NASA-Research" }],
  },
  {
    id: "at2",
    short: "AT²",
    event: "staging",
    phase: "Hot staging",
    phaseNote: "The ship lights its engines while still attached to the booster. Timing is everything.",
    org: "AT² Aerospace",
    role: "Aerospace Engineering Intern, Flight Software · Lockheed Martin spinoff",
    dates: "Jun 2025 – Jun 2026",
    summary: "A year writing C++ flight software for a hybrid airship, the code between the flight computers and everything they control.",
    bullets: [
      "Wrote C++ UDP message managers linking 12 remote I/O units to 2 redundant flight computers, using sequence numbers to catch lost or out-of-order packets",
      "Implemented the protocol layer that lets flight software command the V12 engine with CRC-32-checked binary messages, kept in step across a 1 kHz scheduler, a 100 Hz flight loop, and 50 Hz engine updates",
      "Extended a JSON-configured simulation harness to 17 subsystems and the full electrical network, so the team could test flight code without the aircraft",
    ],
    readouts: [
      { value: "12→2", label: "I/O units → flight computers" },
      { value: "1 kHz", label: "Scheduler" },
      { value: "17", label: "Subsystems simulated" },
    ],
    tags: ["C++", "UDP", "CRC-32", "Real-time", "HIL simulation"],
  },
  {
    id: "trailmatrix",
    short: "TrailMatrix",
    event: "seco",
    phase: "Engine cutoff",
    phaseNote: "Engines off, orbit reached. From here it has to work with no help from the ground.",
    org: "TrailMatrix",
    role: "Startup · Mobile app + backend",
    dates: "Offline-first trail app",
    summary: "A Pacific Crest Trail app built to keep working with zero bars of signal.",
    bullets: [
      "Developed an offline-first mobile app with downloadable maps for 5 trail sections, walking turn-by-turn directions, and an on-device SQLite queue that syncs when signal returns",
      "Built a 14-endpoint FastAPI backend with JWT auth and admin roles that issues 2048-bit RSA-signed unlock tokens, valid 90 days, so trail supply boxes can verify a cached token with no signal",
      "Partnered with the PCTA, UCI, and Caltech",
    ],
    readouts: [
      { value: "5", label: "Trail sections offline" },
      { value: "14", label: "API endpoints" },
      { value: "2048-bit", label: "RSA tokens" },
    ],
    tags: ["TypeScript", "React Native", "FastAPI", "SQLite", "Mapbox"],
    media: [
      { src: "/img/trailmatrix-welcome.jpg", alt: "TrailMatrix welcome screen", kind: "screen" },
      {
        src: "/img/trailmatrix-map.jpg",
        alt: "TrailMatrix trail map screen showing unlocked and locked cache boxes on the Pacific Crest Trail",
        caption: "App screens",
        kind: "screen",
      },
    ],
  },
  {
    id: "prism",
    short: "PRISM",
    event: "coast",
    phase: "Coast",
    phaseNote: "Quiet cruise at orbital speed. A good time to bring other people along.",
    org: "PRISM",
    role: "Founder & President · Promoting Research, Innovation, Science, and Math",
    dates: "2025 – Present",
    summary: "A student-run STEM outreach nonprofit with hands-on workshops for kids.",
    bullets: [
      "Founded PRISM and lead a 15-member team running hands-on STEM workshops for 100+ students",
      "Partnered with the Santa Clarita Library system; now expanding to UCLA and UCSD",
      "Built the PRISM website (React, Python, MongoDB)",
    ],
    readouts: [
      { value: "100+", label: "Students taught" },
      { value: "15", label: "Crew" },
      { value: "UCLA · UCSD", label: "Next stops" },
    ],
    tags: ["Leadership", "React", "Python", "MongoDB"],
  },
  {
    id: "marketplace",
    short: "Marketplace",
    event: "orbit",
    phase: "On orbit",
    phaseNote: "Operations mode. Systems that run on their own and never double-count.",
    org: "Sneaker Consignment Marketplace",
    role: "Builder · Payments + inventory",
    dates: "Side business",
    summary: "Payments infrastructure for a sneaker resale business, built so no sale or purchase is ever counted twice.",
    bullets: [
      "Built a consignment marketplace on Stripe Connect that routes each seller's share straight to their own Stripe account, for a business earning $11,400/year at 25% ROI",
      "Reserved each pair for one buyer with a single conditional database write (25 simultaneous clicks made exactly 1 sale) and checked every payment, fee, and payout against Stripe nightly",
      "Built an authenticated purchase-intake API and a Java client with a retry queue, so each purchase was recorded exactly once even during outages",
    ],
    readouts: [
      { value: "25→1", label: "Clicks → sales" },
      { value: "10→1", label: "Duplicate reports → records" },
      { value: "Nightly", label: "Stripe reconciliation" },
    ],
    tags: ["TypeScript", "Next.js", "Stripe Connect", "MongoDB", "Java"],
  },
  {
    id: "cadabra",
    short: "Cadabra",
    event: "deorbit",
    phase: "Deorbit burn",
    phaseNote: "Flip around, burn retrograde, commit to coming home. The moment theory turns into real hardware.",
    org: "Cadabra AI",
    role: "AI / Mechanical Engineering Intern",
    dates: "Sept 2026 – Present",
    summary: "AI that does mechanical design: an agent that drives SolidWorks, and a standalone AI-native CAD app.",
    bullets: [
      "Integrated OpenAI's GPT-6 Astra as the top model tier of Cadabra's 88-tool SolidWorks agent, rewriting tool definitions and mapping model output to SolidWorks API calls to cut design time by up to 50%",
      "Co-built CADABRA Desktop (TypeScript, React, Three.js, Node.js) and designed the WebSocket protocol to its OpenCASCADE geometry engine, which rebuilds a 4-feature part in ~160 ms",
      "Implemented atomic preview and rollback for a Claude agent (AWS Bedrock) that edits parts through 47 typed tools, so a failed AI edit undoes cleanly",
      "Built C# graders that score the agent's real SolidWorks output, from feature-tree order to dimensions within 0.001 mm",
    ],
    readouts: [
      { value: "88", label: "Agent tools" },
      { value: "~160 ms", label: "Full rebuild" },
      { value: "0.001 mm", label: "Grader tolerance" },
    ],
    tags: ["TypeScript", "React", "Three.js", "C#", "AWS Bedrock", "OpenCASCADE"],
  },
  {
    id: "argus",
    short: "Argus",
    event: "peakHeating",
    phase: "Peak heating",
    phaseNote: "Plasma wraps the ship and blacks out the radio, the moment you'd most want to know if telemetry is lying.",
    org: "Argus",
    role: "Cal Hacks 13.0 · Spoofed-telemetry detection",
    dates: "Oct 2026",
    summary: "A real-time detector for forged rocket telemetry that still passes checksums, then a trained attacker to try to beat it.",
    bullets: [
      "Layered protocol checks, 11 physics rules, and two PyTorch models (GRU, 1D-CNN), with 0 false alarms on 18 held-out Falcon 9 flights",
      "Trained a PPO attacker to fake altitude. It first hid a 12.3 km error for 190 s; after two rounds of retraining the detector against it, attacks were caught within 36–41 s",
      "Scored 16,384 streams in ~16 ms on one laptop GPU with TensorRT, ported the detector to C++ at 30 µs per frame",
      "Scaled on Kubernetes with consistent hashing to 12,000 frames/s across 1,200 vehicles, catching all 115 attacks",
    ],
    readouts: [
      { value: "0", label: "False alarms / 18 flights" },
      { value: "12k/s", label: "Frames scored" },
      { value: "115/115", label: "Attacks caught" },
    ],
    tags: ["PyTorch", "TensorRT", "C++", "Kubernetes", "FastAPI", "TimescaleDB"],
    links: [{ label: "Code", href: "https://github.com/kapilank1/valid-but-wrong" }],
  },
  {
    id: "star",
    short: "STAR",
    event: "flipEnd",
    phase: "Flip + landing burn",
    phaseNote: "Engines relight in the last seconds. Avionics either works the first time or it doesn't.",
    org: "STAR",
    role: "Avionics Team Member · Space Technologies at Berkeley",
    dates: "Sept 2026 – Present",
    summary: "Avionics for a student liquid rocket engine: the electronics that read the sensors and move the valves during a hotfire.",
    bullets: [
      "Developing hotfire data-acquisition avionics where ESP32 boards read pressure, load, and temperature sensors, stream over Ethernet, and drive the valves and abort logic",
      "Designed a two-board magnetic encoder (ESP32, AS5600, RS-485) that reports absolute ball-valve angle so the DAQ can verify valve states",
      "Wrote the encoder link firmware in C (ESP-IDF, FreeRTOS) with 100 Hz CRC-checked frames and a parser that recovers from corrupted bytes, covered by 131 host tests",
      "Designed a 4-port Ethernet switch (KSZ8795 + STM32F407, locking JST GH ports) whose rev A schematic passed ERC with 448 pin connections verified",
    ],
    readouts: [
      { value: "100 Hz", label: "Encoder link" },
      { value: "131", label: "Firmware tests" },
      { value: "448", label: "Pins verified (ERC)" },
    ],
    tags: ["C", "ESP-IDF", "FreeRTOS", "RS-485", "Ethernet", "PCB design"],
    media: [
      {
        src: "/img/star-switch-schematic.jpg",
        alt: "Schematic sheet of the KSZ8795 Ethernet switch chip with its strap resistors and clock",
        caption: "Rev A Ethernet switch schematic (KSZ8795)",
        kind: "schematic",
      },
    ],
  },
  {
    id: "spacex",
    short: "SpaceX",
    event: "catch",
    phase: "Catch",
    phaseNote: "The tower that launched it catches it. Mission complete, and the next one starts.",
    org: "SpaceX",
    role: "Incoming Software Engineering Intern · Satellite Operations",
    dates: "Summer 2027",
    summary: "Joining the Starlink satellite operations team in Redmond, WA to write software that helps operate the constellation.",
    bullets: [],
    readouts: [
      { value: "Summer '27", label: "Start" },
      { value: "Redmond", label: "Washington" },
      { value: "Starlink", label: "Satellite ops" },
    ],
    tags: ["Software", "Satellite operations"],
  },
];
