import { useState, useEffect, useRef, useCallback } from 'react'
import { buildSteps, WorkoutStep } from './workout'
import { beepStart, beepRest, beepCountdown, beepDone, resumeAudio } from './audio'

type Screen = 'home' | 'timer' | 'done'

export default function App() {
  const [screen, setScreen] = useState<Screen>('home')
  const [burstCount, setBurstCount] = useState(4)
  const [steps, setSteps] = useState<WorkoutStep[]>([])
  const [stepIdx, setStepIdx] = useState(0)
  const [timeLeft, setTimeLeft] = useState(0)
  const [running, setRunning] = useState(false)
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const step = steps[stepIdx]

  const clearTick = () => {
    if (tickRef.current) { clearInterval(tickRef.current); tickRef.current = null }
  }

  const advance = useCallback((idx: number, stps: WorkoutStep[]) => {
    const next = stps[idx]
    if (!next) return
    if (next.phase === 'done') {
      setStepIdx(idx)
      setRunning(false)
      setScreen('done')
      beepDone()
      return
    }
    setStepIdx(idx)
    if (next.phase !== 'bursts') {
      setTimeLeft(next.duration)
    }
  }, [])

  const startWorkout = () => {
    resumeAudio()
    const stps = buildSteps(burstCount)
    setSteps(stps)
    setStepIdx(0)
    setTimeLeft(stps[0].duration)
    setRunning(false)
    setScreen('timer')
  }

  // Tick
  useEffect(() => {
    if (!running || !step || step.phase === 'bursts' || step.phase === 'done') {
      clearTick()
      return
    }
    clearTick()
    tickRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 3 && t > 1) beepCountdown()
        if (t <= 1) {
          // advance
          setStepIdx(prev => {
            const nextIdx = prev + 1
            const next = steps[nextIdx]
            if (!next) return prev
            if (next.phase === 'done') {
              setRunning(false)
              setScreen('done')
              beepDone()
              return nextIdx
            }
            if (next.phase === 'work') beepStart()
            else if (next.phase === 'rest') beepRest()
            else if (next.phase === 'bursts') {
              clearTick()
              setRunning(false)
            }
            return nextIdx
          })
          return 0
        }
        return t - 1
      })
    }, 1000)
    return clearTick
  }, [running, step?.phase, steps])

  // Update timeLeft when stepIdx changes (and not counting down)
  useEffect(() => {
    if (!step) return
    if (step.phase === 'bursts' || step.phase === 'done') return
    setTimeLeft(step.duration)
  }, [stepIdx])

  const toggleRunning = () => {
    resumeAudio()
    if (!running && step?.phase === 'work') beepStart()
    setRunning(r => !r)
  }

  const skipStep = () => {
    clearTick()
    setRunning(false)
    advance(stepIdx + 1, steps)
  }

  const resetWorkout = () => {
    clearTick()
    setRunning(false)
    setScreen('home')
  }

  const completeBursts = () => {
    advance(stepIdx + 1, steps)
    setRunning(true)
    // beep start for next section
    const next = steps[stepIdx + 1]
    if (next?.phase === 'work') beepStart()
  }

  if (screen === 'home') {
    return <HomeScreen burstCount={burstCount} setBurstCount={setBurstCount} onStart={startWorkout} />
  }

  if (screen === 'done') {
    return <DoneScreen onReset={resetWorkout} />
  }

  if (!step) return null

  return (
    <TimerScreen
      step={step}
      timeLeft={timeLeft}
      running={running}
      stepIdx={stepIdx}
      totalSteps={steps.length - 1}
      onToggle={toggleRunning}
      onSkip={skipStep}
      onReset={resetWorkout}
      onCompleteBursts={completeBursts}
    />
  )
}

// ─── Home Screen ─────────────────────────────────────────────────────────────

function HomeScreen({
  burstCount,
  setBurstCount,
  onStart,
}: {
  burstCount: number
  setBurstCount: (n: number) => void
  onStart: () => void
}) {
  const sections = [
    { label: '3 × 3 MIN', sub: '1 min rest', color: '#f97316' },
    { label: '4 × 1 MIN', sub: '1 min rest', color: '#eab308' },
    { label: `MOVE BURSTS`, sub: `${burstCount} explosive moves`, color: '#a855f7', isBursts: true },
    { label: '5 × 30 SEC', sub: '30 sec rest', color: '#22c55e' },
  ]

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center px-4 py-safe">
      <div className="w-full max-w-sm pt-12 pb-8">
        <h1 className="text-4xl font-black tracking-tight text-center mb-1">ROUNDS</h1>
        <p className="text-slate-500 text-center text-sm mb-8">Interval Timer</p>

        <div className="space-y-3 mb-8">
          {sections.map((s, i) => (
            <div
              key={i}
              className="rounded-2xl p-4 flex items-center justify-between"
              style={{ background: s.color + '18', borderLeft: `4px solid ${s.color}` }}
            >
              <div>
                <div className="font-bold text-lg" style={{ color: s.color }}>{s.label}</div>
                <div className="text-slate-400 text-sm">{s.sub}</div>
              </div>
              {s.isBursts && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setBurstCount(Math.max(3, burstCount - 1))}
                    className="w-8 h-8 rounded-full bg-slate-800 text-white font-bold flex items-center justify-center text-lg active:scale-90 transition-transform"
                  >−</button>
                  <span className="w-5 text-center font-bold text-white">{burstCount}</span>
                  <button
                    onClick={() => setBurstCount(Math.min(5, burstCount + 1))}
                    className="w-8 h-8 rounded-full bg-slate-800 text-white font-bold flex items-center justify-center text-lg active:scale-90 transition-transform"
                  >+</button>
                </div>
              )}
            </div>
          ))}
        </div>

        <button
          onClick={onStart}
          className="w-full py-5 rounded-2xl text-xl font-black tracking-widest bg-orange-500 active:bg-orange-600 active:scale-95 transition-all"
        >
          START
        </button>

        <p className="text-slate-600 text-xs text-center mt-6">
          Total: ~{Math.round((3*3 + 3 + 4*1 + 4 + 0.5 + 5*0.5 + 5*0.5) + 2)} min
        </p>
      </div>
    </div>
  )
}

// ─── Timer Screen ─────────────────────────────────────────────────────────────

function fmt(s: number) {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return m > 0 ? `${m}:${sec.toString().padStart(2, '0')}` : `${sec}`
}

function TimerScreen({
  step,
  timeLeft,
  running,
  stepIdx,
  totalSteps,
  onToggle,
  onSkip,
  onReset,
  onCompleteBursts,
}: {
  step: WorkoutStep
  timeLeft: number
  running: boolean
  stepIdx: number
  totalSteps: number
  onToggle: () => void
  onSkip: () => void
  onReset: () => void
  onCompleteBursts: () => void
}) {
  const progress = step.duration > 0 ? (step.duration - timeLeft) / step.duration : 0
  const isBursts = step.phase === 'bursts'
  const isRest = step.phase === 'rest'
  const color = step.sectionColor

  const circumference = 2 * Math.PI * 110
  const offset = circumference * (1 - progress)

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-between px-4 py-safe">
      {/* Header */}
      <div className="w-full max-w-sm pt-8 flex items-center justify-between">
        <button onClick={onReset} className="text-slate-500 active:text-white transition-colors p-2">
          ✕
        </button>
        <div className="text-center">
          <div className="font-black text-sm tracking-widest" style={{ color }}>
            {step.sectionName}
          </div>
          {!isBursts && (
            <div className="text-slate-500 text-xs mt-0.5">
              ROUND {step.round} / {step.totalRounds}
            </div>
          )}
        </div>
        <button onClick={onSkip} className="text-slate-500 active:text-white transition-colors p-2 text-sm">
          SKIP
        </button>
      </div>

      {/* Progress bar */}
      <div className="w-full max-w-sm">
        <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-none"
            style={{ width: `${(stepIdx / totalSteps) * 100}%`, background: color }}
          />
        </div>
      </div>

      {/* Main display */}
      <div className="flex-1 flex flex-col items-center justify-center">
        {isBursts ? (
          <BurstDisplay step={step} color={color} onComplete={onCompleteBursts} />
        ) : (
          <CircleTimer
            timeLeft={timeLeft}
            progress={progress}
            color={isRest ? '#64748b' : color}
            label={step.label}
            circumference={circumference}
            offset={offset}
          />
        )}
      </div>

      {/* Controls */}
      {!isBursts && (
        <div className="w-full max-w-sm pb-12 flex flex-col items-center gap-4">
          <button
            onClick={onToggle}
            className="w-24 h-24 rounded-full flex items-center justify-center text-4xl font-bold active:scale-90 transition-transform shadow-lg"
            style={{ background: isRest ? '#334155' : color }}
          >
            {running ? '⏸' : '▶'}
          </button>
        </div>
      )}
    </div>
  )
}

function CircleTimer({
  timeLeft,
  color,
  label,
  circumference,
  offset,
}: {
  timeLeft: number
  progress: number
  color: string
  label: string
  circumference: number
  offset: number
}) {
  return (
    <div className="relative flex items-center justify-center">
      <svg width="260" height="260" className="-rotate-90">
        <circle cx="130" cy="130" r="110" fill="none" stroke="#1e293b" strokeWidth="12" />
        <circle
          cx="130" cy="130" r="110"
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.9s linear, stroke 0.3s' }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <div className="text-7xl font-black tabular-nums" style={{ color }}>
          {fmt(timeLeft)}
        </div>
        <div className="text-slate-400 text-sm font-bold tracking-widest mt-1">{label}</div>
      </div>
    </div>
  )
}

function BurstDisplay({
  step,
  color,
  onComplete,
}: {
  step: WorkoutStep
  color: string
  onComplete: () => void
}) {
  const [done, setDone] = useState(0)
  const total = step.totalRounds

  const tap = () => {
    const next = done + 1
    setDone(next)
    if (next >= total) {
      setTimeout(onComplete, 300)
    }
  }

  return (
    <div className="flex flex-col items-center gap-8">
      <div className="text-center">
        <div className="text-2xl font-black tracking-widest" style={{ color }}>MOVE BURSTS</div>
        <div className="text-slate-400 text-sm mt-1">Tap for each explosive burst</div>
      </div>

      <div className="flex gap-3">
        {Array.from({ length: total }).map((_, i) => (
          <div
            key={i}
            className="w-12 h-12 rounded-full flex items-center justify-center text-xl font-black transition-all duration-200"
            style={{
              background: i < done ? color : '#1e293b',
              color: i < done ? '#fff' : '#475569',
              transform: i === done - 1 ? 'scale(1.15)' : 'scale(1)',
            }}
          >
            {i < done ? '✓' : i + 1}
          </div>
        ))}
      </div>

      <button
        onClick={tap}
        disabled={done >= total}
        className="w-36 h-36 rounded-full flex items-center justify-center text-2xl font-black tracking-wide active:scale-90 transition-transform disabled:opacity-40"
        style={{ background: color }}
      >
        BURST!
      </button>
    </div>
  )
}

// ─── Done Screen ──────────────────────────────────────────────────────────────

function DoneScreen({ onReset }: { onReset: () => void }) {
  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center px-4">
      <div className="text-6xl mb-4">🏆</div>
      <h2 className="text-4xl font-black tracking-tight mb-2">DONE!</h2>
      <p className="text-slate-400 mb-12">Workout complete. Great work!</p>
      <button
        onClick={onReset}
        className="px-10 py-4 rounded-2xl bg-orange-500 text-xl font-black tracking-widest active:scale-95 transition-transform"
      >
        NEW WORKOUT
      </button>
    </div>
  )
}
