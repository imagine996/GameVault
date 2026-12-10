import { API_BASE_URL } from './client'

export interface CatalogGame {
  id: string
  name: string
  nameEn: string
  summary: string
  genres: string[]
  platforms: string[]
  releaseDate: string
  rating: number | null
  coverUrl: string | null
  heroUrl: string | null
}

export interface CatalogPage {
  games: CatalogGame[]
  page: number
  limit: number
  total: number
  hasMore: boolean
}

export interface CatalogQuery {
  page?: number
  limit?: number
  q?: string
  genre?: string
  year?: string
  sort?: 'popular' | 'new' | 'rating'
}

export async function listCatalogGames(query: CatalogQuery = {}): Promise<CatalogPage> {
  const params = new URLSearchParams()
  params.set('page', String(query.page ?? 1))
  params.set('limit', String(query.limit ?? 30))
  if (query.q) params.set('q', query.q)
  if (query.genre && query.genre !== '全部') params.set('genre', query.genre)
  if (query.year && query.year !== '全部') params.set('year', query.year)
  if (query.sort) params.set('sort', query.sort)
  const response = await fetch(`${API_BASE_URL}/v1/games?${params.toString()}`)
  if (!response.ok) throw new Error('游戏目录加载失败')
  return (await response.json()) as CatalogPage
}

export async function fetchCatalogGame(id: string): Promise<CatalogGame> {
  const response = await fetch(`${API_BASE_URL}/v1/games/${encodeURIComponent(id)}`)
  if (!response.ok) throw new Error('游戏资料加载失败')
  const data = (await response.json()) as { game: CatalogGame }
  return data.game
}

export async function fetchDailyGames(): Promise<CatalogGame[]> {
  const response = await fetch(`${API_BASE_URL}/v1/discover/daily`)
  if (!response.ok) throw new Error('每日精选加载失败')
  const data = (await response.json()) as { games: CatalogGame[] }
  return data.games
}
