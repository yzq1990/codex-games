import { openSlot, parseSave } from './index.ts'

// The caller confirms restart, restore and imports before committing them.
export function profile(slot: number, storage?: Storage) {
  const file = openSlot(slot, storage)
  return {
    ...file,
    exportText(): string | null {
      // A read-only export cannot acknowledge another tab's newer progress
      // on behalf of a session that is still playing an older snapshot.
      const result = openSlot(slot, storage).load()
      return result.status === 'ok' ? JSON.stringify(result.data) : null
    },
    importText(text: string): boolean {
      const result = parseSave(text)
      return result.status === 'ok' && file.write(result.data) === 'saved'
    },
  }
}
