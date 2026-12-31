export const Switch = ({ name, on, onChange }: { name: string; on: boolean; onChange: (on: boolean) => void }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    className="group flex min-h-12 w-full items-center justify-between gap-3 text-left"
    onClick={() => onChange(!on)}
  >
    {name}
    <span className="h-7.5 w-12.5 shrink-0 rounded-full bg-ink/25 p-0.5 transition-colors group-aria-checked:bg-accent">
      <span className="block size-6.5 rounded-full bg-white shadow transition-transform group-aria-checked:translate-x-5 [[data-night]_&]:bg-black" />
    </span>
  </button>
)
