export interface CloudShareLink {
  host: string
  label: string
}

const SHARE_RULES: Array<{ label: string; host: RegExp; path: RegExp }> = [
  { label: '迅雷云盘', host: /(^|\.)pan\.xunlei\.com$/i, path: /^\/s\//i },
  { label: '百度网盘', host: /(^|\.)pan\.baidu\.com$/i, path: /^\/(s|share)\//i },
  { label: '夸克网盘', host: /(^|\.)pan\.quark\.cn$/i, path: /^\/s\//i },
  { label: '阿里云盘', host: /(^|\.)(aliyundrive|alipan)\.com$/i, path: /^\/s\//i },
  { label: '天翼云盘', host: /(^|\.)cloud\.189\.cn$/i, path: /^\/(t|web\/share)\//i },
  { label: '115 网盘', host: /(^|\.)115\.com$/i, path: /^\/s\//i },
  { label: '123 网盘', host: /(^|\.)123pan\.com$/i, path: /^\/s\//i },
  { label: '蓝奏云', host: /(^|\.)(lanzou[a-z]?)\.com$/i, path: /^\/[a-z0-9]+\/?$/i },
]

/** Cloud-drive "share pages" return an HTML document, never the shared file. */
export function detectCloudShare(rawUrl: string): CloudShareLink | null {
  try {
    const url = new URL(rawUrl)
    const rule = SHARE_RULES.find(
      (item) => item.host.test(url.hostname) && item.path.test(url.pathname),
    )
    if (!rule) return null
    return { host: url.hostname, label: rule.label }
  } catch {
    return null
  }
}
