import { useEffect, useRef, useState } from 'react'
import avatar from '../assets/00-avatar.jpg'
import {
  clearSession,
  getSession,
  logout,
  setSession,
  subscribeSession,
  type AuthSession,
} from '../api/client'
import { AuthDialog } from './AuthDialog'
import { MySubmissionsDialog } from './MySubmissionsDialog'

interface TopbarProps {
  search: string
  onSearch: (value: string) => void
  onDownload: () => void
  activeDownloads: number
  onNotice: () => void
  notify: (message: string) => void
  downloadActive?: boolean
  hidden?: boolean
}

export function Topbar({
  search,
  onSearch,
  onDownload,
  activeDownloads,
  onNotice,
  notify,
  downloadActive = false,
  hidden = false,
}: TopbarProps) {
  const [session, setSessionState] = useState<AuthSession | null>(() => getSession())
  const [menuOpen, setMenuOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'register' | null>(null)
  const [submissionsOpen, setSubmissionsOpen] = useState(false)
  const userWrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => subscribeSession(() => setSessionState(getSession())), [])

  useEffect(() => {
    if (!menuOpen) return
    const onPointerDown = (event: MouseEvent) => {
      if (!userWrapRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  const handleAuth = (next: AuthSession) => {
    setSession(next)
    setSessionState(next)
    setAuthMode(null)
    setMenuOpen(false)
    notify(`已登录：${next.user.email}`)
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
    setMenuOpen(false)
    notify('已退出登录')
  }

  return (
    <>
      <header
        className={`topbar ${hidden ? 'topbar-hidden' : ''}`}
        onDoubleClick={() => window.api.window.toggleMaximize()}
      >
        <label className="search">
          <span>⌕</span>
          <input
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="搜索游戏、标签或关键词…"
            autoComplete="off"
          />
        </label>

        <div className="top-spacer" />

        <button
          className={`top-btn download-btn ${downloadActive ? 'active' : ''}`}
          title="下载管理"
          onClick={onDownload}
        >
          ⇩
          {activeDownloads > 0 && <span className="badge">{activeDownloads}</span>}
        </button>
        <button className="top-btn" title="通知" onClick={onNotice}>
          ♧
        </button>
        <button className="top-btn" title="最小化" onClick={() => window.api.window.minimize()}>
          —
        </button>
        <button
          className="top-btn"
          title="最大化"
          onClick={() => window.api.window.toggleMaximize()}
        >
          □
        </button>
        <button className="top-btn top-btn-close" title="关闭" onClick={() => window.api.window.close()}>
          ×
        </button>

        <div className="user-wrap" ref={userWrapRef}>
          <button
            className={`user-avatar ${session ? 'signed-in' : ''}`}
            onClick={() => setMenuOpen((value) => !value)}
            title={session ? session.user.email : '登录 / 注册'}
            aria-expanded={menuOpen}
          >
            {session ? (
              <span className="user-avatar-letter">
                {session.user.email.slice(0, 1).toUpperCase()}
              </span>
            ) : (
              <img src={avatar} alt="" />
            )}
            <i className="user-status-dot" />
          </button>

          {menuOpen && (
            <div className="user-menu">
              <div className="user-menu-head">
                <div className="user-menu-avatar">
                  {session ? (
                    <span>{session.user.email.slice(0, 1).toUpperCase()}</span>
                  ) : (
                    <img src={avatar} alt="" />
                  )}
                </div>
                <div>
                  <strong>{session ? session.user.email : '未登录'}</strong>
                  <span>{session ? 'GameVault 社区账号' : '登录后参与资源分享'}</span>
                </div>
              </div>

              {session ? (
                <div className="user-menu-actions">
                  <button
                    onClick={() => {
                      setMenuOpen(false)
                      setSubmissionsOpen(true)
                    }}
                  >
                    我的提交
                  </button>
                  <button className="user-menu-danger" onClick={() => void handleLogout()}>
                    退出登录
                  </button>
                </div>
              ) : (
                <>
                  <p className="user-menu-tip">
                    登录后可以分享网盘资源、获取资源并评价。
                  </p>
                  <div className="user-menu-actions">
                    <button
                      className="user-menu-primary"
                      onClick={() => {
                        setMenuOpen(false)
                        setAuthMode('login')
                      }}
                    >
                      登录
                    </button>
                    <button
                      onClick={() => {
                        setMenuOpen(false)
                        setAuthMode('register')
                      }}
                    >
                      注册
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      <AuthDialog
        open={authMode !== null}
        initialMode={authMode ?? 'login'}
        onClose={() => setAuthMode(null)}
        onSuccess={handleAuth}
      />
      <MySubmissionsDialog
        open={submissionsOpen}
        session={session}
        onClose={() => setSubmissionsOpen(false)}
        notify={notify}
      />
    </>
  )
}
