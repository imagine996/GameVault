import { useState, type FormEvent } from 'react'
import appIcon from '../assets/00-app-icon.png'
import { isValidEmail, login, register, setSession } from '../api/client'
import { CloseIcon } from './Icons'

interface AccountPopoverProps {
  open: boolean
  onClose: () => void
  notify: (message: string) => void
}
export function AccountPopover({ open, onClose, notify }: AccountPopoverProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!open) return null

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    const normalizedEmail = email.trim().toLowerCase()
    if (!isValidEmail(normalizedEmail)) {
      setError('请输入正确的邮箱格式，例如 name@example.com')
      return
    }
    setBusy(true)
    setError('')
    try {
      const next =
        mode === 'login'
          ? await login(normalizedEmail, password)
          : await register(normalizedEmail, password)
      setSession(next)

      setEmail('')
      setPassword('')
      notify(mode === 'login' ? '登录成功' : '注册成功，已自动登录')
      onClose()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="account-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="account-modal" onClick={(event) => event.stopPropagation()}>
        <header className="account-modal-head">
          <div className="account-modal-brand">
            <img src={appIcon} alt="" />
          </div>
          <div className="account-modal-title">
            <h2>{mode === 'login' ? '登录 GameVault' : '注册 GameVault'}</h2>
            <p>登录后查看分享、互动与账号时长</p>
          </div>
          <button className="account-modal-close" onClick={onClose} aria-label="关闭">
            <CloseIcon size={15} />
          </button>
        </header>

        <div className="float-body">
          <div className="float-tabs">
            <button
              className={mode === 'login' ? 'active' : ''}
              onClick={() => {
                setMode('login')
                setError('')
              }}
            >
              登录
            </button>
            <button
              className={mode === 'register' ? 'active' : ''}
              onClick={() => {
                setMode('register')
                setError('')
              }}
            >
              注册
            </button>
          </div>

          <form className="float-form" onSubmit={submit} noValidate>
            <label className="float-field">
              <span>邮箱</span>
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                required
              />
            </label>
            <label className="float-field">
              <span>密码</span>
              <input
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="至少 8 位"
                minLength={8}
                required
              />
            </label>
            {error && <div className="float-error">{error}</div>}
            <button className="float-submit" type="submit" disabled={busy}>
              {busy ? '请稍候…' : mode === 'login' ? '登录' : '注册'}
            </button>
          </form>
        </div>
      </section>
    </div>
  )
}
