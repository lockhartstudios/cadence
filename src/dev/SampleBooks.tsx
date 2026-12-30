import { useState } from 'react'
import { samples } from './samples'

/** Development only: loads a sample book as if the user had picked the file. */
export function SampleBooks({ onFile }: { onFile?: (file: File) => void }) {
  const [status, setStatus] = useState('')

  async function load(name: string) {
    try {
      // The dev server serves the project folder, so fixtures never reach the build.
      const response = await fetch(`${import.meta.env.BASE_URL}tests/fixtures/${name}`)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const file = new File([await response.blob()], name)
      setStatus(`Loaded ${name} (${file.size} bytes)`)
      onFile?.(file)
    } catch (error) {
      setStatus(`Could not load ${name}: ${String(error)}`)
    }
  }

  return (
    <details className="mt-6 rounded-lg border border-dashed border-line p-3">
      <summary className="cursor-pointer">Load sample book (dev only)</summary>
      <div className="mt-3 grid gap-2">
        {samples.map(({ file, label }) => (
          <button
            key={file}
            type="button"
            className="min-h-11 cursor-pointer rounded-lg border border-line px-3 text-left"
            onClick={() => void load(file)}
          >
            {label}
          </button>
        ))}
      </div>
      <p role="status" className="mt-2 text-soft">
        {status}
      </p>
    </details>
  )
}
