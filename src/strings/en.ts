import type { HighlightColor } from '../core/bookState'
import type { Genre } from '../catalog/books'
import type { ThemeId } from '../core/settings'
import type { ImportErrorCode } from '../parsers/errors'
import type { StorageErrorCode } from '../storage/errors'

/** Every user-facing text in English. `es.ts` must have the same ones. */
export const en = {
  appName: 'Cadence',
  back: 'Back',
  close: 'Close',
  loading: 'Loading…',
  update: { ready: 'A new version of Cadence is ready.', apply: 'Update now' },
  nav: {
    label: 'Main',
    home: 'Home',
    discover: 'Discover',
    library: 'Library',
    highlights: 'Highlights',
    search: 'Search',
  },

  install: {
    title: 'Use Cadence as an app',
    safari: 'Tap Share (on newer iPhones, inside the ••• menu), then “Add to Home Screen”.',
    otherBrowser: 'Open this page in Safari, tap Share, then “Add to Home Screen”.',
    first: 'Do it before adding books: the app and the browser keep separate libraries.',
    hasBooks:
      'The app starts with an empty library. Save a backup in the app’s settings to take your progress with you, and add your books again there.',
    dismiss: 'Not now',
  },

  library: {
    empty: 'Your bookcase is empty. Add DRM-free EPUB, PDF or TXT files.',
    nothingRead: 'Nothing read yet. Pick a book to begin.',
    browse: 'Browse the classics',
    continueReading: 'Continue reading',
    resume: 'Continue',
    recentlyRead: 'Recently read',
    upNext: 'Up next',
    shortReads: 'Short reads',
    minutesLeft: (time: string) => `${time} left`,
    grid: 'Grid',
    list: 'List',
    layout: 'Layout',
    sort: 'Sort by',
    sorts: { recent: 'Recent', title: 'Title', author: 'Author' },
    menu: (title: string) => `More about ${title}`,
    details: 'Book details',
    highlights: 'View highlights',
    searchTitle: 'Search books',
    searchPlaceholder: 'Books, authors',
    yours: 'In your library',
    classics: 'Classics',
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
    chapters: 'Chapters',
    play: 'Play',
    pause: 'Pause',
    stage: 'Word area',
    speed: 'Words per minute',
    wpm: 'wpm',
    showText: 'Show text',
    hideText: 'Hide text',
    expandText: 'Full page',
    shrinkText: 'Back to one word',
    nextPages: 'Next pages',
    previousPages: 'Previous pages',
    text: 'Book text',
    bookPercent: (percent: number) => `${percent}% of the book`,
    timeLeft: (chapterLeft: string, chapter: string, bookLeft: string, book: string) =>
      `Chapter: ${chapterLeft} left of ${chapter}. Book: ${bookLeft} left of ${book}.`,
    chapterPercent: (percent: number) => `${percent}% of chapter`,
    chapterLeft: (time: string) => `${time} left`,
  },

  discover: {
    title: 'Discover',
    finishSoon: 'Finish in one sitting',
    spanish: 'In Spanish',
    gothic: 'Gothic nights',
    adventure: 'Set sail',
    timeless: 'Love and mystery',
    taglines: {
      time: 'A trip to the year 802,701',
      quij: 'The knight and the windmills',
      moby: 'One captain, one whale',
    } as Record<string, string>,
    free: 'These classics are in the public domain, so they are free.',
  },

  book: {
    add: 'Add to library',
    adding: 'Adding…',
    addFailed: 'Couldn’t download this book. Check your connection and try again.',
    start: 'Start reading',
    again: 'Read again',
    atSpeed: (wpm: number) => `at ${wpm} words per minute`,
    leftAtSpeed: (wpm: number) => `left, at ${wpm} words per minute`,
    speed: 'Your speed',
    words: (count: string) => `${count} words`,
    genres: {
      fantasy: 'Fantasy',
      scifi: 'Science fiction',
      adventure: 'Adventure',
      horror: 'Horror',
      romance: 'Romance',
      mystery: 'Mystery',
      novel: 'Novel',
    } satisfies Record<Genre, string>,
  },

  goal: {
    title: 'Today',
    of: (minutes: number) => `of ${minutes} min`,
    summary: (done: number, goal: number) => `${done} of ${goal} minutes read today`,
    week: 'This week',
    day: (day: string, minutes: number) => `${day}: ${minutes} min`,
  },

  settings: {
    title: 'Settings',
    more: 'More settings',
    appearance: 'Themes & text',
    theme: 'Theme',
    themes: { white: 'White', paper: 'Paper', gray: 'Gray', night: 'Night' } satisfies Record<ThemeId, string>,
    font: 'Font',
    wordSize: 'Word size',
    speed: 'Speed',
    gap: 'Pause after each sentence',
    seconds: (seconds: number) => `${seconds} s`,
    goal: 'Daily goal',
    minutes: (minutes: number) => `${minutes} min`,
    language: 'Language',
    automatic: 'Automatic',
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
    all: 'All books',
    card: 'Highlight card',
    cardColor: (n: number) => `Card colour ${n}`,
    share: 'Share as image',
    shareFailed: 'Couldn’t create the image.',
    open: 'Open in book',
    place: (day: string, percent: number) => [day, `${percent}% of the book`].filter(Boolean).join(' · '),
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
