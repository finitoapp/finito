import { TimestampMs } from "@payky/core/modules/shared/schema"
import { addDays } from "date-fns"
import { RESTORE_WORD_COUNT, splitPhraseInput } from "./restore-words.ts"

/** How many words the optional backup check asks for. */
export const VERIFY_WORD_COUNT = 3

/** `count` items picked without repeating a position, in a random order. */
function pickRandom<T>(
  items: ReadonlyArray<T>,
  count: number,
  random: () => number
): T[] {
  const left = [...items]
  const picked: T[] = []
  while (picked.length < count && left.length > 0) {
    picked.push(...left.splice(Math.floor(random() * left.length), 1))
  }
  return picked
}

/**
 * Picks `VERIFY_WORD_COUNT` distinct slots (zero-based, ascending) to ask
 * for. `random` is injected so tests stay deterministic.
 */
export function pickVerifyIndexes(
  random: () => number = Math.random
): ReadonlyArray<number> {
  const slots = Array.from({ length: RESTORE_WORD_COUNT }, (_, index) => index)
  return pickRandom(slots, VERIFY_WORD_COUNT, random).sort((a, b) => a - b)
}

/** How many words Finito's check offers for one slot. */
export const BACKUP_QUESTION_OPTION_COUNT = 4

export interface BackupQuestion {
  /** The zero-based slot asked for. */
  readonly slot: number
  readonly answer: string
  readonly options: ReadonlyArray<string>
}

/**
 * Finito's backup check (account/0015): `VERIFY_WORD_COUNT` slots, each
 * with its word among others of the same phrase, so that knowing which words
 * the phrase holds is not enough. A word the phrase repeats is offered once.
 */
export function createBackupQuestions(
  words: ReadonlyArray<string>,
  random: () => number = Math.random
): ReadonlyArray<BackupQuestion> {
  return pickVerifyIndexes(random).flatMap((slot) => {
    const answer = words[slot]
    if (answer === undefined) return []
    const others = [...new Set(words)].filter((word) => word !== answer)
    const options = [
      answer,
      ...pickRandom(others, BACKUP_QUESTION_OPTION_COUNT - 1, random),
    ]
    return [
      { slot, answer, options: pickRandom(options, options.length, random) },
    ]
  })
}

/**
 * Whether every typed answer matches the phrase word at its slot. Case and
 * surrounding whitespace do not matter. The result says nothing about which
 * answer was wrong, so a retry reveals no word.
 */
export function checkVerifyAnswers(
  mnemonic: string,
  indexes: ReadonlyArray<number>,
  answers: ReadonlyArray<string>
): boolean {
  const words = splitPhraseInput(mnemonic)
  return (
    indexes.length === answers.length &&
    indexes.every((slot, position) => {
      const expected = words[slot]
      const answer = splitPhraseInput(answers[position] ?? "")
      return (
        expected !== undefined && answer.length === 1 && answer[0] === expected
      )
    })
  )
}

/** How long "Later" or "Back up now" keeps the reminder away (account/0007). */
export const BACKUP_REMINDER_SNOOZE_DAYS = 7

/** Until when a dismissed reminder stays away. */
export function backupReminderSnoozedUntil(now: number): TimestampMs {
  return TimestampMs(addDays(now, BACKUP_REMINDER_SNOOZE_DAYS).getTime())
}
