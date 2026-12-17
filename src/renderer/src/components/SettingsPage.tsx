import { useEffect, useState } from 'react'
import type { AppSettingsPayload, UpdateStatePayload } from '../global'
import { UpdateSettings } from './UpdateSettings'

interface SettingsPageProps {
  updater: UpdateStatePayload | null
  notify: (message: string) => void
}

export function SettingsPage({ notify, updater }: SettingsPageProps) {
  const [settings, setSettings] = useState<AppSettingsPayload | null>(null)
  const [saving, setSaving] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true
    window.api.settings
      .get()
      .then((value) => {
        if (mounted) setSettings(value)
      })
      .catch((reason: Error) => {
        if (mounted) setError(reason.message)
      })
    return () => {
      mounted = false
    }
  }, [])

  const update = async (patch: Partial<AppSettingsPayload>, key: string, message: string) => {
    if (!settings || saving) return
    setSaving(key)
    setError('')
    try {
      const next = await window.api.settings.update(patch)
      setSettings(next)
      notify(message)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setSaving(null)
    }
  }

  if (!settings) {
    return (
      <div className="settings-page">
        <div className="settings-shell">
          <header className="settings-header">
            <div>
              <h1>设置</h1>
              <p>正在读取本机设置…</p>
            </div>
          </header>
          {error && <div className="settings-error">{error}</div>}
        </div>
      </div>
    )
  }

  return (
    <div className="settings-page">
      <div className="settings-shell">
        <header className="settings-header">
          <h1>设置</h1>
          <p>检查版本更新，管理启动、下载和窗口行为。</p>
        </header>

        <div className="settings-panel">
          <UpdateSettings state={updater} notify={notify} />
          <section className="settings-group">
            <div className="settings-group-head">
              <h2>启动设置</h2>
            </div>
            <div className="settings-row">
              <div className="settings-row-copy">
                <strong>游戏启动后最小化</strong>
                <span>减少界面渲染，保留下载任务和游戏时长记录</span>
              </div>
              <button className={settings.minimizeOnPlay ? 'setting-switch on' : 'setting-switch'}
                role="switch" aria-label="游戏启动后最小化" aria-checked={settings.minimizeOnPlay}
                disabled={saving !== null}
                onClick={() => void update({ minimizeOnPlay: !settings.minimizeOnPlay }, 'minimizeOnPlay',
                  settings.minimizeOnPlay ? '游戏启动后保留窗口' : '游戏启动后自动最小化')}>
                <span />
              </button>
            </div>
            <div className="settings-row">
              <div className="settings-row-copy">
                <strong>开机启动 GameVault</strong>
                <span>登录 Windows 后自动打开客户端</span>
              </div>
              <button
                className={`setting-switch ${settings.autoLaunch ? 'on' : ''}`}
                role="switch"
                aria-checked={settings.autoLaunch}
                disabled={saving !== null}
                onClick={() =>
                  void update(
                    { autoLaunch: !settings.autoLaunch },
                    'autoLaunch',
                    settings.autoLaunch ? '已关闭开机启动' : '已开启开机启动',
                  )
                }
              >
                <span />
              </button>
            </div>
          </section>

          <section className="settings-group">
            <div className="settings-group-head">
              <h2>下载设置</h2>
            </div>
            <div className="settings-row">
              <div className="settings-row-copy">
                <strong>下载中电脑不休眠</strong>
                <span>有下载任务时，阻止系统自动进入休眠</span>
              </div>
              <button
                className={`setting-switch ${settings.downloadNoSleep ? 'on' : ''}`}
                role="switch"
                aria-checked={settings.downloadNoSleep}
                disabled={saving !== null}
                onClick={() =>
                  void update(
                    { downloadNoSleep: !settings.downloadNoSleep },
                    'downloadNoSleep',
                    settings.downloadNoSleep ? '已允许下载时休眠' : '下载时将阻止系统休眠',
                  )
                }
              >
                <span />
              </button>
            </div>
          </section>

          <section className="settings-group">
            <div className="settings-group-head">
              <h2>窗口设置</h2>
            </div>
            <div className="settings-row">
              <div className="settings-row-copy">
                <strong>关闭窗口</strong>
                <span>点击标题栏关闭按钮后的行为</span>
              </div>
              <select
                className="settings-select"
                value={settings.closeBehavior}
                disabled={saving !== null}
                onChange={(event) =>
                  void update(
                    { closeBehavior: event.target.value as AppSettingsPayload['closeBehavior'] },
                    'closeBehavior',
                    event.target.value === 'exit'
                      ? '关闭窗口将退出程序'
                      : '关闭窗口将最小化到托盘',
                  )
                }
              >
                <option value="minimize-to-tray">最小化到托盘</option>
                <option value="exit">退出程序</option>
              </select>
            </div>
          </section>

          <section className="settings-group">
            <div className="settings-group-head">
              <h2>智能安装设置</h2>
            </div>
            <div className="settings-row">
              <div className="settings-row-copy">
                <strong>自动删除压缩包</strong>
                <span>自动解压成功后，删除源压缩包</span>
              </div>
              <button
                className={`setting-switch ${settings.autoDeleteArchive ? 'on' : ''}`}
                role="switch"
                aria-checked={settings.autoDeleteArchive}
                disabled={saving !== null}
                onClick={() =>
                  void update(
                    { autoDeleteArchive: !settings.autoDeleteArchive },
                    'autoDeleteArchive',
                    settings.autoDeleteArchive
                      ? '解压后将保留压缩包'
                      : '解压成功后将删除压缩包',
                  )
                }
              >
                <span />
              </button>
            </div>
          </section>
        </div>

        {error && <div className="settings-error">{error}</div>}
      </div>
    </div>
  )
}
