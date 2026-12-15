import { useState } from 'react'
import type { DownloadSettings, DownloadStatus, DownloadTask } from '../types'
import { formatBytes } from './BottomRow'
import { CloseIcon, DownloadIcon, FolderIcon, PauseIcon, PlayIcon, TrashIcon } from './Icons'

interface DownloadDrawerProps {
  open: boolean
  onClose: () => void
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

export function DownloadDrawer({
  open,
  onClose,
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
}: DownloadDrawerProps) {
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
    <>
      <div className={`drawer-backdrop ${open ? 'show' : ''}`} onClick={onClose} />
      <aside className={`download-drawer ${open ? 'open' : ''}`} aria-hidden={!open}>
        <header className="dl-header">
          <div>
            <div className="dl-title">下载管理</div>
            <div className="dl-subtitle">开源 aria2 引擎 · HTTP / 磁力 / BT / thunder://</div>
          </div>
          <button className="dl-close" onClick={onClose} aria-label="关闭">
            <CloseIcon size={15} />
          </button>
        </header>

        <div className="dl-add">
          <input
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void submit()
            }}
            placeholder="粘贴 HTTP(S)、磁力或 thunder:// 链接"
            spellCheck={false}
          />
          <button className="primary dl-add-btn" onClick={() => void submit()} disabled={adding || !value.trim()}>
            {adding ? '添加中…' : '添加下载'}
          </button>
        </div>
        {hint && <div className="dl-hint">{hint}</div>}

        <div className="dl-settings">
          <label>
            <span>限速</span>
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
          <label className="dl-check" title="下载完成后自动解压 .zip/.7z 或启动 .exe/.msi 安装程序">
            <input
              type="checkbox"
              checked={settings.autoInstall}
              onChange={(event) => onAutoInstall(event.target.checked)}
            />
            <span>完成后自动安装</span>
          </label>
        </div>

        {engineError && (
          <div className="dl-engine-error">
            <strong>下载引擎未就绪</strong>
            <span>{engineError}</span>
          </div>
        )}

        <div className="dl-list">
          {tasks.length === 0 && !engineError && (
            <div className="dl-empty">
              <div className="dl-empty-icon">
                <DownloadIcon size={22} />
              </div>
              <div>还没有下载任务</div>
              <span>粘贴一个磁力或 HTTP 链接开始下载</span>
            </div>
          )}

          {tasks.map((task) => {
            const percent =
              task.total > 0 ? Math.min(100, (task.downloaded / task.total) * 100) : 0
            const parsing = task.status === 'downloading' && task.total === 0
            return (
              <article className="dl-task" key={task.id}>
                <div className="dl-task-head">
                  <div className="dl-task-name" title={task.name}>
                    {task.name}
                  </div>
                  <span className={`dl-status ${task.status}`}>
                    {parsing ? '解析中' : STATUS_LABEL[task.status]}
                  </span>
                </div>

                <div className="dl-progress">
                  <span style={{ width: `${parsing ? 12 : Math.max(2, percent)}%` }} />
                </div>

                <div className="dl-task-meta">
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

                {task.error && <div className="dl-task-error">{task.error}</div>}

                {task.installStatus === 'failed' && task.installError && (
                  <div className="dl-task-error">安装失败：{task.installError}</div>
                )}

                <div className="dl-task-options">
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
                  {task.status === 'completed' && (
                    <button
                      className="dl-install-btn"
                      disabled={task.installStatus === 'installing' || task.installStatus === 'installed'}
                      onClick={() => onInstall(task.id)}
                      title={task.installPath ?? undefined}
                    >
                      {installLabel(task)}
                    </button>
                  )}
                </div>

                <div className="dl-actions">
                  {task.status === 'downloading' || task.status === 'queued' ? (
                    <button onClick={() => onPause(task.id)} title="暂停">
                      <PauseIcon size={12} />
                      <span>暂停</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => onResume(task.id)}
                      title="继续"
                      disabled={task.status === 'completed'}
                    >
                      <PlayIcon size={12} filled />
                      <span>继续</span>
                    </button>
                  )}
                  <button onClick={() => onReveal(task.id)} title="打开所在文件夹">
                    <FolderIcon size={12} />
                    <span>文件夹</span>
                  </button>
                  <button className="danger" onClick={() => onRemove(task.id)} title="移除任务">
                    <TrashIcon size={12} />
                    <span>移除</span>
                  </button>
                </div>
              </article>
            )
          })}
        </div>

        <footer className="dl-footer">
          <span title={downloadDir}>{downloadDir}</span>
          <button onClick={onOpenDir}>打开下载目录</button>
        </footer>
      </aside>
    </>
  )
}
