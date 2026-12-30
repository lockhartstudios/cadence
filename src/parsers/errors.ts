export type ImportErrorCode = 'drm' | 'password' | 'empty' | 'damaged' | 'unsupported' | 'offline'

/** A problem the reader can be told about. The text for each code is in strings.ts. */
export class ImportError extends Error {
  readonly code: ImportErrorCode

  constructor(code: ImportErrorCode, cause?: unknown) {
    super(code, { cause })
    this.name = 'ImportError'
    this.code = code
  }
}
