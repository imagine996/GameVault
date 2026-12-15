import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  createResource,
  getSession,
  listMods,
  openResource,
  subscribeSession,
  voteResource,
  type ResourceItem,
} from '../api/client'
import { Feedback, Leaders } from './ModSocial'
import { DiscussionPanel } from './DiscussionPanel'
import { listCatalogGames, type CatalogGame } from '../api/catalog'
import type { ModProps } from './ModEntry'
import { categories, disk, field, localPage, mirrors, parseShares, preview, providers } from './modData'
import { CloseIcon, PlusIcon, SearchIcon, ChevronLeftIcon, ChevronRightIcon } from './Icons'
import '../styles/mods.css'

const nexus: Record<string, string> = {
  'elden-ring': 'eldenring',
  'cyberpunk-2077': 'cyberpunk2077',
  'black-myth-wukong': 'blackmythwukong',
  'baldurs-gate-3': 'baldursgate3',
}
function Artwork({ item }: { item: ResourceItem }) {
  const src = preview(field(item, '预览'))
  const category = field(item, '分类') || 'MOD'
  return (
    <div
      className="mc-art"
      style={{ backgroundPosition: ((item.title.length * 13) % 100) + '% center' }}
    >
      <span>{category}</span>
      {src && (
        <img
          loading="lazy"
          referrerPolicy="no-referrer"
          src={src}
          alt={item.title}
          onError={(e) => (e.currentTarget.hidden = true)}
        />
      )}
    </div>
  )
}

export default function ModCenter(props: ModProps) {
  const key = 'mod-catalog:' + props.gameId
  const [match, setMatch] = useState<{ id: string; name: string } | null>(() => {
    if (!props.library) return { id: props.gameId, name: props.gameName }
    const saved = localStorage.getItem(key)
    if (saved) {
      try {
        return JSON.parse(saved)
      } catch {
        /* reselect */
      }
    }
    return /^(manual|steam)-/.test(props.gameId) ? null : { id: props.gameId, name: props.gameName }
  })
  const [query, setQuery] = useState(props.gameName)
  const [games, setGames] = useState<CatalogGame[]>([])
  const [finding, setFinding] = useState(false)
  const [hint, setHint] = useState('')
  if (match)
    return (
      <Feed
        key={match.id}
        {...props}
        gameId={match.id}
        gameName={match.name}
        rematch={() => setMatch(null)}
      />
    )
  async function find(e: FormEvent) {
    e.preventDefault()
    if (!query.trim() || finding) return
    setFinding(true)
    try {
      const page = await listCatalogGames({ q: query.trim(), limit: 12 })
      setGames(page.games)
      setHint(
        page.games.length
          ? '选择对应的游戏，下次将直接进入这个专区。'
          : '未找到游戏，请尝试中文或英文名称。',
      )
    } catch {
      setHint('游戏目录加载失败，请重试。')
    } finally {
      setFinding(false)
    }
  }
  return (
    <div className="mc-layer" onClick={props.onClose}>
      <section
        className="mc"
        role="dialog"
        aria-label="匹配 MOD 专区"
        onClick={(e) => e.stopPropagation()}
      >
        <header>
          <div>
            <small>GAMEVAULT　 /　 MODS</small>
            <h2>匹配 MOD 专区</h2>
          </div>
          <button aria-label="关闭" onClick={props.onClose}>
            <CloseIcon size={16} />
          </button>
        </header>
        <div className="mc-body">
          <form onSubmit={find}>
            <h3>{props.gameName}</h3>
            <div className="mc-row">
              <input
                value={query}
                placeholder="输入游戏名称"
                onChange={(e) => setQuery(e.target.value)}
              />
              <button className="gold" disabled={finding}>
                {finding ? '搜索中…' : '搜索游戏'}
              </button>
            </div>
            <small>{hint || '请搜索游戏名称。匹配结果只保存在本机，不会更改游戏启动项。'}</small>
            {games.map((g) => (
              <button
                type="button"
                key={g.id}
                onClick={() => {
                  const value = { id: g.id, name: g.name }
                  localStorage.setItem(key, JSON.stringify(value))
                  setMatch(value)
                }}
              >
                {g.name}　{g.nameEn}　{g.releaseDate}
              </button>
            ))}
          </form>
        </div>
      </section>
    </div>
  )
}

function Feed(props: ModProps & { rematch: () => void }) {
  const { gameId, gameName, art, onClose, notify } = props
  const [token, setToken] = useState(getSession()?.token)
  const [rows, setRows] = useState<ResourceItem[]>([])
  const [filters, setFilters] = useState({
    category: props.collections ? '合集' : '',
    provider: '',
    sort: 'top',
    page: 0,
    q: '',
    opened: '0',
  })
  const [text, setText] = useState(props.searchTitle || '')
  const [more, setMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState('')
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState(false)
  const [collection, setCollection] = useState(false)
  const [talk, setTalk] = useState(false)
  const [paste, setPaste] = useState('')
  const [message, setMessage] = useState('')
  const [preferred, setPreferred] = useState(localStorage.getItem('mod-disk') || '')
  const [visible, setVisible] = useState(!document.hidden)
  const grid = useRef<HTMLDivElement>(null)
  const item = rows.find((r) => r.id === selected)
  const shares = parseShares(paste)
  const auth = () => {
    onClose()
    props.onRequireAuth()
  }
  const back = () => {
    setTalk(false)
    setAdding(false)
    setSelected('')
    setMessage('')
  }
  const change = (patch: Partial<typeof filters>) => setFilters((f) => ({ ...f, page: 0, ...patch }))

  useEffect(() => subscribeSession(() => setToken(getSession()?.token)), [])
  useEffect(() => {
    const update = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  useEffect(() => {
    if (text.trim() === filters.q) return
    const timer = setTimeout(() => change({ q: text.trim() }), 300)
    return () => clearTimeout(timer)
  }, [text, filters.q])
  useEffect(() => {
    if (!visible) return
    const controller = new AbortController()
    const query = new URLSearchParams({ ...filters, page: String(filters.page) })
    setLoading(true)
    setError('')
    listMods(gameId, token, query, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        const data = result.hasMore === undefined ? localPage(result.resources, query) : result
        setRows(data.resources)
        setMore(!!data.hasMore)
        if (grid.current) grid.current.scrollTop = 0
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(String(e))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [filters, gameId, token, visible])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape' && talk) {
        e.stopPropagation()
        setTalk(false)
        return
      }
      if (e.key === 'Escape') {
        e.stopPropagation()
        if (adding || selected) back()
        else onClose()
      }
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [adding, selected, onClose, talk])

  async function run(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setMessage('')
    try {
      await action()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token) return auth()
    const data = new FormData(event.currentTarget)
    const value = (key: string) => String(data.get(key) || '').trim()
    const title = value('title')
    if (/提取码|访问码|密码|[?&]pwd=/i.test(value('note') + value('parts') + title))
      return setMessage('请只在网盘栏中粘贴完整链接。')
    if (!title || !shares.length) return setMessage('请填写标题并粘贴有效的 HTTPS 网盘分享链接。')
    if (value('image') && !preview(value('image'))) return setMessage('请使用支持的图片地址，或留空。')
    // Keep metadata readable in existing moderation and submission views.
    const note = [
      '分类：' + value('category'),
      '适用版本：' + (value('version') || '未注明'),
      value('image') && '预览：' + value('image'),
      collection &&
        '包含项目：' +
          value('parts')
            .split('\n')
            .map((v) => v.trim())
            .filter(Boolean)
            .join('、'),
      value('note') && '说明：' + value('note'),
    ]
      .filter(Boolean)
      .join('\n')
    if (note.length > 500) return setMessage('说明和附加信息合计超过 500 字，请缩短。')
    if (
      collection &&
      new Set(
        value('parts')
          .split('\n')
          .map((v) => v.trim())
          .filter(Boolean),
      ).size < 2
    )
      return setMessage('请逐行列出至少两个不同的 MOD')
    void run(async () => {
      await createResource(
        gameId,
        gameName,
        'mod',
        title,
        shares.map(({ url }) => ({ url })),
        note,
        token,
      )
      setPaste('')
      back()
      notify('MOD 已提交，审核通过后展示')
      setMessage('MOD 已提交，审核通过后展示')
    })
  }

  function open(r: ResourceItem, provider: string) {
    const url = mirrors(r)
      .find((link) => link.provider === provider)
      ?.url?.replace(/^http:/, 'https:')
    if (!url || !disk(url) || disk(url) !== provider) {
      setMessage('未识别的网盘地址，请核对分享来源。')
      return
    }
    window.open(url, '_blank')
    setPreferred(provider)
    localStorage.setItem('mod-disk', provider)
    if (token)
      void openResource(r.id, token, provider)
        .then(() => {
          setRows((old) => old.map((x) => (x.id === r.id ? { ...x, opened: true } : x)))
        })
        .catch(() => setMessage('已打开网盘，本次打开记录未同步。'))
  }

  function vote(r: ResourceItem, value: 'useful' | 'avoid') {
    if (!token) return auth()
    void run(async () => {
      const result = await voteResource(r.id, value, token)
      setRows((old) => old.map((x) => (x.id === r.id ? { ...x, ...result } : x)))
    })
  }

  return (
    <div className="mc-layer" onClick={onClose}>
      <section
        className="mc"
        role="dialog"
        aria-modal="true"
        aria-label="MOD 专区"
        onClick={(e) => e.stopPropagation()}
      >
        <header>
          {art && <img src={art} alt="" />}
          <div>
            <small>GAMEVAULT　 /　 MODS</small>
            <h2>
              {gameName} <span>MOD 专区</span>
            </h2>
          </div>
          {props.library && !adding && !item && <button onClick={props.rematch}>重新匹配</button>}
          <button
            className="gold"
            onClick={() => {
              if (!token) return auth()
              back()
              setCollection(filters.category === '合集')
              setAdding(true)
            }}
          >
            <PlusIcon size={15} />
            {filters.category === '合集' ? '分享合集' : '分享 MOD'}
          </button>
          <button aria-label="关闭" onClick={onClose}>
            <CloseIcon size={16} />
          </button>
        </header>
        {message && (
          <div className="mc-message" role="status">
            {message}
          </div>
        )}
        <div className="mc-feed" hidden={adding || !!item}>
          <div className="mc-row">
            {['推荐', '最新发布', '已打开网盘'].map((label, i) => (
              <button
                key={label}
                aria-pressed={
                  filters.opened === '1' ? i === 2 : filters.sort === 'new' ? i === 1 : i === 0
                }
                onClick={() =>
                  i === 2 && !token
                    ? auth()
                    : change({ sort: i === 1 ? 'new' : 'top', opened: i === 2 ? '1' : '0' })
                }
              >
                {label}
              </button>
            ))}
            <button
              className="mc-collection"
              aria-pressed={filters.category === '合集'}
              onClick={() =>
                change({ category: filters.category === '合集' ? '' : '合集', opened: '0' })
              }
            >
              MOD 合集
            </button>
            <button
              onClick={() => window.open('https://www.nexusmods.com/' + (nexus[gameId] || ''), '_blank')}
            >
              N 网 ↗
            </button>
            <label className="mc-search">
              <SearchIcon size={15} />
              <input
                value={text}
                maxLength={100}
                placeholder="搜索 MOD 或说明"
                onChange={(e) => setText(e.target.value)}
              />
            </label>
          </div>
          <div className="mc-row mc-tags">
            {['', ...categories.filter((c) => c !== '合集')].map((c) => (
              <button
                key={c}
                aria-pressed={filters.category === c}
                onClick={() => change({ category: c })}
              >
                {c || '全部'}
              </button>
            ))}
            <select
              aria-label="选择网盘"
              value={filters.provider}
              onChange={(e) => change({ provider: e.target.value })}
            >
              <option value="">全部网盘</option>
              {providers.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>
          <Leaders game={gameId} />
          <div ref={grid} className="mc-grid">
            {loading || error || !rows.length ? (
              <div className="mc-empty">
                <h3>
                  {loading
                    ? '正在加载 MOD…'
                    : error
                      ? '暂时无法获取 MOD'
                      : filters.q ||
                          filters.category ||
                          filters.provider ||
                          filters.opened === '1' ||
                          filters.page
                        ? '没有符合条件的 MOD'
                        : '还没有玩家分享 MOD'}
                </h3>
                {!loading && (
                  <>
                    <p>{error || '可以切换筛选条件，或分享你有权发布的网盘资源。'}</p>
                    <button
                      onClick={() => {
                        setText('')
                        change({ q: '', category: '', provider: '', opened: '0' })
                      }}
                    >
                      {error ? '重新加载' : '查看全部'}
                    </button>
                  </>
                )}
              </div>
            ) : (
              rows.map((r) => (
                <div key={r.id} className="mc-card">
                  <button
                    className="mc-inspect"
                    onClick={() => {
                      setSelected(r.id)
                      setMessage('')
                    }}
                  >
                    <Artwork item={r} />
                    <strong>{r.title}</strong>
                    <small>
                      {r.author || '玩家'}　·　{r.created_at.slice(0, 10)} {r.opened ? ' · 已打开' : ''}
                    </small>
                  </button>
                  <div>
                    {mirrors(r).map((l) => (
                      <button disabled={busy} key={l.provider} onClick={() => open(r, l.provider)}>
                        {l.provider} ↗
                      </button>
                    ))}
                    <span>
                      有用 {r.useful}　避坑 {r.avoid}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
          <footer>
            <button
              aria-label="上一页"
              disabled={loading || !filters.page}
              onClick={() => change({ page: filters.page - 1 })}
            >
              <ChevronLeftIcon size={14} />
            </button>
            第 {filters.page + 1} 页
            <button
              aria-label="下一页"
              disabled={loading || !more || !!error}
              onClick={() => change({ page: filters.page + 1 })}
            >
              <ChevronRightIcon size={14} />
            </button>
          </footer>
        </div>
        {(adding || item) && (
          <div className="mc-body">
            <button onClick={back}>
              <ChevronLeftIcon size={14} />
              返回列表
            </button>
            {adding ? (
              <form onSubmit={submit}>
                <h3>{collection ? '分享 MOD 合集' : '分享 MOD'}</h3>
                <input name="title" placeholder="MOD 名称" required maxLength={120} />
                <div className="mc-row">
                  <select
                    name="category"
                    aria-label="分类"
                    required
                    defaultValue={collection ? '合集' : ''}
                    onChange={(e) => setCollection(e.target.value === '合集')}
                  >
                    <option value="" disabled>
                      选择分类
                    </option>
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  <input name="version" placeholder="适用游戏版本（选填）" maxLength={40} />
                </div>
                {collection && (
                  <textarea
                    name="parts"
                    required
                    placeholder="一行一个 MOD，至少两项。按推荐加载顺序列出名称和版本。"
                  />
                )}
                <textarea
                  required
                  value={paste}
                  maxLength={8000}
                  onChange={(e) => setPaste(e.target.value)}
                  placeholder="粘贴可直接访问的完整分享链接，支持百度、夸克和迅雷，每种网盘取第一条。"
                />
                {shares.map((s) => (
                  <small key={s.provider}>✓ {s.provider} 已识别</small>
                ))}
                <input
                  name="image"
                  placeholder="可选封面直链 · staticdelivery.nexusmods.com 或 images.steamusercontent.com"
                />
                <textarea name="note" placeholder="原作者与来源、前置组件、安装步骤和注意事项" />
                <label>
                  <input type="checkbox" required /> 我有权分享这些资源及图片
                </label>
                <button className="gold" disabled={busy}>
                  提交审核
                </button>
              </form>
            ) : (
              item && (
                <article>
                  <div>
                    <Artwork item={item} />
                    <h3>{item.title}</h3>
                    <small>
                      分享者 {item.author}　·　{item.created_at.slice(0, 10)}
                    </small>
                    <p>
                      {item.note
                        ?.split('\n')
                        .filter(
                          (s) => !s.startsWith('预览：') && !/(提取码|访问码|密码|[?&]pwd=)/i.test(s),
                        )
                        .join('\n') || '分享者暂未填写安装说明。'}
                    </p>
                  </div>
                  <div>
                    <h3>选择网盘</h3>
                    {[...mirrors(item)]
                      .sort(
                        (a, b) => Number(b.provider === preferred) - Number(a.provider === preferred),
                      )
                      .map((l) => {
                        return (
                          <button
                            className="mc-disk"
                            key={l.provider}
                            disabled={busy}
                            onClick={() => open(item, l.provider)}
                          >
                            <strong>{l.provider}</strong>打开网页 ↗
                          </button>
                        )
                      })}
                    <Feedback key={item.id} item={item} auth={auth} />
                    <button onClick={() => setTalk(true)}>讨论与反馈</button>
                    {talk && (
                      <DiscussionPanel
                        gameId={'mod-' + item.id}
                        gameName={item.title}
                        onClose={() => setTalk(false)}
                        notify={notify}
                        onRequireAuth={auth}
                      />
                    )}
                    <p>在网盘中转存或下载。打开链接后可评价，下载前请核对游戏版本和前置要求。</p>
                    <div className="mc-row">
                      {(['useful', 'avoid'] as const).map((v) => (
                        <button
                          key={v}
                          disabled={busy || (!!token && !item.opened)}
                          aria-pressed={item.myVote === v}
                          onClick={() => vote(item, v)}
                        >
                          {v === 'useful' ? '有用' : '避坑'} {item[v]}
                        </button>
                      ))}
                    </div>
                  </div>
                </article>
              )
            )}
          </div>
        )}
      </section>
    </div>
  )
}
