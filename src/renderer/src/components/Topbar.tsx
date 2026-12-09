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

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M18 8.5a6 6 0 0 0-12 0c0 6.2-2.6 6.7-2.6 8.5h17.2c0-1.8-2.6-2.3-2.6-8.5Z" />
      <path d="M9.8 20a2.4 2.4 0 0 0 4.4 0" />
    </svg>
  )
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
  const [authMode, setAuthMode] = useState<'login' | 'register' | null>(() =>
    getSession() ? null : 'login',
  )
  const [submissionsOpen, setSubmissionsOpen] = useState(false)
  const userWrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => subscribeSession(() => setSessionState(getSession())), [])

  useEffect(() => {
    if (!session) setMenuOpen(false)
  }, [session])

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
        <button className="top-btn top-btn-bell" title="通知" onClick={onNotice}>
          <BellIcon />
        </button>

        <div className="user-wrap" ref={userWrapRef}>
          <button
            className={`user-avatar ${session ? 'signed-in' : ''}`}
            onClick={() => {
              if (session) setMenuOpen((value) => !value)
              else setAuthMode('login')
            }}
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

          {menuOpen && session && (
            <div className="user-menu">
              <div className="user-menu-head">
                <div className="user-menu-avatar">
                  <span>{session.user.email.slice(0, 1).toUpperCase()}</span>
                </div>
                <div>
                  <strong>{session.user.email}</strong>
                  <span>GameVault 社区账号</span>
                </div>
              </div>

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
            </div>
          )}
        </div>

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
