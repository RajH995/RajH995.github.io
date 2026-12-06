/** Who the site is about. Every page-level fact lives here, so it changes in one place. */

export const PROFILE = {
  name: "Rajeev Hotlani",
  callsign: "RH-28",
  school: "UC Berkeley",
  program: "M.E.T. (Management, Entrepreneurship & Technology)",
  majors: ["EECS", "Aerospace Engineering", "Business Administration"],
  gradYear: 2028,
  gpa: "4.0",
  location: "Berkeley, CA",
  email: "rajeev_hotlani@berkeley.edu",
  github: "https://github.com/RajH995",
  githubHandle: "RajH995",
  resume: "/resume/Rajeev_Hotlani_Resume.pdf",
  headshot: "/img/crew-portrait.jpg",
  offDuty: {
    src: "/img/race.jpg",
    alt: "Rajeev running a trail race, bib 3264",
    caption: "Off-nominal hours · race day",
  },
  tagline:
    "I build software for things that fly: flight software, avionics, and AI tools for engineers. Incoming SpaceX Starlink software intern.",
} as const;

export const SKILLS: { group: string; items: string[] }[] = [
  { group: "Languages", items: ["Python", "C++", "C", "C#", "TypeScript", "JavaScript", "Java", "SQL", "R", "Dart", "Bash"] },
  { group: "Frameworks", items: ["React", "React Native", "Next.js", "Node.js", ".NET", "FastAPI", "Three.js", "Tauri"] },
  {
    group: "Infra & Data",
    items: ["Docker", "Kubernetes", "AWS (Bedrock)", "Stripe", "MongoDB", "PostgreSQL", "TimescaleDB", "SQLite", "Git"],
  },
  {
    group: "ML & AI",
    items: ["PyTorch", "TensorRT", "ONNX Runtime", "Stable-Baselines3", "Gymnasium", "scikit-learn", "pandas", "NumPy"],
  },
  { group: "Tools & CAD", items: ["CMake", "pytest", "Vitest", "UDP", "WebSockets", "SolidWorks API", "OpenCASCADE"] },
];
