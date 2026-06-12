import type { WrongAnswerRecord } from '../types'
import { submitWrongAnswer } from '../api/quiz'

export interface WrongAnswerReporter {
  report: (sessionId: string, record: WrongAnswerRecord) => Promise<void>
  reset: () => void
  isReported: (questionId: string) => boolean
  getReportedCount: () => number
}

export function createWrongAnswerReporter(): WrongAnswerReporter {
  const reportedQuestionIds = new Set<string>()

  async function report(sessionId: string, record: WrongAnswerRecord): Promise<void> {
    if (reportedQuestionIds.has(record.questionId)) {
      return
    }
    reportedQuestionIds.add(record.questionId)
    try {
      await submitWrongAnswer(sessionId, record)
    } catch (e) {
      console.error('Failed to report wrong answer:', e)
    }
  }

  function reset(): void {
    reportedQuestionIds.clear()
  }

  function isReported(questionId: string): boolean {
    return reportedQuestionIds.has(questionId)
  }

  function getReportedCount(): number {
    return reportedQuestionIds.size
  }

  return {
    report,
    reset,
    isReported,
    getReportedCount
  }
}
