export const wardrobe = [
  {
    id: 'hair',
    label: ['Hair', '发型'],
    options: [
      { id: 'spikes', label: ['Textured crop', '短前刺'] },
      { id: 'part', label: ['Side part', '侧分'] },
      { id: 'crop', label: ['Buzz cut', '寸头'] },
      { id: 'silver', label: ['Ash fringe', '灰棕短发'] },
    ],
  },
  {
    id: 'hat',
    label: ['Hat', '帽子'],
    options: [
      { id: 'none', label: ['None', '不戴'] },
      { id: 'cap', label: ['Cap', '棒球帽'] },
      { id: 'beanie', label: ['Beanie', '针织帽'] },
      { id: 'bucket', label: ['Bucket', '渔夫帽'] },
    ],
  },
  {
    id: 'face',
    label: ['Face', '脸部'],
    options: [
      { id: 'smile', label: ['Smile', '微笑'] },
      { id: 'neutral', label: ['Steady', '认真脸'] },
      { id: 'freckles', label: ['Freckles', '雀斑'] },
      { id: 'glasses', label: ['Glasses', '框架眼镜'] },
      { id: 'shades', label: ['Shades', '墨镜'] },
    ],
  },
  {
    id: 'skin',
    label: ['Skin tone', '肤色'],
    options: [
      { id: 'original', label: ['Default', '默认'] },
      { id: 'peach', label: ['Peach', '蜜桃'] },
      { id: 'bronze', label: ['Bronze', '暖棕'] },
      { id: 'deep', label: ['Deep', '深棕'] },
    ],
  },
  {
    id: 'top',
    label: ['Top', '上衣'],
    options: [
      { id: 'mint', label: ['Jade tee', '灰绿 T 恤'] },
      { id: 'cream', label: ['Cream tee', '奶油 T 恤'] },
      { id: 'varsity', label: ['Varsity', '棒球衫'] },
      { id: 'runner', label: ['Track top', '运动上衣'] },
      { id: 'violet', label: ['Stripe tee', '条纹 T 恤'] },
      { id: 'hoodie', label: ['Hoodie', '连帽卫衣'] },
      { id: 'workcoat', label: ['Chore coat', '工装外套'] },
      { id: 'vest', label: ['Utility vest', '多袋马甲'] },
      { id: 'rugby', label: ['Rugby shirt', '长袖橄榄球衫'] },
    ],
  },
  {
    id: 'pants',
    label: ['Bottoms', '裤子'],
    options: [
      { id: 'shorts', label: ['Shorts', '短裤'] },
      { id: 'cargo', label: ['Cargo', '工装裤'] },
      { id: 'denim', label: ['Straight-leg jeans', '直筒牛仔裤'] },
      { id: 'track', label: ['Track pants', '运动长裤'] },
      { id: 'cropped', label: ['Cropped chinos', '短款斜纹裤'] },
      { id: 'wide', label: ['Wide leg', '阔腿裤'] },
      { id: 'jogger', label: ['Joggers', '束脚裤'] },
    ],
  },
  {
    id: 'shoes',
    label: ['Shoes', '鞋子'],
    options: [
      { id: 'white', label: ['High tops', '高帮白鞋'] },
      { id: 'gum', label: ['Gum sole', '生胶底'] },
      { id: 'coral', label: ['Clay runners', '砖红跑鞋'] },
      { id: 'midnight', label: ['Navy runners', '藏蓝跑鞋'] },
    ],
  },
] as const;

export type WardrobeSlot = (typeof wardrobe)[number]['id'];
export type Outfit = Record<WardrobeSlot, string>;

export const defaultOutfit: Readonly<Outfit> = {
  hair: 'spikes',
  hat: 'none',
  face: 'smile',
  skin: 'original',
  top: 'mint',
  pants: 'shorts',
  shoes: 'white',
};

export function readOutfit(stored: string | null): Outfit {
  const outfit = { ...defaultOutfit };
  if (!stored) return outfit;
  try {
    const values: Partial<Outfit> | null = JSON.parse(stored);
    for (const { id, options } of wardrobe) {
      const choice = values?.[id];
      if (choice && options.some((option) => option.id === choice))
        outfit[id] = choice;
    }
  } catch {
    // Corrupt or obsolete storage falls back to the original outfit.
  }
  return outfit;
}

export function shuffleOutfit(current: Outfit, random = Math.random): Outfit {
  const outfit = { ...current };
  for (const { id, options } of wardrobe) {
    const different = options.filter((option) => option.id !== current[id]);
    outfit[id] = different[Math.floor(random() * different.length)].id;
  }
  return outfit;
}
