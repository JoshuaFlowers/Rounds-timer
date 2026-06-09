let ctx: AudioContext | null = null

function getCtx(): AudioContext {
  if (!ctx) ctx = new AudioContext()
  return ctx
}

function beep(freq: number, duration: number, gain = 0.4) {
  try {
    const ac = getCtx()
    const osc = ac.createOscillator()
    const vol = ac.createGain()
    osc.connect(vol)
    vol.connect(ac.destination)
    osc.frequency.value = freq
    osc.type = 'sine'
    vol.gain.setValueAtTime(gain, ac.currentTime)
    vol.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration)
    osc.start(ac.currentTime)
    osc.stop(ac.currentTime + duration)
  } catch {}
}

export function beepStart() {
  beep(880, 0.15)
  setTimeout(() => beep(880, 0.15), 180)
  setTimeout(() => beep(1320, 0.3), 360)
}

export function beepRest() {
  beep(440, 0.4)
}

export function beepCountdown() {
  beep(660, 0.1, 0.25)
}

export function beepDone() {
  beep(880, 0.2)
  setTimeout(() => beep(1100, 0.2), 220)
  setTimeout(() => beep(1320, 0.5), 440)
}

export function resumeAudio() {
  try { getCtx().resume() } catch {}
}
