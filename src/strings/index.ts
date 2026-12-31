import type { Language } from '../core/settings'
import { en } from './en'
import { es } from './es'

export type Strings = typeof en

/** Texts in the current language. Read them while drawing: a copy kept in a module would not change. */
export let strings: Strings = en

/** What dates and lists of languages use. */
export let language: 'en' | 'es' = 'en'

export function setLanguage(choice: Language): void {
  language = choice === 'auto' ? (/^es\b/i.test(navigator.language) ? 'es' : 'en') : choice
  strings = language === 'es' ? es : en
  document.documentElement.lang = language
}
