import { useEffect, useState } from 'react'
import avatar from '../assets/00-avatar.jpg'
import { getSession, subscribeSession, type AuthSession } from '../api/client'

interface TopbarProps {
  search: string
  onSearch: (value: string) => void
  onDownload: () => void
  activeDownloads: number
  onNotice: () => void
  onAccount: () => void
  downloadActive?: boolean
  notificationActive?: boolean
  accountActive?: boolean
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
  onAccount,
  downloadActive = false,
  notificationActive = false,
  accountActive = false,
}: TopbarProps) {
  const [session, setSessionState] = useState<AuthSession | null>(() => getSession())

  useEffect(() => subscribeSession(() => setSessionState(getSession())), [])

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
      <button
        className={`top-btn top-btn-bell ${notificationActive ? 'active' : ''}`}
        title="通知"
        onClick={onNotice}
      >
        <BellIcon />
      </button>

      <button
        className={`user-avatar ${session ? 'signed-in' : ''} ${accountActive ? 'active' : ''}`}
        onClick={onAccount}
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
