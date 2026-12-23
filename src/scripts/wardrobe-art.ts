import {
  defaultOutfit,
  wardrobe,
  type Outfit,
  type WardrobeSlot,
} from '../data/wardrobe';
import {
  longSleeveTops,
  paintSprite,
  spriteSheet,
} from '../data/signal-sprite';
import { eyelidColor } from '../data/signal-sprite';

function paintSheet(canvas: HTMLCanvasElement, outfit: Outfit) {
  const { width, height } = spriteSheet;
  const rgba = new Uint8ClampedArray(paintSprite(outfit));
  canvas
    .getContext('2d')!
    .putImageData(new ImageData(rgba, width, height), 0, 0);
}

function atlasCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = spriteSheet.width;
  canvas.height = spriteSheet.height;
  return canvas;
}

async function renderOutfit(outfit: Outfit, isCurrent: () => boolean) {
  if (!isCurrent()) return null;
  const canvas = atlasCanvas();
  paintSheet(canvas, outfit);
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
}

function thumbnailCrop(slot: WardrobeSlot, choice: string) {
  switch (slot) {
    case 'top':
      return [6, 0, 33, choice === 'workcoat' ? 45 : 39];
    case 'pants':
      return [5, 38, 35, choice === 'shorts' || choice === 'cargo' ? 23 : 53];
    case 'shoes':
      return [
        0,
        choice === 'white' ? 87 : 91,
        43,
        choice === 'white' ? 17 : 13,
      ];
    default: {
      const { x, y, width, height } = spriteSheet.head;
      return [x, y, width, height - 3];
    }
  }
}

export async function renderThumbnails(
  slot: WardrobeSlot,
  cards: HTMLCanvasElement[],
) {
  const sheet = atlasCanvas();
  for (const card of cards) {
    const choice = card.dataset.wardrobeThumb!;
    paintSheet(sheet, { ...defaultOutfit, [slot]: choice });
    const [x, y, width, height] = thumbnailCrop(slot, choice);
    const ctx = card.getContext('2d')!;
    ctx.clearRect(0, 0, card.width, card.height);
    ctx.imageSmoothingEnabled = false;
    const sleeves = slot === 'top' && longSleeveTops.has(choice);
    if (sleeves) {
      const upper = spriteSheet.upperArm;
      const wrist = spriteSheet.forearm;
      function drawSleeve() {
        ctx.drawImage(sheet, upper.x + 1, upper.y + 1, 16, 25, 29, 7, 12, 19);
        ctx.drawImage(sheet, wrist.x + 8, wrist.y, 12, 20, 32, 23, 8, 15);
      }
      drawSleeve();
      ctx.save();
      ctx.translate(card.width, 0);
      ctx.scale(-1, 1);
      drawSleeve();
      ctx.restore();
    }
    const scale = Math.min(
      (card.width - (sleeves ? 14 : 6)) / width,
      (card.height - 6) / height,
    );
    const w = Math.round(width * scale);
    const h = Math.round(height * scale);
    ctx.drawImage(
      sheet,
      x,
      y,
      width,
      height,
      Math.round((card.width - w) / 2),
      Math.round((card.height - h) / 2),
      w,
      h,
    );
  }
}

export function createOutfitRenderer(root: HTMLElement, status?: HTMLElement) {
  let renderNumber = 0;
  let artURL: string | undefined;
  function showAtlas(outfit: Outfit, url?: string) {
    const previous = artURL;
    artURL = url;
    if (url) root.style.setProperty('--arcade-figure-atlas', `url("${url}")`);
    else root.style.removeProperty('--arcade-figure-atlas');
    if (previous) URL.revokeObjectURL(previous);

    if (url) root.dataset.wardrobeFace = outfit.face;
    else delete root.dataset.wardrobeFace;

    const eyelid = url && eyelidColor(outfit.skin);
    if (eyelid) root.style.setProperty('--arcade-eyelid', eyelid);
    else root.style.removeProperty('--arcade-eyelid');
  }

  return async function draw(outfit: Outfit) {
    const number = ++renderNumber;
    const isCurrent = () => number === renderNumber;
    if (status) status.hidden = true;
    if (wardrobe.every(({ id }) => outfit[id] === defaultOutfit[id])) {
      showAtlas(outfit);
      return;
    }

    try {
      const blob = await renderOutfit(outfit, isCurrent);
      if (!isCurrent()) return;
      if (!blob) throw new Error('Missing wardrobe artwork');
      const url = URL.createObjectURL(blob);
      const next = new Image();
      next.src = url;
      try {
        await next.decode();
      } catch (error) {
        URL.revokeObjectURL(url);
        throw error;
      }
      if (isCurrent()) showAtlas(outfit, url);
      else URL.revokeObjectURL(url);
    } catch {
      if (isCurrent() && status) status.hidden = false;
    }
  };
}
