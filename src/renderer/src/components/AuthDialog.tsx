import { useEffect, useState, type FormEvent } from 'react'
import { login, register, type AuthSession } from '../api/client'
import { CloseIcon } from './Icons'

interface AuthDialogProps {
  open: boolean
  onClose: () => void
  onSuccess: (session: AuthSession) => void
  initialMode?: 'login' | 'register'
}

export function AuthDialog({
  open,
  onClose,
  onSuccess,
  initialMode = 'login',
}: AuthDialogProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setMode(initialMode)
      setError('')
    }
  }, [initialMode, open])

  if (!open) return null

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const session =
        mode === 'login' ? await login(email.trim(), password) : await register(email.trim(), password)
      onSuccess(session)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="resource-auth-backdrop" onClick={onClose}>
      <div className="resource-auth" onClick={(event) => event.stopPropagation()}>
        <div className="resource-auth-head">
          <div>
            <h2>{mode === 'login' ? '登录' : '注册'}</h2>
            <p>使用邮箱账号参与资源分享和评价</p>
          </div>
          <button className="resource-auth-close" onClick={onClose} aria-label="关闭">
            <CloseIcon size={15} />
          </button>
        </div>

        <form onSubmit={submit}>
          <label>
            <span>邮箱</span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
            />
          </label>
          <label>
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
          {error && <div className="resource-auth-error">{error}</div>}
          <button className="resource-auth-submit" type="submit" disabled={busy}>
            {busy ? '请稍候…' : mode === 'login' ? '登录' : '注册并登录'}
          </button>
        </form>

        <div className="resource-auth-switch">
          {mode === 'login' ? '还没有账号？' : '已经有账号？'}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login')
              setError('')
            }}
          >
            {mode === 'login' ? '注册' : '登录'}
          </button>
        </div>
      </div>
    </div>
  )
}
