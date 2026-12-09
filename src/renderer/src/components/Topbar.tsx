import { useEffect, useRef, useState } from 'react'
import avatar from '../assets/00-avatar.jpg'
import { getSession, subscribeSession, type AuthSession } from '../api/client'
import type { Game } from '../data/games'
import { AccountPopover } from './AccountPopover'
import { NotificationPopover } from './NotificationPopover'

interface TopbarProps {
  search: string
  onSearch: (value: string) => void
  onDownload: () => void
  activeDownloads: number
  notify: (message: string) => void
  libraryGames: Game[]
  downloadActive?: boolean
  openAccountRequest?: number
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
  notify,
  libraryGames,
  downloadActive = false,
  openAccountRequest = 0,
}: TopbarProps) {
  const [session, setSessionState] = useState<AuthSession | null>(() => getSession())
  const [accountOpen, setAccountOpen] = useState(() => !getSession())
  const [notificationOpen, setNotificationOpen] = useState(false)
  const accountRef = useRef<HTMLDivElement>(null)
  const notificationRef = useRef<HTMLDivElement>(null)

  useEffect(() => subscribeSession(() => setSessionState(getSession())), [])

  useEffect(() => {
    if (openAccountRequest > 0) {
      setNotificationOpen(false)
      setAccountOpen(true)
    }
  }, [openAccountRequest])

  useEffect(() => {
    if (!accountOpen && !notificationOpen) return
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (
        !accountRef.current?.contains(target) &&
        !notificationRef.current?.contains(target)
      ) {
        setAccountOpen(false)
        setNotificationOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAccountOpen(false)
        setNotificationOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [accountOpen, notificationOpen])

  return (
    <header
      className="topbar"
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

      <div className="top-anchor" ref={notificationRef}>
        <button
          className={`top-btn top-btn-bell ${notificationOpen ? 'active' : ''}`}
          title="通知"
          onClick={() => {
            setNotificationOpen((value) => !value)
            setAccountOpen(false)
          }}
        >
          <BellIcon />
        </button>
        <NotificationPopover
          open={notificationOpen}
          onClose={() => setNotificationOpen(false)}
        />
      </div>

      <div className="top-anchor" ref={accountRef}>
        <button
          className={`user-avatar ${session ? 'signed-in' : ''} ${accountOpen ? 'active' : ''}`}
          onClick={() => {
            setAccountOpen((value) => !value)
            setNotificationOpen(false)
          }}
          title={session ? session.user.email : '登录 / 注册'}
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
        <AccountPopover
          open={accountOpen}
          onClose={() => setAccountOpen(false)}
          notify={notify}
          historyGames={libraryGames.filter((game) => !game.installed)}
        />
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
  )
}
