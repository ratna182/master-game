import * as THREE from 'three';
import { buildModelGroup } from '../voxel/factory';
import { PLAYER_MODEL } from '../entities/player-model';
import { AnimState, applyPose, computePose, createPose, Pose } from '../entities/player-anim';
import { BlobShadow } from '../entities/blob-shadow';
import { PLAYER_VOXEL_SIZE } from '../config/player';

const ANIM_STATES: AnimState[] = ['idle', 'run', 'jump', 'slide', 'stumble', 'lean'];

export class PlayerView {
  private group: THREE.Group;
  private shadow: BlobShadow;
  private pose: Pose = createPose();
  private state: AnimState = 'run';
  private time = 0;
  private phase = 0;
  private speed = 1;
  private paused = false;
  private leanDir = 1;
  private ui: HTMLElement | null = null;

  constructor(
    private scene: THREE.Scene,
    private container: HTMLElement
  ) {
    this.group = buildModelGroup(PLAYER_MODEL);
    // Centre the figure on the origin: the model is 8 wide, 14 tall.
    this.group.position.x = -4 * PLAYER_VOXEL_SIZE;
    this.group.position.z = -2.5 * PLAYER_VOXEL_SIZE;
    this.scene.add(this.group);

    this.shadow = new BlobShadow();
    this.shadow.object.position.y = 0.01;
    this.scene.add(this.shadow.object);

    this.buildUi();
  }

  private buildUi(): void {
    const panel = document.createElement('div');
    panel.style.position = 'absolute';
    panel.style.top = '16px';
    panel.style.right = '16px';
    panel.style.background = 'rgba(26, 26, 46, 0.9)';
    panel.style.border = '1px solid #ffc83d';
    panel.style.borderRadius = '8px';
    panel.style.padding = '12px';
    panel.style.color = '#fff';
    panel.style.fontFamily = 'monospace';
    panel.style.fontSize = '12px';
    panel.style.zIndex = '100';
    panel.style.pointerEvents = 'auto';
    panel.style.maxWidth = '320px';
    panel.style.maxHeight = '90vh';
    panel.style.overflowY = 'auto';

    const title = document.createElement('div');
    title.textContent = 'PLAYER VIEWER';
    title.style.fontWeight = 'bold';
    title.style.color = '#ffc83d';
    title.style.marginBottom = '8px';
    panel.appendChild(title);

    const btnWrap = document.createElement('div');
    btnWrap.style.display = 'flex';
    btnWrap.style.flexWrap = 'wrap';
    btnWrap.style.gap = '4px';
    btnWrap.style.marginBottom = '8px';
    for (const s of ANIM_STATES) {
      const btn = document.createElement('button');
      btn.textContent = s;
      btn.style.minHeight = '32px';
      btn.onclick = () => {
        this.state = s;
        this.phase = 0;
      };
      btnWrap.appendChild(btn);
    }
    panel.appendChild(btnWrap);

    const speedLabel = document.createElement('div');
    speedLabel.textContent = `Speed: ${this.speed.toFixed(2)}x`;
    speedLabel.style.marginBottom = '4px';
    panel.appendChild(speedLabel);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '2';
    slider.step = '0.05';
    slider.value = '1';
    slider.style.width = '100%';
    slider.style.marginBottom = '8px';
    slider.oninput = () => {
      this.speed = Number(slider.value);
      speedLabel.textContent = `Speed: ${this.speed.toFixed(2)}x`;
    };
    panel.appendChild(slider);

    const pauseBtn = document.createElement('button');
    pauseBtn.textContent = 'Pause';
    pauseBtn.style.marginBottom = '8px';
    pauseBtn.onclick = () => {
      this.paused = !this.paused;
      pauseBtn.textContent = this.paused ? 'Resume' : 'Pause';
    };
    panel.appendChild(pauseBtn);

    const refTitle = document.createElement('div');
    refTitle.textContent = 'Reference';
    refTitle.style.marginTop = '8px';
    refTitle.style.paddingTop = '8px';
    refTitle.style.borderTop = '1px solid #555';
    refTitle.style.marginBottom = '4px';
    panel.appendChild(refTitle);

    for (const file of ['character.jpg', 'character-poses.jpg']) {
      const img = document.createElement('img');
      img.src = `/reference/${file}`;
      img.alt = file;
      img.style.width = '100%';
      img.style.marginBottom = '6px';
      img.style.borderRadius = '4px';
      panel.appendChild(img);
    }

    this.container.appendChild(panel);
    this.ui = panel;
  }

  setState(state: AnimState): void {
    this.state = state;
    this.phase = 0;
  }

  update(deltaSeconds: number): void {
    if (this.paused) return;
    this.time += deltaSeconds * this.speed;
    this.phase += deltaSeconds * this.speed;
    // Loop jump/stumble phase over a fixed duration.
    if (this.state === 'jump' || this.state === 'stumble') {
      this.phase = this.phase % 1;
    }
    computePose(this.state, this.time, this.phase, this.leanDir, this.pose);
    applyPose(this.group, this.pose);

    // Jump height drives the blob shadow scale.
    const jumpHeight = this.state === 'jump' ? Math.sin(Math.min(1, this.phase) * Math.PI) * 8 : 0;
    this.shadow.update(jumpHeight);
  }

  dispose(): void {
    this.scene.remove(this.group);
    this.scene.remove(this.shadow.object);
    this.shadow.dispose();
    if (this.ui !== null) {
      this.container.removeChild(this.ui);
    }
  }
}
