import type { Highlight } from '../../core/bookState'
import { useUserData } from '../../storage/userData'

const NONE: Highlight[] = []

export const useHighlights = (bookId: string) => useUserData((data) => data.books[bookId]?.highlights) ?? NONE
