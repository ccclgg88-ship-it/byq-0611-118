import { ref, type Ref } from 'vue'
import { TIME_PER_QUESTION } from '../constants/game'

export interface UseGameTimerOptions {
  onTimeout: () => void
  isPlaying: () => boolean
  timePerQuestion?: number
}

export interface UseGameTimerReturn {
  timeLeft: Ref<number>
  startTimer: () => void
  stopTimer: () => void
  resetTimer: () => void
  cleanup: () => void
}

export function useGameTimer(options: UseGameTimerOptions): UseGameTimerReturn {
  const { onTimeout, isPlaying, timePerQuestion = TIME_PER_QUESTION } = options
  const timeLeft = ref(timePerQuestion)
  let timerInterval: number | null = null

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval)
      timerInterval = null
    }
  }

  function startTimer() {
    stopTimer()
    timerInterval = window.setInterval(() => {
      if (isPlaying()) {
        timeLeft.value -= 1
        if (timeLeft.value <= 0) {
          stopTimer()
          onTimeout()
        }
      }
    }, 1000)
  }

  function resetTimer() {
    timeLeft.value = timePerQuestion
  }

  function cleanup() {
    stopTimer()
  }

  return {
    timeLeft,
    startTimer,
    stopTimer,
    resetTimer,
    cleanup
  }
}
