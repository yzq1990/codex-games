// 《三界初醒》. Each line is two measures in 4/4. One cell is an eighth note.
// D major pentatonic: lower octave 12356, middle defab, upper DEFAB.
// A dash sustains the previous pitch and a dot leaves a rest.
const music = {
  title: {
    bpm: 69,
    bass: 'dbaaddbedbafbead',
    lines: [
      'd--- ..ef a--- --..', 'b--a f-e- d--- ..5-',
      'd-e- f--a b--- D-ba', 'f--- --e- e--- ....',
      '..5- d-fe d--- 6-5-', 'a--- D-E- F--- E-D-',
      'b--a f-e- d-f- e--d', '6--- 5-e- d--- ----',
    ],
  },
  sky: {
    bpm: 78,
    bass: 'dadebfeddbafbedd',
    lines: [
      '.... d-ef a-D- --..', 'E--- D--b a--- ...a',
      'b--D E-F- E--- D-ba', 'f--a b-a- d--- ....',
      'd-e- f-a- D--- --ba', 'a--- ..ef a-b- D-E-',
      'F--- E--D b-a- f--e', 'd--- ..5- d--- ....',
    ],
  },
  surface: {
    bpm: 86,
    bass: 'dbedadbadbafbead',
    lines: [
      '5-da f--- e-d- 6-5-', '6--d e-fe d--- ..d-',
      'e-fa f--e d-6- 5--6', 'd--e f-ed e--- ....',
      'd--f a--f b--D b-a-', 'a-e- f--a d--e f-..',
      'b--a f-ba f-de 6--d', 'e--f e-d- d--- ....',
    ],
  },
  depths: {
    bpm: 59,
    bass: 'bebdfbeabefbebab',
    lines: [
      '6--- .... d--e ....', 'f--- --e- d--- ....',
      '..3- 5-6- ...d 6-5-', '2--- .... 5--- ....',
      '.... b--- a--f e---', 'f--- ..5- 6--- --..',
      'd-e- f--- e--- ..d-', '5--- ..2- 6--- ....',
    ],
  },
  battle: {
    bpm: 119,
    bass: 'bbadbfedbfaddbeb',
    lines: [
      '6-.6 d-6- ..6- d-ef', 'a--- f-e- d--- ....',
      'b--a f-ab a-f- e-d-', 'e--f e-d- 5--- ..56',
      'b-.b D-b- F--- E-D-', 'a--- ba-f d--e f--a',
      'D--- a--f b--a f-ed', 'e--- d-e- 6--- ....',
    ],
  },
  ending: {
    bpm: 65,
    bass: 'dbaedefababedadd',
    lines: [
      'd--- ..ef a--- --..', 'b--D E--D a--- ....',
      'f-ed e--- d--- ..6-', '5-d- f--a b--- --..',
      'D--- E-F- E--- D-ba', 'b--a f--e d--- ..5-',
      'd-e- f--a D--- ba-f', 'e--d d--- ---- ....',
    ],
  },
} as const
export type SoundScene = keyof typeof music
export type Cue =
  | 'select' | 'pickup' | 'quest' | 'step' | 'jump' | 'land'
  | 'portal' | 'shop' | 'breakthrough' | 'victory'

const degrees = '12356defabDEFAB'
const pitches = [0, 2, 4, 7, 9]
function pitch(letter: string) {
  const i = degrees.indexOf(letter)
  return 146.8324 * 2 ** (Math.floor(i / 5) + pitches[i % 5] / 12)
}

// The combat effects have their own short-lived context. Both share this mixer.
let effectsVolume = 1
let mute: boolean | undefined
const buses = new Set<GainNode>()
const clamp = (x: number) => Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0
export function isMuted() {
  if (mute === undefined) {
    mute = false
    try { mute = localStorage.getItem('skylands.mute') === '1' } catch {}
  }
  return mute
}
export function setEffectsVolume(value: number) {
  effectsVolume = clamp(value)
  for (const bus of buses)
    bus.gain.setTargetAtTime(isMuted() ? 0 : effectsVolume, bus.context.currentTime, 0.012)
}
export function effectOutput(context: AudioContext) {
  const bus = context.createGain()
  bus.gain.value = isMuted() ? 0 : effectsVolume
  bus.connect(context.destination)
  buses.add(bus)
  return {
    bus,
    release() {
      buses.delete(bus)
      bus.disconnect()
    },
  }
}
function setMuted(value: boolean) {
  if (value === isMuted()) return
  mute = value
  try { localStorage.setItem('skylands.mute', value ? '1' : '0') } catch {}
  setEffectsVolume(effectsVolume)
}
export function toggleMute() {
  setMuted(!isMuted())
  window.dispatchEvent(new CustomEvent('skylands-mute', { detail: isMuted() }))
  return isMuted()
}

type Instrument = 'flute' | 'silk' | 'strings' | 'bell' | 'drum'

function instruments(ctx: AudioContext) {
  const wave = (partials: number[]) => ctx.createPeriodicWave(
    new Float32Array(partials.length + 1), new Float32Array([0, ...partials]),
  )
  const waves = {
    flute: wave([1, .23, .08, .028, .016]),
    silk: wave([1, .48, .31, .17, .06, .14, .035, .04]),
    strings: wave([1, .39, .15, .06]),
    bell: wave([1, .14, .03, .3, .08, .02, .045]),
    drum: wave([1, .26, .24, .06]),
  }
  // Local noise avoids altering the random stream used by drops or upgrades.
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
  const samples = noise.getChannelData(0)
  let seed = 7321
  for (let i = 0; i < samples.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    samples[i] = seed / 2147483648 - 1
  }
  function note(out: AudioNode, voice: Instrument, hz: number, at: number,
                duration: number, volume: number, pan = 0, from = hz) {
    const source = ctx.createOscillator()
    const amp = ctx.createGain()
    const side = ctx.createStereoPanner()
    side.pan.value = pan
    source.setPeriodicWave(waves[voice])
    const release = at + duration
    const bowed = voice === 'strings'
    const breath = voice === 'flute'
    const strike = Math.min(duration * .28, bowed ? .82 : breath ? .095 : .005)
    source.frequency.setValueAtTime(from, at)
    source.frequency.exponentialRampToValueAtTime(hz, at + Math.min(duration * .3, .085))
    if (breath && duration > .46) {
      // A small dip into the note, then a breath vibrato at the end of the phrase.
      source.detune.setValueAtTime(-32, at)
      source.detune.linearRampToValueAtTime(0, at + .084)
      for (let i = 0; i < duration - .26; i += .095)
        source.detune.linearRampToValueAtTime(
          Math.min(9, i * 16) * (Math.round(i / .095) % 2 ? 1 : -1),
          at + .26 + i,
        )
    }
    amp.gain.setValueAtTime(0, at)
    amp.gain.linearRampToValueAtTime(volume, at + strike)
    if (breath || bowed) {
      amp.gain.linearRampToValueAtTime(volume * .68, at + duration * (bowed ? .58 : .79))
      amp.gain.linearRampToValueAtTime(0, release)
    } else {
      amp.gain.exponentialRampToValueAtTime(.00002, release)
    }
    source.connect(amp).connect(side).connect(out)
    source.start(at)
    source.stop(release)
    source.onended = () => {
      source.disconnect()
      amp.disconnect()
      side.disconnect()
    }
  }
  return { note, noise }
}

type Kit = ReturnType<typeof instruments>

// Forest stream, whistling stone chambers and a higher dry wind above the clouds.
function ambience(ctx: AudioContext, output: AudioNode, noise: AudioBuffer, id: SoundScene) {
  const stream = id === 'surface'
  const source = ctx.createBufferSource()
  source.buffer = noise
  source.loop = true
  const air = ctx.createBiquadFilter()
  air.type = 'bandpass'
  air.frequency.value = stream ? 970 : id === 'depths' ? 175 : 420
  air.Q.value = stream ? .55 : 1.15
  const lfo = ctx.createOscillator(), span = ctx.createGain()
  lfo.frequency.value = stream ? .19 : .082
  span.gain.value = air.frequency.value * .42
  lfo.connect(span).connect(air.frequency)
  const level = ctx.createGain()
  level.gain.value = stream ? .026 : .04
  source.connect(air).connect(level).connect(output)
  source.start()
  lfo.start()
  return (at: number) => {
    lfo.stop(at)
    source.stop(at)
  }
}

const harmony: Record<string, string> = {
  d: '15df', e: '26ef', f: '36fa', a: '5eab', b: '63df',
}

function playScene(
  ctx: AudioContext,
  kit: Kit,
  out: AudioNode,
  id: SoundScene,
  start = 0,
) {
  const track = music[id]
  const melody = track.lines.join('').replaceAll(' ', '')
  const beat = 30 / track.bpm
  const fight = id === 'battle', cave = id === 'depths'
  const gain = ctx.createGain()
  gain.gain.value = 0
  gain.gain.linearRampToValueAtTime(1, ctx.currentTime + .6)
  gain.connect(out)
  // A single soft reflection leaves space between notes, without a feedback loop.
  const hall = ctx.createDelay()
  hall.delayTime.value = beat * 1.45
  const wet = ctx.createGain()
  wet.gain.value = cave ? .33 : fight ? .065 : .15
  const voices = ctx.createGain()
  voices.connect(gain)
  voices.connect(hall).connect(wet).connect(gain)
  const wind = fight ? undefined : ambience(ctx, gain, kit.noise, id)
  const note = kit.note
  function bar(index: number, at: number) {
    const n = index % melody.length
    const cycle = Math.floor(index / melody.length)
    const measure = Math.floor(n / 8)
    const tick = n % 8
    const chord = harmony[track.bass[measure]]
    const root = pitch(chord[0]) / 2
    if (!tick || index === start) {
      note(voices, 'strings', root, at, beat * (10 - tick), .045)
      note(voices, 'strings', pitch(chord[1]) * .999, at + .045, beat * (9 - tick), .018, .26)
    }
    if (fight) {
      if (tick === 0 || tick === 4 || (tick === 7 && measure % 2)) {
        note(gain, 'drum', 76, at, .42, tick ? .058 : .1, -.1, 182)
      }
      const pattern = measure % 4 === 3 ? '0210.121' : '0.102.1.'
      const digit = pattern[tick]
      if (digit !== '.') note(voices, 'silk', pitch(chord[+digit]), at, .52, .062, -.32)
    } else {
      const harp = cave ? '0....1..' : id === 'surface' ? '0.12.31.' :
        (cycle + measure) % 2 ? '0..2.1..' : '0.1.2..3'
      if (harp[tick] !== '.') {
        const hz = pitch(chord[+harp[tick]])
        note(voices, 'silk', hz, at, cave ? 2.8 : 1.8, tick ? .039 : .062, -.34, hz * 1.023)
      }
      if (tick === 6 && (measure + cycle) % 4 === 1)
        note(voices, 'bell', pitch(chord[2]) * 2, at, 2.7, .022, .55)
    }
    const tone = melody[n]
    if (tone === '-' || tone === '.') return
    let hold = 1
    while (melody[n + hold] === '-') hold++
    const hz = pitch(tone)
    const pluck = (measure >= 8) !== !!(cycle % 2)
    const flute = (id === 'surface' || cave) ? pluck : !pluck
    if (flute || id === 'ending') {
      note(voices, 'flute', hz, at, beat * hold * .97, .048, .18)
    } else {
      note(voices, 'silk', hz, at, .52 + beat * hold, .089, .19, hz * .975)
    }
    if (hold >= 4 && (id === 'ending' || (measure + cycle) % 3 === 1))
      note(voices, 'silk', hz / 2, at + .064, beat * hold + .8, .07, -.16)
  }

  // Schedule against the audio clock, not the render clock. A stalled frame
  // leaves a short breath instead of flushing a backlog of notes at once.
  let index = start
  let next = ctx.currentTime + .04
  function fill() {
    const now = ctx.currentTime
    if (next < now) next = now + .018
    while (next < now + .25) {
      bar(index++, next)
      next += beat
    }
  }
  fill()
  const timer = window.setInterval(fill, 90)
  return () => {
    window.clearInterval(timer)
    const now = ctx.currentTime
    if (gain.gain.cancelAndHoldAtTime) gain.gain.cancelAndHoldAtTime(now)
    else gain.gain.cancelScheduledValues(now)
    gain.gain.linearRampToValueAtTime(0, now + .25)
    wind?.(now + .26)
    // Keep the transport when paused, excluding a note queued ahead of time.
    return Math.max(start, index - Number(next - beat > now))
  }
}

function playCue(ctx: AudioContext, kit: Kit, output: AudioNode, id: Cue, foot: number) {
  const now = ctx.currentTime
  const notes = (line: string, spacing: number, voice: Instrument, level: number) => {
    for (const [i, letter] of [...line].entries()) {
      kit.note(output, voice, pitch(letter), now + spacing * i,
        .9 + spacing * (line.length - i), level, i % 2 ? .17 : -.17)
    }
  }
  switch (id) {
    case 'step':
      kit.note(output, 'drum', 93 + foot * 6, now, .12, .035, foot * .12, 163)
      break
    case 'jump':
      kit.note(output, 'silk', 260, now, .23, .039, 0, 105)
      break
    case 'land':
      kit.note(output, 'drum', 76, now, .23, .071, 0, 144)
      break
    case 'select':
      kit.note(output, 'silk', 440, now, .21, .044, 0, 452)
      break
    case 'pickup':
      notes('aD', .08, 'bell', .061)
      break
    case 'shop':
      notes('fDa', .076, 'silk', .08)
      break
    case 'quest':
      notes('5dfa', .13, 'silk', .099)
      break
    case 'portal':
      notes('15dfaD', .108, 'bell', .064)
      kit.note(output, 'strings', 146.83, now, 2.6, .074, -.19)
      break
    case 'breakthrough':
      notes('15dfaDEF', .093, 'silk', .097)
      kit.note(output, 'flute', pitch('D'), now + .8, 1.8, .052, .22)
      break
    case 'victory':
      notes('1dafaD', .12, 'silk', .095)
      notes('aFD', .25, 'bell', .067)
      break
  }
}

function mixer(ctx: AudioContext) {
  const kit = instruments(ctx)
  const effects = effectOutput(ctx)
  const bed = ctx.createGain()
  bed.gain.value = 0
  bed.connect(ctx.destination)
  let active: SoundScene | undefined
  let stop: (() => number) | undefined
  const positions = new Map<SoundScene, number>()
  let foot = 1
  const last = new Map<Cue, number>()
  return {
    ctx,
    mix(id: SoundScene, level: number) {
      bed.gain.setTargetAtTime(level, ctx.currentTime, .022)
      const target = level && ctx.state === 'running' ? id : undefined
      if (target === active) return
      if (active && stop) positions.set(active, stop())
      stop = target && playScene(ctx, kit, bed, target, positions.get(target))
      active = target
    },
    cue(id: Cue) {
      const delay = id === 'step' ? .31 : id === 'select' ? .065 : .14
      if (ctx.currentTime - (last.get(id) ?? -1) < delay) return
      last.set(id, ctx.currentTime)
      if (id === 'step') foot = -foot
      playCue(ctx, kit, effects.bus, id, foot)
    },
    release() {
      ctx.onstatechange = null
      stop?.()
      effects.release()
      bed.disconnect()
      void ctx.close().catch(() => {})
    },
  }
}

export function createScore() {
  let id: SoundScene = 'title', disposed = false, paused = false
  let musicLevel = .65, effectLevel = .82
  let output: ReturnType<typeof mixer> | undefined
  function sync() {
    if (disposed) return
    setEffectsVolume(paused ? 0 : effectLevel)
    output?.mix(id, isMuted() || paused ? 0 : musicLevel)
  }
  function unlock() {
    if (disposed || paused || isMuted() || !window.AudioContext) return
    if (output?.ctx.state === 'running') return
    let context: AudioContext | undefined
    try {
      if (!output) {
        context = new AudioContext()
        output = mixer(context)
        context.onstatechange = sync
      }
      if (output.ctx.state !== 'running') void output.ctx.resume().catch(() => {})
      sync()
    } catch {
      // The game remains usable when the platform denies an audio context.
      if (!output && context) void context.close().catch(() => {})
    }
  }
  function onMute() {
    sync()
    if (!isMuted()) unlock()
  }
  window.addEventListener('skylands-mute', onMute)
  return {
    unlock,
    scene(next: SoundScene) {
      if (id === next) return
      id = next
      sync()
    },
    volume(music: number, effects: number, muted: boolean) {
      if (disposed) return
      musicLevel = clamp(music)
      effectLevel = clamp(effects)
      setMuted(muted)
      sync()
    },
    pause(value: boolean) {
      if (paused === value) return
      paused = value
      sync()
    },
    cue(name: Cue) {
      if (!paused && !isMuted() && effectsVolume && output?.ctx.state === 'running')
        output.cue(name)
    },
    dispose() {
      if (disposed) return
      disposed = true
      window.removeEventListener('skylands-mute', onMute)
      output?.release()
      output = undefined
    },
  }
}
