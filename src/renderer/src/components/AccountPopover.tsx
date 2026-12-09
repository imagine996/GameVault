import { useEffect, useState, type FormEvent } from 'react'
import appIcon from '../assets/00-app-icon.png'
import {
  clearSession,
  deleteResource,
  getSession,
  isValidEmail,
  login,
  logout,
  myResources,
  register,
  setSession,
  subscribeSession,
  updateNickname,
  type AuthSession,
  type MyResource,
} from '../api/client'
import type { Game } from '../data/games'

interface AccountPopoverProps {
  open: boolean
  onClose: () => void
  notify: (message: string) => void
  historyGames: Game[]
}

const STATUS_LABEL: Record<string, string> = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已拒绝',
}

export function AccountPopover({
  open,
  onClose,
  notify,
  historyGames,
}: AccountPopoverProps) {
  const [session, setSessionState] = useState<AuthSession | null>(() => getSession())
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [submissions, setSubmissions] = useState<MyResource[]>([])
  const [submissionsLoading, setSubmissionsLoading] = useState(false)
  const [nicknameDraft, setNicknameDraft] = useState('')
  const [savingNickname, setSavingNickname] = useState(false)

  useEffect(() => subscribeSession(() => setSessionState(getSession())), [])

  useEffect(() => {
    setNicknameDraft(session?.user.nickname || session?.user.email.split('@')[0] || '')
  }, [session])

  useEffect(() => {
    if (!open || !session) return
    let mounted = true
    setSubmissionsLoading(true)
    myResources(session.token)
      .then((items) => {
        if (mounted) setSubmissions(items)
      })
      .catch((reason: Error) => {
        if (mounted) setError(reason.message)
      })
      .finally(() => {
        if (mounted) setSubmissionsLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [open, session])

  if (!open) return null

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    const normalizedEmail = email.trim().toLowerCase()
    if (!isValidEmail(normalizedEmail)) {
      setError('请输入正确的邮箱格式，例如 name@example.com')
      return
    }
    setBusy(true)
    setError('')
    try {
      const next =
        mode === 'login'
          ? await login(normalizedEmail, password)
          : await register(normalizedEmail, password)
      setSession(next)
      setSessionState(next)
      setEmail('')
      setPassword('')
      notify(mode === 'login' ? '登录成功' : '注册成功，已自动登录')
      onClose()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(false)
    }
  }

  const handleLogout = async () => {
    if (session) {
      try {
        await logout(session.token)
      } catch {
        // Local logout works even if the request fails.
      }
    }
    clearSession()
    setSessionState(null)
    notify('已退出登录')
  }

  const removeSubmission = async (id: string) => {
    if (!session || !window.confirm('确定删除这条资源记录吗？')) return
    try {
      await deleteResource(id, session.token)
      setSubmissions((current) => current.filter((item) => item.id !== id))
      notify('资源记录已删除')
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : String(reason))
    }
  }

  const saveNickname = async () => {
    if (!session || savingNickname) return
    setSavingNickname(true)
    try {
      const result = await updateNickname(nicknameDraft.trim(), session.token)
      const next = {
        ...session,
        user: { ...session.user, nickname: result.nickname },
      }
      setSession(next)
      setSessionState(next)
      notify('昵称已更新')
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setSavingNickname(false)
    }
  }

  return (
    <div
      className="account-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="account-modal" onClick={(event) => event.stopPropagation()}>
        <header className="account-modal-head">
          <div className="account-modal-brand">
            <img src={appIcon} alt="" />
          </div>
          <div className="account-modal-title">
            <h2>{session ? '账户' : '登录 GameVault'}</h2>
            <p>{session ? session.user.email : '使用邮箱账号继续'}</p>
          </div>
          <button className="account-modal-close" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </header>

      {session ? (
        <div className="float-body">
          <div className="float-profile">
            <span className="float-avatar">
              {(session.user.nickname || session.user.email).slice(0, 1).toUpperCase()}
            </span>
            <div>
              <strong>{session.user.nickname || session.user.email.split('@')[0]}</strong>
              <span>{session.user.email}</span>
            </div>
          </div>

          <div className="float-nickname">
            <input
              value={nicknameDraft}
              onChange={(event) => setNicknameDraft(event.target.value)}
              placeholder="设置昵称"
              maxLength={20}
            />
            <button onClick={() => void saveNickname()} disabled={savingNickname}>
              {savingNickname ? '保存中…' : '保存昵称'}
            </button>
          </div>

          <div className="float-section-head">
            <h3>我的提交</h3>
          </div>

          {submissionsLoading ? (
            <div className="float-empty">正在加载…</div>
          ) : submissions.length === 0 ? (
            <div className="float-empty">
              <strong>还没有提交过资源</strong>
              <span>在游戏详情里分享你的网盘页面。</span>
            </div>
          ) : (
            <div className="float-submissions">
              {submissions.map((item) => (
                <div className="float-submission" key={item.id}>
                  <div className="float-submission-copy">
                    <strong>{item.title}</strong>
                    <span>
                      {item.game_name || item.game_id} · {item.provider}
                    </span>
                    {item.status === 'rejected' && item.reject_reason && (
                      <em>拒绝原因：{item.reject_reason}</em>
                    )}
                  </div>
                  <div className="float-submission-side">
                    <span className={`float-submission-status ${item.status}`}>
                      {STATUS_LABEL[item.status] ?? item.status}
                    </span>
                    <button
                      className="float-submission-delete"
                      onClick={() => void removeSubmission(item.id)}
                    >
                      删除
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {historyGames.length > 0 && (
            <>
              <div className="float-section-head">
                <h3>游戏记录</h3>
              </div>
              <div className="float-history">
                {historyGames.slice(0, 6).map((game) => (
                  <div className="float-history-item" key={game.id}>
                    <strong>{game.name}</strong>
                    <span>{game.lastPlayed || '无本地内容'}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {error && <div className="float-error">{error}</div>}

          <button className="float-logout" onClick={() => void handleLogout()}>
            退出登录
          </button>
        </div>
      ) : (
        <div className="float-body">
          <div className="float-tabs">
            <button
              className={mode === 'login' ? 'active' : ''}
              onClick={() => {
                setMode('login')
                setError('')
              }}
            >
              登录
            </button>
            <button
              className={mode === 'register' ? 'active' : ''}
              onClick={() => {
                setMode('register')
                setError('')
              }}
            >
              注册
            </button>
          </div>

          <form className="float-form" onSubmit={submit} noValidate>
            <label className="float-field">
              <span>邮箱</span>
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                required
              />
            </label>
            <label className="float-field">
              <span>密码</span>
              <input
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="至少 8 位"
                minLength={8}
                required
              />
            </label>
            {error && <div className="float-error">{error}</div>}
            <button className="float-submit" type="submit" disabled={busy}>
              {busy ? '请稍候…' : mode === 'login' ? '登录' : '注册'}
            </button>
          </form>
        </div>
      )}
      </section>
    </div>
  )
}
