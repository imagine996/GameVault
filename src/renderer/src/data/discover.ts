import { sourceCover, sourceHero } from './source'
import { catalog2020to2026 } from './catalog2020'

export interface DiscoverGame {
  id: string
  name: string
  coverId: string
  heroId?: string
  genres: string[]
  releaseDate: string
  summary: string
  platforms: string[]
  coverUrl?: string
  heroUrl?: string
  rating?: number | null
}

const baseGames: DiscoverGame[] = [
  {
    id: 'elden-ring',
    name: '艾尔登法环',
    coverId: 'co4jni',
    heroId: 'scagdq',
    genres: ['动作', 'RPG', '开放世界'],
    releaseDate: '2022-02-25',
    summary:
      'FromSoftware 与乔治·R·R·马丁合作打造的开放世界动作 RPG。在交界地探索、战斗，并追寻艾尔登法环的碎片。',
    platforms: ['PC', 'PS5', 'Xbox Series'],
  },
  {
    id: 'cyberpunk-2077',
    name: '赛博朋克 2077',
    coverId: 'coaih8',
    heroId: 'ubbe5gewccx5ig3xy30t',
    genres: ['RPG', '开放世界', '科幻'],
    releaseDate: '2020-12-10',
    summary:
      '在夜之城扮演雇佣兵 V，通过义体、武器和选择塑造自己的道路，追逐一枚关乎永生的芯片。',
    platforms: ['PC', 'PS5', 'Xbox Series'],
  },
  {
    id: 'black-myth-wukong',
    name: '黑神话：悟空',
    coverId: 'co8h3y',
    heroId: 'sc8i9c',
    genres: ['动作', 'RPG', '神话'],
    releaseDate: '2024-08-20',
    summary:
      '以中国神话为背景的动作 RPG。化身天命人，在危险的山川与寺庙之间挑战妖王，寻找失落的六根。',
    platforms: ['PC', 'PS5'],
  },
  {
    id: 'red-dead-redemption-2',
    name: '荒野大镖客 2',
    coverId: 'co1q1f',
    heroId: 'kcfpf8wa8esalk0qkpo5',
    genres: ['动作', '开放世界', '冒险'],
    releaseDate: '2018-10-26',
    summary:
      'Rockstar 的西部开放世界史诗。亚瑟·摩根与范德林德帮派在时代落幕之际逃亡、挣扎并做出抉择。',
    platforms: ['PC', 'PS4', 'Xbox One'],
  },
  {
    id: 'the-witcher-3',
    name: '巫师 3：狂猎',
    coverId: 'coaarl',
    heroId: 'mnljdjtrh44x4snmierh',
    genres: ['RPG', '开放世界', '剧情'],
    releaseDate: '2015-05-19',
    summary:
      '猎魔人杰洛特踏上寻找希里的旅程。辽阔的大陆、充满道德困境的任务与两部大型资料片构成了这部奇幻 RPG。',
    platforms: ['PC', 'PS5', 'Xbox Series'],
  },
  {
    id: 'horizon-forbidden-west',
    name: '地平线：西之绝境',
    coverId: 'co2gvu',
    heroId: 'sc8bi9',
    genres: ['动作', 'RPG', '开放世界'],
    releaseDate: '2022-02-18',
    summary:
      '埃洛伊前往西方禁地，对抗庞大的机械兽并揭开旧世界的秘密。画面、战斗与探索是这部续作的核心。',
    platforms: ['PC', 'PS5', 'PS4'],
  },
  {
    id: 'god-of-war-ragnarok',
    name: '战神：诸神黄昏',
    coverId: 'coba3d',
    heroId: 'scd720',
    genres: ['动作', '冒险', '剧情'],
    releaseDate: '2022-11-09',
    summary:
      '奎托斯与阿特柔斯穿越九界，在诸神黄昏到来前面对奥丁与命运的抉择。',
    platforms: ['PC', 'PS5', 'PS4'],
  },
  {
    id: 'starfield',
    name: '星空',
    coverId: 'co39vv',
    heroId: 'tg9zupved8b6aroc0fob',
    genres: ['RPG', '开放世界', '科幻'],
    releaseDate: '2023-09-06',
    summary:
      'Bethesda 的太空 RPG。加入星群组织，驾驶飞船探索上千颗星球，并在广袤银河中建立自己的轨迹。',
    platforms: ['PC', 'Xbox Series'],
  },
  {
    id: 'hogwarts-legacy',
    name: '霍格沃茨之遗',
    coverId: 'coaav6',
    heroId: 'sclo15',
    genres: ['动作', 'RPG', '开放世界'],
    releaseDate: '2023-02-10',
    summary:
      '以 19 世纪霍格沃茨为舞台的开放世界冒险。学习咒语、调制魔药，并揭开古代魔法的秘密。',
    platforms: ['PC', 'PS5', 'Xbox Series'],
  },
  {
    id: 'resident-evil-4',
    name: '生化危机 4 重制版',
    coverId: 'co2wk8',
    heroId: 'scif7p',
    genres: ['动作', '生存', '恐怖'],
    releaseDate: '2023-03-24',
    summary:
      '里昂前往欧洲乡村营救总统女儿，却卷入寄生体邪教事件。经典生存恐怖在现代化战斗与叙事中重生。',
    platforms: ['PC', 'PS5', 'Xbox Series'],
  },
  {
    id: 'death-stranding',
    name: '死亡搁浅',
    coverId: 'cobksf',
    heroId: 'ot22cc6wsmhbrcnuo8ti',
    genres: ['动作', '冒险', '科幻'],
    releaseDate: '2019-11-08',
    summary:
      '小岛秀夫的作品。山姆背负货物穿越破碎的美国，用绳索与桥梁重新连接孤立的人们。',
    platforms: ['PC', 'PS5', 'PS4'],
  },
  {
    id: 'sekiro',
    name: '只狼：影逝二度',
    coverId: 'co2a23',
    heroId: 'sri6brei6tvapyyk6tse',
    genres: ['动作', '冒险', '魂类'],
    releaseDate: '2019-03-22',
    summary:
      'FromSoftware 的战国动作游戏。以刀剑、忍具与弹反为核心，在苇名城展开复仇与忠诚的抉择。',
    platforms: ['PC', 'PS4', 'Xbox One'],
  },
  {
    id: 'it-takes-two',
    name: '双人成行',
    coverId: 'cob22v',
    heroId: 'sc8cg4',
    genres: ['冒险', '合作', '平台'],
    releaseDate: '2021-03-26',
    summary:
      '必须双人合作才能通关的平台冒险。科迪和小梅被变成玩偶，在奇妙的家庭场景中修复彼此的关系。',
    platforms: ['PC', 'PS5', 'Xbox Series'],
  },
  {
    id: 'alan-wake-2',
    name: '心灵杀手 2',
    coverId: 'co6jar',
    heroId: 'scmnck',
    genres: ['生存', '恐怖', '剧情'],
    releaseDate: '2023-10-27',
    summary:
      'Remedy 的生存恐怖续作。作家艾伦·韦克与 FBI 探员萨贾·安德森从两个方向破解同一个超自然谜团。',
    platforms: ['PC', 'PS5', 'Xbox Series'],
  },
  {
    id: 'ghost-of-tsushima',
    name: '对马岛之魂',
    coverId: 'co2crj',
    heroId: 'tpgj7ycwworclmurbw0h',
    genres: ['动作', '开放世界', '冒险'],
    releaseDate: '2020-07-17',
    summary:
      '蒙古入侵对马岛，武士境井仁在荣誉与生存之间挣扎。以刀剑、潜行与风引导探索这座岛屿。',
    platforms: ['PC', 'PS5', 'PS4'],
  },
  {
    id: 'persona-5-royal',
    name: '女神异闻录 5 皇家版',
    coverId: 'cobaqh',
    heroId: 'sc6vps',
    genres: ['RPG', '回合制', '剧情'],
    releaseDate: '2020-03-31',
    summary:
      '白天是普通高中生，夜晚潜入扭曲的心之世界。以回合制战斗与日常生活交织而成的现代都市 RPG。',
    platforms: ['PC', 'PS5', 'Xbox Series', 'Switch'],
  },
  {
    id: 'monster-hunter-world',
    name: '怪物猎人：世界',
    coverId: 'co1rst',
    heroId: 'xcx4gvuehj9qzklnuadu',
    genres: ['动作', 'RPG', '合作'],
    releaseDate: '2018-01-26',
    summary:
      '加入调查团前往新大陆，追踪并狩猎巨型怪物。十四种武器、装备打造与多人合作构成了系列集大成之作。',
    platforms: ['PC', 'PS4', 'Xbox One'],
  },
  {
    id: 'dark-souls-iii',
    name: '黑暗之魂 3',
    coverId: 'cob9ed',
    heroId: 'acdyxftnekdkxob4leek',
    genres: ['动作', 'RPG', '魂类'],
    releaseDate: '2016-04-12',
    summary:
      '传火时代走向终结，灰烬英雄踏上寻找薪王的旅途。高难度战斗、碎片化叙事与压抑的世界观是它的核心。',
    platforms: ['PC', 'PS4', 'Xbox One'],
  },
  {
    id: 'hollow-knight',
    name: '空洞骑士',
    coverId: 'cobfzp',
    heroId: 'ityinxmtkakwbokpcwws',
    genres: ['动作', '独立', '类银河恶魔城'],
    releaseDate: '2017-02-24',
    summary:
      '进入废弃的圣巢王国，在精妙的手绘地图中探索、战斗并揭开骑士与瘟疫的秘密。',
    platforms: ['PC', 'Switch', 'PS4', 'Xbox One'],
  },
  {
    id: 'stardew-valley',
    name: '星露谷物语',
    coverId: 'coa93h',
    heroId: 'g1aakqbkp2quq0krqeky',
    genres: ['模拟', 'RPG', '独立'],
    releaseDate: '2016-02-26',
    summary:
      '继承一座荒废农场，在鹈鹕镇种田、钓鱼、采矿并与镇民建立关系。慢节奏生活模拟的代表作。',
    platforms: ['PC', 'Switch', 'PS5', 'Xbox Series'],
  },
  {
    id: 'terraria',
    name: '泰拉瑞亚',
    coverId: 'coaamg',
    heroId: 'scljrs',
    genres: ['沙盒', '冒险', '独立'],
    releaseDate: '2011-05-16',
    summary:
      '在随机生成的像素世界中挖掘、建造、探索地下城并对抗巨大 Boss。内容量惊人的沙盒冒险。',
    platforms: ['PC', 'Switch', 'PS4', 'Xbox One'],
  },
  {
    id: 'portal-2',
    name: '传送门 2',
    coverId: 'co1rs4',
    heroId: 'cmxaa4r52exlqvzwtxkh',
    genres: ['解谜', '平台', '冒险'],
    releaseDate: '2011-04-19',
    summary:
      '使用传送门枪在光圈科技实验室中解题，并体验合作模式。Valve 的经典第一人称解谜游戏。',
    platforms: ['PC', 'PS3', 'Xbox 360'],
  },
  {
    id: 'half-life-alyx',
    name: '半衰期：爱莉克斯',
    coverId: 'co87vg',
    heroId: 'sc7dad',
    genres: ['VR', '射击', '冒险'],
    releaseDate: '2020-03-23',
    summary:
      '在半衰期事件之前，爱莉克斯与父亲对抗联合军。专为 VR 设计的互动叙事与射击体验。',
    platforms: ['PC VR'],
  },
  {
    id: 'forza-horizon-5',
    name: '极限竞速：地平线 5',
    coverId: 'co3ofx',
    heroId: 'scahhl',
    genres: ['竞速', '开放世界'],
    releaseDate: '2021-11-09',
    summary:
      '前往墨西哥，在沙漠、雨林与火山之间参加地平线嘉年华。开放世界竞速的代表作。',
    platforms: ['PC', 'Xbox Series', 'Xbox One'],
  },
  {
    id: 'diablo-iv',
    name: '暗黑破坏神 4',
    coverId: 'co69sm',
    heroId: 'sc78f9',
    genres: ['动作', 'RPG', '暗黑'],
    releaseDate: '2023-06-06',
    summary:
      '回到庇护之地，在黑暗的开放世界中对抗莉莉丝与恶魔军团。刷装备与构建流派仍是核心。',
    platforms: ['PC', 'PS5', 'Xbox Series'],
  },
  {
    id: 'the-elder-scrolls-v-skyrim',
    name: '上古卷轴 5：天际',
    coverId: 'cobt0i',
    heroId: 't0mus35qrgclafo1ql8k',
    genres: ['RPG', '开放世界', '奇幻'],
    releaseDate: '2011-11-11',
    summary:
      '龙裔苏醒，天际省陷入内战与巨龙威胁。自由探索、技能成长与海量模组让它经久不衰。',
    platforms: ['PC', 'PS5', 'Xbox Series', 'Switch'],
  },
  {
    id: 'final-fantasy-vii-remake',
    name: '最终幻想 7 重制版',
    coverId: 'cobcwt',
    heroId: 'sc6vj1',
    genres: ['RPG', '动作', '剧情'],
    releaseDate: '2020-04-10',
    summary:
      '克劳德与雪崩组织在米德加展开行动。经典 JRPG 以现代动作战斗与更完整的角色叙事重新制作。',
    platforms: ['PC', 'PS5', 'PS4'],
  },
]

export const discoverGames: DiscoverGame[] = [...baseGames, ...catalog2020to2026]

export const discoverGenres = [
  '全部',
  '动作',
  'RPG',
  '开放世界',
  '冒险',
  '剧情',
  '恐怖',
  '生存',
  '解谜',
  '模拟',
  '竞速',
  '独立',
]

export const discoverCover = sourceCover
export const discoverHero = sourceHero
