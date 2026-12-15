import { useEffect, useState } from 'react'
import type { Game } from '../data/games'
import type { DownloadTask } from '../types'
import { backups, saveGames, savedGames } from '../data/personal'
import {
  clearSession,
  deleteResource,
  getSession,
  logout,
  myResources,
  request,
  setSession,
  subscribeSession,
  updateNickname,
  type AuthSession,
  type MyResource,
} from '../api/client'
import {
  ClockIcon,
  LibraryIcon,
  HeartIcon,
  BoxIcon,
  CommunityIcon,
  ChevronRightIcon,
  DownloadIcon,
  StoreIcon,
  CloudIcon,
  SettingsIcon,
  UserIcon,
  PlusIcon,
  FolderIcon,
} from './Icons'
import { ProfileArt } from './ProfileArt'
import { DiscussionPanel } from './DiscussionPanel'
import { ModOverlay, type ModProps } from './ModEntry'

interface Props {
  page: string
  games: Game[]
  tasks: DownloadTask[]
  navigate: (page: string) => void
  notify: (message: string) => void
  login: () => void
  library: (g: Game) => void
  discover: (id: string) => void
}
type Activity = {
  kind: 'post' | 'reply' | 'mod'
  id: string
  post_id: string
  game_id: string
  game_name: string
  title: string
  status: string
  at: string
}
const labels: Record<string, string> = {
  pending: '审核中',
  approved: '已通过',
  rejected: '未通过',
  mod: 'MOD',
  save: '存档',
  resource: '资源',
  trainer: '修改器',
  post: '帖子',
  reply: '回复',
}
const time = (seconds: number) =>
  seconds >= 3600
    ? (seconds / 3600).toFixed(1) + ' 小时'
    : seconds > 0 && seconds < 60
      ? '不足 1 分钟'
      : Math.floor(seconds / 60) + ' 分钟'
const date = (s: string) => (s ? new Date(s).toLocaleDateString('zh-CN') : '')
function Cover({ src, name }: { src?: string; name: string }) {
  return (
    <span className="pc-cover">
      {name.slice(0, 1)}
      {src && <img loading="lazy" alt="" src={src} onError={(e) => (e.currentTarget.hidden = true)} />}
    </span>
  )
}
export default function Profile(props: Props) {
  const [account, set] = useState(getSession)
  useEffect(() => subscribeSession(() => set(getSession())), [])
  return <Center key={account?.user.id || 'guest'} {...props} account={account} />
}
function Center({
  page,
  games,
  tasks,
  navigate,
  notify,
  login,
  library,
  discover,
  account,
}: Props & { account: AuthSession | null }) {
  const isMod = page === 'MOD 中心'
  const [tab, select] = useState(page === '我的分享' ? page : '总览')
  const [saved, save] = useState(savedGames)
  const [editing, edit] = useState(false)
  const name = account?.user.nickname || account?.user.email.split('@')[0] || '本机玩家'
  const [draft, setDraft] = useState(name)
  const [busy, wait] = useState(false)
  const [shares, setShares] = useState<MyResource[]>()
  const [error, fail] = useState('')
  const [query, search] = useState('')
  const [reload, refresh] = useState(0)
  const [offset, move] = useState(0)
  const [activity, setActivity] = useState<{ items: Activity[]; more: boolean }>()
  const [post, openPost] = useState<Activity>()
  const [mod, openMod] =
    useState<Pick<ModProps, 'gameId' | 'gameName' | 'art' | 'library' | 'collections' | 'searchTitle'>>()
  const installed = games.filter((g) => g.installed)
  const total = games.reduce((n, g) => n + (g.playtimeSeconds || 0), 0)
  const recent = games
    .filter((g) => g.lastLaunchedAt)
    .sort((a, b) => b.lastLaunchedAt! - a.lastLaunchedAt!)
  const records = backups()
  const token = account?.token
  useEffect(() => {
    if (!token || isMod) return
    let live = true
    fail('')
    if (tab === '互动记录') {
      setActivity(undefined)
      request<{ items: Activity[]; more: boolean }>('/v1/me/activity?offset=' + offset, { token })
        .then((data) => {
          if (live) setActivity(data)
        })
        .catch(() => {
          if (live) fail('互动记录暂不可用，请检查服务是否已更新。')
        })
    } else if (tab === '我的分享' || tab === '总览') {
      myResources(token)
        .then((rows) => {
          if (live) setShares(rows)
        })
        .catch((e) => {
          if (live) fail(e.message)
        })
    }
    return () => {
      live = false
    }
  }, [token, tab, isMod, offset, reload])
  function change(next: string) {
    fail('')
    move(0)
    search('')
    select(next)
  }
  async function rename() {
    if (!account || busy || !draft.trim()) return
    wait(true)
    try {
      const result = await updateNickname(draft.trim(), account.token)
      if (getSession()?.token === account.token) {
        setSession({ ...account, user: { ...account.user, nickname: result.nickname } })
        edit(false)
        notify('昵称已更新')
      }
    } catch (e) {
      notify(String(e))
    } finally {
      wait(false)
    }
  }
  async function remove(r: MyResource) {
    if (!token || !window.confirm('删除「' + r.title + '」及其分享记录？此操作无法撤销。')) return
    try {
      await deleteResource(r.id, token)
      setShares((old) => old?.filter((x) => x.id !== r.id))
      notify('已删除分享')
    } catch (e) {
      notify(String(e))
    }
  }
  function openGame(g: Game, collections = false) {
    openMod({
      gameId: g.igdbSlug || g.gameId || g.id,
      gameName: g.name,
      art: g.atmosphere || g.image || '',
      library: true,
      collections,
    })
  }
  function openShared(r: MyResource | Activity) {
    openMod({
      gameId: r.game_id,
      gameName: r.game_name || r.game_id,
      searchTitle: r.title.slice(0, 100),
      art: '',
    })
  }
  const links = [
    {
      text: 'MOD 中心',
      hint: games.filter((g) => g.modLauncher).length + ' 个启动器已关联',
      Icon: BoxIcon,
    },
    {
      text: '存档与时长',
      hint: records.length
        ? '最近备份 ' + new Date(records[0].at).toLocaleDateString()
        : '备份存档 · 同步时长',
      Icon: CloudIcon,
    },
    {
      text: '下载',
      hint: tasks.filter((t) => ['downloading', 'queued'].includes(t.status)).length + ' 个任务进行中',
      Icon: DownloadIcon,
    },
    { text: '社区', hint: '新游投稿 · 参与讨论', Icon: CommunityIcon },
    { text: '商店', hint: '查看限免与折扣', Icon: StoreIcon },
    { text: '设置', hint: '启动与下载偏好', Icon: SettingsIcon },
  ]
  const stats = [
    { text: '本机已安装', n: installed.length, Icon: LibraryIcon, go: () => navigate('游戏库') },
    { text: '本机游玩时长', n: time(total), Icon: ClockIcon, go: () => navigate('存档与时长') },
    { text: '本机收藏', n: saved.length, Icon: HeartIcon, go: () => change('收藏') },
    {
      text: '我的分享',
      n: account ? (shares?.length ?? '—') : '登录查看',
      Icon: FolderIcon,
      go: () => (account ? change('我的分享') : login()),
    },
  ]
  const tabs = ['总览', '游戏记录', '收藏', '我的分享', '互动记录', '备份记录']
  const matches = (value: string) => value.toLowerCase().includes(query.trim().toLowerCase())
  const filtered = installed.filter((g) => matches(g.name + ' ' + g.title))
  const empty = (title: string, action: string, go: () => void) => (
    <div className="pc-empty">
      <p>{title}</p>
      <button className="pc-gold" onClick={go}>
        {action}
      </button>
    </div>
  )
  const accountRequired = empty('登录后可查看自己的分享、帖子和回复。', '登录 / 注册', login)
  const history = (items: Game[]) =>
    items.map((g) => (
      <button
        key={g.id}
        className="pc-row"
        onClick={() => (g.installed ? library(g) : navigate('存档与时长'))}
      >
        <Cover name={g.name} src={g.image} />
        <span>
          <strong>{g.name}</strong>
          <small>{g.installed ? g.lastPlayed : '已从本机移除'}</small>
        </span>
        <b>{g.steam ? 'Steam' : time(g.playtimeSeconds || 0)}</b>
        <ChevronRightIcon />
      </button>
    ))
  const problem = error ? (
    <div className="pc-empty">
      {error} <button onClick={() => refresh((v) => v + 1)}>重新加载</button>
    </div>
  ) : null
  return (
    <div className="pc">
      <section className="pc-hero">
        <ProfileArt />
        {isMod ? (
          <div>
            <small>GAMEVAULT　 /　 MODS</small>
            <h1>MOD 中心</h1>
            <p>选一款本机游戏，查看单个 MOD 或整套合集。</p>
          </div>
        ) : (
          <>
            <div className="pc-avatar">
              {account ? Array.from(name)[0]?.toUpperCase() : <UserIcon size={38} />}
            </div>
            <div className="pc-identity">
              <small>GAMEVAULT　 /　 个人中心</small>
              {editing ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    void rename()
                  }}
                >
                  <input
                    required
                    autoFocus
                    maxLength={20}
                    aria-label="昵称"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <button disabled={busy}>保存</button>
                  <button type="button" onClick={() => edit(false)}>
                    取消
                  </button>
                </form>
              ) : (
                <h1>{name}</h1>
              )}
              <p>
                {account
                  ? editing
                    ? account.user.email
                    : '已登录　·　' + date(account.user.createdAt || '') + ' 加入'
                  : '游客模式　·　游戏和收藏保存在这台电脑上'}
              </p>
              <div className="pc-actions">
                {account ? (
                  <>
                    <button
                      onClick={() => {
                        setDraft(name)
                        edit(true)
                      }}
                    >
                      编辑昵称
                    </button>
                    <button
                      onClick={() => {
                        clearSession()
                        void logout(account.token).catch(() => {})
                        notify('已退出登录')
                      }}
                    >
                      退出登录
                    </button>
                  </>
                ) : (
                  <button className="pc-gold" onClick={login}>
                    登录 / 注册
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </section>
      {isMod ? (
        <>
          <div className="pc-heading">
            <h2>我的游戏 · {installed.length}</h2>
            <input placeholder="搜索已安装游戏" value={query} onChange={(e) => search(e.target.value)} />
            <button onClick={() => navigate('我的分享')}>我的分享</button>
            <button onClick={() => navigate('发现')}>发现更多</button>
          </div>
          <div className="pc-tiles">
            {filtered.map((g) => (
              <article key={g.id}>
                <Cover name={g.name} src={g.atmosphere || g.image} />
                <h3>{g.name}</h3>
                <div>
                  <button className="pc-gold" onClick={() => openGame(g)}>
                    浏览 MOD
                  </button>
                  <button onClick={() => openGame(g, true)}>MOD 合集</button>
                </div>
                {g.modLauncher && (
                  <button
                    onClick={() =>
                      void window.api.library.modLauncher(g.id, 'launch').catch((e) => notify(String(e)))
                    }
                  >
                    启动 MOD
                  </button>
                )}
              </article>
            ))}
          </div>
          {!filtered.length &&
            empty(
              query ? '没找到这款游戏' : '先添加本地游戏，或在发现页选择一款游戏。',
              '打开游戏库',
              () => navigate('游戏库'),
            )}
        </>
      ) : (
        <>
          <div className="pc-stats">
            {stats.map(({ text, n, Icon, go }) => (
              <button key={text} onClick={go}>
                <Icon size={19} />
                <span>
                  {text}
                  <strong>{n}</strong>
                </span>
                <ChevronRightIcon size={13} />
              </button>
            ))}
          </div>
          <div className="pc-tabs">
            {tabs.map((t) => (
              <button key={t} aria-pressed={t === tab} onClick={() => change(t)}>
                {t}
              </button>
            ))}
          </div>
          {tab === '总览' ? (
            <div className="pc-columns">
              <div>
                <section className="pc-panel">
                  <div className="pc-heading">
                    <h2>最近游玩</h2>
                    <button onClick={() => navigate('游戏库')}>游戏库 →</button>
                  </div>
                  {recent.length
                    ? history(recent.slice(0, 4))
                    : empty(
                        '启动游戏后，最近游玩记录会出现在这里。',
                        installed.length ? '去游戏库' : '导入 Steam 游戏',
                        () => navigate(installed.length ? '游戏库' : '导入 Steam'),
                      )}
                </section>
                <section className="pc-panel">
                  <div className="pc-heading">
                    <h2>分享动态</h2>
                    <button onClick={() => change('我的分享')}>查看全部 →</button>
                  </div>
                  {!account
                    ? accountRequired
                    : problem ||
                      (!shares ? (
                        <p>正在读取审核状态…</p>
                      ) : shares.length ? (
                        shares.slice(0, 3).map((s) => (
                          <button className="pc-row" key={s.id} onClick={() => change('我的分享')}>
                            <span>
                              <strong>{s.title}</strong>
                              <small>
                                {s.game_name} · {date(s.created_at)}
                              </small>
                            </span>
                            <em>{labels[s.status] || s.status}</em>
                          </button>
                        ))
                      ) : (
                        empty('还没有分享过游戏资源。', '去 MOD 中心', () => navigate('MOD 中心'))
                      ))}
                </section>
              </div>
              <section className="pc-panel">
                <div className="pc-heading">
                  <h2>常用功能</h2>
                </div>
                {links.map(({ text, hint, Icon }) => (
                  <button key={text} className="pc-row" onClick={() => navigate(text)}>
                    <Icon size={19} />
                    <span>
                      <strong>{text === '下载' ? '下载管理' : text}</strong>
                      <small>{hint}</small>
                    </span>
                    <ChevronRightIcon size={14} />
                  </button>
                ))}
              </section>
            </div>
          ) : (
            <section className="pc-panel">
              <div className="pc-heading">
                <h2>{tab}</h2>
                {['收藏', '游戏记录', '我的分享'].includes(tab) && (
                  <input
                    value={query}
                    placeholder="按名称查找"
                    onChange={(e) => search(e.target.value)}
                  />
                )}
              </div>
              {tab === '游戏记录' &&
                (games.some((g) => matches(g.name))
                  ? history(games.filter((g) => matches(g.name)))
                  : empty('暂无匹配的游戏', '打开游戏库', () => navigate('游戏库')))}
              {tab === '收藏' &&
                (saved.some((g) => matches(g.name))
                  ? saved
                      .filter((g) => matches(g.name))
                      .map((g) => (
                        <div className="pc-row" key={g.id}>
                          <Cover src={g.image} name={g.name} />
                          <span>
                            <strong>{g.name}</strong>
                          </span>
                          <button onClick={() => discover(g.id)}>游戏详情</button>
                          <button
                            onClick={() => {
                              const list = saved.filter((x) => x.id !== g.id)
                              saveGames(list)
                              save(list)
                            }}
                          >
                            取消收藏
                          </button>
                        </div>
                      ))
                  : empty('没有匹配的收藏，在发现页点爱心即可加入。', '去发现', () => navigate('发现')))}
              {tab === '备份记录' && (
                <>
                  <p>本机最近 20 次备份，仅记录完成时的保存位置。</p>
                  <button className="pc-gold" onClick={() => navigate('存档与时长')}>
                    备份存档
                  </button>
                  {records.map((r) => (
                    <div className="pc-row" key={r.at}>
                      <FolderIcon />
                      <span>
                        <strong>{new Date(r.at).toLocaleString()}</strong>
                        <small title={r.path}>{r.path}</small>
                      </span>
                      <button
                        onClick={() =>
                          void navigator.clipboard
                            .writeText(r.path)
                            .then(() => notify('备份路径已复制'))
                            .catch(() => notify('复制失败'))
                        }
                      >
                        复制路径
                      </button>
                    </div>
                  ))}
                </>
              )}
              {tab === '我的分享' &&
                (!account
                  ? accountRequired
                  : problem ||
                    (!shares ? (
                      <p>加载中…</p>
                    ) : shares.some((s) => matches(s.title)) ? (
                      shares
                        .filter((s) => matches(s.title))
                        .map((s) => (
                          <div key={s.id} className="pc-row">
                            <span>
                              <strong>{s.title}</strong>
                              <small>
                                {s.game_name} · {s.provider} · {date(s.created_at)}
                              </small>
                              {s.reject_reason && <p>{s.reject_reason}</p>}
                            </span>
                            <em>{labels[s.status] || s.status}</em>
                            {s.kind === 'mod' && s.status === 'approved' && (
                              <button onClick={() => openShared(s)}>查看 MOD</button>
                            )}
                            <button onClick={() => void remove(s)}>删除</button>
                          </div>
                        ))
                    ) : (
                      empty('没有匹配的分享。', '浏览 MOD', () => navigate('MOD 中心'))
                    )))}
              {tab === '互动记录' &&
                (!account
                  ? accountRequired
                  : problem ||
                    (!activity ? (
                      <p>加载中…</p>
                    ) : (
                      <>
                        {activity.items.length === 0 &&
                          empty('还没有互动记录。', '去社区', () => navigate('社区'))}
                        {activity.items.map((a) => (
                          <button
                            disabled={a.status !== 'approved'}
                            key={a.kind + a.id}
                            className="pc-row"
                            onClick={() => (a.kind === 'mod' ? openShared(a) : openPost(a))}
                          >
                            <em>{a.kind === 'mod' ? '打开网盘' : labels[a.kind]}</em>
                            <span>
                              <strong>{a.title}</strong>
                              <small>
                                {a.game_name} · {date(a.at)}
                              </small>
                            </span>
                            {a.status !== 'approved' ? labels[a.status] : <ChevronRightIcon />}
                          </button>
                        ))}
                        <div className="pc-actions">
                          <button disabled={!offset} onClick={() => move(offset - 20)}>
                            上一页
                          </button>
                          <button disabled={!activity.more} onClick={() => move(offset + 20)}>
                            下一页
                          </button>
                        </div>
                      </>
                    )))}
            </section>
          )}
        </>
      )}
      {mod && (
        <ModOverlay
          {...mod}
          notify={notify}
          onClose={() => openMod(undefined)}
          onRequireAuth={() => {
            openMod(undefined)
            login()
          }}
        />
      )}
      {post && (
        <DiscussionPanel
          gameId={post.game_id}
          gameName={post.game_name || post.title}
          initialPost={post.post_id}
          notify={notify}
          onClose={() => openPost(undefined)}
          onRequireAuth={() => {
            openPost(undefined)
            login()
          }}
        />
      )}
    </div>
  )
}
