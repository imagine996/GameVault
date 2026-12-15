import type { ComponentType } from 'react'
import appIcon from '../assets/00-app-icon.png'
import {
  BoxIcon,
  DownloadIcon,
  CloudIcon,
  CommunityIcon,
  DiscoverIcon,
  HomeIcon,
  LibraryIcon,
  SettingsIcon,
  StoreIcon,
  type IconProps,
} from './Icons'

interface SidebarProps {
  page: string
  onNavigate: (page: string) => void
  gameCount: number
}

const NAV: Array<{ label: string; Icon: ComponentType<IconProps> }> = [
  { label: '首页', Icon: HomeIcon },
  { label: '游戏库', Icon: LibraryIcon },
  { label: 'MOD 中心', Icon: BoxIcon },
  { label: '发现', Icon: DiscoverIcon },
  { label: '商店', Icon: StoreIcon },
  { label: '社区', Icon: CommunityIcon },
  { label: '存档与时长', Icon: CloudIcon },
  { label: '下载', Icon: DownloadIcon },
  { label: '设置', Icon: SettingsIcon },
]

export function Sidebar({ page, onNavigate, gameCount }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <img className="brand-icon" src={appIcon} alt="GameVault" draggable={false} />
        <span className="brand-name">GameVault</span>
      </div>

      <nav className="nav" aria-label="主导航">
        {NAV.map(({ label, Icon }) => (
          <button
            key={label}
            title={label}
            className={page === label ? 'active' : ''}
            onClick={() => onNavigate(label)}
          >
            <span className="ico">
              <Icon size={17} />
            </span>
            <span className="nav-label">{label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <button className="gv-import" onClick={() => onNavigate('导入 Steam')}>
          ＋ 导入 Steam
        </button>
        <small>本机已安装 {gameCount} 款</small>
      </div>
    </aside>
  )
}
