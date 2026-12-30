export type StorageErrorCode = 'full' | 'unavailable'

/** The phone could not save or read data. The text for each code is in strings.ts. */
export class StorageError extends Error {
  readonly code: StorageErrorCode

  constructor(code: StorageErrorCode, cause?: unknown) {
    super(code, { cause })
    this.name = 'StorageError'
    this.code = code
  }
}

export function toStorageError(error: unknown): StorageError {
  if (error instanceof StorageError) return error
  const name = (error as { name?: unknown } | null)?.name
  return new StorageError(name === 'QuotaExceededError' ? 'full' : 'unavailable', error)
}
