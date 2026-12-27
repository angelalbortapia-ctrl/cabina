import type { DisposableBag } from '@engine/core/disposable';
import * as THREE from 'three/webgpu';

export function createPaint(width: number, height: number, bag: DisposableBag, mips = true) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Cannot initialize the aircraft texture canvas');
  const texture = bag.track(new THREE.CanvasTexture(canvas));
  texture.anisotropy = mips ? 8 : 2;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  texture.generateMipmaps = mips;
  if (!mips) texture.minFilter = THREE.LinearFilter;
  return { ctx, texture };
}
