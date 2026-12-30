import type { HighlightColor } from './core/bookState'
import type { ImportErrorCode } from './parsers/errors'
import type { StorageErrorCode } from './storage/errors'

/** Every user-facing text lives here, so the app can be translated later. */
export const strings = {
  appName: 'Cadence',
  close: 'Close',
  loading: 'Loading…',
  update: { ready: 'A new version of Cadence is ready.', apply: 'Update now' },
  nav: { label: 'Main', home: 'Home', library: 'Library', reading: 'Reading', search: 'Search' },

  install: {
    title: 'Use Cadence as an app',
    safari: 'Tap Share (on newer iPhones, inside the ••• menu), then “Add to Home Screen”.',
    otherBrowser: 'Open this page in Safari, tap Share, then “Add to Home Screen”.',
    first: 'Do it before adding books: the app and the browser keep separate libraries.',
    hasBooks:
      'The app starts with an empty library. Save a backup in the reader’s settings to take your progress with you, and add your books again there.',
    dismiss: 'Not now',
  },
  share: { button: 'Share Cadence', text: 'A speed reader that shows one word at a time.', copied: 'Link copied.' },

  library: {
    title: 'Your library',
    empty: 'Your bookcase is empty. Add DRM-free EPUB, PDF or TXT files.',
    lockedHint: 'Books bought in Apple Books or Kindle are usually locked and won’t open.',
    nothingRead: 'Nothing read yet. Open Library to pick a book.',
    continueReading: 'Continue reading',
    recentlyRead: 'Recently read',
    searchTitle: 'Search your books',
    searchPlaceholder: 'Search title or author',
    noResults: 'No books match your search.',
    finished: '✓ Read',
    notStarted: 'Not started',
    percentRead: (percent: number) => `${percent}% read`,
    markRead: 'Mark as read',
    markUnread: 'Mark as unread',
    remove: 'Remove',
    confirmRemove: 'Tap again to remove',
    removeFailed: 'Couldn’t remove that book.',
  },

  add: {
    menu: 'Add books or text',
    books: 'Add books',
    folder: 'Add folder',
    paste: 'Paste text',
    pasteLabel: 'Text to read',
    pasteDone: 'Read this text',
    adding: (n: number, total: number, name: string) => `Adding ${n} of ${total}: ${name}`,
    page: (n: number, total: number) => `page ${n} of ${total}`,
    added: (n: number) => `Added ${n} book${n === 1 ? '' : 's'}.`,
    existing: (n: number) => (n === 1 ? '1 was already in your library.' : `${n} were already in your library.`),
    noBooks: 'No EPUB, PDF or TXT files there.',
  },

  reader: {
    notFound: 'Couldn’t load that book. Add the file again.',
    chapter: 'Chapter',
    position: 'Position in chapter',
    play: 'Play',
    pause: 'Pause',
    stage: 'Word area',
    exit: 'Exit full screen',
    slower: '− Slower',
    faster: 'Faster +',
    wpm: (wpm: number) => `${wpm} wpm`,
    pickWord: 'Choose starting word',
    text: 'Book text',
    hint: 'Tap the word area or press space to play and pause.',
    timeLeft: (chapterLeft: string, chapter: string, bookLeft: string, book: string) =>
      `Chapter: ${chapterLeft} left of ${chapter}. Book: ${bookLeft} left of ${book}.`,
    progress: 'Chapter progress',
    chapterProgress: (percent: number, left: string, total: string) =>
      `${percent}% of chapter · ${left} left of ${total}`,
  },

  settings: {
    title: 'Settings',
    speed: 'Speed:',
    speedUnit: 'words per minute',
    gap: 'Pause after each sentence:',
    gapUnit: 'seconds',
    follow: 'Show book text while reading',
    font: 'Font',
    backup: 'Backup',
    backupHint: 'Saves your progress, highlights and settings to a file. Books are not included.',
    export: 'Save backup',
    import: 'Restore backup',
    restored: (books: number, waiting: number) =>
      `Backup restored: ${books} book${books === 1 ? '' : 's'}.` +
      (waiting ? ` ${waiting} will get their progress back when you add them again.` : ''),
  },

  highlights: {
    title: 'Highlights',
    toolbar: 'Highlight',
    empty: 'No highlights yet. Press and hold the book text to select it.',
    remove: 'Remove',
    removeHighlight: 'Remove highlight',
    today: 'Today',
    yesterday: 'Yesterday',
    colors: {
      yellow: 'Yellow',
      green: 'Green',
      blue: 'Blue',
      pink: 'Pink',
      purple: 'Purple',
      underline: 'Underline',
    } satisfies Record<HighlightColor, string>,
  },

  duration: (minutes: number) =>
    minutes < 1
      ? 'under 1 min'
      : minutes < 60
        ? `${minutes} min`
        : `${Math.floor(minutes / 60)} h ${minutes % 60} min`,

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
  unknownError: 'Something went wrong. Please try again.',
  migrationFailed: 'Some of your books could not be brought over yet. Cadence will try again next time.',
  notABackup: 'This is not a Cadence backup file.',
  lowSpace: 'This device is almost out of space for new books.',
  progressNotSaved: 'Your progress and highlights could not be saved.',
}
