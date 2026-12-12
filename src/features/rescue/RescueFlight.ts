import { v4 as uuid } from 'uuid'

export interface RescuePilot { name: string, id?: string }
type DonatedPilot = Required<RescuePilot>

// Offline copy of the recorded pilots in migration 0004. These names have no player save attached.
const recordedPilots = ['Honoka', 'Chrysalis', 'Jared', 'Sirix', 'Ayphos', 'Colton', 'Jan', 'RoksAtlas', 'SYEDAHMEDPS', 'Fbb', 'Bran']

function shuffleRecorded() {
  const names = [...recordedPilots]
  for (let i = names.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const name = names[i]
    names[i] = names[j]
    names[j] = name
  }
  return names
}

export class RescueFlight {
  private readonly id = uuid()
  private available: DonatedPilot[] = []
  private leader?: RescuePilot
  private dispatched = new Set<string>()
  private recorded = shuffleRecorded()
  private syncing?: Promise<void>
  private losses = new Set<Promise<string>>()
  private heartbeat: number
  private closed = false
  ready = false

  constructor() {
    this.heartbeat = window.setInterval(() => { void this.refresh() }, 60_000)
  }

  private async request(action: 'reserve' | 'loss' | 'release', supportId?: string) {
    const response = await fetch('/api/rescue', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, flightId: this.id, supportId }),
      signal: AbortSignal.timeout(4000), keepalive: true,
    })
    if (!response.ok && response.status !== 404) throw new Error('Rescue request failed')
    return response
  }

  refresh(): Promise<void> {
    if (this.closed) return Promise.resolve()
    if (this.syncing) return this.syncing
    this.syncing = this.request('reserve').then(async response => {
      const { pilots, recorded }: { pilots: DonatedPilot[], recorded: string[] } = await response.json()
      // Keep the pilot who signed the offer first when its reservation is renewed.
      const held = new Set(pilots.map(pilot => pilot.id))
      this.available = this.available.filter(pilot => held.has(pilot.id))
      const queued = new Set(this.available.map(pilot => pilot.id))
      this.available.push(...pilots.filter(pilot => !queued.has(pilot.id) && !this.dispatched.has(pilot.id)))
      if (!this.ready && recorded.length) this.recorded = recorded
    }).catch(() => {
      this.available = []
    }).finally(() => {
      this.ready = true
      this.syncing = undefined
    })
    return this.syncing
  }

  offerHelp() {
    this.leader ??= this.nextPilot()
    return this.leader.name
  }

  private nextRecorded(): RescuePilot {
    const name = this.recorded.shift()!
    this.recorded.push(name)
    return { name }
  }

  private nextPilot(): RescuePilot {
    const pilot = this.available.shift()
    if (!pilot) return this.nextRecorded()
    this.dispatched.add(pilot.id)
    return pilot
  }

  takePilot() {
    if (!this.leader) return this.nextPilot()
    const pilot = this.leader
    this.leader = undefined
    return pilot
  }

  losePilot(pilot: RescuePilot): Promise<string> {
    if (!pilot.id) return Promise.resolve(pilot.name)
    const report = () => this.request('loss', pilot.id)
    const loss = report().catch(report).then(async response =>
      response.ok ? (await response.json()).name as string : this.nextRecorded().name
    ).catch(() => this.nextRecorded().name)
    this.losses.add(loss)
    void loss.then(() => {
      this.losses.delete(loss)
      void this.refresh()
    })
    return loss
  }

  async close() {
    if (this.closed) return
    this.closed = true
    window.clearInterval(this.heartbeat)
    await Promise.all([this.syncing, ...Array.from(this.losses)])
    try { await this.request('release') }
    catch { /* An abandoned reservation expires on the server. */ }
  }
}
