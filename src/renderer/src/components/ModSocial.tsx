import { useState, useEffect } from 'react'
import { request, getSession, type ResourceItem } from '../api/client'
type Leader = { name: string; shares: number; likes: number }
type Stat = { provider: string; value: string; total: number }
export function Leaders({ game }: { game: string }) {
  const [people, set] = useState<Leader[]>()
  const [error, fail] = useState('')
  return (
    <details
      className="mc-leaders"
      onToggle={(e) => {
        if (e.currentTarget.open && !people)
          request<{ people: Leader[] }>('/v1/mod-contributors?game=' + encodeURIComponent(game))
            .then((r) => set(r.people))
            .catch(() => fail('贡献榜暂时不可用'))
      }}
    >
      <summary>本游戏分享者榜</summary>
      {people
        ? people.length
          ? people.map((p, i) => (
              <span key={i}>
                {i + 1}. {p.name} · {p.shares} 份分享 · {p.likes} 个有用
              </span>
            ))
          : '暂无已审核分享'
        : error || '加载中…'}
    </details>
  )
}

export function Feedback({ item, auth }: { item: ResourceItem; auth: () => void }) {
  const [stats, set] = useState<Stat[]>([])
  const [status, message] = useState('')
  const [busy, wait] = useState(false)
  const path = '/v1/mod-feedback?id=' + encodeURIComponent(item.id)
  useEffect(() => {
    const controller = new AbortController()
    request<{ stats: Stat[] }>(path, { signal: controller.signal })
      .then((r) => set(r.stats || []))
      .catch(() => {})
    return () => controller.abort()
  }, [path])
  async function submit(provider: string, value: string) {
    const token = getSession()?.token
    if (!token) return auth()
    if (!item.opened) return message('打开网盘后可以反馈')
    wait(true)
    try {
      await request('/v1/mod-feedback', {
        method: 'POST',
        token,
        body: JSON.stringify({ id: item.id, provider, value }),
      })
      message('已记录反馈')
      set((await request<{ stats: Stat[] }>(path)).stats)
    } catch {
      message('反馈服务暂不可用，请稍后重试')
    } finally {
      wait(false)
    }
  }
  return (
    <details className="mc-leaders">
      <summary>
        网盘反馈 {stats.length ? '· ' + stats.reduce((a, b) => a + b.total, 0) + ' 条' : ''}
      </summary>
      {(item.links?.length ? item.links : [item]).map((l) => (
        <div className="mc-row" key={l.provider}>
          {l.provider}{' '}
          <small>
            {stats
              .filter((s) => s.provider === l.provider)
              .map((s) => s.value + ' ' + s.total)
              .join(' · ')}
          </small>
          <select
            disabled={busy}
            aria-label={l.provider + '反馈'}
            value=""
            onChange={(e) => void submit(l.provider, e.target.value)}
          >
            <option disabled value="">
              反馈此链接
            </option>
            {['有效', '失效', '内容不符', '缺少文件', '安装成功'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
      ))}
      {status}
    </details>
  )
}
