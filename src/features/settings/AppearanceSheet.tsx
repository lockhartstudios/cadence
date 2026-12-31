import { Icon } from '../../components/Icon'
import { Sheet } from '../../components/Sheet'
import { Switch } from '../../components/Switch'
import { FONTS, THEMES, WORD_SIZE } from '../../core/settings'
import { updateSettings, useUserData } from '../../storage/userData'
import { strings } from '../../strings'

/** How the reader looks. What is behind stays visible, so every change shows at once. */
export function AppearanceSheet({ onClose, onMore }: { onClose: () => void; onMore: () => void }) {
  const text = strings.settings
  const { theme, nightLight, font, wordSize } = useUserData((data) => data.settings)
  return (
    <Sheet title={text.appearance} onClose={onClose} clear>
      <div role="group" aria-label={text.theme} className="mt-2 grid grid-cols-4 gap-2.5">
        {THEMES.map((id) => (
          <button
            key={id}
            type="button"
            data-theme={id}
            aria-pressed={id === theme && !nightLight}
            className="flex min-h-18 flex-col items-center justify-center rounded-2xl bg-bg text-xs text-ink shadow-[0_0_0_1px_#8884] aria-pressed:shadow-[0_0_0_3px_var(--accent)]"
            onClick={() => updateSettings({ theme: id, nightLight: false })}
          >
            <b className="font-book text-xl">Aa</b>
            {text.themes[id]}
          </button>
        ))}
      </div>
      <div className="mt-3">
        <Switch name={text.nightLight} on={nightLight} onChange={(nightLight) => updateSettings({ nightLight })} />
      </div>
      <div role="group" aria-label={text.font} className="shelf mt-2 [--gutter:1.25rem]">
        {FONTS.map(({ id, label, css }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === font}
            style={{ fontFamily: css }}
            className="min-h-11 rounded-full bg-raised px-4 text-[15px] aria-pressed:bg-accent aria-pressed:text-on-accent"
            onClick={() => updateSettings({ font: id })}
          >
            {label}
          </button>
        ))}
      </div>
      <label className="flex items-center gap-4">
        <span aria-hidden className="text-sm">
          A
        </span>
        <input
          type="range"
          aria-label={text.wordSize}
          className="h-11 w-full"
          {...WORD_SIZE}
          value={wordSize}
          onChange={(event) => updateSettings({ wordSize: Number(event.target.value) })}
        />
        <span aria-hidden className="text-2xl">
          A
        </span>
      </label>
      <button
        type="button"
        className="mt-2 flex min-h-12 w-full items-center justify-between border-t border-line text-left"
        onClick={onMore}
      >
        {text.more}
        <Icon name="next" size={20} />
      </button>
    </Sheet>
  )
}
