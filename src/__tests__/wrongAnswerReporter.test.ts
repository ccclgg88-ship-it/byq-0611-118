import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createWrongAnswerReporter } from '../services/wrongAnswerReporter'
import type { WrongAnswerRecord } from '../types'

vi.mock('../api/quiz', () => ({
  submitWrongAnswer: vi.fn().mockResolvedValue({ success: true, deduplicated: false })
}))

import { submitWrongAnswer } from '../api/quiz'

const mockRecord: WrongAnswerRecord = {
  questionId: 'q1',
  question: '测试题目',
  userAnswer: 1,
  correctAnswer: 0,
  options: ['A', 'B', 'C', 'D'],
  explanation: '解释',
  category: 'test'
}

const mockRecord2: WrongAnswerRecord = {
  questionId: 'q2',
  question: '测试题目2',
  userAnswer: 2,
  correctAnswer: 1,
  options: ['A', 'B', 'C', 'D'],
  explanation: '解释2',
  category: 'test2'
}

describe('createWrongAnswerReporter', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('creates a reporter with empty reported set', () => {
    const reporter = createWrongAnswerReporter()
    expect(reporter.getReportedCount()).toBe(0)
    expect(reporter.isReported('q1')).toBe(false)
  })

  it('reports a wrong answer successfully', async () => {
    const reporter = createWrongAnswerReporter()
    await reporter.report('session_1', mockRecord)

    expect(submitWrongAnswer).toHaveBeenCalledTimes(1)
    expect(submitWrongAnswer).toHaveBeenCalledWith('session_1', mockRecord)
    expect(reporter.isReported('q1')).toBe(true)
    expect(reporter.getReportedCount()).toBe(1)
  })

  it('deduplicates reports for the same questionId', async () => {
    const reporter = createWrongAnswerReporter()
    await reporter.report('session_1', mockRecord)
    await reporter.report('session_1', mockRecord)
    await reporter.report('session_1', { ...mockRecord, userAnswer: 2 })

    expect(submitWrongAnswer).toHaveBeenCalledTimes(1)
    expect(reporter.isReported('q1')).toBe(true)
    expect(reporter.getReportedCount()).toBe(1)
  })

  it('reports different questions independently', async () => {
    const reporter = createWrongAnswerReporter()
    await reporter.report('session_1', mockRecord)
    await reporter.report('session_1', mockRecord2)

    expect(submitWrongAnswer).toHaveBeenCalledTimes(2)
    expect(submitWrongAnswer).toHaveBeenNthCalledWith(1, 'session_1', mockRecord)
    expect(submitWrongAnswer).toHaveBeenNthCalledWith(2, 'session_1', mockRecord2)
    expect(reporter.isReported('q1')).toBe(true)
    expect(reporter.isReported('q2')).toBe(true)
    expect(reporter.getReportedCount()).toBe(2)
  })

  it('uses different sessionId for each report call', async () => {
    const reporter = createWrongAnswerReporter()
    await reporter.report('session_A', mockRecord)
    await reporter.report('session_B', mockRecord2)

    expect(submitWrongAnswer).toHaveBeenNthCalledWith(1, 'session_A', mockRecord)
    expect(submitWrongAnswer).toHaveBeenNthCalledWith(2, 'session_B', mockRecord2)
  })

  it('reset clears the reported set', async () => {
    const reporter = createWrongAnswerReporter()
    await reporter.report('session_1', mockRecord)
    await reporter.report('session_1', mockRecord2)
    expect(reporter.getReportedCount()).toBe(2)

    reporter.reset()
    expect(reporter.getReportedCount()).toBe(0)
    expect(reporter.isReported('q1')).toBe(false)
    expect(reporter.isReported('q2')).toBe(false)
  })

  it('can re-report after reset', async () => {
    const reporter = createWrongAnswerReporter()
    await reporter.report('session_1', mockRecord)
    expect(submitWrongAnswer).toHaveBeenCalledTimes(1)

    reporter.reset()
    await reporter.report('session_2', mockRecord)
    expect(submitWrongAnswer).toHaveBeenCalledTimes(2)
  })

  it('handles submitWrongAnswer error gracefully', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    ;(submitWrongAnswer as any).mockRejectedValueOnce(new Error('Network error'))

    const reporter = createWrongAnswerReporter()
    await expect(reporter.report('session_1', mockRecord)).resolves.not.toThrow()

    expect(consoleErrorSpy).toHaveBeenCalledWith('Failed to report wrong answer:', expect.any(Error))
    expect(reporter.isReported('q1')).toBe(true)
    expect(reporter.getReportedCount()).toBe(1)

    consoleErrorSpy.mockRestore()
  })

  it('does not submit on error retry (still marked as reported)', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    ;(submitWrongAnswer as any).mockRejectedValueOnce(new Error('Network error'))

    const reporter = createWrongAnswerReporter()
    await reporter.report('session_1', mockRecord)
    await reporter.report('session_1', mockRecord)

    expect(submitWrongAnswer).toHaveBeenCalledTimes(1)
    consoleErrorSpy.mockRestore()
  })
})
