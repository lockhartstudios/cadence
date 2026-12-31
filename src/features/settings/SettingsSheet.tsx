import { useState, type ReactNode } from 'react'
import { errorText } from '../../app/errorText'
import { saveFile } from '../../app/saveFile'
import { Segmented } from '../../components/Segmented'
import { Sheet } from '../../components/Sheet'
import { Slider } from '../../components/Slider'
import { Switch } from '../../components/Switch'
import { button } from '../../components/styles'
import { GAP, GOAL, LANGUAGES, WPM, type Language } from '../../core/settings'
import { backupFileName, exportBackup, importBackup } from '../../storage/backup'
import { updateSettings, useUserData } from '../../storage/userData'
import { strings } from '../../strings'

/** Each language in its own name, so it can be found from any other. */
const NAMES: Record<Exclude<Language, 'auto'>, string> = { en: 'English', es: 'Español' }

export function SettingsSheet({ onClose, onRestored }: { onClose: () => void; onRestored?: () => void }) {
  const text = strings.settings
  const { wpm, gap, goal, nightLight, language } = useUserData((data) => data.settings)
  return (
    <Sheet title={text.title} onClose={onClose}>
      <div className="divide-y divide-line">
        <Slider
          name={text.speed}
          text={`${wpm} ${strings.reader.wpm}`}
          value={wpm}
          range={WPM}
          onChange={(wpm) => updateSettings({ wpm })}
        />
        <Slider
          name={text.gap}
          text={text.seconds(gap / 1000)}
          value={gap}
          range={GAP}
          onChange={(gap) => updateSettings({ gap })}
        />
        <Slider
          name={text.goal}
          text={text.minutes(goal)}
          value={goal}
          range={GOAL}
          onChange={(goal) => updateSettings({ goal })}
        />
        <div className="py-1">
          <Switch name={text.nightLight} on={nightLight} onChange={(nightLight) => updateSettings({ nightLight })} />
        </div>
        <Row name={text.language}>
          <Segmented
            label={text.language}
            value={language}
            options={LANGUAGES.map((value) => ({ value, label: value === 'auto' ? text.automatic : NAMES[value] }))}
            onChange={(language) => updateSettings({ language })}
          />
        </Row>
        <Backup onRestored={onRestored} />
      </div>
    </Sheet>
  )
}

const Row = ({ name, children }: { name: string; children: ReactNode }) => (
  <div className="py-3.5">
    <p className="mb-2.5">{name}</p>
    {children}
  </div>
)

function Backup({ onRestored }: { onRestored?: () => void }) {
  const text = strings.settings
  const [result, setResult] = useState('')

  async function save() {
    try {
      await saveFile(new File([await exportBackup()], backupFileName(), { type: 'application/json' }))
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
      onRestored?.()
    } catch (error) {
      setResult(errorText(error))
    }
  }

  return (
    <Row name={text.backup}>
      <p className="mb-3 text-sm text-soft">{text.backupHint}</p>
      <div className="flex flex-wrap gap-2.5">
        <button type="button" className={button} onClick={() => void save()}>
          {text.export}
        </button>
        <label className={`${button} relative flex items-center focus-within:outline-2 focus-within:outline-accent`}>
          {text.import}
          <input
            type="file"
            accept=".json,application/json"
            className="absolute inset-0 size-full cursor-pointer opacity-0"
            onChange={(event) => void restore(event.target)}
          />
        </label>
      </div>
      <p role="status" className="text-sm not-empty:mt-3">
        {result}
      </p>
    </Row>
  )
}
