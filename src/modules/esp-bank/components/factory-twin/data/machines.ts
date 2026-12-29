export type TwinMachineStatus = "working" | "repair";

export interface TwinTool {
  id: string;
  name: string;
  health: number; // 0..100
  status: "healthy" | "warning" | "critical";
}

export interface TwinMachine {
  id: string;
  code: string;
  name: string;
  line: "Line 1" | "Line 2" | "Line 3" | "Line 4" | "Line 5";
  status: TwinMachineStatus;
  efficiency: number; // 0..100
  position: [number, number, number];
  rotationY?: number;
  tools: TwinTool[];
}

export const TWIN_MACHINES: TwinMachine[] = [
  {
    id: "m-1",
    code: "W - 1A",
    name: "Winding Unit Alpha",
    line: "Line 1",
    status: "working",
    efficiency: 88,
    position: [-5, 0, -3.6],
    rotationY: 0.3,
    tools: [
      { id: "t-1a", name: "V-Wire Guide Head", health: 92, status: "healthy" },
      { id: "t-1b", name: "Servo Tensioner", health: 85, status: "healthy" },
      { id: "t-1c", name: "Welding Electrode", health: 74, status: "healthy" },
    ],
  },
  {
    id: "m-2",
    code: "T - 9R",
    name: "CNC Turret Punch #1",
    line: "Line 1",
    status: "working",
    efficiency: 77,
    position: [0, 0, -3.6],
    rotationY: 0,
    tools: [
      { id: "t-2a", name: "Station-A Punch Die", health: 82, status: "healthy" },
      { id: "t-2b", name: "Hydraulic Stripper", health: 71, status: "healthy" },
      { id: "t-2c", name: "Optical Index Sensor", health: 95, status: "healthy" },
    ],
  },
  {
    id: "m-3",
    code: "Z - 8X",
    name: "Winding Unit Beta",
    line: "Line 2",
    status: "repair",
    efficiency: 28,
    position: [5, 0, -3.6],
    rotationY: -0.35,
    tools: [
      { id: "t-3a", name: "Welding Head", health: 24, status: "critical" },
      { id: "t-3b", name: "Hydraulic Gripper", health: 46, status: "warning" },
      { id: "t-3c", name: "Servo Sensor", health: 61, status: "warning" },
    ],
  },
  {
    id: "m-4",
    code: "W - 2B",
    name: "Laser Seam Welder",
    line: "Line 2",
    status: "working",
    efficiency: 91,
    position: [-5, 0, 3.4],
    rotationY: 0.25,
    tools: [
      { id: "t-4a", name: "Fiber Laser Nozzle", health: 94, status: "healthy" },
      { id: "t-4b", name: "Cooling Loop Valve", health: 88, status: "healthy" },
      { id: "t-4c", name: "Fume Extractor Unit", health: 79, status: "healthy" },
    ],
  },
  {
    id: "m-5",
    code: "P - 4C",
    name: "CNC Turret Punch #2",
    line: "Line 3",
    status: "repair",
    efficiency: 36,
    position: [0, 0, 3.4],
    rotationY: 0.1,
    tools: [
      { id: "t-5a", name: "Slotted Die Matrix", health: 31, status: "critical" },
      { id: "t-5b", name: "Auto-Clamp Gripper", health: 49, status: "warning" },
      { id: "t-5c", name: "Ram Pressure Gauge", health: 84, status: "healthy" },
    ],
  },
  {
    id: "m-6",
    code: "L - 6D",
    name: "Laser Cut Cell",
    line: "Line 3",
    status: "working",
    efficiency: 84,
    position: [5, 0, 3.4],
    rotationY: -0.25,
    tools: [
      { id: "t-6a", name: "Focus Lens Assembly", health: 89, status: "healthy" },
      { id: "t-6b", name: "Assist Gas Manifold", health: 80, status: "healthy" },
      { id: "t-6c", name: "Height Follower Probe", health: 77, status: "healthy" },
    ],
  },
];

export const TWIN_SUMMARY = {
  total: 201,
  working: 15,
  underRepair: 4,
  toBeRepaired: 5,
  workingHours: "1,482.5 h",
  activeStaff: "24/30",
  voltage: "42/60 V",
  lineProgress: [
    { id: "LP-2", completed: 142, planned: 180, color: "#4ade80" },
    { id: "LP-3", completed: 89, planned: 160, color: "#f97316" },
  ],
};
