export const PLAYER_VOXEL_SIZE = 0.125;

export const PLAYER_DIMENSIONS = {
  widthVoxels: 8,
  heightVoxels: 14,
  depthVoxels: 5,
  headVoxels: 6,
} as const;

export const PLAYER_COLORS = {
  hair: 0x6b4226,
  skin: 0xf2b58a,
  eye: 0x1b1230,
  cloak: 0xd9363e,
  shirt: 0xf2e6c8,
  belt: 0x8a5a3c,
  trousers: 0x2f4a3a,
  boot: 0x7a4a2a,
  sole: 0x3a2414,
  pouch: 0x5e3a45,
  satchel: 0x8a5a3c,
  strap: 0x6b4230,
} as const;

export const PLAYER_ANIM = {
  runCycleHz: 2.4,
  runArmSwing: 0.9,
  runLegSwing: 0.8,
  runTorsoBob: 0.6,
  runTorsoLean: 0.12,
  runHeadBob: 0.3,
  ponytailSwing: 0.35,
  ponytailTrail: 0.5,
  cloakFlutter: 0.25,
  cloakTrail: 0.3,
  idleBreathHz: 0.5,
  idleBreath: 0.15,
  idleArmSway: 0.05,
  jumpTakeoffArms: 1.2,
  jumpTuckLegs: 1.1,
  jumpLandSquash: 0.5,
  slideLean: -0.9,
  slideLegForward: 1.3,
  slideArmBack: 0.8,
  stumblePitch: -1.0,
  stumbleLegs: 0.9,
  stumbleArms: 1.3,
  leanRoll: 0.35,
  leanYaw: 0.3,
} as const;

export const PLAYER_POSE_TIMES = {
  jumpTakeoff: 0.12,
  jumpApex: 0.45,
  jumpLand: 0.85,
  stumbleEnd: 0.9,
} as const;

export const BLOB_SHADOW = {
  baseScale: 1.0,
  minScale: 0.45,
  maxScale: 1.0,
  opacity: 0.35,
  radiusVoxels: 5,
  maxJumpHeightVoxels: 10,
} as const;
