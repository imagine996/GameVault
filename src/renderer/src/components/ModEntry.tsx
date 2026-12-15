import { lazy, Suspense, useState } from 'react'
import { createPortal } from 'react-dom'

const Center = lazy(() => import('./ModCenter'))

export interface ModProps {
  library?: boolean
  collections?: boolean
  searchTitle?: string
  gameId: string
  gameName: string
  art: string
  notify: (message: string) => void
  onRequireAuth: () => void
  onClose: () => void
}

export function ModOverlay(props: ModProps) {
  return createPortal(
    <Suspense
      fallback={
        <div className="resource-backdrop" onClick={props.onClose}>
          正在打开 MOD 专区…
        </div>
      }
    >
      <Center {...props} />
    </Suspense>,
    document.body,
  )
}

export function ModEntry(props: Omit<ModProps, 'onClose'>) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="library-mod-button" onClick={() => setOpen(true)}>
        MOD 专区
      </button>
      {open && <ModOverlay {...props} library onClose={() => setOpen(false)} />}
    </>
  )
}
