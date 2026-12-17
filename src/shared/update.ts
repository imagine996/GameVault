export type UpdateStatus =
  | 'dev'
  | 'disabled'
  | 'idle'
  | 'checking'
  | 'available'
  | 'not-available'
  | 'downloading'
  | 'downloaded'
  | 'installing'
  | 'error'

export interface UpdateStatePayload {
  currentVersion: string
  arch: 'x64' | 'x86'
  status: UpdateStatus
  /** Present only for a confirmed newer release, including during download and retry. */
  version?: string
  percent?: number
  message?: string
}

export function hasUpdate(state: UpdateStatePayload | null): boolean {
  return !!state?.version && state.version !== state.currentVersion
}
