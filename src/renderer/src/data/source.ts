/**
 * Single switchboard for game metadata.
 *
 * To move to another metadata/image provider later, replace the fields below.
 * No component hardcodes an image host, rating scale or game URL.
 */
const igdbRatings: Record<string, number> = {
  'elden-ring': 96,
  'cyberpunk-2077': 86,
  'black-myth-wukong': 81,
  'red-dead-redemption-2': 97,
  'the-witcher-3': 93,
  'horizon-forbidden-west': 88,
  'god-of-war-ragnarok': 94,
  starfield: 83,
  'hogwarts-legacy': 84,
  'resident-evil-4': 93,
  'death-stranding': 82,
  sekiro: 90,
  'it-takes-two': 89,
  'alan-wake-2': 89,
  'ghost-of-tsushima': 83,
  'persona-5-royal': 94,
  'monster-hunter-world': 90,
  'dark-souls-iii': 89,
  'hollow-knight': 90,
  'stardew-valley': 89,
  terraria: 83,
  'portal-2': 95,
  'half-life-alyx': 93,
  'forza-horizon-5': 92,
  'diablo-iv': 86,
  'the-elder-scrolls-v-skyrim': 96,
  'final-fantasy-vii-remake': 89,
  'the-last-of-us-part-ii': 93,
  'doom-eternal': 88,
  'animal-crossing-new-horizons': 90,
  'ori-and-the-will-of-the-wisps': 90,
  "demon-s-souls": 92,
  'crusader-kings-iii': 84,
  'resident-evil-village': 84,
  'halo-infinite': 87,
  deathloop: 88,
  'psychonauts-2': 87,
  'ratchet-clank-rift-apart': 88,
  'metroid-dread': 88,
  returnal: 86,
  'hitman-3': 87,
  stray: 84,
  'vampire-survivors': 86,
  'neon-white': 89,
  sifu: 81,
  'xenoblade-chronicles-3': 89,
  'a-plague-tale-requiem': 84,
  'the-legend-of-zelda-tears-of-the-kingdom': 96,
  'marvel-s-spider-man-2': 90,
  'lies-of-p': 84,
  'hi-fi-rush': 88,
  'dave-the-diver': 89,
  'sea-of-stars': 88,
  'astro-bot': 94,
  'metaphor-refantazio': 94,
  'final-fantasy-vii-rebirth': 92,
  'helldivers-2': 82,
  balatro: 90,
  'animal-well': 89,
  'indiana-jones-and-the-great-circle': 87,
  'monster-hunter-wilds': 90,
  'kingdom-come-deliverance-ii': 89,
  'split-fiction': 91,
  'clair-obscur-expedition-33': 93,
  'ghost-of-yotei': 85,
  'grand-theft-auto-vi': 95,
  fable: 80,
  'crimson-desert': 80,
}

export const gameDataSource = {
  name: 'IGDB',
  imageBaseUrl: 'https://images.igdb.com/igdb/image/upload',
  coverSize: 't_cover_big_2x',
  heroSize: 't_1080p',
  apiBaseUrl: 'https://api.igdb.com/v4',
  ratingScale: 100,
  ratingLabel: 'IGDB',
  ratingFor: (slug: string): number | null => igdbRatings[slug] ?? null,
  gameUrl: (slug: string): string => `https://www.igdb.com/games/${slug}`,
}

export function sourceImage(id: string, size = gameDataSource.coverSize): string {
  return `${gameDataSource.imageBaseUrl}/${size}/${id}.jpg`
}

export const sourceCover = (id: string) => sourceImage(id, gameDataSource.coverSize)
export const sourceHero = (id: string) => sourceImage(id, gameDataSource.heroSize)
export const sourceRating = (slug: string) => gameDataSource.ratingFor(slug)
