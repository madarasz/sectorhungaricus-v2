// Row of buttons, one of them is active
interface SwitchProps {
  label: string
  options: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
  testId: string
}

export default function Switch({ label, options, value, onChange, testId }: SwitchProps) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap border-3 border-charcoal bg-white" data-testid={testId}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`flex-1 min-h-11 px-4 md:px-5 font-display whitespace-nowrap cursor-pointer focus-visible:-outline-offset-5 ${option.value === value ? 'bg-charcoal text-cream' : 'hover:bg-cream'}`}
          data-value={option.value}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
