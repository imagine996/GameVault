import { GameApproval } from './GameApproval'
import { useEffect, useState, type FormEvent } from 'react'
import {
  createDiscussion,
  createReply,
  getSession,
  listDiscussions,
  listReplies,
  subscribeSession,
  type AuthSession,
  type DiscussionCategory,
  type DiscussionPost,
  type DiscussionReply,
} from '../api/client'
import { CloseIcon, PlusIcon } from './Icons'

interface DiscussionPanelProps {
  initialPost?: string
  gameId: string
  gameName: string
  notify: (message: string) => void
  onClose: () => void
  onRequireAuth: () => void
}

const CATEGORY_LABEL: Record<DiscussionCategory, string> = {
  guide: '攻略',
  tip: '心得',
  question: '疑问',
}

const formatDate = (value: string) => {
  try {
    return new Date(value).toLocaleString()
  } catch {
    return value
  }
}

export function DiscussionPanel({
  initialPost,
  gameId,
  gameName,
  notify,
  onClose,
  onRequireAuth,
}: DiscussionPanelProps) {
  const publishing=gameId==='gv-publications'
  const labels=publishing?{guide:'新游介绍',tip:'游戏资讯',question:'玩家评测'}:gameId.startsWith('story-')?{guide:'补充',tip:'看法',question:'提问'}:CATEGORY_LABEL
  const [session, setSessionState] = useState<AuthSession | null>(() => getSession())
  const [posts, setPosts] = useState<DiscussionPost[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCompose, setShowCompose] = useState(false)
  const [category, setCategory] = useState<DiscussionCategory>('tip')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [replies, setReplies] = useState<DiscussionReply[]>([])
  const [repliesLoading, setRepliesLoading] = useState(false)
  const [replyBody, setReplyBody] = useState('')
  const [replyBusy, setReplyBusy] = useState(false)

  useEffect(() => subscribeSession(() => setSessionState(getSession())), [])

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const result=await listDiscussions(gameId)
      setPosts(result)
      if(initialPost && result.some(p=>p.id===initialPost))void openPost(initialPost)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId])

  const openPost = async (postId: string) => {
    if (selected === postId) {
      setSelected(null)
      return
    }
    setSelected(postId)
    setReplies([])
    setRepliesLoading(true)
    try {
      setReplies(await listReplies(postId))
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setRepliesLoading(false)
    }
  }

  const submitPost = async (event: FormEvent) => {
    event.preventDefault()
    if (!session) {
      onRequireAuth()
      return
    }
    if (busy) return
    setBusy(true)
    try {
      const created = await createDiscussion(
        gameId,
        gameName,
        category,
        title.trim(),
        body.trim(),
        session.token,
      )
      setTitle('')
      setBody('')
      setShowCompose(false)
      notify(created.message || '讨论已发布')
      await load()
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(false)
    }
  }

  const submitReply = async (event: FormEvent) => {
    event.preventDefault()
    if (!session) {
      onRequireAuth()
      return
    }
    if (!selected || !replyBody.trim() || replyBusy) return
    setReplyBusy(true)
    try {
      const created = await createReply(selected, replyBody.trim(), session.token)
      setReplyBody('')
      setReplies(await listReplies(selected))
      setPosts((current) =>
        current.map((post) =>
          post.id === selected ? { ...post, replies: post.replies + 1 } : post,
        ),
      )
      notify(created.message || '回复已发布')
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setReplyBusy(false)
    }
  }

  return (
    <div className="resource-backdrop" onClick={onClose}>
      <section className="discussion-panel" onClick={(event) => event.stopPropagation()}>
        <header className="resource-header">
          <div>
            <div className="resource-kicker">GAME COMMUNITY</div>
            <h2>{gameName} · 讨论</h2>
            <p>{publishing?'发布游戏介绍、新闻或评测，展开帖子参与评论':gameId.startsWith('story-')?'聊聊这条消息，分享你的看法':gameId.startsWith('mod-')?'安装心得、问题与反馈':'攻略、心得、疑问，和玩过这款游戏的人交流'}</p>
            {gameId.startsWith('story-') && <GameApproval gameId={gameId} notify={notify} onRequireAuth={onRequireAuth}/>}
          </div>
          <button className="resource-close" onClick={onClose} aria-label="关闭">
            <CloseIcon size={15} />
          </button>
        </header>

        <div className="resource-account">
          {session ? (
            <span>
              已登录 <strong>{session.user.email}</strong>
            </span>
          ) : (
            <>
              <span>登录后可以发布讨论和回复</span>
              <button onClick={onRequireAuth}>登录 / 注册</button>
            </>
          )}
          <button
            className="resource-add-toggle ico-inline-tight"
            onClick={() => {
              if (!session) {
                onRequireAuth()
                return
              }
              setShowCompose((value) => !value)
            }}
          >
            {!showCompose && <PlusIcon size={13} />}
            <span>{showCompose ? '收起' : publishing?'发布投稿':'发布讨论'}</span>
          </button>
        </div>

        {showCompose && (
          <form className="discussion-compose" onSubmit={submitPost}>
            <div className="discussion-categories">
              {(Object.keys(CATEGORY_LABEL) as DiscussionCategory[]).map((key) => (
                <button
                  type="button"
                  key={key}
                  className={category === key ? 'active' : ''}
                  onClick={() => setCategory(key)}
                >
                  {labels[key]}
                </button>
              ))}
            </div>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={publishing?"游戏名称与文章标题":"讨论标题"}
              maxLength={120}
              required
            />
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="写下你的看法或问题…"
              maxLength={5000}
              required
            />
            <div className="discussion-compose-actions">
              <span>发布后所有玩家可见</span>
              <button type="submit" disabled={busy || !title.trim() || !body.trim()}>
                {busy ? '发布中…' : '发布'}
              </button>
            </div>
          </form>
        )}

        {error && (
          <div className="resource-error">
            <span>{error}</span>
            <button onClick={() => void load()}>重试</button>
          </div>
        )}

        <div className="discussion-list">
          {loading ? (
            <div className="resource-empty">正在加载讨论…</div>
          ) : posts.length === 0 ? (
            <div className="resource-empty">
              <strong>还没有讨论</strong>
              <span>发表第一条看法吧。</span>
            </div>
          ) : (
            posts.map((post) => (
              <article className={`discussion-post ${selected === post.id ? 'open' : ''}`} key={post.id}>
                <button className="discussion-post-head" onClick={() => void openPost(post.id)}>
                  <div>
                    <div className="discussion-post-meta">
                      <span className={`discussion-category ${post.category}`}>
                        {labels[post.category] ?? post.category}
                      </span>
                      <span>{post.author}</span>
                      <span>{formatDate(post.created_at)}</span>
                    </div>
                    <h3>{post.title}</h3>
                  </div>
                  <span className="discussion-replies">{post.replies} 回复</span>
                </button>

                {selected === post.id && (
                  <div className="discussion-body-wrap">
                    <p>{post.body}</p>
                    <div className="discussion-reply-list">
                      {repliesLoading ? (
                        <div className="discussion-muted">正在加载回复…</div>
                      ) : replies.length === 0 ? (
                        <div className="discussion-muted">还没有回复。</div>
                      ) : (
                        replies.map((reply) => (
                          <div className="discussion-reply" key={reply.id}>
                            <div>
                              <strong>{reply.author}</strong>
                              <span>{formatDate(reply.created_at)}</span>
                            </div>
                            <p>{reply.body}</p>
                          </div>
                        ))
                      )}
                    </div>
                    <form className="discussion-reply-form" onSubmit={submitReply}>
                      <input
                        value={replyBody}
                        onChange={(event) => setReplyBody(event.target.value)}
                        placeholder="写下你的回复…"
                        maxLength={2000}
                        disabled={!session}
                      />
                      <button type="submit" disabled={replyBusy || !replyBody.trim() || !session}>
                        回复
                      </button>
                    </form>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  )
}
