import { buildAdjacencyGraph, countGraphEdges } from '../engine/puzzleEngine';
import { CellCoord, CellId, LevelConfig } from '../types/game';

export const LEVEL_TIME_LIMIT_SECONDS = 90;
export const GENIUS_TIME_LIMIT_SECONDS = 60;
export const MAX_RETRIES_PER_GAME = 2;
export const MAX_HINTS_PER_LEVEL = 1;

interface RawLevelSpec {
  id: number;
  name: string;
  difficulty: LevelConfig['difficulty'];
  tier: LevelConfig['tier'];
  subtitle: string;
  description: string;
  rows: number;
  cols: number;
  solutionCount: number;
  coords: CellCoord[];
  quantumLinks?: [CellId, CellId][];
  timeLimitSeconds?: number;
}

const RAW_LEVELS: RawLevelSpec[] = [
  {
    id: 1,
    name: 'H-Bridge',
    difficulty: 'Beginner',
    tier: 'standard',
    subtitle: 'Simple Grid Arrangement',
    description:
      'Two twin pillars linked across a central bridge. Fewer diagonal links make this an ideal warm-up.',
    rows: 3,
    cols: 4,
    solutionCount: 1064,
    coords: [
      { id: 'c1', row: 0, col: 0 },
      { id: 'c2', row: 0, col: 3 },
      { id: 'c3', row: 1, col: 0 },
      { id: 'c4', row: 1, col: 1 },
      { id: 'c5', row: 1, col: 2 },
      { id: 'c6', row: 1, col: 3 },
      { id: 'c7', row: 2, col: 0 },
      { id: 'c8', row: 2, col: 3 },
    ],
  },
  {
    id: 2,
    name: 'Hollow Frame',
    difficulty: 'Easy',
    tier: 'standard',
    subtitle: 'Perimeter Circuit',
    description:
      'Eight cells wrap around an empty core. Watch how corner cells still connect diagonally across edges.',
    rows: 3,
    cols: 3,
    solutionCount: 592,
    coords: [
      { id: 'c1', row: 0, col: 0 },
      { id: 'c2', row: 0, col: 1 },
      { id: 'c3', row: 0, col: 2 },
      { id: 'c4', row: 1, col: 0 },
      { id: 'c5', row: 1, col: 2 },
      { id: 'c6', row: 2, col: 0 },
      { id: 'c7', row: 2, col: 1 },
      { id: 'c8', row: 2, col: 2 },
    ],
  },
  {
    id: 3,
    name: 'Crown Vault',
    difficulty: 'Intermediate',
    tier: 'standard',
    subtitle: 'Asymmetric Archway',
    description:
      'A dense upper span meets two grounded wings, tightening central placement choices.',
    rows: 3,
    cols: 4,
    solutionCount: 98,
    coords: [
      { id: 'c1', row: 0, col: 1 },
      { id: 'c2', row: 0, col: 2 },
      { id: 'c3', row: 1, col: 0 },
      { id: 'c4', row: 1, col: 1 },
      { id: 'c5', row: 1, col: 2 },
      { id: 'c6', row: 1, col: 3 },
      { id: 'c7', row: 2, col: 0 },
      { id: 'c8', row: 2, col: 3 },
    ],
  },
  {
    id: 4,
    name: 'Twin Matrix',
    difficulty: 'Advanced',
    tier: 'standard',
    subtitle: 'Compact 2×4 Block',
    description:
      'Every inner cell touches five neighbors at once. Only 32 valid permutations survive.',
    rows: 2,
    cols: 4,
    solutionCount: 32,
    coords: [
      { id: 'c1', row: 0, col: 0 },
      { id: 'c2', row: 0, col: 1 },
      { id: 'c3', row: 0, col: 2 },
      { id: 'c4', row: 0, col: 3 },
      { id: 'c5', row: 1, col: 0 },
      { id: 'c6', row: 1, col: 1 },
      { id: 'c7', row: 1, col: 2 },
      { id: 'c8', row: 1, col: 3 },
    ],
  },
  {
    id: 5,
    name: 'Classic Cross',
    difficulty: 'Expert',
    tier: 'standard',
    subtitle: 'The Iconic 8-Box Puzzle',
    description:
      'The classic eight-box puzzle. Its two central hubs touch six neighbors each—leaving only 4 true solutions.',
    rows: 3,
    cols: 4,
    solutionCount: 4,
    coords: [
      { id: 'c1', row: 0, col: 1 },
      { id: 'c2', row: 0, col: 2 },
      { id: 'c3', row: 1, col: 0 },
      { id: 'c4', row: 1, col: 1 },
      { id: 'c5', row: 1, col: 2 },
      { id: 'c6', row: 1, col: 3 },
      { id: 'c7', row: 2, col: 1 },
      { id: 'c8', row: 2, col: 2 },
    ],
  },
  // Super Intelligent Levels (6–10)
  {
    id: 6,
    name: 'Twisted Blade',
    difficulty: 'Master',
    tier: 'super',
    subtitle: 'Asymmetric Trap Grid',
    description:
      'Broken symmetry creates deceptive dead ends around two 6-neighbor hubs. Only 6 solutions exist.',
    rows: 3,
    cols: 4,
    solutionCount: 6,
    coords: [
      { id: 'c1', row: 0, col: 0 },
      { id: 'c2', row: 0, col: 1 },
      { id: 'c3', row: 0, col: 2 },
      { id: 'c4', row: 1, col: 1 },
      { id: 'c5', row: 1, col: 2 },
      { id: 'c6', row: 1, col: 3 },
      { id: 'c7', row: 2, col: 1 },
      { id: 'c8', row: 2, col: 2 },
    ],
  },
  {
    id: 7,
    name: 'Winged Cross',
    difficulty: 'Grandmaster',
    tier: 'super',
    subtitle: 'Quantum Wing Bridge',
    description:
      'A purple Quantum Link fuses the far left and right wings together—leaving only 4 valid arrangements.',
    rows: 3,
    cols: 4,
    solutionCount: 4,
    coords: [
      { id: 'c1', row: 0, col: 1 },
      { id: 'c2', row: 0, col: 2 },
      { id: 'c3', row: 1, col: 0 },
      { id: 'c4', row: 1, col: 1 },
      { id: 'c5', row: 1, col: 2 },
      { id: 'c6', row: 1, col: 3 },
      { id: 'c7', row: 2, col: 1 },
      { id: 'c8', row: 2, col: 2 },
    ],
    quantumLinks: [['c3', 'c6']],
  },
  {
    id: 8,
    name: 'Matrix Warp',
    difficulty: 'Genius',
    tier: 'super',
    subtitle: 'Dual Quantum Bridges',
    description:
      'Twin Quantum Links fold the 2×4 matrix across space. Mathematically unique (2 mirror solutions out of 40,320).',
    rows: 2,
    cols: 4,
    solutionCount: 2,
    coords: [
      { id: 'c1', row: 0, col: 0 },
      { id: 'c2', row: 0, col: 1 },
      { id: 'c3', row: 0, col: 2 },
      { id: 'c4', row: 0, col: 3 },
      { id: 'c5', row: 1, col: 0 },
      { id: 'c6', row: 1, col: 1 },
      { id: 'c7', row: 1, col: 2 },
      { id: 'c8', row: 1, col: 3 },
    ],
    quantumLinks: [
      ['c1', 'c3'],
      ['c6', 'c8'],
    ],
  },
  {
    id: 9,
    name: 'Crown Singularity',
    difficulty: 'Prodigy',
    tier: 'super',
    subtitle: 'Tri-Arc Asymmetric Web',
    description:
      'Three diagonal Quantum Links lock the Crown Vault into a single unique solution pair.',
    rows: 3,
    cols: 4,
    solutionCount: 2,
    coords: [
      { id: 'c1', row: 0, col: 1 },
      { id: 'c2', row: 0, col: 2 },
      { id: 'c3', row: 1, col: 0 },
      { id: 'c4', row: 1, col: 1 },
      { id: 'c5', row: 1, col: 2 },
      { id: 'c6', row: 1, col: 3 },
      { id: 'c7', row: 2, col: 0 },
      { id: 'c8', row: 2, col: 3 },
    ],
    quantumLinks: [
      ['c1', 'c6'],
      ['c3', 'c5'],
      ['c4', 'c8'],
    ],
  },
  {
    id: 10,
    name: 'Hyper-Cross Nexus',
    difficulty: 'Super Intelligent',
    tier: 'super',
    subtitle: 'Ultimate 20-Edge Singularity',
    description:
      'The ultimate NoNext test: 20 total adjacency links with 3 Quantum Bridges and only 2 mirror solutions.',
    rows: 3,
    cols: 4,
    solutionCount: 2,
    coords: [
      { id: 'c1', row: 0, col: 1 },
      { id: 'c2', row: 0, col: 2 },
      { id: 'c3', row: 1, col: 0 },
      { id: 'c4', row: 1, col: 1 },
      { id: 'c5', row: 1, col: 2 },
      { id: 'c6', row: 1, col: 3 },
      { id: 'c7', row: 2, col: 1 },
      { id: 'c8', row: 2, col: 2 },
    ],
    quantumLinks: [
      ['c1', 'c6'],
      ['c2', 'c7'],
      ['c3', 'c6'],
    ],
  },
  // Genius Mode (11–15): numbers 1–10, 60-second timer, very few solutions.
  {
    id: 11,
    name: 'Notch Lattice',
    difficulty: 'Visionary',
    tier: 'genius',
    subtitle: 'Broken Stair Quantum Web',
    description:
      'A sheared 10-cell stair locked by four Quantum Links. Only 12 arrangements of 1–10 survive.',
    rows: 3,
    cols: 4,
    solutionCount: 12,
    timeLimitSeconds: GENIUS_TIME_LIMIT_SECONDS,
    coords: [
      { id: 'c1', row: 0, col: 0 },
      { id: 'c2', row: 0, col: 1 },
      { id: 'c3', row: 0, col: 2 },
      { id: 'c4', row: 0, col: 3 },
      { id: 'c5', row: 1, col: 0 },
      { id: 'c6', row: 1, col: 1 },
      { id: 'c7', row: 1, col: 2 },
      { id: 'c8', row: 2, col: 1 },
      { id: 'c9', row: 2, col: 2 },
      { id: 'c10', row: 2, col: 3 },
    ],
    quantumLinks: [
      ['c5', 'c7'],
      ['c1', 'c9'],
      ['c2', 'c8'],
      ['c2', 'c9'],
    ],
  },
  {
    id: 12,
    name: 'Twin Citadel',
    difficulty: 'Strategist',
    tier: 'genius',
    subtitle: 'Paired Tower Grid',
    description:
      'Twin towers share a dense core. Four quantum bridges cut the field to 8 valid layouts.',
    rows: 4,
    cols: 3,
    solutionCount: 8,
    timeLimitSeconds: GENIUS_TIME_LIMIT_SECONDS,
    coords: [
      { id: 'c1', row: 0, col: 0 },
      { id: 'c2', row: 0, col: 1 },
      { id: 'c3', row: 1, col: 0 },
      { id: 'c4', row: 1, col: 1 },
      { id: 'c5', row: 1, col: 2 },
      { id: 'c6', row: 2, col: 0 },
      { id: 'c7', row: 2, col: 1 },
      { id: 'c8', row: 2, col: 2 },
      { id: 'c9', row: 3, col: 0 },
      { id: 'c10', row: 3, col: 1 },
    ],
    quantumLinks: [
      ['c2', 'c7'],
      ['c4', 'c10'],
      ['c2', 'c6'],
      ['c3', 'c5'],
    ],
  },
  {
    id: 13,
    name: 'Shear Web',
    difficulty: 'Logician',
    tier: 'genius',
    subtitle: 'Staggered Three-Row Lattice',
    description:
      'The rows slide past each other, and four Quantum Links leave only 6 places for 1 through 10.',
    rows: 3,
    cols: 4,
    solutionCount: 6,
    timeLimitSeconds: GENIUS_TIME_LIMIT_SECONDS,
    coords: [
      { id: 'c1', row: 0, col: 1 },
      { id: 'c2', row: 0, col: 2 },
      { id: 'c3', row: 0, col: 3 },
      { id: 'c4', row: 1, col: 0 },
      { id: 'c5', row: 1, col: 1 },
      { id: 'c6', row: 1, col: 2 },
      { id: 'c7', row: 1, col: 3 },
      { id: 'c8', row: 2, col: 0 },
      { id: 'c9', row: 2, col: 1 },
      { id: 'c10', row: 2, col: 2 },
    ],
    quantumLinks: [
      ['c4', 'c6'],
      ['c5', 'c7'],
      ['c1', 'c7'],
      ['c7', 'c9'],
    ],
  },
  {
    id: 14,
    name: 'Anchor Reliquary',
    difficulty: 'Polymath',
    tier: 'genius',
    subtitle: '3×3 Vault with Anchor',
    description:
      'A packed 3×3 vault pinned by one anchor cell. Four Quantum Links leave 4 true solutions.',
    rows: 4,
    cols: 3,
    solutionCount: 4,
    timeLimitSeconds: GENIUS_TIME_LIMIT_SECONDS,
    coords: [
      { id: 'c1', row: 0, col: 0 },
      { id: 'c2', row: 0, col: 1 },
      { id: 'c3', row: 0, col: 2 },
      { id: 'c4', row: 1, col: 0 },
      { id: 'c5', row: 1, col: 1 },
      { id: 'c6', row: 1, col: 2 },
      { id: 'c7', row: 2, col: 0 },
      { id: 'c8', row: 2, col: 1 },
      { id: 'c9', row: 2, col: 2 },
      { id: 'c10', row: 3, col: 0 },
    ],
    quantumLinks: [
      ['c2', 'c8'],
      ['c1', 'c8'],
      ['c1', 'c3'],
      ['c1', 'c6'],
    ],
  },
  {
    id: 15,
    name: 'Spire Singularity',
    difficulty: 'Apex',
    tier: 'genius',
    subtitle: 'Degree-8 Spire',
    description:
      'The center of the spire touches eight neighbors, then four Quantum Links cross the shaft. Only 2 mirror solutions remain.',
    rows: 4,
    cols: 3,
    solutionCount: 2,
    timeLimitSeconds: GENIUS_TIME_LIMIT_SECONDS,
    coords: [
      { id: 'c1', row: 0, col: 1 },
      { id: 'c2', row: 1, col: 0 },
      { id: 'c3', row: 1, col: 1 },
      { id: 'c4', row: 1, col: 2 },
      { id: 'c5', row: 2, col: 0 },
      { id: 'c6', row: 2, col: 1 },
      { id: 'c7', row: 2, col: 2 },
      { id: 'c8', row: 3, col: 0 },
      { id: 'c9', row: 3, col: 1 },
      { id: 'c10', row: 3, col: 2 },
    ],
    quantumLinks: [
      ['c3', 'c9'],
      ['c3', 'c8'],
      ['c2', 'c7'],
      ['c5', 'c7'],
    ],
  },
];

export const LEVELS: LevelConfig[] = RAW_LEVELS.map((raw) => {
  const quantumLinks = raw.quantumLinks ?? [];
  const cells = buildAdjacencyGraph(raw.coords, quantumLinks);
  return {
    id: raw.id,
    name: raw.name,
    difficulty: raw.difficulty,
    tier: raw.tier,
    subtitle: raw.subtitle,
    description: raw.description,
    rows: raw.rows,
    cols: raw.cols,
    timeLimitSeconds: raw.timeLimitSeconds ?? LEVEL_TIME_LIMIT_SECONDS,
    cells,
    quantumLinks,
    edgeCount: countGraphEdges(cells),
    solutionCount: raw.solutionCount,
  };
});

export function getLevelById(levelId: number): LevelConfig {
  return LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
}
