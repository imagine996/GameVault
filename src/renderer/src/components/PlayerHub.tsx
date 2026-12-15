import { useState, useEffect } from 'react'
import { getSession, request, subscribeSession } from '../api/client'
import type { Game } from '../data/games'
import {recordBackup} from '../data/personal'
import { DiscussionPanel } from './DiscussionPanel'

type Props = {
  page: string
  games: Game[]
  login: () => void
  notify: (s: string) => void
  navigate: (s: string) => void
}
type Item = {
  id: string
  title: string
  url: string
  platform: 'Steam' | 'Epic'
  kind: '限免' | '折扣' | '资讯' | '新游'
  image?: string
  summary?: string
  end?: number
  published?: number
}
type Feed = {source:string; refreshed:number; stories:Item[]}[]
let lastFeed: Feed = []
const destinations = {
  'Epic 本周免费': 'https://store.epicgames.com/zh-CN/free-games',
  'Steam 特惠': 'https://store.steampowered.com/search/?specials=1&l=schinese',
  'Epic 特惠':
    'https://store.epicgames.com/zh-CN/browse?priceTier=tierDiscouted&sortBy=releaseDate&sortDir=DESC',
  'Steam 免费开玩': 'https://store.steampowered.com/genre/Free%20to%20Play/?l=schinese',
}
function visit(value: string) {
  const url = new URL(value)
  if (
    url.protocol === 'https:' &&
    ['store.steampowered.com', 'store.epicgames.com', 'steamcommunity.com'].includes(url.hostname)
  )
    window.open(url.href, '_blank')
}

export default function PlayerHub(props: Props) {
  if (props.page === '存档与时长') return <HistoryPage {...props} />
  return <Stories {...props} />
}

function Stories({ page, navigate, notify, login }: Props) {
  const shop = page === '商店'
  const [feed, setFeed] = useState<Feed>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('全部')
  const [publish, setPublish] = useState(false)
  const [post, setPost] = useState<Item>()
  const [refresh, setRefresh] = useState(0)
  const [local, setLocal] = useState(false)
  useEffect(() => {
    const abort = new AbortController()
    async function load() {
      setLoading(true)
      try {
        const { data } = await request<{ data: Feed }>('/v1/hub', {
          signal: AbortSignal.any([abort.signal, AbortSignal.timeout(10000)]),
        })
        if (!Array.isArray(data)) throw Error()
        if (!abort.signal.aborted) {
          setFeed(data)
          lastFeed = data
          setLocal(false)
        }
      } catch {
        if (abort.signal.aborted) return
        const data = lastFeed.filter(f => Date.now() - f.refreshed < 86400000)
        if (!abort.signal.aborted) {
          setFeed(data)
          setLocal(true)
        }
      } finally {
        if (!abort.signal.aborted) setLoading(false)
      }
    }
    void load()
    return () => abort.abort()
  }, [refresh])
  const tabs = shop ? ['全部', '限免', '折扣', 'Steam', 'Epic'] : ['全部', '新游', '资讯']
  const now = Date.now()
  const visible = feed
    .flatMap((f) => f.stories)
    .filter(
      (g) =>
        (!g.end || g.end > now) &&
        (shop ? ['限免', '折扣'] : ['资讯', '新游']).includes(g.kind) &&
        (tab === '全部' || g.kind === tab || g.platform === tab),
    )
    .sort((a, b) => Number(b.kind === '限免') - Number(a.kind === '限免'))
  const stamp = Math.min(...feed.map((f) => f.refreshed).filter(Boolean))
  return (
    <section className="gv-hub">
      <div className="gv-heading">
        <div>
          <small>GAMEVAULT　 /　 {shop ? 'STORE' : 'COMMUNITY'}</small>
          <h1>{shop ? '限免与折扣' : '新游与资讯'}</h1>
          <p>
            {shop
              ? '在官方商店登录并确认领取。价格、地区与活动时间以商店页面为准。'
              : '围绕每一条游戏新闻讨论。点击标题查看原文，点击讨论加入话题。'}
          </p>
        </div>
        <button onClick={() => navigate(shop ? '社区' : '商店')}>
          {shop ? '新游与资讯' : '限免与折扣'} →
        </button>
      </div>
      {shop && (
        <div className="gv-links">
          {Object.entries(destinations).map(([title, url]) => (
            <button key={title} onClick={() => visit(url)}>
              {title} ↗
            </button>
          ))}
        </div>
      )}
      {!shop && (
        <div className="gv-links">
          <button onClick={() => setPublish(true)}>＋ 发布新游介绍 / 查看玩家投稿</button>
          <button onClick={() => visit('https://store.steampowered.com/news/?l=schinese')}>
            Steam 新闻中心 ↗
          </button>
        </div>
      )}
      {publish && (
        <DiscussionPanel
          gameId="gv-publications"
          gameName="玩家投稿"
          onClose={() => setPublish(false)}
          onRequireAuth={() => {
            setPublish(false)
            login()
          }}
          notify={notify}
        />
      )}
      <div className="gv-jump">
        {tabs.map((t) => (
          <button key={t} aria-pressed={t === tab} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
        <button disabled={loading} onClick={() => setRefresh((n) => n + 1)}>
          刷新
        </button>
      </div>
      <p>
        {loading
          ? '正在获取最新内容…'
          : Number.isFinite(stamp)
            ? (local ? '本次会话缓存' : '云端缓存') + ' · ' + new Date(stamp).toLocaleString()
            : '暂时无法加载数据'}
        {!loading &&
          feed.some((f) => !f.refreshed || now - f.refreshed > 3600000) &&
          ' · 部分来源未更新'}
      </p>
      <div className="gv-stories">
        {visible.map((g) => (
          <article key={g.kind + g.id}>
            {g.image?.startsWith('https://') && (
              <img
                loading="lazy"
                referrerPolicy="no-referrer"
                alt=""
                src={g.image}
                onError={(e) => (e.currentTarget.hidden = true)}
              />
            )}
            <div>
              <small>
                {g.platform}　/　{g.kind}
                {g.end
                  ? '　·　截至 ' + new Date(g.end).toLocaleString()
                  : g.published
                    ? '　·　' + new Date(g.published).toLocaleDateString()
                    : ''}
              </small>
              <h3>
                <button onClick={() => visit(g.url)}>{g.title}</button>
              </h3>
              <p>{g.summary}</p>
            </div>
            <footer>
              <button onClick={() => visit(g.url)}>
                {g.kind === '限免' ? '去领取' : g.kind === '资讯' ? '阅读原文' : '查看商店'} ↗
              </button>
              <button onClick={() => setPost(g)}>讨论</button>
            </footer>
          </article>
        ))}
      </div>
      {!loading && !visible.length && (
        <p>当前没有符合条件的内容。{shop ? '可从上方入口查看官方活动。' : '稍后可刷新重试。'}</p>
      )}
      {post && (
        <DiscussionPanel
          gameId={'story-' + post.id}
          gameName={post.title.slice(0, 150)}
          onClose={() => setPost(undefined)}
          onRequireAuth={() => {
            setPost(undefined)
            login()
          }}
          notify={notify}
        />
      )}
    </section>
  )
}

type TimeRow = { id: string; title: string; seconds: number }
function HistoryPage({ games, login, notify }: Props) {
  const [session, setSession] = useState(getSession())
  const [rows, setRows] = useState<TimeRow[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const local = games
    .filter((g) => g.playtimeSeconds)
    .map((g) => ({ id: g.id, title: g.name, seconds: g.playtimeSeconds! }))
    .sort((a, b) => b.seconds - a.seconds)
  useEffect(
    () =>
      subscribeSession(() => {
        setRows(null)
        setSession(getSession())
        setError('')
      }),
    [],
  )
  async function sync(send: boolean) {
    if (!session) return login()
    setBusy(true)
    setError('')
    try {
      const key = 'gv-clock-' + session.user.id
      const device = localStorage.getItem(key) || crypto.randomUUID()
      localStorage.setItem(key, device)
      const items = send
        ? local.map((g) => ({ key: g.id, title: g.title.slice(0, 160), seconds: g.seconds }))
        : []
      for (let i = 0; i < Math.max(1, items.length); i += 40) {
        const result = await request<{ games: TimeRow[] }>('/v1/me/times', {
          method: 'POST',
          token: session.token,
          body: JSON.stringify({ device, items: items.slice(i, i + 40) }),
        })
        if (getSession()?.token !== session.token) return
        setRows(result.games)
      }
    } catch {
      setError('时长服务暂时不可用，本机记录仍保留。请确认已登录并已部署时长服务。')
    } finally {
      setBusy(false)
    }
  }
  const list = rows || local
  return (
    <section className="gv-hub">
      <div className="gv-heading">
        <div>
          <small>GAMEVAULT　 /　 MY RECORDS</small>
          <h1>存档与时长</h1>
          <p>存档文件只在本机备份。建议退出游戏后再复制，避免文件写入中途产生不完整的备份。</p>
        </div>
        <button
          onClick={() =>
            void window.api.library
              .backup()
              .then((path) => {if(path){recordBackup(path);notify('备份已完成，可在个人中心查看记录')}})
              .catch((e) => notify(String(e)))
          }
        >
          备份存档文件夹
        </button>
      </div>
      <div className="gv-jump">
        <button aria-pressed={!rows} onClick={() => setRows(null)}>
          本机记录
        </button>
        <button disabled={busy} aria-pressed={!!rows} onClick={() => void sync(false)}>
          查看账号记录
        </button>
        <button disabled={busy} onClick={() => void sync(true)}>
          {busy ? '同步中…' : '同步本机时长'}
        </button>
      </div>
      <p>
        点击同步将本机历史游戏名称、编号和累计时长上传至当前账户。换电脑登录后点「查看账号记录」。同一设备重复同步取最大值，不同设备累加。Steam
        平台时长请在 Steam 查看。
      </p>
      {error && <p role="alert">{error}</p>}
      <h2>
        {rows ? '账号累计' : '本机累计'}　
        {(list.reduce((sum, g) => sum + g.seconds, 0) / 3600).toFixed(1)} 小时
      </h2>
      {list.map((g) => (
        <div className="gv-time" key={g.id}>
          <strong>{g.title}</strong>
          <span>
            {Math.floor(g.seconds / 3600)} 小时 {Math.floor(g.seconds / 60) % 60} 分钟
          </span>
        </div>
      ))}
      {!list.length && <p>还没有游玩记录。</p>}
    </section>
  )
}
