export interface ShaderParamOption {
  value: number;
  label: string;
}

export interface ShaderParam {
  key: string;
  label: string;
  group?: string;
  type?: 'select' | 'toggle' | 'range';
  min?: number;
  max?: number;
  step?: number;
  default: number | boolean;
  options?: ShaderParamOption[];
}

export interface PigmentScale {
  defaults: Array<{ hex: string; label?: string }>;
  uniformPrefix: string;
  toUniform: (hex: string) => number[];
}

export interface ShaderStudy {
  id: string;
  name: string;
  dimension?: string;
  description: string;
  mode?: 'single' | 'pingpong';
  fragmentShader?: string;
  simShader?: string;
  displayShader?: string;
  params?: ShaderParam[];
  pigmentScale?: PigmentScale;
  onFrame?: (
    engine: SplashEngineInstance,
    elapsed: number,
    params: Record<string, number>,
    seed: number
  ) => void;
}

interface SplashEngineInstance {
  setRenderScale(scale: number): void;
  setMaxFps(fps: number): void;
  resize(): void;
  loadFragmentShaderAsync(source: string): Promise<boolean>;
  loadPingPongShadersAsync(simSource: string, displaySource: string): Promise<boolean>;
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

type StudyLoader = () => Promise<ShaderStudy>;

const HOME_SHADERS: StudyLoader[] = [
  () => import('../shaders/fractal-prng.js').then((m) => m.fractalPrngStudy as ShaderStudy),
  () => import('../shaders/zebra-runway.js').then((m) => m.zebraRunwayStudy as ShaderStudy),
  () => import('../shaders/charcoal.js').then((m) => m.charcoalStudy as ShaderStudy),
  () => import('../shaders/fluid-advect.js').then((m) => m.fluidAdvectStudy as ShaderStudy),
];

const LAST_SHADER_KEY = 'toyheart.lastHomeShaderIdx';

async function yieldToMain(): Promise<void> {
  const globalScheduler = (
    window as Window & { scheduler?: { yield?: () => Promise<void> } }
  ).scheduler;
  if (globalScheduler && typeof globalScheduler.yield === 'function') {
    await globalScheduler.yield();
    return;
  }
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

function scheduleAfterFirstPaint(task: () => void): () => void {
  let cancelled = false;
  let idleId: number | null = null;
  let timerId: ReturnType<typeof setTimeout> | null = null;

  const win = window as Window & {
    requestIdleCallback?: (cb: IdleRequestCallback, opts?: IdleRequestOptions) => number;
    cancelIdleCallback?: (handle: number) => void;
  };

  const rafId = requestAnimationFrame(() => {
    if (cancelled) return;
    if (typeof win.requestIdleCallback === 'function') {
      idleId = win.requestIdleCallback(
        () => {
          if (!cancelled) task();
        },
        { timeout: 600 }
      );
    } else {
      timerId = setTimeout(() => {
        if (!cancelled) task();
      }, 16);
    }
  });

  return () => {
    cancelled = true;
    cancelAnimationFrame(rafId);
    if (idleId !== null && typeof win.cancelIdleCallback === 'function') {
      win.cancelIdleCallback(idleId);
    }
    if (timerId !== null) {
      clearTimeout(timerId);
    }
  };
}

function pickNextShaderLoader(): StudyLoader {
  try {
    const raw = sessionStorage.getItem(LAST_SHADER_KEY);
    const lastIdx = raw === null ? -1 : Number(raw);
    const candidates = HOME_SHADERS.map((loader, idx) => ({ loader, idx })).filter(
      (item) => item.idx !== lastIdx
    );
    const chosen =
      candidates[Math.floor(Math.random() * candidates.length)] ?? {
        loader: HOME_SHADERS[0],
        idx: 0,
      };
    sessionStorage.setItem(LAST_SHADER_KEY, String(chosen.idx));
    return chosen.loader;
  } catch {
    return HOME_SHADERS[Math.floor(Math.random() * HOME_SHADERS.length)];
  }
}

export function mountSplashCanvas(): () => void {
  const stageNode = document.querySelector<HTMLElement>('[data-splash-stage]');
  const canvasNode = document.getElementById('home-bg-canvas');
  if (!stageNode || !(canvasNode instanceof HTMLCanvasElement)) {
    return () => {};
  }
  const stage: HTMLElement = stageNode;
  const canvas: HTMLCanvasElement = canvasNode;

  const labelEl = document.querySelector<HTMLElement>('[data-shader-label]');
  const toggleBtn = document.querySelector<HTMLButtonElement>('[data-shader-toggle]');
  const rerollBtn = document.querySelector<HTMLButtonElement>('[data-shader-reroll]');

  let engine: SplashEngineInstance | null = null;
  let runToken = 0;
  let disposed = false;
  let userPaused = false;
  let inViewport = true;
  let pagePersisted = false;

  let lastUvX = 0.5;
  let lastUvY = 0.5;
  let pointerDown = false;

  const syncEffectivePause = () => {
    if (!engine) return;
    engine.setPaused(userPaused || !inViewport || pagePersisted);
  };

  const syncToggleLabel = () => {
    if (!toggleBtn) return;
    // Label changes between Pause and Play; omit aria-pressed per WCAG / MWG motion guidance
    toggleBtn.textContent = userPaused ? 'Play' : 'Pause';
  };

  syncToggleLabel();

  const updatePointerFromEvent = (e: PointerEvent, strength: number) => {
    if (!engine) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const u = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const v = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));
    const vx = Math.max(-1, Math.min(1, (u - lastUvX) * 18));
    const vy = Math.max(-1, Math.min(1, (v - lastUvY) * 18));
    lastUvX = u;
    lastUvY = v;
    engine.setPointer(u, v, pointerDown ? 1.0 : 0.0, strength, vx, vy);
  };

  const onPointerMove = (e: PointerEvent) => {
    updatePointerFromEvent(e, 1.0);
  };

  const onPointerDown = (e: PointerEvent) => {
    // Ignore clicks on overlay links or buttons
    if ((e.target as HTMLElement | null)?.closest('a, button')) return;
    pointerDown = true;
    updatePointerFromEvent(e, 1.0);
  };

  const onPointerUp = () => {
    pointerDown = false;
    engine?.setPointer(lastUvX, lastUvY, 0.0, 0.0, 0.0, 0.0);
  };

  const onResize = () => {
    engine?.resize();
    if (userPaused) {
      engine?.renderFrame();
    }
  };

  async function bootStudy(losePreviousContext = false) {
    const token = ++runToken;
    canvas.hidden = false;
    const loadStudy = pickNextShaderLoader();

    try {
      const [{ GLEngine }, { PALETTES, GRADIENTS }, study] = await Promise.all([
        import('../gl-engine.js'),
        import('../palettes.js'),
        loadStudy(),
      ]);
      if (disposed || token !== runToken) return;

      await yieldToMain();
      if (disposed || token !== runToken) return;

      if (engine) {
        engine.destroy({ loseContext: losePreviousContext });
        engine = null;
      }

      const instance = new GLEngine(canvas) as unknown as SplashEngineInstance;
      instance.setRenderScale(0.75);
      instance.setMaxFps(30);
      engine = instance;

      let compiled = false;
      if (study.mode === 'pingpong' && study.simShader && study.displayShader) {
        compiled = await instance.loadPingPongShadersAsync(study.simShader, study.displayShader);
      } else if (study.fragmentShader) {
        compiled = await instance.loadFragmentShaderAsync(study.fragmentShader);
      }

      if (!compiled || disposed || token !== runToken) {
        instance.destroy({ loseContext: false });
        if (engine === instance) engine = null;
        return;
      }

      const palList = Object.values(PALETTES);
      const pal = palList[Math.floor(Math.random() * palList.length)];
      const gradList = Object.values(GRADIENTS);
      const grad = gradList[Math.floor(Math.random() * gradList.length)];

      const seed = Math.random() * 100;
      const paramValues: Record<string, number> = {};

      instance.setUniform('u_seed', seed);
      instance.setUniform('u_colorDark', pal.dark);
      instance.setUniform('u_colorMid', pal.mid);
      instance.setUniform('u_colorLight', pal.light);
      instance.setUniform('u_useGradient', 'useSeed' in grad && grad.useSeed ? 0.0 : 1.0);
      instance.setUniform('u_gradA', grad.a);
      instance.setUniform('u_gradB', grad.b);
      instance.setUniform('u_gradC', grad.c);
      instance.setUniform('u_gradD', grad.d);

      for (const p of study.params ?? []) {
        let val =
          p.type === 'toggle' ? (p.default ? 1 : 0) : typeof p.default === 'number' ? p.default : 0;
        if (p.type === 'select' && p.options?.length) {
          val = p.options[Math.floor(Math.random() * p.options.length)].value;
        }
        paramValues[p.key] = val;
        instance.setUniform(p.key, val);
      }

      if (study.pigmentScale) {
        const { defaults, uniformPrefix, toUniform } = study.pigmentScale;
        defaults.forEach((d, idx) => {
          instance.setUniform(`${uniformPrefix}${idx}`, toUniform(d.hex));
        });
      }

      if (study.onFrame) {
        const onFrameFn = study.onFrame;
        instance.setFrameHook((elapsed) => {
          onFrameFn(instance, elapsed, paramValues, seed);
        });
        // Prime initial frame uniforms when starting paused (e.g. reduced motion)
        onFrameFn(instance, 0.35, paramValues, seed);
      }

      if (labelEl) {
        labelEl.textContent = study.name;
      }

      // Warm ping-pong buffers slightly so the first visible frame has strokes/plumes
      if (study.mode === 'pingpong') {
        for (let step = 1; step <= 4; step++) {
          study.onFrame?.(instance, step * 0.08, paramValues, seed);
          instance.renderFrame();
        }
      } else {
        instance.renderFrame();
      }
      syncEffectivePause();
      instance.start();
    } catch {
      // Gracefully fall back to the warm archival cotton paper background if WebGL2 is unavailable
      if (labelEl) {
        labelEl.textContent = 'Archival Static';
      }
    }
  }

  const togglePause = () => {
    userPaused = !userPaused;
    stage.toggleAttribute('data-paused', userPaused);
    syncToggleLabel();
    if (!engine && !userPaused) {
      void bootStudy(false);
      return;
    }
    syncEffectivePause();
  };

  const reroll = () => {
    void bootStudy(false);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const target = e.target as HTMLElement | null;
    if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
    if (target?.isContentEditable) return;

    if (e.key === 'r' || e.key === 'R') {
      reroll();
    } else if (e.key === 'p' || e.key === 'P') {
      togglePause();
    }
  };

  // Pause WebGL loop automatically when the splash hero scrolls out of view
  const observer =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              inViewport = entry.isIntersecting;
            }
            syncEffectivePause();
          },
          { rootMargin: '120px 0px' }
        )
      : null;

  observer?.observe(stage);

  const onPageHide = (e: PageTransitionEvent) => {
    if (e.persisted) {
      pagePersisted = true;
      syncEffectivePause();
    } else {
      teardown();
    }
  };

  const onPageShow = (e: PageTransitionEvent) => {
    if (e.persisted) {
      pagePersisted = false;
      syncEffectivePause();
    }
  };

  stage.addEventListener('pointermove', onPointerMove, { passive: true });
  stage.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('pointercancel', onPointerUp, { passive: true });
  stage.addEventListener('pointerleave', onPointerUp, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('pageshow', onPageShow);
  toggleBtn?.addEventListener('click', togglePause);
  rerollBtn?.addEventListener('click', reroll);

  const cancelScheduledBoot = scheduleAfterFirstPaint(() => {
    void bootStudy(false);
  });

  function teardown() {
    if (disposed) return;
    disposed = true;
    runToken += 1;
    cancelScheduledBoot();
    observer?.disconnect();

    stage.removeEventListener('pointermove', onPointerMove);
    stage.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    stage.removeEventListener('pointerleave', onPointerUp);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('pagehide', onPageHide);
    window.removeEventListener('pageshow', onPageShow);
    toggleBtn?.removeEventListener('click', togglePause);
    rerollBtn?.removeEventListener('click', reroll);

    if (engine) {
      engine.destroy({ loseContext: true });
      engine = null;
    }
  }

  document.addEventListener('astro:before-swap', teardown, { once: true });
  return teardown;
}
