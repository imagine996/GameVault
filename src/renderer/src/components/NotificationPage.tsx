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
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M18 8.5a6 6 0 0 0-12 0c0 6.2-2.6 6.7-2.6 8.5h17.2c0-1.8-2.6-2.3-2.6-8.5Z" />
                  <path d="M9.8 20a2.4 2.4 0 0 0 4.4 0" />
                </svg>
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
