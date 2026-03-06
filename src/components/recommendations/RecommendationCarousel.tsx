import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { RecommendationCard } from './RecommendationCard'
import type { RecommendationItem } from '@/types/social'

interface RecommendationCarouselProps {
  items: RecommendationItem[]
}

export function RecommendationCarousel({ items }: RecommendationCarouselProps) {
  if (items.length === 0) return null

  return (
    <ScrollArea className="w-full">
      <div className="flex gap-3 pb-4">
        {items.map((item, i) => (
          <RecommendationCard key={`${item.bookRef.id}-${i}`} item={item} />
        ))}
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  )
}
