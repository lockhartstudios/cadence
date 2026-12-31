import { useUserData } from '../storage/userData'
import { setLanguage } from '../strings'

/** Runs when the module loads, so the texts are ready before anything is drawn or redrawn. */
setLanguage(useUserData.getState().settings.language)
useUserData.subscribe(({ settings }, before) => {
  if (settings.language !== before.settings.language) setLanguage(settings.language)
})
