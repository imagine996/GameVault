import avatar from '../assets/00-avatar.jpg'

interface TopbarProps {
  search: string
  onSearch: (value: string) => void
  onDownload: () => void
  activeDownloads: number
  onNotice: () => void
  downloadActive?: boolean
  hidden?: boolean
}

export function Topbar({
  search,
  onSearch,
  onDownload,
  activeDownloads,
  onNotice,
  downloadActive = false,
  hidden = false,
}: TopbarProps) {
  return (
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
      <div className="avatar" style={{ backgroundImage: `url(${avatar})` }} />
    </header>
  )
}
