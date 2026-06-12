import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useGameTimer } from '../composables/useGameTimer'
import { TIME_PER_QUESTION } from '../constants/game'

describe('useGameTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  it('initializes with timePerQuestion value', () => {
    const isPlaying = vi.fn().mockReturnValue(true)
    const onTimeout = vi.fn()
    const { timeLeft } = useGameTimer({ isPlaying, onTimeout })
    expect(timeLeft.value).toBe(TIME_PER_QUESTION)
  })

  it('uses custom timePerQuestion when provided', () => {
    const isPlaying = vi.fn().mockReturnValue(true)
    const onTimeout = vi.fn()
    const { timeLeft } = useGameTimer({ isPlaying, onTimeout, timePerQuestion: 30 })
    expect(timeLeft.value).toBe(30)
  })

  it('decrements timeLeft by 1 every second when playing', () => {
    const isPlaying = vi.fn().mockReturnValue(true)
    const onTimeout = vi.fn()
    const { timeLeft, startTimer } = useGameTimer({ isPlaying, onTimeout })

    startTimer()
    expect(timeLeft.value).toBe(TIME_PER_QUESTION)

    vi.advanceTimersByTime(1000)
    expect(timeLeft.value).toBe(TIME_PER_QUESTION - 1)

    vi.advanceTimersByTime(3000)
    expect(timeLeft.value).toBe(TIME_PER_QUESTION - 4)
  })

  it('does not decrement timeLeft when not playing (paused)', () => {
    let playing = true
    const isPlaying = vi.fn(() => playing)
    const onTimeout = vi.fn()
    const { timeLeft, startTimer } = useGameTimer({ isPlaying, onTimeout })

    startTimer()
    vi.advanceTimersByTime(1000)
    expect(timeLeft.value).toBe(TIME_PER_QUESTION - 1)

    playing = false
    vi.advanceTimersByTime(3000)
    expect(timeLeft.value).toBe(TIME_PER_QUESTION - 1)
  })

  it('calls onTimeout and stops when timeLeft reaches 0', () => {
    const isPlaying = vi.fn().mockReturnValue(true)
    const onTimeout = vi.fn()
    const { timeLeft, startTimer } = useGameTimer({ isPlaying, onTimeout })

    startTimer()
    vi.advanceTimersByTime(TIME_PER_QUESTION * 1000)

    expect(onTimeout).toHaveBeenCalledTimes(1)
    expect(timeLeft.value).toBe(0)

    vi.advanceTimersByTime(2000)
    expect(onTimeout).toHaveBeenCalledTimes(1)
  })

  it('stopTimer clears the interval', () => {
    const isPlaying = vi.fn().mockReturnValue(true)
    const onTimeout = vi.fn()
    const { timeLeft, startTimer, stopTimer } = useGameTimer({ isPlaying, onTimeout })

    startTimer()
    vi.advanceTimersByTime(2000)
    stopTimer()
    const stoppedValue = timeLeft.value

    vi.advanceTimersByTime(5000)
    expect(timeLeft.value).toBe(stoppedValue)
    expect(onTimeout).not.toHaveBeenCalled()
  })

  it('startTimer calls stopTimer first to prevent double intervals', () => {
    const isPlaying = vi.fn().mockReturnValue(true)
    const onTimeout = vi.fn()
    const { timeLeft, startTimer } = useGameTimer({ isPlaying, onTimeout })

    startTimer()
    vi.advanceTimersByTime(2000)
    const afterFirstStart = timeLeft.value

    startTimer()
    vi.advanceTimersByTime(1000)
    expect(timeLeft.value).toBe(afterFirstStart - 1)
  })

  it('resetTimer resets timeLeft to timePerQuestion', () => {
    const isPlaying = vi.fn().mockReturnValue(true)
    const onTimeout = vi.fn()
    const { timeLeft, startTimer, resetTimer } = useGameTimer({ isPlaying, onTimeout })

    startTimer()
    vi.advanceTimersByTime(5000)
    expect(timeLeft.value).toBe(TIME_PER_QUESTION - 5)

    resetTimer()
    expect(timeLeft.value).toBe(TIME_PER_QUESTION)
  })

  it('cleanup stops the timer', () => {
    const isPlaying = vi.fn().mockReturnValue(true)
    const onTimeout = vi.fn()
    const { timeLeft, startTimer, cleanup } = useGameTimer({ isPlaying, onTimeout })

    startTimer()
    vi.advanceTimersByTime(3000)
    cleanup()
    const stoppedValue = timeLeft.value

    vi.advanceTimersByTime(5000)
    expect(timeLeft.value).toBe(stoppedValue)
  })
})
