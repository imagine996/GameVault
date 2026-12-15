import { useState } from 'react'
import type { DownloadSettings, DownloadStatus, DownloadTask } from '../types'
import { formatBytes } from './BottomRow'
import { DownloadIcon, FolderIcon, PauseIcon, PlayIcon, PlusIcon, TrashIcon } from './Icons'

interface DownloadsPageProps {
  tasks: DownloadTask[]
  engineError: string | null
  downloadDir: string
  settings: DownloadSettings
  onSpeedLimit: (bytesPerSecond: number) => void
  onConcurrency: (count: number) => void
  onAutoInstall: (enabled: boolean) => void
  onTaskLimit: (id: string, bytesPerSecond: number) => void
  onInstall: (id: string) => void
  onAdd: (url: string) => Promise<boolean>
  onPause: (id: string) => void
  onResume: (id: string) => void
  onRemove: (id: string) => void
  onReveal: (id: string) => void
  onOpenDir: () => void
}

const STATUS_LABEL: Record<DownloadStatus, string> = {
  queued: '排队中',
  downloading: '下载中',
  paused: '已暂停',
  completed: '已完成',
  error: '失败',
}

function installLabel(task: DownloadTask): string {
  switch (task.installStatus) {
    case 'installing':
      return '安装中…'
    case 'installed':
      return '已安装'
    case 'failed':
      return '重试安装'
    default:
      return '安装'
  }
}

export function DownloadsPage({
  tasks,
  engineError,
  downloadDir,
  settings,
  onSpeedLimit,
  onConcurrency,
  onAutoInstall,
  onTaskLimit,
  onInstall,
  onAdd,
  onPause,
  onResume,
  onRemove,
  onReveal,
  onOpenDir,
}: DownloadsPageProps) {
  const [value, setValue] = useState('')
  const [adding, setAdding] = useState(false)
  const [hint, setHint] = useState('')

  const submit = async () => {
    if (!value.trim() || adding) return
    setAdding(true)
    setHint('')
    try {
      const ok = await onAdd(value.trim())
      if (ok) {
        setValue('')
        setHint('任务已加入下载队列')
        setTimeout(() => setHint(''), 2200)
      }
    } finally {
      setAdding(false)
    }
  }

  return (
    <div className="downloads-page">
      <header className="downloads-header">
        <div>
          <h1>下载管理</h1>
          <p>aria2 引擎 · HTTP / 磁力 / BitTorrent / thunder://</p>
        </div>
        <button className="downloads-dir-btn" onClick={onOpenDir}>
          <FolderIcon size={14} />
          <span>打开下载目录</span>
        </button>
      </header>

      <section className="downloads-add-panel">
        <div className="downloads-add-row">
          <input
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void submit()
            }}
            placeholder="粘贴 HTTP(S)、磁力或 thunder:// 链接"
            spellCheck={false}
          />
          <button
            className="downloads-add-btn"
            onClick={() => void submit()}
            disabled={adding || !value.trim()}
          >
            <PlusIcon size={14} />
            <span>{adding ? '添加中…' : '添加下载'}</span>
          </button>
        </div>
        {hint && <div className="downloads-hint">{hint}</div>}
        <div className="downloads-add-note">
          支持 HTTP(S)、磁力、BT、thunder://；网盘分享页（/s/）不是文件直链，需要先转存或获取直链。
        </div>
      </section>

      <section className="downloads-settings">
        <label>
          <span>全局限速</span>
          <select
            value={settings.speedLimit}
            onChange={(event) => onSpeedLimit(Number(event.target.value))}
          >
            <option value={0}>不限速</option>
            <option value={1048576}>1 MB/s</option>
            <option value={2097152}>2 MB/s</option>
            <option value={5242880}>5 MB/s</option>
            <option value={10485760}>10 MB/s</option>
          </select>
        </label>
        <label>
          <span>同时下载</span>
          <select
            value={settings.maxConcurrent}
            onChange={(event) => onConcurrency(Number(event.target.value))}
          >
            <option value={1}>1 个</option>
            <option value={2}>2 个</option>
            <option value={3}>3 个</option>
            <option value={5}>5 个</option>
            <option value={8}>8 个</option>
          </select>
        </label>
        <div className="downloads-check">
          <span>下载完成后自动安装</span>
          <button
            type="button"
            className={`setting-switch ${settings.autoInstall ? 'on' : ''}`}
            role="switch"
            aria-checked={settings.autoInstall}
            aria-label="下载完成后自动安装"
            onClick={() => onAutoInstall(!settings.autoInstall)}
          >
            <span />
          </button>
        </div>
      </section>

      {engineError && (
        <div className="downloads-engine-error">
          <strong>下载引擎未就绪</strong>
          <span>{engineError}</span>
        </div>
      )}

      <section className="downloads-list-section">
        <div className="downloads-list-head">
          <div>
            <h2>任务列表</h2>
            <span>{tasks.length > 0 ? `共 ${tasks.length} 个任务` : '暂无任务'}</span>
          </div>
          <span className="downloads-path" title={downloadDir}>
            {downloadDir}
          </span>
        </div>

        {tasks.length === 0 && !engineError ? (
          <div className="downloads-empty">
            <div className="downloads-empty-icon">
              <DownloadIcon size={20} />
            </div>
            <strong>还没有下载任务</strong>
            <span>在上方粘贴一个磁力或 HTTP 链接开始下载</span>
          </div>
        ) : (
          <div className="downloads-list">
            {tasks.map((task) => {
              const percent =
                task.total > 0 ? Math.min(100, (task.downloaded / task.total) * 100) : 0
              const parsing = task.status === 'downloading' && task.total === 0
              return (
                <article className="downloads-task" key={task.id}>
                  <div className="downloads-task-head">
                    <div className="downloads-task-name" title={task.name}>
                      {task.name}
                    </div>
                    <span className={`downloads-status ${task.status}`}>
                      {parsing ? '查找节点' : STATUS_LABEL[task.status]}
                    </span>
                  </div>

                  <div className="downloads-progress">
                    <span style={{ width: `${parsing ? 12 : Math.max(2, percent)}%` }} />
                  </div>

                  <div className="downloads-task-meta">
                    <span>
                      {task.status === 'downloading' && task.speed > 0
                        ? `${formatBytes(task.speed)}/s`
                        : STATUS_LABEL[task.status]}
                    </span>
                    <span>
                      {formatBytes(task.downloaded)}
                      {task.total > 0 ? ` / ${formatBytes(task.total)}` : ''}
                    </span>
                  </div>

                  {task.error && <div className="downloads-task-error">{task.error}</div>}
                  {task.installStatus === 'failed' && task.installError && (
                    <div className="downloads-task-error">安装失败：{task.installError}</div>
                  )}

                  <div className="downloads-task-bottom">
                    <label>
                      <span>本任务限速</span>
                      <select
                        value={task.speedLimit}
                        disabled={task.status === 'completed'}
                        onChange={(event) => onTaskLimit(task.id, Number(event.target.value))}
                      >
                        <option value={0}>跟随全局</option>
                        <option value={1048576}>1 MB/s</option>
                        <option value={2097152}>2 MB/s</option>
                        <option value={5242880}>5 MB/s</option>
                        <option value={10485760}>10 MB/s</option>
                      </select>
                    </label>

                    <div className="downloads-task-actions">
                      {task.status === 'completed' && (
                        <button
                          className="downloads-install-btn"
                          disabled={
                            task.installStatus === 'installing' || task.installStatus === 'installed'
                          }
                          onClick={() => onInstall(task.id)}
                          title={task.installPath ?? undefined}
                        >
                          {installLabel(task)}
                        </button>
                      )}
                      {task.status === 'downloading' || task.status === 'queued' ? (
                        <button onClick={() => onPause(task.id)}>
                          <PauseIcon size={12} />
                          <span>暂停</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => onResume(task.id)}
                          disabled={task.status === 'completed'}
                        >
                          <PlayIcon size={12} filled />
                          <span>继续</span>
                        </button>
                      )}
                      <button onClick={() => onReveal(task.id)}>
                        <FolderIcon size={12} />
                        <span>文件夹</span>
                      </button>
                      <button className="danger" onClick={() => onRemove(task.id)}>
                        <TrashIcon size={12} />
                        <span>移除</span>
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
