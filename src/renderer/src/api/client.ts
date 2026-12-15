export const API_BASE_URL = 'https://gameapi.popolili.com'

const SESSION_KEY = 'gamevault.auth.session'
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/

export function isValidEmail(value: string): boolean {
  const email = value.trim().toLowerCase()
  return email.length <= 254 && EMAIL_PATTERN.test(email) && !email.includes('..')
}

export interface AuthUser {
  id: string
  email: string
  nickname?: string | null
  createdAt?: string
}

export interface AuthSession {
  token: string
  user: AuthUser
}

export type AssetKind = 'resource' | 'mod' | 'save' | 'trainer'

export interface ResourceItem {
  id: string
  game_id: string
  game_name: string | null
  kind: AssetKind
  title: string
  url: string
  provider: string
  author: string
  links: Array<{ provider: string; url: string }>
  note: string | null
  submitted_by: string
  status: string
  reject_reason: string | null
  created_at: string
  reviewed_at: string | null
  useful: number
  avoid: number
  opened: boolean
  myVote: 'useful' | 'avoid' | null
}

export interface MyResource {
  kind?: AssetKind
  id: string
  game_id: string
  game_name: string | null
  title: string
  url: string
  provider: string
  note: string | null
  status: 'pending' | 'approved' | 'rejected' | string
  reject_reason: string | null
  created_at: string
  reviewed_at: string | null
}

export interface GameReviewSummary {
  positive: number
  negative: number
  total: number
  percent: number
  label: string
  myVote: 'positive' | 'negative' | null
}

export type DiscussionCategory = 'guide' | 'tip' | 'question'

export interface DiscussionPost {
  id: string
  game_id: string
  game_name: string | null
  category: DiscussionCategory
  title: string
  body: string
  author: string
  created_at: string
  replies: number
}

export interface DiscussionReply {
  id: string
  post_id: string
  body: string
  author: string
  created_at: string
}

class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

export async function request<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {},
): Promise<T> {
  const { token, headers, ...rest } = options
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: {
        ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    })
  } catch {
    throw new ApiError('无法连接资源服务器，请检查网络', 0)
  }

  const payload = (await response.json().catch(() => ({}))) as {
    error?: string
    [key: string]: unknown
  }
  if (!response.ok) {
    throw new ApiError(payload.error || `请求失败（${response.status}）`, response.status)
  }
  return payload as T
}

const sessionListeners = new Set<() => void>()

function notifySessionChange(): void {
  for (const listener of sessionListeners) listener()
}

export function subscribeSession(listener: () => void): () => void {
  sessionListeners.add(listener)
  return () => sessionListeners.delete(listener)
}

export function getSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as AuthSession
    return parsed?.token ? parsed : null
  } catch {
    return null
  }
}

export function setSession(session: AuthSession): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  notifySessionChange()
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY)
  notifySessionChange()
}

export async function register(email: string, password: string): Promise<AuthSession> {
  const result = await request<{ token: string; user: AuthUser }>('/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  return { token: result.token, user: result.user }
}

export async function login(email: string, password: string): Promise<AuthSession> {
  const result = await request<{ token: string; user: AuthUser }>('/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  return { token: result.token, user: result.user }
}

export async function logout(token: string): Promise<void> {
  await request('/v1/auth/logout', { method: 'POST', token })
}

export async function listResources(
  gameId: string,
  token?: string | null,
  kind: AssetKind = 'resource',
): Promise<ResourceItem[]> {
  const result = await request<{ resources: ResourceItem[] }>(
    `/v1/games/${encodeURIComponent(gameId)}/resources?kind=${kind}`,
    { token },
  )
  return result.resources
}

export async function createResource(
  gameId: string,
  gameName: string,
  kind: AssetKind,
  title: string,
  links: Array<{ url: string }>,
  note: string,
  token: string,
): Promise<void> {
  await request('/v1/resources', {
    method: 'POST',
    token,
    body: JSON.stringify({ gameId, gameName, kind, title, links, note }),
  })
}

export async function openResource(
  id: string,
  token?: string | null,
  provider?: string,
): Promise<{ url: string; provider: string; opened: boolean }> {
  return request(`/v1/resources/${encodeURIComponent(id)}/open`, {
    method: 'POST',
    token,
    body: JSON.stringify({ provider }),
  })
}

export async function updateNickname(
  nickname: string,
  token: string,
): Promise<{ nickname: string }> {
  return request('/v1/me/nickname', {
    method: 'POST',
    token,
    body: JSON.stringify({ nickname }),
  })
}

export async function deleteResource(id: string, token: string): Promise<void> {
  await request(`/v1/resources/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  })
}

export async function myResources(token: string): Promise<MyResource[]> {
  const result = await request<{ resources: MyResource[] }>('/v1/me/resources', { token })
  return result.resources
}

export async function getGameReviews(
  gameId: string,
  token?: string | null,
): Promise<GameReviewSummary> {
  return request<GameReviewSummary>(
    `/v1/games/${encodeURIComponent(gameId)}/reviews`,
    { token },
  )
}

export async function submitGameReview(
  gameId: string,
  positive: boolean,
  token: string,
): Promise<GameReviewSummary> {
  return request<GameReviewSummary>(
    `/v1/games/${encodeURIComponent(gameId)}/review`,
    { method: 'POST', token, body: JSON.stringify({ positive }) },
  )
}

export async function listDiscussions(gameId: string): Promise<DiscussionPost[]> {
  const result = await request<{ posts: DiscussionPost[] }>(
    `/v1/games/${encodeURIComponent(gameId)}/discussions`,
  )
  return result.posts
}

export async function createDiscussion(
  gameId: string,
  gameName: string,
  category: DiscussionCategory,
  title: string,
  body: string,
  token: string,
): Promise<{ message?: string }> {
  return request('/v1/discussions', {
    method: 'POST',
    token,
    body: JSON.stringify({ gameId, gameName, category, title, body }),
  })
}

export async function listReplies(postId: string): Promise<DiscussionReply[]> {
  const result = await request<{ replies: DiscussionReply[] }>(
    `/v1/discussions/${encodeURIComponent(postId)}/replies`,
  )
  return result.replies
}

export async function createReply(
  postId: string,
  body: string,
  token: string,
): Promise<{ message?: string }> {
  return request(`/v1/discussions/${encodeURIComponent(postId)}/replies`, {
    method: 'POST',
    token,
    body: JSON.stringify({ body }),
  })
}

export async function voteResource(
  id: string,
  value: 'useful' | 'avoid',
  token: string,
): Promise<{ useful: number; avoid: number; myVote: 'useful' | 'avoid' }> {
  return request(`/v1/resources/${encodeURIComponent(id)}/vote`, {
    method: 'POST',
    token,
    body: JSON.stringify({ value }),
  })
}

export function listMods(gameId: string, token: string | undefined, query: URLSearchParams, signal: AbortSignal) {
  return request<{resources: ResourceItem[]; hasMore?: boolean}>(
    '/v1/games/' + encodeURIComponent(gameId) + '/resources?kind=mod&' + query,
    { token, signal },
  )
}
