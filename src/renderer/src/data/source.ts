/**
 * Single switchboard for game metadata.
 *
 * To move to another metadata/image provider later, replace the fields below.
 * No component hardcodes an image host, rating scale or game URL.
 */
const igdbRatings: Record<string, number> = {
  'elden-ring': 93,
  'cyberpunk-2077': 84,
  'black-myth-wukong': 89,
  'red-dead-redemption-2': 93,
  'the-witcher-3': 93,
  'horizon-forbidden-west': 85,
  'god-of-war-ragnarok': 91,
  starfield: 83,
  'hogwarts-legacy': 84,
  'resident-evil-4': 87,
  'death-stranding': 86,
  sekiro: 90,
  'it-takes-two': 88,
  'alan-wake-2': 89,
  'ghost-of-tsushima': 88,
  'persona-5-royal': 95,
  'monster-hunter-world': 84,
  'dark-souls-iii': 87,
  'hollow-knight': 92,
  'stardew-valley': 86,
  terraria: 82,
  'portal-2': 91,
  'half-life-alyx': 93,
  'forza-horizon-5': 85,
  'diablo-iv': 86,
  'the-elder-scrolls-v-skyrim': 88,
  'final-fantasy-vii-remake': 88,
  'the-last-of-us-part-ii': 90,
  'doom-eternal': 85,
  'animal-crossing-new-horizons': 82,
  'ori-and-the-will-of-the-wisps': 87,
  'crusader-kings-iii': 83,
  'resident-evil-village': 84,
  'halo-infinite': 80,
  deathloop: 81,
  'psychonauts-2': 87,
  'ratchet-clank-rift-apart': 88,
  'metroid-dread': 85,
  returnal: 83,
  'hitman-3': 84,
  stray: 81,
  'vampire-survivors': 81,
  'neon-white': 83,
  sifu: 82,
  'xenoblade-chronicles-3': 85,
  'a-plague-tale-requiem': 84,
  'the-legend-of-zelda-tears-of-the-kingdom': 93,
  'marvel-s-spider-man-2': 90,
  'lies-of-p': 84,
  'hi-fi-rush': 85,
  'dave-the-diver': 81,
  'sea-of-stars': 83,
  'astro-bot': 91,
  'metaphor-refantazio': 86,
  'final-fantasy-vii-rebirth': 90,
  'helldivers-2': 81,
  balatro: 86,
  'animal-well': 82,
  'indiana-jones-and-the-great-circle': 87,
  'monster-hunter-wilds': 84,
  'kingdom-come-deliverance-ii': 93,
  'split-fiction': 89,
  'clair-obscur-expedition-33': 92,
  'ghost-of-yotei': 85,
  'grand-theft-auto-vi': 94,
  fable: 84,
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
