import type { ResourceItem } from '../api/client'

export const categories = ['角色外观', '画质增强', '玩法调整', '界面', '工具', '合集', '其他']
const hosts: Record<string, string> = {
  'pan.baidu.com': '百度网盘',
  'pan.quark.cn': '夸克网盘',
  'pan.xunlei.com': '迅雷网盘',
}
export const providers = Object.values(hosts)
export function disk(value: string) {
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port)
      return hosts[url.hostname] || ''
  } catch {
    /* incomplete pasted link */
  }
  return ''
}

export function parseShares(text: string) {
  const parts = text.split(/(?=https?:\/\/)/i)
  const links = new Map<string, { provider: string; url: string }>()
  for (const part of parts) {
    const url = part.match(/^https?:\/\/[^\s，。；、【】（）“”<>"]+/i)?.[0]
    if (!url) continue
    const provider = disk(url)
    if (!provider || links.has(provider) || new URL(url).pathname === '/') continue
    links.set(provider, { provider, url })
  }
  return [...links.values()]
}

export function preview(value: string) {
  try {
    const url = new URL(value)
    if (
      url.protocol === 'https:' &&
      [
        'staticdelivery.nexusmods.com',
        'images.steamusercontent.com',
        'shared.fastly.steamstatic.com',
      ].includes(url.hostname) &&
      !url.username &&
      !url.password &&
      !url.port
    )
      return url.href
  } catch {
    /* optional image */
  }
  return ''
}

export const mirrors = (r: ResourceItem) =>
  r.links?.length ? r.links : [{ provider: r.provider, url: r.url }]
export const field = (r: ResourceItem, name: string) =>
  r.note
    ?.split('\n')
    .find((line) => line.startsWith(name + '：'))
    ?.slice(name.length + 1) || ''

// Compatible with servers that return the original unpaged feed.
export function localPage(rows: ResourceItem[], query: URLSearchParams) {
  const start = Number(query.get('page')) * 12
  const filtered = rows.filter(
    (r) =>
      (r.title + ' ' + (r.note || '')).toLowerCase().includes((query.get('q') || '').toLowerCase()) &&
      (!query.get('category') || field(r, '分类') === query.get('category')) &&
      (!query.get('provider') || mirrors(r).some((l) => l.provider === query.get('provider'))) &&
      (query.get('opened') !== '1' || r.opened),
  )
  if (query.get('sort') === 'new') filtered.sort((a, b) => b.created_at.localeCompare(a.created_at))
  return { resources: filtered.slice(start, start + 12), hasMore: filtered.length > start + 12 }
}
