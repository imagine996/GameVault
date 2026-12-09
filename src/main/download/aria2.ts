import { spawn, type ChildProcess } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

export interface Aria2Options {
  binaryPath: string
  downloadDir: string
}

export interface Aria2Status {
  gid: string
  status: 'active' | 'waiting' | 'paused' | 'error' | 'complete' | 'removed'
  totalLength: string
  completedLength: string
  downloadSpeed: string
  errorMessage?: string
  followedBy?: string[]
  files?: Array<{ path: string; length: string; completedLength: string; selected: string }>
  bittorrent?: { info?: { name?: string } }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Thin JSON-RPC client around the open-source aria2c sidecar. */
export class Aria2Client {
  private proc: ChildProcess | null = null
  private readonly port: number
  private readonly secret = randomBytes(12).toString('hex')

  constructor(private readonly options: Aria2Options) {
    this.port = 16800 + Math.floor(Math.random() * 160)
  }

  get pid(): number | undefined {
    return this.proc?.pid
  }

  private get endpoint(): string {
    return `http://127.0.0.1:${this.port}/jsonrpc`
  }

  async start(): Promise<void> {
    if (!existsSync(this.options.binaryPath)) {
      throw new Error(`aria2c 不存在：${this.options.binaryPath}`)
    }
    mkdirSync(this.options.downloadDir, { recursive: true })

    const args = [
      '--enable-rpc',
      '--rpc-listen-all=false',
      `--rpc-listen-port=${this.port}`,
      `--rpc-secret=${this.secret}`,
      `--dir=${this.options.downloadDir}`,
      '--continue=true',
      '--follow-torrent=true',
      '--split=16',
      '--max-connection-per-server=16',
      '--min-split-size=1M',
      '--max-concurrent-downloads=5',
      '--bt-max-peers=128',
      '--enable-dht=true',
      '--dht-entry-point=router.bittorrent.com:6881',
      '--dht-entry-point=router.utorrent.com:6881',
      '--dht-entry-point=dht.transmissionbt.com:6881',
      '--bt-enable-lpd=true',
      '--enable-peer-exchange=true',
      '--bt-save-metadata=true',
      '--bt-tracker-connect-timeout=10',
      '--bt-tracker-timeout=15',
      '--bt-tracker=udp://tracker.opentrackr.org:1337/announce,udp://open.stealth.si:80/announce,udp://tracker.torrent.eu.org:451/announce,udp://tracker.openbittorrent.com:6969/announce,udp://exodus.desync.com:6969/announce,udp://tracker.moeking.me:6969/announce',
      '--seed-time=0',
      '--disk-cache=64M',
      '--file-allocation=none',
      '--summary-interval=0',
      '--quiet=true',
      '--log-level=warn',
      `--stop-with-process=${process.pid}`,
    ]

    this.proc = spawn(this.options.binaryPath, args, {
      windowsHide: true,
      stdio: 'ignore',
    })
    this.proc.once('exit', () => {
      this.proc = null
    })

    await this.waitUntilReady()
  }

  private async waitUntilReady(): Promise<void> {
    for (let i = 0; i < 80; i += 1) {
      try {
        await this.rpc('aria2.getVersion')
        return
      } catch {
        await sleep(250)
      }
    }
    throw new Error('aria2 启动超时（RPC 未就绪）')
  }

  async rpc<T = unknown>(method: string, params: unknown[] = []): Promise<T> {
    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: randomUUID(),
        method,
        params: [`token:${this.secret}`, ...params],
      }),
    })

    if (!response.ok) {
      throw new Error(`aria2 RPC HTTP ${response.status}`)
    }

    const payload = (await response.json()) as {
      result?: T
      error?: { code: number; message: string }
    }
    if (payload.error) {
      throw new Error(`aria2: ${payload.error.message}`)
    }
    return payload.result as T
  }

  addUri(url: string, options: Record<string, string> = {}): Promise<string> {
    return this.rpc('aria2.addUri', [
      [url],
      { dir: this.options.downloadDir, 'seed-time': '0', ...options },
    ])
  }

  tellStatus(gid: string): Promise<Aria2Status> {
    return this.rpc('aria2.tellStatus', [
      gid,
      [
        'gid',
        'status',
        'totalLength',
        'completedLength',
        'downloadSpeed',
        'errorMessage',
        'followedBy',
        'files',
        'bittorrent',
      ],
    ])
  }

  pause(gid: string): Promise<string> {
    return this.rpc('aria2.pause', [gid])
  }

  unpause(gid: string): Promise<string> {
    return this.rpc('aria2.unpause', [gid])
  }

  remove(gid: string): Promise<string> {
    return this.rpc('aria2.remove', [gid])
  }

  removeResult(gid: string): Promise<string> {
    return this.rpc('aria2.removeDownloadResult', [gid])
  }

  changeGlobalOption(options: Record<string, string>): Promise<string> {
    return this.rpc('aria2.changeGlobalOption', [options])
  }

  changeOption(gid: string, options: Record<string, string>): Promise<string> {
    return this.rpc('aria2.changeOption', [gid, options])
  }

  async stop(): Promise<void> {
    try {
      await this.rpc('aria2.shutdown')
    } catch {
      // The process may already be gone.
    }
    await sleep(300)
    if (this.proc) {
      this.proc.kill()
      this.proc = null
    }
  }

  get downloadDir(): string {
    return this.options.downloadDir
  }

  resolvePath(name: string): string {
    return join(this.downloadDir, name)
  }
}
