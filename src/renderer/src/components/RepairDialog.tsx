import { useEffect, useState } from 'react'
import type { Game } from '../data/games'
import { CloseIcon, WrenchIcon } from './Icons'

interface RepairDialogProps {
  game: Game
  onClose: () => void
  notify: (message: string) => void
}

interface EnvironmentReport {
  vcRedistX64: boolean
  vcRedistX86: boolean
  directX: boolean
  bundled: Array<{ name: string; path: string }>
}

export function RepairDialog({ game, onClose, notify }: RepairDialogProps) {
  const [report, setReport] = useState<EnvironmentReport | null>(null)
  const [checking, setChecking] = useState(true)
  const [installing, setInstalling] = useState(false)
  const [error, setError] = useState('')
  const [launchMessage, setLaunchMessage] = useState('')

  const load = async () => {
    setChecking(true)
    setError('')
    try {
      const next = await window.api.library.environment(game.id)
      setReport(next)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setChecking(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.id])

  const checkLaunchFiles = async () => {
    try {
      const result = await window.api.library.repair(game.id)
      setLaunchMessage(result.message)
      notify(result.message)
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : String(reason)
      setLaunchMessage(message)
      notify(message)
    }
  }

  const installEnvironment = async () => {
    if (installing) return
    setInstalling(true)
    try {
      const result = await window.api.library.installEnvironment(game.id)
      notify(result.message)
      await load()
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setInstalling(false)
    }
  }

  const missing = report
    ? [
        !report.vcRedistX64 ? 'VC++ x64' : null,
        !report.vcRedistX86 ? 'VC++ x86' : null,
        !report.directX ? 'DirectX' : null,
      ].filter(Boolean)
    : []

  return (
    <div className="resource-backdrop" onClick={onClose}>
      <section className="repair-dialog" onClick={(event) => event.stopPropagation()}>
        <header className="float-head repair-head">
          <div>
            <h2 className="ico-inline">
              <WrenchIcon size={15} />
              <span>修复游戏</span>
            </h2>
            <p>{game.name}</p>
          </div>
          <button className="float-close" onClick={onClose} aria-label="关闭">
            <CloseIcon size={15} />
          </button>
        </header>

        <div className="repair-body">
          <div className="repair-section-head">
            <h3>启动文件</h3>
          </div>
          <div className="repair-row">
            <div>
              <strong>游戏启动程序</strong>
              <span>检查启动程序和安装目录是否存在</span>
            </div>
            <button className="repair-small-btn" onClick={() => void checkLaunchFiles()}>
              检查
            </button>
          </div>
          {launchMessage && <div className="repair-note">{launchMessage}</div>}

          <div className="repair-section-head">
            <h3>运行环境</h3>
          </div>

          {checking ? (
            <div className="repair-empty">正在检查运行环境…</div>
          ) : error ? (
            <div className="settings-error">{error}</div>
          ) : report ? (
            <>
              <div className="repair-env-list">
                <EnvRow label="VC++ 运行库 x64" ok={report.vcRedistX64} />
                <EnvRow label="VC++ 运行库 x86" ok={report.vcRedistX86} />
                <EnvRow label="DirectX 运行库" ok={report.directX} />
              </div>

              {report.bundled.length > 0 && (
                <div className="repair-bundled">
                  <span>检测到游戏自带环境安装包</span>
                  {report.bundled.map((item) => (
                    <strong key={item.path}>{item.name}</strong>
                  ))}
                </div>
              )}

              <div className="repair-actions">
                <button
                  className="repair-primary"
                  disabled={installing || missing.length === 0}
                  onClick={() => void installEnvironment()}
                >
                  {installing
                    ? '正在准备安装程序…'
                    : missing.length
                      ? `安装缺失环境（${missing.join(' / ')}）`
                      : '运行环境完整'}
                </button>
                <span>
                  会优先运行游戏自带安装包；没有则下载微软官方运行库并打开安装程序。
                  需要你确认 Windows UAC。
                </span>
              </div>
            </>
          ) : null}
        </div>
      </section>
    </div>
  )
}

function EnvRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="repair-env-row">
      <span>{label}</span>
      <strong className={ok ? 'ok' : 'missing'}>{ok ? '已安装' : '缺失'}</strong>
    </div>
  )
}
