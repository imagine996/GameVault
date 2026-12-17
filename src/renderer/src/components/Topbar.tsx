import { useEffect, useRef, useState } from 'react'
import { getSession, subscribeSession, type AuthSession } from '../api/client'

import { AccountPopover } from './AccountPopover'
import { hasUpdate, type UpdateStatePayload } from '../../../shared/update'
import { NotificationPopover } from './NotificationPopover'
import {
  BellIcon,
  CloseIcon,
  DownloadIcon,
  MaximizeIcon,
  MinimizeIcon,
  RefreshIcon,
  SearchIcon,
  UserIcon,
} from './Icons'

interface TopbarProps {
  update: UpdateStatePayload | null
  onUpdate: () => void
  navigate: (page: string) => void
  profileActive: boolean
  tasks: import('../types').DownloadTask[]
  search: string
  onSearch: (value: string) => void
  onDownload: () => void
  activeDownloads: number
  notify: (message: string) => void

  downloadActive?: boolean
  openAccountRequest?: number
}

export function Topbar({
  update,
  onUpdate,
  navigate,
  profileActive,
  tasks,
  search,
  onSearch,
  onDownload,
  activeDownloads,
  notify,

  downloadActive = false,
  openAccountRequest = 0,
}: TopbarProps) {
  const [session, setSessionState] = useState<AuthSession | null>(() => getSession())
  const [accountOpen, setAccountOpen] = useState(false)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const notificationRef = useRef<HTMLDivElement>(null)

  useEffect(() => subscribeSession(() => setSessionState(getSession())), [])

  useEffect(() => {
    if (openAccountRequest > 0) {
      setNotificationOpen(false)
      setAccountOpen(true)
    }
  }, [openAccountRequest])

  useEffect(() => {
    if (!notificationOpen) return
    const onPointerDown = (event: MouseEvent) => {
      if (!notificationRef.current?.contains(event.target as Node)) {
        setNotificationOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [notificationOpen])

  useEffect(() => {
    if (!accountOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [accountOpen])

  return (
    <>
      <header className="topbar" onDoubleClick={() => window.api.window.toggleMaximize()}>
        <label className="search">
          <span className="search-ico">
            <SearchIcon size={15} />
          </span>
          <input
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="搜索游戏、标签或关键词…"
            autoComplete="off"
          />
        </label>

        <div className="top-spacer" />

        {hasUpdate(update) && (
          <button
            className="top-btn version-alert"
            title={`GameVault v${update?.version} · 点击查看更新`}
            aria-label={`查看 GameVault v${update?.version} 更新`}
            onClick={onUpdate}
          >
            <RefreshIcon size={17} />
            <span aria-hidden="true" />
          </button>
        )}

        <button
          className={`top-btn download-btn ${downloadActive ? 'active' : ''}`}
          title="下载管理"
          onClick={onDownload}
        >
          <DownloadIcon size={16} />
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
            <BellIcon size={16} />
          </button>
          <NotificationPopover
            tasks={tasks}
            navigate={navigate}
            open={notificationOpen}
            onClose={() => setNotificationOpen(false)}
          />
        </div>

        <div className="top-anchor">
          <button
            className={`user-avatar ${session ? 'signed-in' : ''} ${accountOpen || profileActive ? 'active' : ''}`}
            onClick={() => {
              setAccountOpen(false)
              navigate('个人中心')
              setNotificationOpen(false)
            }}
            title="个人中心"
            aria-label="个人中心"
          >
            {session ? (
              <span className="user-avatar-letter">
                {(session.user.nickname || session.user.email).slice(0, 1).toUpperCase()}
              </span>
            ) : (
              <span className="user-avatar-fallback">
                <UserIcon size={15} />
              </span>
            )}
            <i className="user-status-dot" />
          </button>
        </div>

        <span className="top-divider" aria-hidden="true" />

        <button className="top-btn" title="最小化" onClick={() => window.api.window.minimize()}>
          <MinimizeIcon size={14} />
        </button>
        <button className="top-btn" title="最大化" onClick={() => window.api.window.toggleMaximize()}>
          <MaximizeIcon size={13} />
        </button>
        <button className="top-btn top-btn-close" title="关闭" onClick={() => window.api.window.close()}>
          <CloseIcon size={14} />
        </button>
      </header>
      {accountOpen && (
        <AccountPopover open={accountOpen} onClose={() => setAccountOpen(false)} notify={notify} />
      )}
    </>
  )
}
