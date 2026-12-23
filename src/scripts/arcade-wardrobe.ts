import {
  defaultOutfit,
  shuffleOutfit,
  type Outfit,
  type WardrobeSlot,
} from '../data/wardrobe';
import { createOutfitRenderer, renderThumbnails } from './wardrobe-art';

import { savedOutfit, saveOutfit } from './saved-outfit';

export function mountWardrobe(root: HTMLElement, dialog: HTMLDialogElement) {
  const controls = [
    ...dialog.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
  ];
  const status = dialog.querySelector<HTMLElement>('[data-wardrobe-status]')!;
  const tabs = [
    ...dialog.querySelectorAll<HTMLButtonElement>('[data-wardrobe-category]'),
  ];
  const gallery = [
    ...dialog.querySelectorAll<HTMLElement>('[data-wardrobe-panel]'),
  ];
  const painted = new Set<HTMLElement>();
  let activeTab = tabs.find(
    (tab) => tab.getAttribute('aria-selected') === 'true',
  )!;

  let outfit = savedOutfit();
  const draw = createOutfitRenderer(root, status);
  function sound(cue: string) {
    document.dispatchEvent(new CustomEvent('terminal:sound', { detail: cue }));
  }

  function syncChoices() {
    for (const control of controls)
      control.checked = outfit[control.name as keyof Outfit] === control.value;
  }

  function change(next: Outfit) {
    outfit = next;
    syncChoices();
    saveOutfit(outfit);
    void draw(outfit);
    sound('select');
  }

  function selectCategory(tab: HTMLButtonElement) {
    activeTab = tab;
    const category = tab.dataset.wardrobeCategory as WardrobeSlot;
    for (const item of tabs) {
      item.setAttribute('aria-selected', String(item === tab));
      item.tabIndex = item === tab ? 0 : -1;
    }
    for (const panel of gallery) {
      panel.hidden = panel.dataset.wardrobePanel !== category;
      if (!panel.hidden && !painted.has(panel)) {
        painted.add(panel);
        void renderThumbnails(category, [
          ...panel.querySelectorAll('canvas'),
        ]).catch(() => {
          painted.delete(panel);
        });
      }
    }
  }

  for (const [index, tab] of tabs.entries()) {
    tab.addEventListener('click', () => selectCategory(tab));
    tab.addEventListener('keydown', (event) => {
      let target: HTMLButtonElement;
      switch (event.key) {
        case 'ArrowLeft':
          target = tabs[(index + tabs.length - 1) % tabs.length];
          break;
        case 'ArrowRight':
          target = tabs[(index + 1) % tabs.length];
          break;
        case 'Home':
          target = tabs[0];
          break;
        case 'End':
          target = tabs[tabs.length - 1];
          break;
        default:
          return;
      }
      event.preventDefault();
      selectCategory(target);
      target.focus();
    });
  }

  for (const button of root.querySelectorAll<HTMLButtonElement>(
    '[data-wardrobe-open]',
  )) {
    button.hidden = false;
    button.addEventListener('click', () => {
      if (dialog.open) return;
      root
        .querySelector<HTMLDialogElement>('[data-pc-start-menu]')
        ?.close('outside');
      dialog.showModal();
      selectCategory(activeTab);
      activeTab.focus();
      sound('open');
    });
  }

  for (const control of controls) {
    control.addEventListener('change', () => {
      if (control.checked) change({ ...outfit, [control.name]: control.value });
    });
  }

  dialog
    .querySelector('[data-wardrobe-shuffle]')!
    .addEventListener('click', () => {
      change(shuffleOutfit(outfit));
    });
  dialog
    .querySelector('[data-wardrobe-reset]')!
    .addEventListener('click', () => {
      change({ ...defaultOutfit });
    });
  dialog.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const gameButton =
      (key === 'a' || key === 'b') &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey;
    if (event.key === 'Escape' || gameButton) {
      // Handle Escape here before the opening screen can interpret it as Skip.
      event.preventDefault();
      dialog.close();
    }
  });
  dialog.addEventListener('close', () => sound('close'));

  syncChoices();
  void draw(outfit);
}
