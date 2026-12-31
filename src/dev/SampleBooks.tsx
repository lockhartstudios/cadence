import { samples } from './samples'

/** Development only: adds a sample book as if the user had picked the file. */
export function SampleBooks({ onFile }: { onFile: (file: File) => Promise<void> }) {
  async function load(name: string) {
    // The dev server serves the project folder, so fixtures never reach the build.
    const response = await fetch(`${import.meta.env.BASE_URL}tests/fixtures/${name}`)
    if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`)
    await onFile(new File([await response.blob()], name))
  }

  return (
    <details className="mt-8 rounded-[20px] border border-dashed border-line p-3">
      <summary>Load sample book (dev only)</summary>
      <div className="mt-3 grid gap-2">
        {samples.map(({ file, label }) => (
          <button
            key={file}
            type="button"
            className="min-h-11 rounded-lg border border-line px-3 text-left"
            onClick={() => void load(file)}
          >
            {label}
          </button>
        ))}
      </div>
    </details>
  )
}
