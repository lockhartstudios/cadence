import { ImportError } from '../parsers/errors'
import { BackupError } from '../storage/backup'
import { StorageError } from '../storage/errors'
import { strings } from '../strings'

/** What to tell the reader about any failure. */
export function errorText(error: unknown): string {
  if (error instanceof ImportError) return strings.importErrors[error.code]
  if (error instanceof StorageError) return strings.storageErrors[error.code]
  if (error instanceof BackupError) return strings.notABackup
  return strings.unknownError
}
