import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { GenrePicker } from './GenrePicker'
import { BookPicker, type BookEntry } from './BookPicker'
import { HabitsPicker } from './HabitsPicker'

interface OnboardingWizardProps {
  onComplete: (data: {
    favorite_genres: string[]
    example_books: BookEntry[]
    reading_frequency: string | null
    preferred_length: string | null
    preferred_languages: string[]
  }) => Promise<void>
}

const STEPS = ['Genres', 'Books', 'Habits']

export function OnboardingWizard({ onComplete }: OnboardingWizardProps) {
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [genres, setGenres] = useState<string[]>([])
  const [books, setBooks] = useState<BookEntry[]>([])
  const [frequency, setFrequency] = useState<string | null>(null)
  const [length, setLength] = useState<string | null>(null)

  const canProceed = () => {
    if (step === 0) return genres.length > 0
    if (step === 1) return true // books are optional
    if (step === 2) return true // habits are optional
    return true
  }

  const handleFinish = async () => {
    setSaving(true)
    try {
      await onComplete({
        favorite_genres: genres,
        example_books: books,
        reading_frequency: frequency,
        preferred_length: length,
        preferred_languages: ['English'],
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Progress */}
      <div className="flex items-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={`h-2 flex-1 rounded-full transition-colors ${
                i <= step ? 'bg-primary' : 'bg-muted'
              }`}
              style={{ width: `${100 / STEPS.length}%` }}
            />
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground text-center">
        Step {step + 1} of {STEPS.length}: {STEPS[step]}
      </p>

      {/* Step Content */}
      <div className="min-h-[300px]">
        {step === 0 && <GenrePicker selected={genres} onChange={setGenres} />}
        {step === 1 && <BookPicker books={books} onChange={setBooks} />}
        {step === 2 && (
          <HabitsPicker
            readingFrequency={frequency}
            preferredLength={length}
            onFrequencyChange={setFrequency}
            onLengthChange={setLength}
          />
        )}
      </div>

      {/* Navigation */}
      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={() => setStep(step - 1)}
          disabled={step === 0}
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>

        {step < STEPS.length - 1 ? (
          <Button onClick={() => setStep(step + 1)} disabled={!canProceed()}>
            Next
            <ArrowRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button onClick={handleFinish} disabled={saving || !canProceed()}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Finish
          </Button>
        )}
      </div>
    </div>
  )
}
