import { useEffect, useState } from 'react'
import { myResources, type AuthSession, type MyResource } from '../api/client'
import { CloseIcon } from './Icons'

interface MySubmissionsDialogProps {
  open: boolean
  session: AuthSession | null
  onClose: () => void
  notify: (message: string) => void
}

const STATUS_LABEL: Record<string, string> = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已拒绝',
}

export function MySubmissionsDialog({
  open,
  session,
  onClose,
  notify,
}: MySubmissionsDialogProps) {
  const [items, setItems] = useState<MyResource[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open || !session) return
    let mounted = true
    setLoading(true)
    setError('')
    myResources(session.token)
      .then((resources) => {
        if (mounted) setItems(resources)
      })
      .catch((reason: Error) => {
        if (mounted) setError(reason.message)
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [open, session])

  if (!open) return null

  return (
    <div className="submissions-backdrop" onClick={onClose}>
      <section className="submissions-dialog" onClick={(event) => event.stopPropagation()}>
        <header className="submissions-header">
          <div>
            <h2>我的提交</h2>
            <p>审核通过后，资源会出现在游戏详情中</p>
          </div>
          <button onClick={onClose} aria-label="关闭">
            <CloseIcon size={15} />
          </button>
        </header>

        {loading ? (
          <div className="submissions-empty">正在加载…</div>
        ) : error ? (
          <div className="submissions-empty">{error}</div>
        ) : items.length === 0 ? (
          <div className="submissions-empty">
            <strong>还没有提交过资源</strong>
            <span>在游戏详情里点击「获取资源」，然后分享你的网盘页面。</span>
          </div>
        ) : (
          <div className="submissions-list">
            {items.map((item) => (
              <article className="submission-item" key={item.id}>
                <div className="submission-item-head">
                  <div>
                    <strong>{item.title}</strong>
                    <span>{item.game_name || item.game_id}</span>
                  </div>
                  <span className={`submission-status ${item.status}`}>
                    {STATUS_LABEL[item.status] ?? item.status}
                  </span>
                </div>
                <div className="submission-meta">
                  <span>{new Date(item.created_at).toLocaleString()}</span>
                  <span>{item.provider}</span>
                </div>
                {item.status === 'rejected' && item.reject_reason && (
                  <div className="submission-reject">拒绝原因：{item.reject_reason}</div>
                )}
                <button
                  className="submission-open"
                  onClick={() => {
                    window.open(item.url, '_blank')
                    notify('已打开提交的链接')
                  }}
                >
                  打开链接
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
