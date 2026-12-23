// The scene renderer and the theme preloader use the same artwork manifest.
export const arcadeArt = {
  title: { light: '/signal-room-day.jpg', dark: '/signal-room-dusk.jpg' },
  harbor: {
    light: '/arcade-waterfront-day.webp',
    dark: '/arcade-waterfront-night.webp',
  },
  room: {
    light: '/arcade-room-foreground-day.webp',
    dark: '/arcade-room-foreground-night.webp',
  },
  ferry: {
    light: '/arcade-passenger-ferry-day.webp',
    dark: '/arcade-passenger-ferry-night.webp',
  },
} as const;

type SceneArt = { light: string; dark: string };

export function sceneStyle(art: SceneArt) {
  return {
    '--arcade-scene-day-art': `url('${art.light}')`,
    '--arcade-scene-night-art': `url('${art.dark}')`,
  };
}

export const scenePreload = (theme: keyof SceneArt) =>
  Object.values(arcadeArt)
    .map((art) => art[theme])
    .join(' ');
