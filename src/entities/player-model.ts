import { VoxelModelDef, VoxelPaletteEntry, PartDef } from '../voxel/model';
import { PLAYER_COLORS, PLAYER_VOXEL_SIZE } from '../config/player';

function entry(color: number): VoxelPaletteEntry {
  return { color };
}

const PALETTE: Record<string, VoxelPaletteEntry> = {
  h: entry(PLAYER_COLORS.hair),
  s: entry(PLAYER_COLORS.skin),
  e: entry(PLAYER_COLORS.eye),
  r: entry(PLAYER_COLORS.cloak),
  c: entry(PLAYER_COLORS.shirt),
  b: entry(PLAYER_COLORS.belt),
  t: entry(PLAYER_COLORS.trousers),
  o: entry(PLAYER_COLORS.boot),
  d: entry(PLAYER_COLORS.sole),
  p: entry(PLAYER_COLORS.pouch),
  k: entry(PLAYER_COLORS.satchel),
  a: entry(PLAYER_COLORS.strap),
};

// Shared model grid: x 0..7 (8 wide), y 0..13 (14 tall), z 0..4 (5 deep).
// Front is +z (z = 4 is the face). Parts use integer offsets so no two parts
// occupy the same voxel, which avoids z-fighting between separate meshes.
// Each layer is y; each row in a layer is z; each char is x.

// Head: 6 wide, 6 tall, 5 deep. Hair on top/back/sides, skin face at front
// with two dark eyes, bangs over the brow.
const HEAD: string[][] = [
  ['hhhhhh', 'hhhhhh', 'hssssh', 'hssssh', 'ssssss'],
  ['hhhhhh', 'hhhhhh', 'hssssh', 'hssssh', 'ssssss'],
  ['hhhhhh', 'hhhhhh', 'hssssh', 'hssssh', 'sesses'],
  ['hhhhhh', 'hhhhhh', 'hssssh', 'hssssh', 'hhhhhh'],
  ['hhhhhh', 'hhhhhh', 'hhhhhh', 'hhhhhh', 'hhhhhh'],
  ['.hhhh.', '.hhhh.', '.hhhh.', '.hhhh.', '.hhhh.'],
];

// Ponytail: 3 stepped hair segments hanging behind the head.
const PONYTAIL: string[][] = [
  ['h.', '..'],
  ['h.', '..'],
  ['hh', 'h.'],
  ['hh', 'h.'],
  ['hh', 'hh'],
  ['hh', 'hh'],
];

// Torso: belt at the bottom, cream shirt above with a diagonal strap.
const TORSO: string[][] = [
  ['bbbb', 'bbbb', 'bbbb'],
  ['cccc', 'cccc', 'cacc'],
  ['cccc', 'cccc', 'ccac'],
];

// Cloak: red back panel plus shoulder caps, open at the front so the shirt
// shows. The centre stays empty where the torso sits.
const CLOAK: string[][] = [
  ['rrrrrrrr', '........', '........', '........', '........'],
  ['rrrrrrrr', 'rr....rr', 'rr....rr', '........', '........'],
  ['rrrrrrrr', 'rr....rr', 'rr....rr', '........', '........'],
];

// Arm: cream sleeve with a skin hand at the bottom.
const ARM: string[][] = [
  ['ss', 'ss'],
  ['cc', 'cc'],
  ['cc', 'cc'],
  ['cc', 'cc'],
];

// Leg: dark sole, brown boot, cream cuff, green trousers.
const LEG: string[][] = [
  ['dd', 'dd'],
  ['oo', 'oo'],
  ['cc', 'cc'],
  ['tt', 'tt'],
  ['tt', 'tt'],
];

// Satchel: brown bag on the back hip.
const SATCHEL: string[][] = [['kkk'], ['kkk'], ['kkk']];

function part(
  name: string,
  pivot: [number, number, number],
  offset: [number, number, number],
  layers: string[][]
): PartDef {
  return { name, pivot, offset, layers };
}

export const PLAYER_MODEL: VoxelModelDef = {
  id: 'player',
  voxelSize: PLAYER_VOXEL_SIZE,
  palette: PALETTE,
  parts: [
    part('head', [3, 0, 2], [1, 8, 0], HEAD),
    part('ponytail', [1, 6, 1], [3, 8, -2], PONYTAIL),
    part('torso', [2, 0, 1.5], [2, 5, 1], TORSO),
    part('cloak', [4, 3, 2.5], [0, 5, 0], CLOAK),
    part('armL', [1, 4, 1], [0, 2, 1], ARM),
    part('armR', [1, 4, 1], [6, 2, 1], ARM),
    part('legL', [1, 5, 1], [2, 0, 1], LEG),
    part('legR', [1, 5, 1], [4, 0, 1], LEG),
    part('satchel', [1.5, 2, 0.5], [2, 3, 0], SATCHEL),
  ],
};

export const PLAYER_PARTS = {
  head: 'head',
  ponytail: 'ponytail',
  torso: 'torso',
  cloak: 'cloak',
  armL: 'armL',
  armR: 'armR',
  legL: 'legL',
  legR: 'legR',
  satchel: 'satchel',
} as const;
