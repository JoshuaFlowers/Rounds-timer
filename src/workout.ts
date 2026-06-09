export type PhaseType = 'work' | 'rest' | 'bursts' | 'done'

export interface WorkoutStep {
  sectionIndex: number
  sectionName: string
  sectionColor: string
  round: number
  totalRounds: number
  phase: PhaseType
  duration: number // seconds, 0 = manual advance (bursts)
  label: string
}

const SECTIONS = [
  { name: '3×3 MIN',      color: '#f97316', rounds: 3, work: 180, rest: 60  },
  { name: '4×1 MIN',      color: '#eab308', rounds: 4, work: 60,  rest: 60  },
  { name: 'MOVE BURSTS',  color: '#a855f7', rounds: 1, work: 0,   rest: 0   }, // manual
  { name: '5×30 SEC',     color: '#22c55e', rounds: 5, work: 30,  rest: 30  },
]

export function buildSteps(burstCount: number): WorkoutStep[] {
  const steps: WorkoutStep[] = []

  SECTIONS.forEach((sec, si) => {
    if (sec.name === 'MOVE BURSTS') {
      steps.push({
        sectionIndex: si,
        sectionName: sec.name,
        sectionColor: sec.color,
        round: 1,
        totalRounds: burstCount,
        phase: 'bursts',
        duration: 0,
        label: `Do ${burstCount} explosive move bursts`,
      })
      return
    }

    for (let r = 1; r <= sec.rounds; r++) {
      steps.push({
        sectionIndex: si,
        sectionName: sec.name,
        sectionColor: sec.color,
        round: r,
        totalRounds: sec.rounds,
        phase: 'work',
        duration: sec.work,
        label: 'WORK',
      })
      // No rest after last round of last section
      const isLastSection = si === SECTIONS.length - 1
      const isLastRound = r === sec.rounds
      if (!(isLastSection && isLastRound)) {
        steps.push({
          sectionIndex: si,
          sectionName: sec.name,
          sectionColor: sec.color,
          round: r,
          totalRounds: sec.rounds,
          phase: 'rest',
          duration: sec.rest,
          label: 'REST',
        })
      }
    }
  })

  steps.push({
    sectionIndex: SECTIONS.length,
    sectionName: 'DONE',
    sectionColor: '#64748b',
    round: 1,
    totalRounds: 1,
    phase: 'done',
    duration: 0,
    label: 'Workout complete!',
  })

  return steps
}

export { SECTIONS }
