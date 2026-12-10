/// <reference path="../.astro/types.d.ts" />

declare module '*/gl-engine.js' {
  export class GLEngine {
    constructor(canvas: HTMLCanvasElement);
    setRenderScale(scale: number): void;
    setMaxFps(fps: number): void;
    resize(): void;
    loadFragmentShader(source: string): void;
    loadFragmentShaderAsync(
      source: string,
      onProgress?: ((pct: number, label: string) => void) | null
    ): Promise<boolean>;
    loadPingPongShaders(simSource: string, displaySource: string): void;
    loadPingPongShadersAsync(
      simSource: string,
      displaySource: string,
      onProgress?: ((pct: number, label: string) => void) | null
    ): Promise<boolean>;
    resetSimulation(): void;
    setUniform(name: string, value: number | number[]): void;
    setPointer(
      x: number,
      y: number,
      pressed?: number,
      strength?: number,
      vx?: number,
      vy?: number
    ): void;
    setFrameHook(fn: ((elapsed: number, dt: number) => void) | null): void;
    setPaused(paused: boolean): void;
    renderFrame(): void;
    start(): void;
    destroy(options?: { loseContext?: boolean }): void;
  }
}

declare module '*/palettes.js' {
  export interface TritonePalette {
    id: string;
    label: string;
    light: [number, number, number];
    mid: [number, number, number];
    dark: [number, number, number];
  }

  export interface CosineGradient {
    id: string;
    label: string;
    useSeed?: boolean;
    a: [number, number, number];
    b: [number, number, number];
    c: [number, number, number];
    d: [number, number, number];
  }

  export const PALETTES: Record<string, TritonePalette>;
  export const GRADIENTS: Record<string, CosineGradient>;
}

declare module '*/shaders/studies.js' {
  import type { ShaderStudy } from './scripts/splash-canvas';
  export const ALL_STUDIES: ShaderStudy[];
}

declare module '*/shaders/fractal-prng.js' {
  import type { ShaderStudy } from './scripts/splash-canvas';
  export const fractalPrngStudy: ShaderStudy;
}

declare module '*/shaders/zebra-runway.js' {
  import type { ShaderStudy } from './scripts/splash-canvas';
  export const zebraRunwayStudy: ShaderStudy;
}

declare module '*/shaders/charcoal.js' {
  import type { ShaderStudy } from './scripts/splash-canvas';
  export const charcoalStudy: ShaderStudy;
}

declare module '*/shaders/fluid-advect.js' {
  import type { ShaderStudy } from './scripts/splash-canvas';
  export const fluidAdvectStudy: ShaderStudy;
}

declare module '*/apps/lab-app.js' {
  export function mountLabApp(
    root: HTMLElement | null,
    options?: { initialStudyId?: string }
  ): () => void;
}

declare module '*/apps/sandbox-app.js' {
  export function mountSandboxApp(
    root: HTMLElement | null,
    options?: { initialStudyId?: string }
  ): () => void;
}

declare module '*/apps/arena-app.js' {
  export function mountArenaApp(root: HTMLElement | null): () => void;
}

declare module '*/apps/gif-builder-app.js' {
  export function mountGifBuilderApp(root: HTMLElement | null): () => void;
}
