import recommendArt from '../assets/10-recommend-art.jpg'
import quietArt from '../assets/11-quiet-art.jpg'

interface RightRailProps {
  onFilter: (tag: string) => void
  onClear: () => void
  notify: (message: string) => void
  gameCount: number
  totalHours: number
  installedCount: number
}

const FILTERS = ['开放世界', '动作', 'RPG', '冒险', '科幻', '角色扮演']

export function RightRail({
  onFilter,
  onClear,
  notify,
  gameCount,
  totalHours,
  installedCount,
}: RightRailProps) {
  return (
    <aside className="right">
      <section className="widget">
        <div className="widget-head">
          <span>✦&nbsp; 今日推荐</span>
          <button className="muted-link" onClick={() => notify('已打开今日推荐列表（原型演示）')}>
            更多&nbsp; ›
          </button>
        </div>
        <div className="recommend-art" style={{ backgroundImage: `url(${recommendArt})` }}>
          <div className="recommend-info">
            <div className="recommend-title">燕云十六声</div>
            <div className="recommend-sub">🔥 热度 Top1</div>
          </div>
        </div>
      </section>

      <section className="widget data-widget">
        <div className="widget-head" style={{ padding: 0, height: 42 }}>
          <span>▥&nbsp; 你的游戏数据</span>
        </div>
        <div className="stat-row">
          <div>
            <div className="stat-num">{gameCount}</div>
            <div className="stat-label">游戏总数</div>
          </div>
          <div>
            <div className="stat-num">
              {totalHours.toFixed(1)}<small>h</small>
            </div>
            <div className="stat-label">总时长</div>
          </div>
          <div>
            <div className="stat-num">{installedCount}</div>
            <div className="stat-label">已安装</div>
          </div>
        </div>
        <div className="chart">
          <svg viewBox="0 0 260 65" preserveAspectRatio="none">
            <defs>
              <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#d0a45e" stopOpacity=".22" />
                <stop offset="1" stopColor="#d0a45e" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              className="area"
              d="M0 54 C20 52 20 40 42 45 S75 57 92 39 S120 45 142 30 S173 48 192 28 S222 35 260 8 L260 65 L0 65Z"
            />
            <path d="M0 54 C20 52 20 40 42 45 S75 57 92 39 S120 45 142 30 S173 48 192 28 S222 35 260 8" />
          </svg>
        </div>
      </section>

      <section className="widget quiet-widget">
        <img src={quietArt} alt="" />
        <div className="quiet-copy">
          <strong>探索属于你的下一场冒险</strong>
          <span>发现新游戏 · 收藏你的热爱</span>
        </div>
      </section>

      <section className="widget">
        <div className="widget-head">
          <span>⌁&nbsp; 快速筛选</span>
          <button className="muted-link" onClick={onClear}>
            清除
          </button>
        </div>
        <div className="tag-cloud">
          {FILTERS.map((tag) => (
            <button key={tag} className="tag" data-filter={tag} onClick={() => onFilter(tag)}>
              {tag}
            </button>
          ))}
        </div>
      </section>
    </aside>
  )
}
