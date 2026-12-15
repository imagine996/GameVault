export type SavedGame = { id: string; name: string; image: string }
type Backup = { path: string; at: number }
function readList<T>(key: string): T[] {
  try {
    const list = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}
export const savedGames = () => readList<SavedGame>('gamevault.device.favorites')
export const saveGames = (items: SavedGame[]) =>
  localStorage.setItem('gamevault.device.favorites', JSON.stringify(items))
export const backups = () => readList<Backup>('gamevault.device.backups')
export function recordBackup(path: string) {
  try {
    localStorage.setItem(
      'gamevault.device.backups',
      JSON.stringify([{ path, at: Date.now() }, ...backups()].slice(0, 20)),
    )
  } catch {
    /* Never report failure of an already completed backup. */
  }
}
