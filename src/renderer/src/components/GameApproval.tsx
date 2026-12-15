import { useEffect, useState } from 'react'
import {
  getGameReviews,
  getSession,
  submitGameReview,
  subscribeSession,
  type AuthSession,
  type GameReviewSummary,
} from '../api/client'
import { ThumbDownIcon, ThumbUpIcon } from './Icons'

interface GameApprovalProps {
  gameId: string
  notify: (message: string) => void
  onRequireAuth: () => void
}

export function GameApproval({ gameId, notify, onRequireAuth }: GameApprovalProps) {
  const [session, setSessionState] = useState<AuthSession | null>(() => getSession())
  const [summary, setSummary] = useState<GameReviewSummary | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => subscribeSession(() => setSessionState(getSession())), [])

  useEffect(() => {
    let mounted = true
    getGameReviews(gameId, getSession()?.token ?? null)
      .then((value) => {
        if (mounted) setSummary(value)
      })
      .catch(() => {
        if (mounted) setSummary(null)
      })
    return () => {
      mounted = false
    }
  }, [gameId, session?.token])

  const vote = async (positive: boolean) => {
    if (!session) {
      onRequireAuth()
      return
    }
    if (busy) return
    setBusy(true)
    try {
      const next = await submitGameReview(gameId, positive, session.token)
      setSummary(next)
      notify(positive ? '已标记为推荐' : '已标记为不推荐')
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(false)
    }
  }

  const total = summary?.total ?? 0
  const label = summary?.label ?? '暂无评价'
  const percent = summary?.percent ?? 0

  return (
    <div className="game-approval">
      <div className="game-approval-summary">
        <strong>{label}</strong>
        <span>{total ? `${percent}% 好评` : '还没有玩家评价'}</span>
      </div>
      <div className="game-approval-actions">
        <button
          className={summary?.myVote === 'positive' ? 'active positive' : ''}
          disabled={busy}
          onClick={() => void vote(true)}
        >
          <ThumbUpIcon size={13} />
          <span>推荐</span>
        </button>
        <button
          className={summary?.myVote === 'negative' ? 'active negative' : ''}
          disabled={busy}
          onClick={() => void vote(false)}
        >
          <ThumbDownIcon size={13} />
          <span>不推荐</span>
        </button>
      </div>
      {total > 0 && <small>{total} 人评价</small>}
    </div>
  )
}
