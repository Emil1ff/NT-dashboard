/**
 * Adapted from the Three.js "webgl_points_waves" example (MIT).
 * https://github.com/mrdoob/three.js/blob/dev/examples/webgl_points_waves.html
 * Copyright © 2010-2026 three.js authors. Full notice:
 * docs/third-party/three-login-wave.LICENSE.txt
 *
 * The original CPU wave/scale updates are evaluated in the vertex shader here.
 */
import {
  AdditiveBlending,
  AmbientLight,
  DirectionalLight,
  BufferAttribute,
  BufferGeometry,
  Color,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer
} from 'three';
import { createLoginWordmark } from './createLoginWordmark';
import { getLoginAnimationPolicy, getLoginRenderSize } from './loginAnimationPolicy';

export interface LoginWaveScene {
  setPointer: (x: number, y: number) => void;
  setPaused: (paused: boolean) => void;
  dispose: () => void;
}

interface DeviceNavigator extends Navigator {
  deviceMemory?: number;
}

const VERTEX_SHADER = `
  attribute vec2 grid;
  attribute vec3 tint;
  uniform float time;
  uniform float pixelRatio;
  varying vec3 pointTint;
  varying float pointAlpha;

  void main() {
    float firstWave = sin(grid.x * 0.26 + time * 0.65);
    float secondWave = sin(grid.y * 0.32 + time * 0.48);
    vec3 transformed = position;
    transformed.y += firstWave * 47.0 + secondWave * 38.0;
    vec4 viewPosition = modelViewMatrix * vec4(transformed, 1.0);
    float crest = (firstWave + secondWave + 2.0) * 0.25;
    gl_PointSize = clamp((2.8 + crest * 2.8) * pixelRatio * 510.0 / -viewPosition.z, 0.7, 6.0 * pixelRatio);
    gl_Position = projectionMatrix * viewPosition;
    pointTint = tint;
    vec2 edge = 1.0 - abs(grid / vec2(23.5, 17.5) - 1.0);
    pointAlpha = (0.36 + crest * 0.52) * smoothstep(0.0, 0.13, min(edge.x, edge.y));
  }
`;

const FRAGMENT_SHADER = `
  varying vec3 pointTint;
  varying float pointAlpha;

  void main() {
    float distanceToCenter = length(gl_PointCoord - vec2(0.5));
    float softCircle = 1.0 - smoothstep(0.18, 0.5, distanceToCenter);
    if (softCircle < 0.02) discard;
    gl_FragColor = vec4(pointTint, pointAlpha * softCircle);
  }
`;

/** The caller owns page-level visibility, reduced-motion, and pointer listeners. */
export function createLoginWaveScene(host: HTMLElement): LoginWaveScene {
  const device = navigator as DeviceNavigator;
  const policy = getLoginAnimationPolicy({
    hardwareConcurrency: device.hardwareConcurrency,
    deviceMemory: device.deviceMemory,
    coarsePointer: window.matchMedia('(pointer: coarse)').matches
  });
  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: policy.columns > 32,
    depth: true,
    stencil: false,
    powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: true
  });
  const geometry = new BufferGeometry();
  const uniforms = { time: { value: 0 }, pixelRatio: { value: 1 } };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    blending: AdditiveBlending,
    depthTest: true,
    depthWrite: false
  });
  const scene = new Scene();
  const camera = new PerspectiveCamera(52, 1, 1, 4000);
  const points = new Points(geometry, material);
  const count = policy.columns * policy.rows;
  const positions = new Float32Array(count * 3);
  const grid = new Float32Array(count * 2);
  const colors = new Float32Array(count * 3);
  const mint = new Color('#7ce9bd');
  const cyan = new Color('#8ad3e8');
  const lavender = new Color('#b9a5ed');
  const tint = new Color();

  for (let column = 0; column < policy.columns; column++) {
    for (let row = 0; row < policy.rows; row++) {
      const index = column * policy.rows + row;
      const x = column / (policy.columns - 1);
      const z = row / (policy.rows - 1);
      positions[index * 3] = (x - 0.5) * 1600;
      positions[index * 3 + 1] = -135;
      positions[index * 3 + 2] = (z - 0.5) * 1250;
      // Normalized to the original example's grid so tiers have identical waves.
      grid[index * 2] = x * 47;
      grid[index * 2 + 1] = z * 35;
      tint
        .copy(mint)
        .lerp(cyan, x)
        .lerp(lavender, z * 0.7);
      colors[index * 3] = tint.r;
      colors[index * 3 + 1] = tint.g;
      colors[index * 3 + 2] = tint.b;
    }
  }

  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('grid', new BufferAttribute(grid, 2));
  geometry.setAttribute('tint', new BufferAttribute(colors, 3));
  // The shader moves vertices outside the otherwise flat geometry bounds.
  points.frustumCulled = false;
  scene.add(points);
  const wordmark = createLoginWordmark(policy.columns <= 32);
  scene.add(wordmark.mesh);
  scene.add(new AmbientLight('#d4ecff', 0.9));
  const keyLight = new DirectionalLight('#ffffff', 1.5);
  keyLight.position.set(-300, 500, 600);
  scene.add(keyLight);
  const rimLight = new DirectionalLight('#60e6bd', 1.4);
  rimLight.position.set(400, 150, -200);
  scene.add(rimLight);
  camera.position.set(0, 335, 850);
  camera.lookAt(0, -80, -100);
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;pointer-events:none;';
  host.appendChild(renderer.domElement);

  let disposed = false;
  let paused = false;
  let failed = false;
  let hasSize = false;
  let frameId: number | null = null;
  let timeoutId: number | null = null;
  let lastTick: number | null = null;
  let nextFrameAt = performance.now();
  let targetX = 0;
  let targetY = 0;
  let pointerX = 0;
  let pointerY = 0;
  let slowFrames = 0;
  let degradation = 0;
  let observer: ResizeObserver | undefined;

  function cancelScheduledFrame() {
    if (timeoutId !== null) window.clearTimeout(timeoutId);
    if (frameId !== null) window.cancelAnimationFrame(frameId);
    timeoutId = null;
    frameId = null;
  }

  function markFailed() {
    failed = true;
    cancelScheduledFrame();
    delete host.dataset.ready;
    host.dataset.fallback = 'true';
    renderer.domElement.style.opacity = '0';
  }

  function resize() {
    if (disposed || failed) return;
    const width = host.clientWidth;
    const height = host.clientHeight;
    hasSize = width > 0 && height > 0;
    if (!hasSize) {
      cancelScheduledFrame();
      return;
    }
    const size = getLoginRenderSize(width, height, window.devicePixelRatio, policy);
    camera.aspect = size.width / size.height;
    camera.updateProjectionMatrix();
    const visibleWidth = 2 * Math.tan((camera.fov * Math.PI) / 360) * 1000 * camera.aspect;
    wordmark.mesh.scale.setScalar(Math.min(640, visibleWidth * 0.58) / wordmark.width);
    uniforms.pixelRatio.value = size.pixelRatio;
    renderer.setPixelRatio(size.pixelRatio);
    renderer.setSize(size.width, size.height, false);
    scheduleFrame();
  }

  function scheduleFrame() {
    if (disposed || paused || failed || !hasSize || timeoutId !== null || frameId !== null) return;
    const delay = Math.max(0, nextFrameAt - performance.now() - 2);
    timeoutId = window.setTimeout(() => {
      timeoutId = null;
      frameId = window.requestAnimationFrame(renderFrame);
    }, delay);
  }

  function renderFrame(now: number) {
    frameId = null;
    if (disposed || paused || failed || !hasSize) return;
    const delta = lastTick === null ? 0 : Math.min((now - lastTick) / 1000, 0.1);
    lastTick = now;
    uniforms.time.value += delta;
    const smoothing = 1 - Math.exp(-delta * 5);
    pointerX += (targetX - pointerX) * smoothing;
    pointerY += (targetY - pointerY) * smoothing;
    camera.position.x = pointerX * 110;
    camera.position.y = 335 - pointerY * 65;
    camera.lookAt(0, -80, -100);
    wordmark.mesh.quaternion.copy(camera.quaternion);
    wordmark.mesh.rotateY(-0.3 + pointerX * 0.14);
    wordmark.mesh.rotateX(0.14 - pointerY * 0.07);
    wordmark.mesh.position.y = 30 + Math.sin(uniforms.time.value * 0.65) * 9;

    const started = performance.now();
    try {
      renderer.render(scene, camera);
    } catch {
      markFailed();
      return;
    }
    if (failed) return;
    const cost = performance.now() - started;
    nextFrameAt = Math.max(nextFrameAt + 1000 / policy.framesPerSecond, performance.now());
    host.dataset.ready = 'true';
    delete host.dataset.fallback;
    slowFrames = cost > 12 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames >= 8 && degradation < 2) {
      degradation++;
      slowFrames = 0;
      policy.maxPixelRatio *= 0.75;
      policy.maxPixels *= 0.7;
      policy.framesPerSecond = degradation === 1 ? 24 : 18;
      resize();
    }
    scheduleFrame();
  }

  function onContextLost(event: Event) {
    event.preventDefault();
    markFailed();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelScheduledFrame();
    observer?.disconnect();
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
    wordmark.dispose();
    geometry.dispose();
    material.dispose();
    scene.clear();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
    delete host.dataset.ready;
    delete host.dataset.fallback;
  }

  renderer.debug.onShaderError = markFailed;
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);

  try {
    resize();
    // Resize queues a frame; render once now so the fallback only hides after a real draw.
    cancelScheduledFrame();
    renderFrame(performance.now());
    if (failed) throw new Error('Login wave renderer could not initialize');
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(resize);
      observer.observe(host);
    }
  } catch (error) {
    dispose();
    throw error;
  }

  return {
    setPointer(x, y) {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      targetX = Math.max(-1, Math.min(1, x));
      targetY = Math.max(-1, Math.min(1, y));
    },
    setPaused(value) {
      if (disposed || failed || paused === value) return;
      paused = value;
      lastTick = null;
      nextFrameAt = performance.now();
      if (paused) cancelScheduledFrame();
      else scheduleFrame();
    },
    dispose
  };
}
