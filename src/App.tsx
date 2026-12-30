import { SampleBooks } from './dev/SampleBooks'
import { strings } from './strings'

export function App() {
  return (
    <main className="mx-auto max-w-160 p-4">
      <h1 className="mb-3 text-[1.3rem] font-bold">{strings.appName}</h1>
      <p className="text-soft">{strings.emptyLibrary}</p>
      {import.meta.env.DEV && <SampleBooks />}
    </main>
  )
}
