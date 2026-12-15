import elden from '../assets/02-game-elden.jpg'
import cyberpunk from '../assets/03-game-cyberpunk.jpg'
import wukong from '../assets/04-game-wukong.jpg'
import rdr2 from '../assets/05-game-rdr2.jpg'
import witcher from '../assets/06-game-witcher3.jpg'
import horizon from '../assets/07-game-horizon.jpg'
import heroArt from '../assets/01-hero.jpg'
import eventArt from '../assets/08-event-bg.jpg'
import quietArt from '../assets/11-quiet-art.jpg'

export interface Game {
  id: string
  gameId?: string
  modLauncher?: boolean
  steam?: boolean
  igdbSlug?: string
  name: string
  title: string
  tags: string[]
  image?: string
  cover?: string
  atmosphere?: string
  initial?: string
  meta: string
  online?: boolean
  installed: boolean
  playtime: number
  lastPlayed: string
  lastLaunchedAt?: number
  recommendReason?: string
  description: string
  sub: string
  cloudSave?: string
  modifier?: string
  playtimeSeconds?: number
}

const gradient = (from: string, to: string) =>
  `linear-gradient(150deg, ${from} 0%, ${to} 100%)`

export const games: Game[] = [
  {
    id: 'elden',
    name: '艾尔登法环',
    title: 'ELDEN RING',
    tags: ['动作', 'RPG', '开放世界'],
    image: elden,
    igdbSlug: 'elden-ring',
    atmosphere: heroArt,
    meta: '● 正在运行',
    online: true,
    installed: true,
    playtime: 128,
    lastPlayed: '正在运行',
    description: '在交界地寻找艾尔登法环，挑战半神，成为新的艾尔登之王。',
    sub: '在命运的尽头，重写你的传奇',
  },
  {
    id: 'cyberpunk',
    name: '赛博朋克 2077',
    title: 'CYBERPUNK 2077',
    tags: ['角色扮演', '科幻'],
    image: cyberpunk,
    igdbSlug: 'cyberpunk-2077',
    atmosphere: eventArt,
    meta: '◷ 最近游玩：2小时前',
    installed: true,
    playtime: 96,
    lastPlayed: '2 小时前',
    description: '在夜之城，义体、欲望与权力交织，书写属于 V 的传奇。',
    sub: '欢迎来到夜之城，义体与欲望的边界',
  },
  {
    id: 'wukong',
    name: '黑神话：悟空',
    title: 'BLACK MYTH WUKONG',
    tags: ['动作', 'RPG'],
    image: wukong,
    igdbSlug: 'black-myth-wukong',
    meta: '◷ 最近游玩：3天前',
    installed: true,
    playtime: 54,
    lastPlayed: '3 天前',
    description: '直面天命，踏破西游之路，在东方神话中寻找真相。',
    sub: '直面天命，踏破西游之路',
  },
  {
    id: 'rdr2',
    name: '荒野大镖客 2',
    title: 'RED DEAD REDEMPTION II',
    tags: ['开放世界', '冒险'],
    image: rdr2,
    igdbSlug: 'red-dead-redemption-2',
    meta: '◷ 最近游玩：5天前',
    installed: true,
    playtime: 72,
    lastPlayed: '5 天前',
    description: '在西部余晖里，跟随亚瑟·摩根写下最后的亡命诗。',
    sub: '在西部余晖里，写下最后的亡命诗',
  },
  {
    id: 'witcher3',
    name: '巫师 3：狂猎',
    title: 'THE WITCHER 3: WILD HUNT',
    tags: ['RPG', '冒险'],
    image: witcher,
    igdbSlug: 'the-witcher-3',
    atmosphere: quietArt,
    meta: '◷ 最近游玩：1周前',
    installed: true,
    playtime: 118,
    lastPlayed: '1 周前',
    description: '两把剑，一段寻找希里的旅程，猎魔人的终章。',
    sub: '两把剑，一段寻找希里的旅程',
  },
  {
    id: 'horizon',
    name: '地平线：西之绝境',
    title: 'HORIZON FORBIDDEN WEST',
    tags: ['冒险', '开放世界'],
    image: horizon,
    igdbSlug: 'horizon-forbidden-west',
    meta: '◷ 最近游玩：2周前',
    installed: true,
    playtime: 31,
    lastPlayed: '2 周前',
    description: '在机械兽统治的荒野，寻找人类的答案。',
    sub: '在机械兽统治的荒野，寻找人类的答案',
  },
  {
    id: 'sekiro',
    name: '只狼：影逝二度',
    title: 'SEKIRO: SHADOWS DIE TWICE',
    tags: ['动作', '潜行'],
    cover: gradient('#24140f', '#7f2f1b'),
    initial: '只',
    meta: '未安装',
    installed: false,
    playtime: 0,
    lastPlayed: '未安装',
    description: '战国末期，独臂之狼踏上夺回主君的复仇之路。',
    sub: '独臂之狼，向死而生',
  },
  {
    id: 'deathstranding',
    name: '死亡搁浅',
    title: 'DEATH STRANDING',
    tags: ['冒险', '科幻'],
    cover: gradient('#111c2a', '#30445e'),
    initial: '死',
    meta: '未安装',
    installed: false,
    playtime: 0,
    lastPlayed: '未安装',
    description: '在破碎的美国之间建立连接，重新缝合这个世界。',
    sub: '每一次连接，都是一次重生',
  },
  {
    id: 'hades',
    name: '哈迪斯',
    title: 'HADES',
    tags: ['动作', 'Roguelike'],
    cover: gradient('#2b1018', '#9b2d3b'),
    initial: '哈',
    meta: '未安装',
    installed: false,
    playtime: 0,
    lastPlayed: '未安装',
    description: '逃离冥界，每一次死亡都是下一次突破的开始。',
    sub: '死亡不是终点，是下一次逃离',
  },
  {
    id: 'hollow',
    name: '空洞骑士',
    title: 'HOLLOW KNIGHT',
    tags: ['独立', '冒险'],
    cover: gradient('#0d1d1f', '#276c68'),
    initial: '空',
    meta: '未安装',
    installed: false,
    playtime: 0,
    lastPlayed: '未安装',
    description: '在圣巢的废墟中探索、战斗，揭开古老王国的秘密。',
    sub: '在圣巢的废墟中，寻找沉默的真相',
  },
  {
    id: 'ittakestwo',
    name: '双人成行',
    title: 'IT TAKES TWO',
    tags: ['合作', '冒险'],
    cover: gradient('#1c1a34', '#9c5b2f'),
    initial: '双',
    meta: '未安装',
    installed: false,
    playtime: 0,
    lastPlayed: '未安装',
    description: '两个玩家，一段荒诞又温暖的合作冒险。',
    sub: '两个人，才是一段完整的旅程',
  },
  {
    id: 'disco',
    name: '极乐迪斯科',
    title: 'DISCO ELYSIUM',
    tags: ['RPG', '剧情'],
    cover: gradient('#20112b', '#6b2c74'),
    initial: '极',
    meta: '未安装',
    installed: false,
    playtime: 0,
    lastPlayed: '未安装',
    description: '在一个名叫马丁内斯的破败城市里，调查一桩凶案，也调查你自己。',
    sub: '在破碎的城市里，重建你自己',
  },
]
