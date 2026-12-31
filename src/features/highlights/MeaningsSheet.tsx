import { Sheet } from '../../components/Sheet'
import { HIGHLIGHT_COLORS } from '../../core/bookState'
import { MEANING_LENGTH } from '../../core/settings'
import { updateSettings, useUserData } from '../../storage/userData'
import { strings } from '../../strings'
import { ColorDot } from './ColorDot'

/** Gives each colour its own meaning. It is saved while typing. */
export function MeaningsSheet({ onClose }: { onClose: () => void }) {
  const text = strings.highlights
  const meanings = useUserData((data) => data.settings.meanings)
  return (
    <Sheet title={text.meanings} onClose={onClose}>
      <p className="mb-3 text-sm text-soft">{text.meaningsHint}</p>
      <ul className="divide-y divide-line">
        {HIGHLIGHT_COLORS.map((color, n) => (
          <li key={color}>
            <label className="flex min-h-13 items-center gap-3">
              <ColorDot color={color} className="size-7" />
              <span className="w-22 shrink-0 text-soft">{text.colors[color]}</span>
              <input
                type="text"
                maxLength={MEANING_LENGTH}
                placeholder={n ? undefined : text.meaningExample}
                className="min-h-11 min-w-0 flex-1 rounded-lg bg-raised px-3 text-base placeholder:text-soft"
                value={meanings[color] ?? ''}
                onChange={(event) => updateSettings({ meanings: { ...meanings, [color]: event.target.value } })}
              />
            </label>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}
