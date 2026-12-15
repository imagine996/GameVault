import eventBg from '../assets/08-event-bg.jpg'
import updateThumb from '../assets/09-update-thumb.jpg'
import type { DownloadTask } from '../types'
import { CheckIcon, ClockIcon, FlameIcon, PauseIcon, PlayIcon, RefreshIcon } from './Icons'

interface BottomRowProps {
  tasks: DownloadTask[]
  onToggleTask: (id: string) => void
  onTag: (tag: string) => void
  notify: (message: string) => void
}

const TAGS = ['开放世界', '动作', 'RPG', '生存', '冒险', '剧情', '多人', '独立', '角色扮演', '策略']

export function formatBytes(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let size = value
  let index = 0
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024
    index += 1
  }
  return `${size.toFixed(size >= 10 || index === 0 ? 0 : 1)} ${units[index]}`
}

export function BottomRow({ tasks, onToggleTask, onTag }: BottomRowProps) {
  const active =
    tasks.find((task) => task.status === 'downloading') ??
    tasks.find((task) => task.status === 'queued') ??
    tasks.find((task) => task.status === 'paused') ??
    tasks.find((task) => task.status === 'completed')

  const percent = active && active.total > 0 ? Math.min(100, (active.downloaded / active.total) * 100) : 0
  const isCompleted = active?.status === 'completed'
  const showPlay = active?.status === 'paused'

  return (
    <div className="bottom-row">
      <section className="bottom-panel event-panel" style={{ backgroundImage: `url(${eventBg})` }}>
        <div className="event-content">
          <div className="event-label ico-inline-tight">
            <ClockIcon size={12} />
            <span>限时活动</span>
          </div>
          <div className="event-title">夏日游戏狂欢季</div>
          <div className="event-desc">海量大作，限时折扣&nbsp; 8.1 – 8.31</div>
        </div>
      </section>

      <section className="bottom-panel tag-panel">
        <div className="section-title" style={{ fontSize: 13 }}>
          <span style={{ color: '#e07b4f', display: 'inline-flex' }}>
            <FlameIcon size={14} />
          </span>
          热门标签
        </div>
        <div className="tag-cloud">
          {TAGS.map((tag) => (
            <button key={tag} className="tag" onClick={() => onTag(tag)}>
              {tag}
            </button>
          ))}
        </div>
      </section>

      <section className="bottom-panel update-panel">
        <div className="section-title" style={{ fontSize: 13 }}>
          <span style={{ color: '#d8b77b', display: 'inline-flex' }}>
            <RefreshIcon size={14} />
          </span>
          正在更新
        </div>
        <div className="update-row">
          <img className="update-thumb" src={updateThumb} alt="" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="update-name">{active?.name ?? '暂无更新任务'}</div>
            <div className="update-progress">
              <div className="progress">
                <span style={{ width: `${active ? Math.max(2, percent) : 0}%` }} />
              </div>
              <small>{active ? `${Math.floor(percent)}%` : '0%'}</small>
            </div>
            <div className="update-meta">
              {active
                ? `${formatBytes(active.downloaded)} / ${formatBytes(active.total)}`
                : '没有正在进行的下载'}
            </div>
          </div>
          <button
            className="round-btn"
            style={{ width: 35, height: 35, fontSize: 13 }}
            disabled={!active || isCompleted}
            onClick={() => {
              if (active) onToggleTask(active.id)
            }}
          >
            {isCompleted ? (
              <CheckIcon size={13} />
            ) : showPlay ? (
              <PlayIcon size={12} filled />
            ) : (
              <PauseIcon size={12} />
            )}
          </button>
        </div>
      </section>
    </div>
  )
}
