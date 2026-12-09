interface NotificationPopoverProps {
  open: boolean
  onClose: () => void
}

export function NotificationPopover({ open, onClose }: NotificationPopoverProps) {
  if (!open) return null

  return (
    <div className="float-panel notification-float" onClick={(event) => event.stopPropagation()}>
      <header className="float-head">
        <div>
          <span className="float-kicker">NOTIFICATIONS</span>
          <h2>通知</h2>
        </div>
        <button className="float-close" onClick={onClose} aria-label="关闭">
          ×
        </button>
      </header>

      <div className="float-body">
        <div className="float-section-head">
          <h3>系统通知</h3>
        </div>
        <div className="float-empty notification-float-empty">
          <div className="notification-empty-icon">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18 8.5a6 6 0 0 0-12 0c0 6.2-2.6 6.7-2.6 8.5h17.2c0-1.8-2.6-2.3-2.6-8.5Z" />
              <path d="M9.8 20a2.4 2.4 0 0 0 4.4 0" />
            </svg>
          </div>
          <strong>暂无新通知</strong>
          <span>资源审核结果和下载完成提醒会出现在这里。</span>
        </div>
      </div>
    </div>
  )
}
