import { Checkbox } from '@/components/ui/checkbox'

const GENRES = [
  'Fiction', 'Non-Fiction', 'Science Fiction', 'Fantasy', 'Mystery',
  'Thriller', 'Romance', 'Horror', 'Biography', 'History',
  'Philosophy', 'Science', 'Self-Help', 'Poetry', 'Adventure',
  'Classic Literature', 'Children\'s', 'Humor', 'Drama', 'Religion',
]

interface GenrePickerProps {
  selected: string[]
  onChange: (genres: string[]) => void
}

export function GenrePicker({ selected, onChange }: GenrePickerProps) {
  const toggle = (genre: string) => {
    if (selected.includes(genre)) {
      onChange(selected.filter((g) => g !== genre))
    } else {
      onChange([...selected, genre])
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-medium">What genres do you enjoy?</h3>
        <p className="text-xs text-muted-foreground mt-1">Select all that apply</p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {GENRES.map((genre) => (
          <label
            key={genre}
            className="flex items-center gap-2 rounded-md border px-3 py-2 cursor-pointer hover:bg-accent transition-colors has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5"
          >
            <Checkbox
              checked={selected.includes(genre)}
              onCheckedChange={() => toggle(genre)}
            />
            <span className="text-sm">{genre}</span>
          </label>
        ))}
      </div>
    </div>
  )
}
