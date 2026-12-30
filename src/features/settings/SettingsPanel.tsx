import { useState } from 'react'
import { errorText } from '../../app/errorText'
import { button, panel } from '../../components/styles'
import { FONTS, GAP, WPM, type FontId } from '../../core/settings'
import { backupFileName, exportBackup, importBackup } from '../../storage/backup'
import { updateSettings, useUserData } from '../../storage/userData'
import { strings } from '../../strings'

const text = strings.settings

export function SettingsPanel({ onRestored }: { onRestored: () => void }) {
  const { wpm, gap, follow, font } = useUserData((data) => data.settings)
  return (
    <section
      aria-label={text.title}
      className={`${panel} absolute top-full right-0 z-30 max-h-[70dvh] w-[min(20rem,calc(100vw-2rem))] space-y-3 overflow-auto p-3`}
    >
      <label className="block">
        {text.speed} <b>{wpm}</b> {text.speedUnit}
        <input
          type="range"
          className="w-full"
          {...WPM}
          value={wpm}
          onChange={(event) => updateSettings({ wpm: Number(event.target.value) })}
        />
      </label>
      <label className="block">
        {text.gap} <b>{gap / 1000}</b> {text.gapUnit}
        <input
          type="range"
          className="w-full"
          {...GAP}
          value={gap}
          onChange={(event) => updateSettings({ gap: Number(event.target.value) })}
        />
      </label>
      <label className="flex min-h-11 items-center gap-2">
        <input
          type="checkbox"
          checked={follow}
          onChange={(event) => updateSettings({ follow: event.target.checked })}
        />
        {text.follow}
      </label>
      <label className="block">
        {text.font}
        <select
          className="block w-full rounded-lg border border-line bg-page p-2"
          value={font}
          onChange={(event) => updateSettings({ font: event.target.value as FontId })}
        >
          {FONTS.map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <Backup onRestored={onRestored} />
    </section>
  )
}

function Backup({ onRestored }: { onRestored: () => void }) {
  const [result, setResult] = useState('')

  async function save() {
    try {
      const url = URL.createObjectURL(new Blob([await exportBackup()], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = backupFileName()
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (error) {
      setResult(errorText(error))
    }
  }

  async function restore(input: HTMLInputElement) {
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    try {
      const { books, waiting } = await importBackup(await file.text())
      setResult(text.restored(books, waiting))
      onRestored()
    } catch (error) {
      setResult(errorText(error))
    }
  }

  return (
    <fieldset className="border-t border-line pt-2">
      <legend className="pr-2">{text.backup}</legend>
      <p className="mb-2 text-sm text-soft">{text.backupHint}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} onClick={() => void save()}>
          {text.export}
        </button>
        <label className={`${button} relative focus-within:outline-2 focus-within:outline-accent`}>
          {text.import}
          <input
            type="file"
            accept=".json,application/json"
            className="absolute inset-0 size-full cursor-pointer opacity-0"
            onChange={(event) => void restore(event.target)}
          />
        </label>
      </div>
      <p role="status" className="mt-2 text-sm">
        {result}
      </p>
    </fieldset>
  )
}
