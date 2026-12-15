import { BellIcon } from './Icons'

export function NotificationPage() {
  return (
    <div className="settings-page">
      <div className="settings-shell">
        <header className="settings-header">
          <h1>通知</h1>
          <p>下载完成、资源审核和账号相关消息会显示在这里。</p>
        </header>

        <div className="settings-panel">
          <section className="settings-group">
            <div className="settings-group-head">
              <h2>系统通知</h2>
            </div>
            <div className="notification-empty">
              <div className="notification-empty-icon">
                <BellIcon size={19} strokeWidth={1.6} />
              </div>
              <strong>暂无新通知</strong>
              <span>资源审核结果和下载完成提醒会出现在这里。</span>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
