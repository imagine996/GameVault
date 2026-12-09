import { useEffect, useState, type FormEvent } from 'react'
import {
  clearSession,
  createResource,
  getSession,
  listResources,
  logout,
  openResource,
  subscribeSession,
  voteResource,
  type AssetKind,
  type AuthSession,
  type ResourceItem,
} from '../api/client'

const ASSET_LABELS: Record<AssetKind, { kicker: string; title: string; get: string; add: string }> = {
  resource: { kicker: 'COMMUNITY RESOURCES', title: '共享资源', get: '获取资源', add: '分享资源' },
  mod: { kicker: 'COMMUNITY MODS', title: 'MOD 分享', get: '获取 MOD', add: '分享 MOD' },
  save: { kicker: 'CLOUD SAVES', title: '存档分享', get: '获取存档', add: '分享存档' },
  trainer: { kicker: 'TRAINERS', title: '修改器分享', get: '获取修改器', add: '分享修改器' },
}

interface ResourcePanelProps {
  gameId: string
  gameName: string
  kind: AssetKind
  notify: (message: string) => void
  onClose: () => void
  onRequireAuth: () => void
}

export function ResourcePanel({
  gameId,
  gameName,
  kind,
  notify,
  onClose,
  onRequireAuth,
}: ResourcePanelProps) {
  const labels = ASSET_LABELS[kind]
  const [session, setSessionState] = useState<AuthSession | null>(() => getSession())
  const [resources, setResources] = useState<ResourceItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [voting, setVoting] = useState<string | null>(null)

  const load = async (token = session?.token ?? null) => {
    setLoading(true)
    setError('')
    try {
      setResources(await listResources(gameId, token, kind))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => subscribeSession(() => setSessionState(getSession())), [])

  useEffect(() => {
    void load(session?.token ?? null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId, kind, session?.token])

  const handleLogout = async () => {
    if (!session) return
    try {
      await logout(session.token)
    } catch {
      // Local logout should still work.
    }
    clearSession()
    setSessionState(null)
    notify('已退出登录')
  }

  const handleOpen = async (resource: ResourceItem) => {
    if (!session) {
      onRequireAuth()
      return
    }
    try {
      const result = await openResource(resource.id, session.token)
      window.open(result.url, '_blank')
      setResources((current) =>
        current.map((item) => (item.id === resource.id ? { ...item, opened: true } : item)),
      )
      notify('已记录获取，可以评价这个资源了')
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : String(reason))
    }
  }

  const handleVote = async (resource: ResourceItem, value: 'useful' | 'avoid') => {
    if (!session) {
      onRequireAuth()
      return
    }
    if (!resource.opened) {
      notify('请先获取并打开这个资源，再评价')
      return
    }
    setVoting(resource.id)
    try {
      const result = await voteResource(resource.id, value, session.token)
      setResources((current) =>
        current.map((item) =>
          item.id === resource.id
            ? { ...item, useful: result.useful, avoid: result.avoid, myVote: result.myVote }
            : item,
        ),
      )
      notify(value === 'useful' ? '已标记为有用' : '已标记为避坑')
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setVoting(null)
    }
  }

  const submitResource = async (event: FormEvent) => {
    event.preventDefault()
    if (!session) {
      onRequireAuth()
      return
    }
    if (submitting) return
    setSubmitting(true)
    try {
      await createResource(gameId, gameName, kind, title.trim(), url.trim(), note.trim(), session.token)
      setTitle('')
      setUrl('')
      setNote('')
      setShowAdd(false)
      notify('资源已提交，等待管理员审核')
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="resource-backdrop" onClick={onClose}>
      <section className="resource-panel" onClick={(event) => event.stopPropagation()}>
        <header className="resource-header">
          <div>
            <div className="resource-kicker">{labels.kicker}</div>
            <h2>{gameName}</h2>
            <p>获取社区分享的网盘资源，提交后由管理员审核</p>
          </div>
          <button className="resource-close" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </header>

        <div className="resource-account">
          {session ? (
            <>
              <span>
                已登录 <strong>{session.user.email}</strong>
              </span>
              <button onClick={() => void handleLogout()}>退出</button>
            </>
          ) : (
            <>
              <span>登录后可提交资源、获取和评价</span>
              <button onClick={onRequireAuth}>登录 / 注册</button>
            </>
          )}
        </div>

        <div className="resource-toolbar">
          <div>
            <strong>{labels.title}</strong>
            <span>{resources.length} 条</span>
          </div>
          <button className="resource-add-toggle" onClick={() => setShowAdd((value) => !value)}>
            {showAdd ? '收起' : `+ ${labels.add}`}
          </button>
        </div>

        {showAdd && (
          <form className="resource-add-form" onSubmit={submitResource}>
            <label>
              <span>标题</span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="例如：迅雷网盘分享"
                maxLength={120}
                required
              />
            </label>
            <label>
              <span>网盘分享页</span>
              <input
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://pan.xunlei.com/s/..."
                maxLength={2048}
                required
              />
            </label>
            <label>
              <span>说明（可选）</span>
              <input
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="版本、语言、转存提示等"
                maxLength={500}
              />
            </label>
            <div className="resource-add-actions">
              <button type="submit" disabled={submitting || !title.trim() || !url.trim()}>
                {submitting ? '提交中…' : '提交审核'}
              </button>
              <span>请只分享你有权分享的资源</span>
            </div>
          </form>
        )}

        {error && (
          <div className="resource-error">
            <span>{error}</span>
            <button onClick={() => void load()}>重试</button>
          </div>
        )}

        <div className="resource-list">
          {loading ? (
            <div className="resource-empty">正在加载资源…</div>
          ) : resources.length === 0 ? (
            <div className="resource-empty">
              <strong>还没有{labels.title}</strong>
              <span>你可以成为第一个分享的人，提交后等待审核。</span>
            </div>
          ) : (
            resources.map((resource) => (
              <article className="resource-card" key={resource.id}>
                <div className="resource-card-head">
                  <div>
                    <h3>{resource.title}</h3>
                    <div className="resource-provider">
                      {resource.provider}
                      {resource.opened && <span className="resource-opened">已获取</span>}
                    </div>
                  </div>
                  <button className="resource-open" onClick={() => void handleOpen(resource)}>
                    {resource.opened ? '再次打开' : labels.get}
                  </button>
                </div>
                {resource.note && <p>{resource.note}</p>}
                <div className="resource-card-footer">
                  <div className="resource-votes">
                    <button
                      className={resource.myVote === 'useful' ? 'active useful' : ''}
                      disabled={!resource.opened || voting === resource.id}
                      onClick={() => void handleVote(resource, 'useful')}
                      title={resource.opened ? '有用' : '获取后可评价'}
                    >
                      <span>有用</span>
                      <strong>{resource.useful}</strong>
                    </button>
                    <button
                      className={resource.myVote === 'avoid' ? 'active avoid' : ''}
                      disabled={!resource.opened || voting === resource.id}
                      onClick={() => void handleVote(resource, 'avoid')}
                      title={resource.opened ? '避坑' : '获取后可评价'}
                    >
                      <span>避坑</span>
                      <strong>{resource.avoid}</strong>
                    </button>
                  </div>
                  <span className="resource-rule">获取后可评价，一人一票</span>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  )
}
