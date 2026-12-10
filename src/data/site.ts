export const SITE = {
  name: 'toyhe.art',
  wordmark: 'toyheart.',
  url: 'https://toyhe.art',
  defaultOgImage: '/og-default.png',
  tagline: 'Interactive WebGL2 shader lab, creative coding space, and web project container',
  author: {
    name: 'Kevin Aliyev',
    shortName: 'Aliyev',
    url: 'https://aliyev.ca',
    sameAs: [
      'https://aliyev.ca',
      'https://github.com/kevinaliyev',
    ],
  },
} as const;

export interface RouteCardItem {
  index: string;
  href: string;
  title: string;
  subtitle: string;
  description: string;
  tags: string[];
}

export const PRIMARY_SECTIONS: RouteCardItem[] = [
  {
    index: '01',
    href: '/lab',
    title: 'Lab',
    subtitle: 'Procedural Shader Viewer & Preset Store',
    description:
      'Live WebGL2 procedural shader viewer with 10 GLSL 300 es studies, tritone & gradient palettes, Path Studio, and shader exporter.',
    tags: ['WebGL2', 'GLSL 300 es', 'Ping-Pong FBO'],
  },
  {
    index: '02',
    href: '/sandbox',
    title: 'Sandbox',
    subtitle: 'Interactive 2D Fields & Ferrofluid Dish',
    description:
      'Manipulate live shader modules using 2D/3D magnetic poles, orbit gizmos, cursor velocity fields, and object keyframes.',
    tags: ['2.5D SDF', 'Curl Advection', 'Interactive'],
  },
  {
    index: '03',
    href: '/toybox',
    title: 'Toybox',
    subtitle: 'Standalone Apps & Mini-Experiences',
    description:
      'Standalone WebGL-backed creative coding toys and utilities, including the 2D Physics Arena Battler and Loop / GIF Studio.',
    tags: ['Arena Battler', 'Loop / GIF Studio', 'Micro-Apps'],
  },
];

export interface SandboxModuleSpec {
  index: string;
  slug: string;
  href: string;
  title: string;
  subtitle: string;
  mode: string;
  description: string;
  tags: string[];
}

export const SANDBOX_MODULES: SandboxModuleSpec[] = [
  {
    index: '01',
    slug: 'ferrofluid',
    href: '/sandbox/ferrofluid',
    title: 'Magnetic Ferrofluid',
    subtitle: '2.5D / Raymarched 3D SDF Dish',
    mode: 'Single-pass SDF',
    description:
      'Drag, raise, and orbit 3D magnetic poles over ferrofluid bridges and Rosensweig instability spikes in real time.',
    tags: ['Raymarching', 'Rosensweig Spikes', '3D Poles'],
  },
  {
    index: '02',
    slug: 'fluid-advect',
    href: '/sandbox/fluid-advect',
    title: 'Fluid Advection',
    subtitle: 'Ping-Pong Curl-Noise Dye Field',
    mode: 'Ping-pong FBO',
    description:
      'Sculpt divergence-free dye currents with live cursor velocity fields, magnetic sinks, and orbiting emitters.',
    tags: ['RGBA16F FBO', 'Semi-Lagrangian', 'Pointer Forces'],
  },
  {
    index: '03',
    slug: 'bubble-screen',
    href: '/sandbox/bubble-screen',
    title: 'Bubble Screen',
    subtitle: 'Thin-Film Iridescent Soap Bubbles',
    mode: 'Ping-pong FBO',
    description:
      'Pop iridescent thin-film soap bubbles into expanding mist rings using draggable or orbiting 2D objects.',
    tags: ['Thin-Film Optics', '2D Colliders', 'Mist Rings'],
  },
];

export interface ToyboxProjectSpec {
  index: string;
  slug: string;
  href: string;
  title: string;
  subtitle: string;
  status: string;
  description: string;
  tags: string[];
}

export const TOYBOX_PROJECTS: ToyboxProjectSpec[] = [
  {
    index: '01',
    slug: 'arena',
    href: '/toybox/arena',
    title: 'Arena',
    subtitle: '2D Gimmick Ball Battler',
    status: 'Launch App →',
    description:
      'Simulate autonomous 2D fighters with unique weapons, parries, physics rules, procedural Web Audio SFX, and reactive shader backdrops.',
    tags: ['2D Physics', 'Web Audio SFX', 'Shader Backdrop'],
  },
  {
    index: '02',
    slug: 'gif-builder',
    href: '/toybox/gif-builder',
    title: 'Loop / GIF Studio',
    subtitle: 'GIF, WebM Loop & WebP Spritesheet Builder',
    status: 'Launch App →',
    description:
      'Frame, boomerang-loop, stamp, and export Lab shaders into compact GIFs, WebM loops, WebP frames, and spritesheet atlases.',
    tags: ['GIF / WebM', 'Spritesheets', 'Boomerang Loop'],
  },
];
