export type LinkProtocol = 'http' | 'magnet' | 'thunder'

export interface NormalizedLink {
  /** URL handed to the download engine. */
  url: string
  /** URL scheme classification, for UI and logging. */
  protocol: LinkProtocol
  /** Best-effort display name from the link. */
  name: string
}

/** Decode a thunder:// link into its original HTTP(S) URL. */
export function decodeThunderLink(input: string): string {
  const raw = input.trim()
  if (!raw.toLowerCase().startsWith('thunder://')) {
    throw new Error('不是 thunder:// 链接')
  }

  const payload = raw.slice('thunder://'.length)
  let decoded: string
  try {
    decoded = Buffer.from(payload, 'base64').toString('utf8')
  } catch {
    throw new Error('thunder:// Base64 解码失败')
  }

  if (!decoded.startsWith('AA') || !decoded.endsWith('ZZ')) {
    throw new Error('thunder:// 链接格式不正确')
  }

  const url = decoded.slice(2, -2).trim()
  if (!/^https?:\/\//i.test(url)) {
    throw new Error('thunder:// 解码后不是 HTTP(S) 链接')
  }
  return url
}

/** Extract a readable file name from an HTTP URL or magnet link. */
function guessName(url: string): string {
  if (url.startsWith('magnet:')) {
    const dn = new URLSearchParams(url.slice(url.indexOf('?') + 1)).get('dn')
    if (dn) return dn
    const btih = /urn:btih:([a-z0-9]+)/i.exec(url)?.[1]
    return btih ? `磁力任务 ${btih.slice(0, 8)}` : '磁力任务'
  }

  try {
    const parsed = new URL(url)
    const raw = parsed.pathname.split('/').filter(Boolean).pop() ?? ''
    return decodeURIComponent(raw) || parsed.hostname
  } catch {
    return '下载任务'
  }
}

/** Validate and normalize any link accepted by the downloader. */
export function normalizeLink(input: string): NormalizedLink {
  let raw = input.trim()
  if (!raw) throw new Error('请输入下载链接')

  // Tolerate a common typo: hmagnet:?xt=...
  if (/^hmagnet:/i.test(raw)) {
    raw = `magnet:${raw.slice('hmagnet:'.length)}`
  }

  if (raw.toLowerCase().startsWith('thunder://')) {
    const url = decodeThunderLink(raw)
    return { url, protocol: 'thunder', name: guessName(url) }
  }

  if (raw.toLowerCase().startsWith('magnet:')) {
    if (!/^magnet:\?xt=urn:btih:/i.test(raw)) {
      throw new Error('磁力链接格式不正确（需要 btih）')
    }
    return { url: raw, protocol: 'magnet', name: guessName(raw) }
  }

  if (!/^https?:\/\//i.test(raw)) {
    throw new Error('只支持 HTTP(S)、磁力或 thunder:// 链接')
  }

  return { url: raw, protocol: 'http', name: guessName(raw) }
}
