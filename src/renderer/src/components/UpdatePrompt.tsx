import { useEffect, useState } from 'react'
import type { UpdateStatePayload } from '../global'

export function UpdatePrompt() {
  const [state, setState] = useState<UpdateStatePayload | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let mounted = true
    window.api.updater
      .status()
      .then((value) => {
        if (mounted) setState(value)
      })
      .catch(() => undefined)
    const unsubscribe = window.api.updater.onStatus((value) => {
      if (mounted) {
        setState(value)
        if (value.status === 'available') setDismissed(false)
      }
    })
    return () => {
      mounted = false
      unsubscribe()
    }
  }, [])

  if (!state || dismissed) return null
  if (state.status === 'available') {
    return (
      <div className="update-prompt">
        <div className="update-prompt-copy">
          <strong>发现新版本 {state.version ?? ''}</strong>
          <span>下载后重启即可完成更新，本地游戏和设置会保留。</span>
        </div>
        <div className="update-prompt-actions">
          <button className="update-later" onClick={() => setDismissed(true)}>
            稍后
          </button>
          <button
            className="update-primary"
            disabled={busy}
            onClick={() => {
              setBusy(true)
              void window.api.updater.download().finally(() => setBusy(false))
            }}
          >
            下载更新
          </button>
        </div>
      </div>
    )
  }

  if (state.status === 'downloading') {
    return (
      <div className="update-prompt">
        <div className="update-prompt-copy">
          <strong>正在下载更新 {state.percent ?? 0}%</strong>
          <span>下载期间可以继续使用 GameVault。</span>
          <div className="update-progress-bar">
            <span style={{ width: `${state.percent ?? 0}%` }} />
          </div>
        </div>
      </div>
    )
  }

  if (state.status === 'downloaded') {
    return (
      <div className="update-prompt">
        <div className="update-prompt-copy">
          <strong>更新已下载</strong>
          <span>重启 GameVault 完成安装。</span>
        </div>
        <div className="update-prompt-actions">
          <button className="update-primary" onClick={() => void window.api.updater.install()}>
            立即重启更新
          </button>
        </div>
      </div>
    )
  }

  return null
}
