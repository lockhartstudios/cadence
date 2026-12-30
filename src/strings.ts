import type { ImportErrorCode } from './parsers/errors'
import type { StorageErrorCode } from './storage/errors'

/** Every user-facing text lives here, so the app can be translated later. */
export const strings = {
  appName: 'Cadence',
  emptyLibrary: 'Your bookcase is empty. Add DRM-free EPUB, PDF or TXT files.',
  importErrors: {
    drm: 'This book is copy-protected (DRM), so it can’t be opened.',
    password: 'This PDF is protected with a password.',
    empty: 'No readable text found. Scanned page images won’t work.',
    damaged: 'This file is damaged or incomplete.',
    unsupported: 'Only EPUB, PDF and TXT files can be opened.',
    offline: 'Connect to the internet to open this type of file for the first time.',
  } satisfies Record<ImportErrorCode, string>,
  storageErrors: {
    full: 'There is no space left for this book. Remove another one and try again.',
    unavailable: 'This browser is not letting Cadence save books. Private windows often block it.',
  } satisfies Record<StorageErrorCode, string>,
  notABackup: 'This is not a Cadence backup file.',
  lowSpace: 'This device is almost out of space for new books.',
  progressNotSaved: 'Your progress and highlights could not be saved.',
} as const
