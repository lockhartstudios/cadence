interface Props {
  name: string
  /** The value as the reader sees it. */
  text: string
  value: number
  range: { min: number; max: number; step: number }
  onChange: (value: number) => void
}

export const Slider = ({ name, text, value, range, onChange }: Props) => (
  <div className="pt-3.5 pb-1">
    <p className="flex justify-between gap-3">
      {name}
      <span className="shrink-0 text-soft">{text}</span>
    </p>
    <input
      type="range"
      aria-label={name}
      aria-valuetext={text}
      className="h-11 w-full"
      {...range}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
    />
  </div>
)
