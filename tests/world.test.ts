import { describe, it, expect } from 'vitest';

// Mock document.createElement so Three.js CanvasTexture (sky gradient) works in node
if (typeof document === 'undefined') {
  // @ts-expect-error - test mock
  global.document = {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({
        createLinearGradient: () => ({ addColorStop: () => {} }),
        fillRect: () => {},
        fillStyle: '',
      }),
    }),
  } as any;
}

import { Track } from '../src/world/track';
import { GAME } from '../src/config/game';
import { BiomeManager } from '../src/world/biome-manager';
import { BIOMES } from '../src/config/biomes';
import * as THREE from 'three';
import { SPAWN_AHEAD_Z, DESPAWN_BEHIND_Z } from '../src/app/constants';

describe('Track segment pooling', () => {
  it('keeps a constant active segment count across shifts', () => {
    const track = new Track();
    const scene = new THREE.Scene();
    track.addTo(scene);

    const activeCount = track['activeSegments'].length;
    expect(activeCount).toBeGreaterThan(0);

    // Shift by one full segment length — the behind-most segment recycles ahead
    track.shift(-GAME.trackSegmentLength - 1);
    track.updateMatrices();

    // Active count must stay the same (pool recycling, no growth)
    expect(track['activeSegments'].length).toBe(activeCount);

    // Every segment's far end must be at or ahead of DESPAWN_BEHIND_Z
    for (const seg of track['activeSegments']) {
      const end = seg.z + seg.length;
      expect(end).toBeGreaterThanOrEqual(DESPAWN_BEHIND_Z);
    }

    // Segments must cover the span up to SPAWN_AHEAD_Z
    const maxEnd = Math.max(...track['activeSegments'].map((s) => s.z + s.length));
    expect(maxEnd).toBeGreaterThanOrEqual(SPAWN_AHEAD_Z - GAME.trackSegmentLength);

    track.dispose();
    scene.remove(...scene.children);
  });

  it('covers the full active span without gaps', () => {
    const track = new Track();
    const scene = new THREE.Scene();
    track.addTo(scene);

    const segs = track['activeSegments'];
    const sorted = [...segs].sort((a, b) => a.z - b.z);
    for (let i = 1; i < sorted.length; i++) {
      const prevEnd = sorted[i - 1].z + sorted[i - 1].length;
      expect(sorted[i].z).toBeCloseTo(prevEnd, 1e-6);
    }

    track.dispose();
    scene.remove(...scene.children);
  });

  it('segment length matches GAME.trackSegmentLength', () => {
    const track = new Track();
    expect(track['segmentLength']).toBe(GAME.trackSegmentLength);
    track.dispose();
  });
});

describe('Biome crossfade', () => {
  it('interpolates fog color toward target over time', () => {
    const scene = new THREE.Scene();
    const bm = new BiomeManager(scene);

    const from = BIOMES[0]; // city-rooftops
    const to = BIOMES[1]; // jungle-ruins
    bm.setBiome(from);
    bm.setTargetBiome(to);

    // Halfway through crossfade
    bm.update(GAME.biomeCrossfadeSeconds / 2);

    const fog = scene.fog as THREE.Fog;
    const fromC = new THREE.Color(from.fogColor as string);
    const toC = new THREE.Color(to.fogColor as string);
    const expected = fromC.clone().lerp(toC, 0.5);
    expect(fog.color.getHex()).toBeCloseTo(expected.getHex(), 0);

    scene.remove(...scene.children);
    bm.disposeAll();
  });

  it('completes crossfade and switches current biome', () => {
    const scene = new THREE.Scene();
    const bm = new BiomeManager(scene);

    const from = BIOMES[0];
    const to = BIOMES[2]; // snowy-pass
    bm.setBiome(from);
    bm.setTargetBiome(to);

    // Advance past crossfade duration
    bm.update(GAME.biomeCrossfadeSeconds + 0.1);

    expect(bm.biome?.id).toBe(to.id);
    expect(bm['targetBiome']).toBeNull();

    scene.remove(...scene.children);
    bm.disposeAll();
  });

  it('does not crossfade to the same biome', () => {
    const scene = new THREE.Scene();
    const bm = new BiomeManager(scene);

    const biome = BIOMES[0];
    bm.setBiome(biome);
    bm.setTargetBiome(biome); // same id
    expect(bm['targetBiome']).toBeNull();

    scene.remove(...scene.children);
    bm.disposeAll();
  });
});
