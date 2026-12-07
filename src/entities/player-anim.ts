import * as THREE from 'three';
import { PLAYER_ANIM, PLAYER_POSE_TIMES } from '../config/player';
import { PLAYER_PARTS } from './player-model';

export type AnimState = 'idle' | 'run' | 'jump' | 'slide' | 'stumble' | 'lean';

export interface PartRotation {
  x: number;
  y: number;
  z: number;
}

export interface Pose {
  rootY: number;
  rootPitch: number;
  rootRoll: number;
  rootYaw: number;
  head: PartRotation;
  ponytail: PartRotation;
  torso: PartRotation;
  cloak: PartRotation;
  armL: PartRotation;
  armR: PartRotation;
  legL: PartRotation;
  legR: PartRotation;
  satchel: PartRotation;
}

function zeroRotation(): PartRotation {
  return { x: 0, y: 0, z: 0 };
}

export function createPose(): Pose {
  return {
    rootY: 0,
    rootPitch: 0,
    rootRoll: 0,
    rootYaw: 0,
    head: zeroRotation(),
    ponytail: zeroRotation(),
    torso: zeroRotation(),
    cloak: zeroRotation(),
    armL: zeroRotation(),
    armR: zeroRotation(),
    legL: zeroRotation(),
    legR: zeroRotation(),
    satchel: zeroRotation(),
  };
}

function resetPose(pose: Pose): void {
  pose.rootY = 0;
  pose.rootPitch = 0;
  pose.rootRoll = 0;
  pose.rootYaw = 0;
  const parts = [
    pose.head,
    pose.ponytail,
    pose.torso,
    pose.cloak,
    pose.armL,
    pose.armR,
    pose.legL,
    pose.legR,
    pose.satchel,
  ];
  for (const part of parts) {
    part.x = 0;
    part.y = 0;
    part.z = 0;
  }
}

function applyIdle(pose: Pose, t: number): void {
  const breath = Math.sin(t * Math.PI * 2 * PLAYER_ANIM.idleBreathHz);
  pose.rootY = breath * PLAYER_ANIM.idleBreath;
  pose.armL.x = breath * PLAYER_ANIM.idleArmSway;
  pose.armR.x = -breath * PLAYER_ANIM.idleArmSway;
  pose.ponytail.x = breath * PLAYER_ANIM.ponytailSwing * 0.4;
  pose.cloak.x = breath * PLAYER_ANIM.cloakFlutter * 0.3;
}

function applyRun(pose: Pose, t: number): void {
  const phase = t * Math.PI * 2 * PLAYER_ANIM.runCycleHz;
  const swing = Math.sin(phase);
  const bob = Math.abs(Math.sin(phase));

  pose.rootY = bob * PLAYER_ANIM.runTorsoBob;
  pose.rootPitch = PLAYER_ANIM.runTorsoLean;
  pose.head.x = -PLAYER_ANIM.runTorsoLean * 0.5 + bob * PLAYER_ANIM.runHeadBob;

  pose.armL.x = swing * PLAYER_ANIM.runArmSwing;
  pose.armR.x = -swing * PLAYER_ANIM.runArmSwing;
  pose.legL.x = -swing * PLAYER_ANIM.runLegSwing;
  pose.legR.x = swing * PLAYER_ANIM.runLegSwing;

  pose.ponytail.x = PLAYER_ANIM.ponytailTrail + swing * PLAYER_ANIM.ponytailSwing;
  pose.cloak.x = PLAYER_ANIM.cloakTrail + swing * PLAYER_ANIM.cloakFlutter;
  pose.satchel.x = swing * PLAYER_ANIM.cloakFlutter;
}

function applyJump(pose: Pose, u: number): void {
  const { jumpTakeoff, jumpApex, jumpLand } = PLAYER_POSE_TIMES;
  if (u < jumpTakeoff) {
    // Takeoff: arms drive up, legs extend.
    const k = u / jumpTakeoff;
    pose.armL.x = -PLAYER_ANIM.jumpTakeoffArms * k;
    pose.armR.x = -PLAYER_ANIM.jumpTakeoffArms * k;
    pose.legL.x = PLAYER_ANIM.runLegSwing * 0.5 * k;
    pose.legR.x = -PLAYER_ANIM.runLegSwing * 0.5 * k;
    pose.ponytail.x = PLAYER_ANIM.ponytailTrail * k;
    pose.cloak.x = PLAYER_ANIM.cloakTrail * k;
  } else if (u < jumpLand) {
    // Tuck: legs fold, arms reach forward.
    const k = (u - jumpTakeoff) / (jumpLand - jumpTakeoff);
    const tuck = Math.sin(k * Math.PI) * PLAYER_ANIM.jumpTuckLegs;
    pose.legL.x = tuck;
    pose.legR.x = tuck * 0.7;
    pose.armL.x = -PLAYER_ANIM.jumpTakeoffArms * 0.6;
    pose.armR.x = -PLAYER_ANIM.jumpTakeoffArms * 0.6;
    pose.ponytail.x = PLAYER_ANIM.ponytailTrail + Math.sin(k * Math.PI) * 0.4;
    pose.cloak.x = PLAYER_ANIM.cloakTrail + Math.sin(k * Math.PI) * 0.5;
    void jumpApex;
  } else {
    // Land: squash down, arms drop.
    const k = (u - jumpLand) / (1 - jumpLand);
    pose.rootY = -PLAYER_ANIM.jumpLandSquash * (1 - k);
    pose.legL.x = PLAYER_ANIM.jumpLandSquash * (1 - k);
    pose.legR.x = PLAYER_ANIM.jumpLandSquash * (1 - k);
    pose.ponytail.x = PLAYER_ANIM.ponytailSwing * (1 - k);
    pose.cloak.x = PLAYER_ANIM.cloakFlutter * (1 - k);
  }
}

function applySlide(pose: Pose): void {
  pose.rootPitch = PLAYER_ANIM.slideLean;
  pose.rootY = -2;
  pose.legL.x = -PLAYER_ANIM.slideLegForward;
  pose.legR.x = -PLAYER_ANIM.slideLegForward * 0.8;
  pose.armL.x = PLAYER_ANIM.slideArmBack;
  pose.armR.x = PLAYER_ANIM.slideArmBack;
  pose.head.x = -PLAYER_ANIM.slideLean * 0.6;
  pose.ponytail.x = PLAYER_ANIM.ponytailTrail;
  pose.cloak.x = PLAYER_ANIM.cloakTrail;
}

function applyStumble(pose: Pose, u: number): void {
  const k = Math.min(1, u / PLAYER_POSE_TIMES.stumbleEnd);
  const ease = 1 - (1 - k) * (1 - k);
  pose.rootPitch = PLAYER_ANIM.stumblePitch * ease;
  pose.rootY = -1.5 * ease;
  pose.legL.x = -PLAYER_ANIM.stumbleLegs * ease;
  pose.legR.x = -PLAYER_ANIM.stumbleLegs * 0.7 * ease;
  pose.armL.x = -PLAYER_ANIM.stumbleArms * ease;
  pose.armR.x = -PLAYER_ANIM.stumbleArms * ease;
  pose.armL.z = PLAYER_ANIM.stumbleArms * 0.5 * ease;
  pose.armR.z = -PLAYER_ANIM.stumbleArms * 0.5 * ease;
  pose.head.x = -PLAYER_ANIM.stumblePitch * 0.4 * ease;
  pose.ponytail.x = -PLAYER_ANIM.ponytailSwing * ease;
  pose.cloak.x = -PLAYER_ANIM.cloakFlutter * ease;
}

function applyLean(pose: Pose, dir: number): void {
  pose.rootRoll = -dir * PLAYER_ANIM.leanRoll;
  pose.rootYaw = -dir * PLAYER_ANIM.leanYaw;
  pose.head.z = dir * PLAYER_ANIM.leanRoll * 0.5;
  pose.armL.z = dir * PLAYER_ANIM.leanRoll;
  pose.armR.z = dir * PLAYER_ANIM.leanRoll;
  pose.cloak.z = -dir * PLAYER_ANIM.cloakFlutter;
  pose.ponytail.z = dir * PLAYER_ANIM.ponytailSwing * 0.5;
}

export function computePose(
  state: AnimState,
  t: number,
  u: number,
  leanDir: number,
  out: Pose
): void {
  resetPose(out);
  switch (state) {
    case 'idle':
      applyIdle(out, t);
      break;
    case 'run':
      applyRun(out, t);
      break;
    case 'jump':
      applyJump(out, u);
      break;
    case 'slide':
      applySlide(out);
      break;
    case 'stumble':
      applyStumble(out, u);
      break;
    case 'lean':
      applyLean(out, leanDir);
      break;
  }
}

function applyRotation(obj: THREE.Object3D | undefined, r: PartRotation): void {
  if (obj === undefined) return;
  obj.rotation.set(r.x, r.y, r.z);
}

export function applyPose(group: THREE.Group, pose: Pose): void {
  group.position.y = pose.rootY;
  group.rotation.set(pose.rootPitch, pose.rootYaw, pose.rootRoll);

  applyRotation(group.getObjectByName(PLAYER_PARTS.head), pose.head);
  applyRotation(group.getObjectByName(PLAYER_PARTS.ponytail), pose.ponytail);
  applyRotation(group.getObjectByName(PLAYER_PARTS.torso), pose.torso);
  applyRotation(group.getObjectByName(PLAYER_PARTS.cloak), pose.cloak);
  applyRotation(group.getObjectByName(PLAYER_PARTS.armL), pose.armL);
  applyRotation(group.getObjectByName(PLAYER_PARTS.armR), pose.armR);
  applyRotation(group.getObjectByName(PLAYER_PARTS.legL), pose.legL);
  applyRotation(group.getObjectByName(PLAYER_PARTS.legR), pose.legR);
  applyRotation(group.getObjectByName(PLAYER_PARTS.satchel), pose.satchel);
}
