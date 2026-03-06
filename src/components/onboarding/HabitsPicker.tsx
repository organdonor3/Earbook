import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'

interface HabitsPickerProps {
  readingFrequency: string | null
  preferredLength: string | null
  onFrequencyChange: (value: string) => void
  onLengthChange: (value: string) => void
}

const FREQUENCIES = [
  { value: 'daily', label: 'Daily', desc: 'I listen almost every day' },
  { value: 'weekly', label: 'Weekly', desc: 'A few times a week' },
  { value: 'monthly', label: 'Monthly', desc: 'A few times a month' },
  { value: 'rarely', label: 'Occasionally', desc: 'When the mood strikes' },
]

const LENGTHS = [
  { value: 'short', label: 'Short', desc: 'Under 5 hours' },
  { value: 'medium', label: 'Medium', desc: '5-15 hours' },
  { value: 'long', label: 'Long', desc: 'Over 15 hours' },
  { value: 'any', label: 'No preference', desc: 'Length doesn\'t matter' },
]

export function HabitsPicker({
  readingFrequency,
  preferredLength,
  onFrequencyChange,
  onLengthChange,
}: HabitsPickerProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div>
          <h3 className="text-sm font-medium">How often do you listen to audiobooks?</h3>
        </div>
        <RadioGroup value={readingFrequency ?? ''} onValueChange={onFrequencyChange}>
          <div className="grid grid-cols-2 gap-2">
            {FREQUENCIES.map((f) => (
              <label
                key={f.value}
                className="flex items-start gap-2 rounded-md border px-3 py-2 cursor-pointer hover:bg-accent transition-colors has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5"
              >
                <RadioGroupItem value={f.value} className="mt-0.5" />
                <div>
                  <p className="text-sm font-medium">{f.label}</p>
                  <p className="text-xs text-muted-foreground">{f.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </RadioGroup>
      </div>

      <div className="space-y-3">
        <div>
          <h3 className="text-sm font-medium">What audiobook length do you prefer?</h3>
        </div>
        <RadioGroup value={preferredLength ?? ''} onValueChange={onLengthChange}>
          <div className="grid grid-cols-2 gap-2">
            {LENGTHS.map((l) => (
              <label
                key={l.value}
                className="flex items-start gap-2 rounded-md border px-3 py-2 cursor-pointer hover:bg-accent transition-colors has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5"
              >
                <RadioGroupItem value={l.value} className="mt-0.5" />
                <div>
                  <p className="text-sm font-medium">{l.label}</p>
                  <p className="text-xs text-muted-foreground">{l.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </RadioGroup>
      </div>
    </div>
  )
}
