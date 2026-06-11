import type { JourneyStep } from './types'

export function getJourneyProgress(steps: JourneyStep[]): number {
  if (steps.length === 0) return 0

  const completed = steps.filter((step) => step.status === 'completed').length
  return Math.round((completed / steps.length) * 100)
}

export function getNextJourneyStep(
  steps: JourneyStep[],
): JourneyStep | undefined {
  return (
    steps.find((step) => step.status === 'current') ??
    steps.find((step) => step.status === 'upcoming')
  )
}
