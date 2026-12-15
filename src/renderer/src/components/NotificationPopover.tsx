import { useEffect, useState } from 'react'
import { BellIcon, CloseIcon } from './Icons'
import { getSession, myResources, subscribeSession } from '../api/client'
import type { DownloadTask } from '../types'

interface Props {
  open: boolean
  onClose: () => void
  navigate: (s: string) => void
  tasks: DownloadTask[]
}
type Notice = { title: string; label: string; at: number; page: string }
export function NotificationPopover({ open, onClose, navigate, tasks }: Props) {
  const [session, set] = useState(getSession)
  const [reviews, show] = useState<Notice[]>([])
  const [status, note] = useState('')
  useEffect(() => subscribeSession(() => set(getSession())), [])
  useEffect(() => {
    let active = true
    show([])
    note('')
    if (open && session) {
      note('正在检查审核结果…')
      myResources(session.token)
        .then((rows) => {
          if (!active) return
          show(
            rows
              .filter((r) => r.reviewed_at)
              .map((r) => ({
                title: r.title,
                at: Date.parse(r.reviewed_at!),
                label: r.status === 'approved' ? '分享已通过' : '分享未通过',
                page: '我的分享',
              })),
          )
          note('')
        })
        .catch(() => {
          if (active) note('暂时无法获取审核结果')
        })
    }
    return () => {
      active = false
    }
  }, [open, session])
  if (!open) return null
  const list = [
    ...reviews,
    ...tasks
      .filter((t) => ['completed', 'error'].includes(t.status))
      .map((t) => ({
        title: t.name,
        label: t.status === 'completed' ? '下载完成' : '下载失败',
        at: t.updatedAt,
        page: '下载',
      })),
  ]
    .sort((a, b) => b.at - a.at)
    .slice(0, 10)
  return (
    <div className="float-panel notification-float">
      <header className="float-head">
        <h2>最近通知</h2>
        <button className="float-close" onClick={onClose} aria-label="关闭">
          <CloseIcon size={15} />
        </button>
      </header>
      <div className="float-body">
        {list.map((n, i) => (
          <button
            className="gv-notice"
            key={i}
            onClick={() => {
              onClose()
              navigate(n.page)
            }}
          >
            <small>
              {n.label}　{new Date(n.at).toLocaleDateString()}
            </small>
            <strong>{n.title}</strong>
          </button>
        ))}
        {status && <p>{status}</p>}
        {!list.length && !status && (
          <div className="float-empty">
            <BellIcon size={19} />
            暂无下载或审核通知
          </div>
        )}
      </div>
    </div>
  )
}
