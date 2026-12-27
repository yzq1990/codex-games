import { bonuses, cooldownReduction, fresh } from './collection.ts'
// All positions are arena-local metres. Rotation is Three's Y yaw, facing -Z at zero.
type Point = { x: number; z: number }
type Fighter = Point & { hp: number; max: number; yaw: number }
type Foe = Fighter & {
  id: number
  kind: 'bud' | 'wolf' | 'elder'
  wait: number
  turn: number
}
type Warning = Point & {
  r: number
  left: number
  duration: number
  source?: Foe
  power: number
}
type Input = Point & {
  attack: boolean
  block: boolean
  dodge: boolean
  skill: boolean
}
type Effect = Point & {
  type: 'slash' | 'hit' | 'hurt' | 'burst' | 'dash' | 'slam' | 'heal'
  defense?: 'block' | 'dodge'
  value?: number
  r?: number
  yaw?: number
}
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
function move(p: Point, x: number, z: number) {
  p.x += x
  p.z += z
  const ratio = Math.max(1, Math.hypot(p.x, p.z) / 12)
  p.x /= ratio
  p.z /= ratio
}
const cards = [
  ['惊雷', '每第三剑额外造成 28 点伤害'],
  ['疾风', '普攻速度提高 22%'],
  ['回春', '每击败一敌回复 6 点生命'],
  ['金钟', '所受伤害降低 20%'],
  ['调息', '体力每秒额外恢复 4 点，横扫冷却缩短 1 秒'],
  ['破军', '普通攻击增加 5 点伤害'],
  ['长虹', '剑锋延伸 1 米，并扩大横扫角度'],
  ['天罡', '横扫伤害增加 32 点，范围扩大 1 米'],
  ['磐石', '生命上限增加 50，立即回复 50 点'],
  ['流光', '闪避冷却缩短 0.45 秒，移速提高 10%'],
].map(([name, desc], id) => ({ name, desc, id }))

// Number of wolves in each pack and total enemies per pack.
const route = [
  [[0, 3]],
  [[2, 4]],
  [
    [1, 3],
    [2, 3],
  ],
  [
    [3, 4],
    [1, 4],
  ],
  [
    [0, 5],
    [4, 4],
  ],
  [
    [2, 3],
    [3, 3],
    [1, 4],
  ],
  [
    [4, 5],
    [2, 5],
  ],
  [
    [1, 4],
    [4, 4],
    [2, 4],
  ],
  [
    [3, 5],
    [5, 5],
    [0, 4],
  ],
  [[0, 1]],
]
export class Battle {
  phase: 'fight' | 'pick' | 'lost' | 'won' = 'fight'
  floor = 1
  hero = { x: 0, z: 3, yaw: 0, hp: 150, max: 150, mp: 100, dash: 0, skill: 0 }
  enemies: Foe[] = []
  warnings: Warning[] = []
  choices: typeof cards = []
  private nextId = 1
  private pack = 0
  private swing = 0
  private combo = 0
  private invulnerable = 0
  private dodging = false
  private roll = 0
  private drift = { x: 0, z: 0 }
  private levels = cards.map(() => 0)
  private events: Effect[] = []
  private enraged = false
  private roots = 6

  private stats: ReturnType<typeof bonuses>
  constructor(relic: boolean, stats = bonuses(fresh())) {
    this.stats = stats
    if (relic) this.hero.hp = this.hero.max = 180
    this.hero.hp = this.hero.max += stats.life
    this.spawn()
  }

  private spawn() {
    const [wolves, count] = route[this.floor - 1][this.pack++]
    for (let i = 0; i < count; i++) {
      const angle = (i * 2 * Math.PI) / count
      const kind = this.floor === 10 ? 'elder' : i < wolves ? 'wolf' : 'bud'
      const hp =
        kind === 'elder'
          ? 5500
          : Math.round((104 + this.floor * 53) * (kind === 'wolf' ? 0.78 : 1))
      this.enemies.push({
        kind,
        hp,
        max: hp,
        id: this.nextId++,
        turn: 0,
        x: Math.sin(angle) * 9,
        z: -Math.cos(angle) * 9,
        yaw: angle + Math.PI,
        wait: 1 + i * 0.25,
      })
    }
  }

  private victory() {
    this.warnings = []
    if (this.pack < route[this.floor - 1].length) {
      this.spawn()
      return
    }
    if (this.floor === 10) {
      this.phase = 'won'
      return
    }
    this.phase = 'pick'
    const pool = cards.filter((c) => this.levels[c.id] < (c.id === 9 ? 2 : 3))
    for (let i = 0; i < 3; i++)
      this.choices.push(
        ...pool.splice(Math.floor(Math.random() * pool.length), 1),
      )
  }

  pick(index: number) {
    if (
      this.phase !== 'pick' ||
      !Number.isInteger(index) ||
      !this.choices[index]
    )
      return
    const id = this.choices[index].id
    this.levels[id]++
    const h = this.hero
    const extra = id === 8 ? 50 : 0
    h.max += extra
    h.hp = Math.min(h.max, h.hp + 35 + extra)
    h.mp = Math.min(100, h.mp + 50)
    h.x =
      h.yaw =
      h.skill =
      h.dash =
      this.roll =
      this.invulnerable =
      this.swing =
        0
    h.z = 3
    this.phase = 'fight'
    this.roots = 6
    this.floor++
    this.choices = []
    this.pack = 0
    this.spawn()
  }

  private strike(burst: boolean) {
    const h = this.hero,
      l = this.levels
    const nearest = this.enemies.reduce((a, b) =>
      distance(a, h) < distance(b, h) ? a : b,
    )
    h.yaw = Math.atan2(h.x - nearest.x, h.z - nearest.z)
    const r = burst ? 5.5 + l[7] : 3.15 + l[6]
    if (burst) {
      h.skill = (5 - l[4]) * (1 - cooldownReduction(this.stats.regen) / 100)
      h.mp -= 35
    } else {
      this.swing = 0.48 / (1 + this.stats.haste / 100 + l[1] * 0.22)
      this.combo++
    }
    const damage = burst
      ? 40 + this.stats.burst + l[7] * 32
      : 14 +
        this.stats.attack +
        l[5] * 5 +
        (this.combo % 3 === 0 ? this.stats.fox + 28 * l[0] : 0)
    this.events.push({
      type: burst ? 'burst' : 'slash',
      x: h.x,
      z: h.z,
      yaw: h.yaw,
      r,
    })
    for (const e of this.enemies) {
      const reach = r + (e.kind === 'elder' ? 1.3 : 0)
      if (distance(h, e) > reach) continue
      const yaw = Math.atan2(h.x - e.x, h.z - e.z)
      if (!burst && e !== nearest && Math.cos(yaw - h.yaw) < 0.12 - 0.31 * l[6])
        continue
      e.hp = Math.max(0, e.hp - damage)
      this.events.push({ type: 'hit', x: e.x, z: e.z, value: damage })
      if (!burst) h.mp = Math.min(100, h.mp + 2)
      if (!e.hp && l[2] && h.hp < h.max) {
        const value = Math.min(h.max - h.hp, 6 * l[2])
        h.hp += value
        this.events.push({ type: 'heal', x: h.x, z: h.z, value })
      }
    }
    this.enemies = this.enemies.filter((e) => e.hp)
  }

  private approach(e: Foe, dt: number) {
    if (this.warnings.some((w) => w.source === e)) return
    const h = this.hero,
      d = distance(e, h),
      boss = e.kind === 'elder',
      wolf = e.kind === 'wolf'
    const dx = (h.x - e.x) / (d || 1),
      dz = (h.z - e.z) / (d || 1)
    e.yaw = Math.atan2(-dx, -dz)
    e.wait -= dt
    if (boss && e.hp <= e.max / 2) this.enraged = true
    const reach = boss ? 3.6 : wolf ? 4 : 1.95
    if (d > (boss ? 2.5 : 1.4)) {
      const speed = boss ? (this.enraged ? 3.7 : 2.6) : wolf ? 4.2 : 2
      move(e, dx * speed * dt, dz * speed * dt)
    }
    if (e.wait > 0 || (!boss && d > reach)) return
    const warn = (p: Point, r: number, duration: number, power: number) => {
      this.warnings.push({
        x: p.x,
        z: p.z,
        r,
        left: duration,
        duration,
        power,
        source: e,
      })
    }
    e.turn++
    if (boss) {
      e.wait = this.enraged ? 0.68 : 1.15
      if (d > reach || e.turn % 2 === 0) {
        warn(h, 2.4, 1.05, 20)
        for (const s of [-1, 1])
          warn({ x: h.x + s * 3.8 * dz, z: h.z - s * 3.8 * dx }, 2, 1.05, 18)
      } else warn(e, this.enraged ? 5 : 4.4, 1.13, 24)
    } else {
      e.wait = wolf ? 1.85 : 1.6
      if (wolf) warn(h, 1.65, 0.84, 10)
      else warn(e, 2.45, 1.05, 12)
    }
  }

  step(dt: number, input: Input): Effect[] {
    if (this.phase !== 'fight' || dt <= 0) return []
    this.events = []
    const h = this.hero,
      l = this.levels
    h.mp = Math.min(100, h.mp + dt * (4 + this.stats.regen + l[4] * 4))
    h.dash = Math.max(0, h.dash - dt)
    h.skill = Math.max(0, h.skill - dt)
    this.swing = Math.max(0, this.swing - dt)
    this.invulnerable = Math.max(0, this.invulnerable - dt)
    const scale = Math.max(1, Math.hypot(input.x, input.z))
    const x = input.x / scale,
      z = input.z / scale
    if (input.dodge && !h.dash) {
      h.dash = 1.8 - 0.45 * l[9]
      this.invulnerable = 0.4
      this.dodging = true
      this.roll = 0.2
      this.drift =
        x || z ? { x, z } : { x: Math.sin(h.yaw), z: Math.cos(h.yaw) }
      this.events.push({ type: 'dash', x: h.x, z: h.z })
    }
    if (this.roll > 0) {
      const travel = 20 * Math.min(this.roll, dt)
      move(h, this.drift.x * travel, this.drift.z * travel)
      this.roll = Math.max(0, this.roll - dt)
    } else {
      const speed = (input.block ? 3 : 6) * (1 + 0.1 * l[9])
      move(h, x * speed * dt, z * speed * dt)
      if ((x || z) && this.swing < 0.18) h.yaw = Math.atan2(-x, -z)
      if (input.skill && !h.skill && h.mp >= 35) this.strike(true)
      else if (input.attack && !input.block && !this.swing) this.strike(false)
      if (!this.enemies.length) {
        this.victory()
        return this.events
      }
    }
    for (const e of this.enemies) {
      this.approach(e, dt)
      if (this.warnings.some((w) => w.source === e)) continue
      // Keep packs distinguishable without displacing already telegraphed attacks.
      for (const other of [h, ...this.enemies]) {
        if (other === e) continue
        const d = distance(e, other)
        const push = Math.min(dt * 5, (e.kind === 'elder' ? 2 : 1.2) - d)
        if (push > 0)
          move(
            e,
            d ? ((e.x - other.x) * push) / d : push,
            d ? ((e.z - other.z) * push) / d : 0,
          )
      }
    }
    // The grove itself attacks campers on later floors. Root eruptions
    // bypass a stationary guard, but a dash still has invulnerability.
    if (this.floor >= 5 && (this.roots -= dt) <= 0) {
      this.roots = this.enraged ? 6 : 9
      this.warnings.push({
        x: h.x,
        z: h.z,
        r: 2.8,
        left: 1.65,
        duration: 1.65,
        power: 22,
      })
    }
    this.warnings = this.warnings.filter((w) => {
      if (w.source && !w.source.hp) return false
      w.left -= dt
      // A wolf commits to the marked point; the player can sidestep its leap.
      if (w.source?.kind === 'wolf' && w.left < 0.16) {
        const t = Math.min(1, dt / Math.max(dt, w.left + dt))
        move(w.source, (w.x - w.source.x) * t, (w.z - w.source.z) * t)
      }
      if (w.left > 0) return true
      const slam: Effect = { type: 'slam', x: w.x, z: w.z, r: w.r }
      this.events.push(slam)
      if (distance(h, w) > w.r) return false
      if (this.invulnerable) {
        if (this.dodging) slam.defense = 'dodge'
      } else {
        this.dodging = false
        if (input.block && w.source) slam.defense = 'block'
        const value = Math.max(
          1,
          Math.round(
            w.power * (slam.defense ? 0.2 : 1) * 0.8 ** l[3],
          ),
        )
        this.invulnerable = 0.48
        h.hp = Math.max(0, h.hp - value)
        this.events.push({ type: 'hurt', x: h.x, z: h.z, value })
        if (!h.hp) this.phase = 'lost'
      }
      return false
    })
    return this.events
  }
}
