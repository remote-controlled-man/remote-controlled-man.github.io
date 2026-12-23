import { defaultOutfit, readOutfit, type Outfit } from '../data/wardrobe';
const storageKey = 'steven-arcade-outfit';

export function savedOutfit() {
  try {
    return readOutfit(localStorage.getItem(storageKey));
  } catch {
    return { ...defaultOutfit };
  }
}

export function saveOutfit(outfit: Outfit) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(outfit));
  } catch {
    // The current outfit works when storage is disabled.
  }
}
