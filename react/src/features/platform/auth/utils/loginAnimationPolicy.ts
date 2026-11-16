export interface LoginAnimationCapabilities {
  hardwareConcurrency?: number;
  deviceMemory?: number;
  coarsePointer: boolean;
}

export interface LoginAnimationPolicy {
  columns: number;
  rows: number;
  framesPerSecond: number;
  maxPixelRatio: number;
  maxPixels: number;
  maxDimension: number;
}

export interface LoginRenderSize {
  width: number;
  height: number;
  pixelRatio: number;
}

/** Hardware hints only choose a conservative starting point; measured cost can lower it. */
export function getLoginAnimationPolicy({
  hardwareConcurrency,
  deviceMemory,
  coarsePointer
}: LoginAnimationCapabilities): LoginAnimationPolicy {
  const lowPower =
    coarsePointer ||
    (hardwareConcurrency !== undefined && hardwareConcurrency <= 4) ||
    (deviceMemory !== undefined && deviceMemory <= 4);

  return {
    columns: lowPower ? 32 : 48,
    rows: lowPower ? 24 : 36,
    framesPerSecond: lowPower ? 24 : 30,
    maxPixelRatio: lowPower ? 1 : 1.25,
    maxPixels: 900_000,
    maxDimension: 1400
  };
}

/** Keep the drawing buffer bounded even on retina displays and ultrawide screens. */
export function getLoginRenderSize(
  width: number,
  height: number,
  devicePixelRatio: number,
  policy: LoginAnimationPolicy
): LoginRenderSize {
  const safeWidth = Number.isFinite(width) ? Math.max(1, width) : 1;
  const safeHeight = Number.isFinite(height) ? Math.max(1, height) : 1;
  const safePixelRatio = Number.isFinite(devicePixelRatio) ? Math.max(0.1, devicePixelRatio) : 1;
  const pixelRatio = Math.min(
    safePixelRatio,
    policy.maxPixelRatio,
    policy.maxDimension / safeWidth,
    policy.maxDimension / safeHeight,
    Math.sqrt(policy.maxPixels / (safeWidth * safeHeight))
  );

  return { width: safeWidth, height: safeHeight, pixelRatio };
}
