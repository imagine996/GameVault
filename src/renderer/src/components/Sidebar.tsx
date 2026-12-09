import appIcon from '../assets/00-app-icon.png'

interface SidebarProps {
  page: string
  onNavigate: (page: string) => void
  totalHours: number
  gameCount: number
}

const NAV = [
  { label: '首页', icon: '⌂' },
  { label: '游戏库', icon: '▣' },
  { label: '发现', icon: '◉' },
  { label: '商店', icon: '▣' },
  { label: '社区', icon: '◈' },
  { label: '云存档', icon: '☁' },
  { label: '设置', icon: '⚙' },
]

export function Sidebar({ page, onNavigate, totalHours, gameCount }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <img className="brand-icon" src={appIcon} alt="GameVault" draggable={false} />
        <span className="brand-name">GameVault</span>
      </div>

      <nav className="nav" aria-label="主导航">
        {NAV.map((item) => (
          <button
            key={item.label}
            className={page === item.label ? 'active' : ''}
            onClick={() => onNavigate(item.label)}
          >
            <span className="ico">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="playtime-mini">
          <div className="eyebrow">总游戏时长</div>
          <div className="mini-number">
            {totalHours.toFixed(1)} <small>小时</small>
          </div>
          <div className="progress">
            <span style={{ width: `${Math.min(100, totalHours)}%` }} />
          </div>
          <div className="mini-foot">共 {gameCount} 款游戏</div>
        </div>
      </div>
    </aside>
  )
}
