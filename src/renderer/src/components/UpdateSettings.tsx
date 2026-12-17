import { useEffect, useState } from 'react'
import type { UpdateStatePayload } from '../global'

export function useUpdater() {
  const [state, setState] = useState<UpdateStatePayload | null>(null)
  useEffect(() => {
    let acceptInitial = true
    const unsubscribe = window.api.updater.onStatus(next => {
      acceptInitial = false
      setState(next)
    })
    void window.api.updater.status().then(next => {
      if (acceptInitial) setState(next)
    }).catch(() => undefined)
    return () => {
      acceptInitial = false
      unsubscribe()
    }
  }, [])
  return state
}

interface Props {
  state: UpdateStatePayload | null
  notify: (message: string) => void
}

const releases = 'https://github.com/imagine996/GameVault/releases/latest'

export function UpdateSettings({ state, notify }: Props) {
  const status = state?.status
  const target = state?.version ? 'v' + state.version : ''
  const busy = !status || ['checking', 'downloading', 'installing', 'dev', 'disabled'].includes(status)
  const [detail, action] = (() => {
    switch (status) {
      case 'idle': return ['启动后自动检查，有新版时会在顶栏提醒。', '检查更新']
      case 'checking': return ['正在连接 GitHub 发布页…', '正在检查…']
      case 'not-available': return ['已是最新版本', '检查更新']
      case 'available': return [`发现新版本 ${target}，下载后可选择重启时间。`, '下载更新']
      case 'downloading': return [`正在下载 ${target}，可以继续使用 GameVault。`, `下载中 ${state?.percent ?? 0}%`]
      case 'downloaded': return [`${target} 已下载。请先保存进度，重启 GameVault 完成安装。`, '重启并安装']
      case 'installing': return [`正在安装 ${target}，完成后会自动打开。`, '正在重启…']
      case 'error': return [state?.message, '重新检查']
      case 'disabled':
      case 'dev': return [state?.message, '检查更新']
      default: return ['正在读取版本信息…', '检查更新']
    }
  })()

  async function runAction() {
    try {
      if (status === 'downloaded') {
        if (!await window.api.updater.install()) notify('无法开始安装，请重试。')
      } else if (status === 'available') {
        await window.api.updater.download()
      } else {
        await window.api.updater.check()
      }
    } catch {
      notify('无法连接更新服务，请重启 GameVault 后重试。')
    }
  }

  return (
    <section className="settings-group version-settings">
      <div className="settings-group-head"><h2>版本更新</h2></div>
      <div className="settings-row">
        <div className="settings-row-copy">
          <strong>GameVault{state && ` v${state.currentVersion}`}{state && <small>{state.arch}</small>}</strong>
          <span role="status">{detail}</span>
          {status === 'downloading' && (
            <progress max="100" value={state?.percent ?? 0} aria-label="更新下载进度" />
          )}
        </div>
        <div className="version-actions">
          <a href={releases} target="_blank" rel="noreferrer">更新日志 ↗</a>
          <button className="update-primary" disabled={busy} onClick={() => void runAction()}>{action}</button>
        </div>
      </div>
    </section>
  )
}
