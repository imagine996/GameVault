import { useEffect, useState, type FormEvent } from 'react'
import {
  clearSession,
  getSession,
  login,
  logout,
  myResources,
  register,
  setSession,
  subscribeSession,
  type AuthSession,
  type MyResource,
} from '../api/client'

interface AccountPageProps {
  notify: (message: string) => void
  onAuthenticated: () => void
}

const STATUS_LABEL: Record<string, string> = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已拒绝',
}

export function AccountPage({ notify, onAuthenticated }: AccountPageProps) {
  const [session, setSessionState] = useState<AuthSession | null>(() => getSession())
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [submissions, setSubmissions] = useState<MyResource[]>([])
  const [submissionsLoading, setSubmissionsLoading] = useState(false)

  useEffect(() => subscribeSession(() => setSessionState(getSession())), [])

  useEffect(() => {
    if (!session) {
      setSubmissions([])
      return
    }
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
  }, [session])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const next =
        mode === 'login'
          ? await login(email.trim(), password)
          : await register(email.trim(), password)
      setSession(next)
      setSessionState(next)
      setEmail('')
      setPassword('')
      notify(mode === 'login' ? '登录成功' : '注册成功，已自动登录')
      onAuthenticated()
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

  if (!session) {
    return (
      <div className="settings-page account-page">
        <div className="settings-shell">
          <header className="settings-header">
            <h1>{mode === 'login' ? '登录' : '注册'}</h1>
            <p>
              {mode === 'login'
                ? '登录 GameVault 账号，参与社区资源分享和评价。'
                : '创建一个账号，分享资源、获取资源并参与评价。'}
            </p>
          </header>

          <div className="settings-panel">
            <section className="settings-group">
              <div className="settings-group-head">
                <h2>{mode === 'login' ? '账号登录' : '创建账号'}</h2>
              </div>

              <form className="account-form" onSubmit={submit}>
                <div className="settings-row account-row">
                  <div className="settings-row-copy">
                    <strong>邮箱</strong>
                    <span>用于登录和识别你的资源提交</span>
                  </div>
                  <input
                    className="settings-input"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </div>

                <div className="settings-row account-row">
                  <div className="settings-row-copy">
                    <strong>密码</strong>
                    <span>{mode === 'login' ? '输入账号密码' : '至少 8 位字符'}</span>
                  </div>
                  <input
                    className="settings-input"
                    type="password"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="至少 8 位"
                    minLength={8}
                    required
                  />
                </div>

                {error && <div className="settings-error">{error}</div>}

                <div className="settings-row account-action-row">
                  <div className="settings-row-copy">
                    <strong>{mode === 'login' ? '继续' : '创建并登录'}</strong>
                    <span>邮箱注册不需要验证码</span>
                  </div>
                  <button className="settings-action" type="submit" disabled={busy}>
                    {busy ? '请稍候…' : mode === 'login' ? '登录' : '注册'}
                  </button>
                </div>
              </form>
            </section>

            <section className="settings-group">
              <div className="settings-row">
                <div className="settings-row-copy">
                  <strong>{mode === 'login' ? '还没有账号？' : '已经有账号？'}</strong>
                  <span>{mode === 'login' ? '注册一个免费账号' : '直接登录已有账号'}</span>
                </div>
                <button
                  className="settings-link"
                  onClick={() => {
                    setMode(mode === 'login' ? 'register' : 'login')
                    setError('')
                  }}
                >
                  {mode === 'login' ? '注册' : '登录'}
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="settings-page account-page">
      <div className="settings-shell">
        <header className="settings-header">
          <h1>账户</h1>
          <p>管理你的 GameVault 社区账号和资源提交。</p>
        </header>

        <div className="settings-panel">
          <section className="settings-group">
            <div className="settings-group-head">
              <h2>账号信息</h2>
            </div>
            <div className="settings-row account-profile-row">
              <div className="settings-row-copy">
                <strong>{session.user.email}</strong>
                <span>已登录 · GameVault 社区账号</span>
              </div>
              <span className="account-status">正常</span>
            </div>
            <div className="settings-row">
              <div className="settings-row-copy">
                <strong>登录状态</strong>
                <span>登录状态会保存在本机</span>
              </div>
              <button className="settings-link danger" onClick={() => void handleLogout()}>
                退出登录
              </button>
            </div>
          </section>

          <section className="settings-group">
            <div className="settings-group-head">
              <h2>我的提交</h2>
            </div>
            {submissionsLoading ? (
              <div className="account-empty">正在加载…</div>
            ) : submissions.length === 0 ? (
              <div className="account-empty">
                <strong>还没有提交过资源</strong>
                <span>在游戏详情点击「获取资源」，然后分享你的网盘页面。</span>
              </div>
            ) : (
              <div className="account-submissions">
                {submissions.map((item) => (
                  <div className="account-submission" key={item.id}>
                    <div className="account-submission-copy">
                      <strong>{item.title}</strong>
                      <span>
                        {item.game_name || item.game_id} · {item.provider}
                      </span>
                      {item.status === 'rejected' && item.reject_reason && (
                        <em>拒绝原因：{item.reject_reason}</em>
                      )}
                    </div>
                    <span className={`account-submission-status ${item.status}`}>
                      {STATUS_LABEL[item.status] ?? item.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
