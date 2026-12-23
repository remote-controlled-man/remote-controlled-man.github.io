export const lifeCopy = {
  en: {
    intro: 'A few of my favourite films and games.',
    shelf: 'My shelf',
    note: { films: 'Film note', games: 'Game note' },
    projector: 'Starting projector',
    insert: 'Inserting cartridge',
    eject: 'Ejecting cartridge',
    back: 'Back to shelf',
    previous: 'Previous cover',
    next: 'Next cover',
  },
  zh: {
    intro: '几部我喜欢的电影和游戏。',
    shelf: '收藏架',
    note: { films: '电影短评', games: '游戏短评' },
    projector: '开始放映',
    insert: '插入卡带',
    eject: '弹出卡带',
    back: '回到收藏架',
    previous: '上一张',
    next: '下一张',
  },
} as const;

type ShelfText = {
  title: string;
  subtitle?: string;
  note: string;
  description: string;
};

export type ShelfPick = {
  // Keep the original fragments so saved links and language switches still work.
  id: string;
  scene: string;
  year: number | null;
  en: ShelfText;
  zh: ShelfText;
};

type Shelf = {
  id: 'films' | 'games';
  en: { title: string; item: string };
  zh: { title: string; item: string };
  picks: ShelfPick[];
};

export const shelves: Shelf[] = [
  {
    id: 'films',
    en: { title: 'Films', item: 'Film sleeve' },
    zh: { title: '电影', item: '电影封套' },
    picks: [
      {
        id: 'harbour',
        scene: 'interstellar',
        year: 2014,
        en: {
          title: 'Interstellar',
          note: 'On Miller’s planet, an hour costs seven years back home. Then Cooper plays the messages. His son grows up between cuts.',
          description:
            'A black hole above a blue planet, framed by a spacecraft console with a helmet and an audio monitor',
        },
        zh: {
          title: '星际穿越',
          note: '米勒星上一小时，地球上七年。等库珀点开一条条留言，几个镜头过去，儿子已经长大了。',
          description:
            '舷窗外，黑洞的光环横过蓝色星球上空。头盔旁的屏幕上显示着留言波形。',
        },
      },
      {
        id: 'light',
        scene: 'lock-stock',
        year: 1998,
        en: {
          title: 'Lock, Stock and Two Smoking Barrels',
          note: 'Four friends owe a fortune after a rigged card game. Somehow the fate of two antique shotguns comes down to a ringing phone.',
          description:
            'Four silhouettes around a pub card table with a red rotary phone under the lamp',
        },
        zh: {
          title: '两杆大烟枪',
          note: '四个朋友打了场被人做局的牌，欠下一大笔钱。绕了这么大一圈，两杆古董枪的去留，最后全看那通电话能不能接起来。',
          description: '四个人影围在酒吧的牌桌旁，灯下摆着一部红色转盘电话。',
        },
      },
      {
        id: 'mountains',
        scene: 'black-pearl',
        year: 2003,
        en: {
          title: 'Pirates of the Caribbean',
          subtitle: 'The Curse of the Black Pearl',
          note: 'Jack Sparrow sails into port standing tall on the mast. By the time he steps onto the dock, the boat has sunk beneath him.',
          description:
            'A ship with black sails against the setting sun, seen from a lantern-lit pier',
        },
        zh: {
          title: '加勒比海盗',
          subtitle: '黑珍珠号的诅咒',
          note: '杰克·斯帕罗站在桅杆上，神气十足地进了港。等他一步跨上码头，脚下那艘船也刚好沉完。',
          description: '从挂着提灯的码头望去，黑帆船驶过落日下的海面。',
        },
      },
    ],
  },
  {
    id: 'games',
    en: { title: 'Games', item: 'Game cartridge' },
    zh: { title: '游戏', item: '游戏卡带' },
    picks: [
      {
        id: 'orbit',
        scene: 'dave-the-diver',
        year: 2023,
        en: {
          title: 'Dave the Diver',
          note: 'Dive for fish by day, serve sushi at night. That last fish on the way up looks tempting until the oxygen gauge starts blinking.',
          description:
            'A striped yellow fish just beyond a diver’s glove and wrist gauge, with a whale shark in the distance',
        },
        zh: {
          title: '潜水员戴夫',
          note: '白天下海抓鱼，晚上回店卖寿司。准备上浮时，偏偏又游来一条稀有鱼。氧气还够追多远？',
          description: '一条黄黑相间的小鱼停在潜水手套前，远处游过一条鲸鲨。',
        },
      },
      {
        id: 'ruins',
        scene: 'gta',
        year: null,
        en: {
          title: 'Grand Theft Auto',
          note: 'The car radio has its own way of setting the pace. The mission marker is right there, but the song still has a verse to go.',
          description:
            'A glowing car stereo below a windscreen full of palm trees and a city skyline at sunset',
        },
        zh: {
          title: 'GTA 系列',
          note: '车载电台最会给任务添点变数。目的地就在路口，歌还没播完，不如再绕一圈。',
          description:
            '车载电台亮着，挡风玻璃外，棕榈树沿着公路一直延伸到夕阳下的城市。',
        },
      },
      {
        id: 'drive',
        scene: 'red-dead-2',
        year: 2018,
        en: {
          title: 'Red Dead Redemption 2',
          note: 'The ride back to camp is long enough for a detour. A little smoke above the trees might lead to a stranger by a fire.',
          description:
            'A saddled horse beside a campfire overlooking a winding river at sunset',
        },
        zh: {
          title: '荒野大镖客 2',
          note: '回营地的路很长。林子那头冒起一缕炊烟，顺路骑过去，没准就碰上个愿意聊几句的陌生人。',
          description:
            '夕阳下，一匹备好鞍的马站在篝火旁，山谷里的河流蜿蜒而去。',
        },
      },
    ],
  },
];
