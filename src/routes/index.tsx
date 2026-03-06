import { createFileRoute, Link } from '@tanstack/react-router'
import { Search, Library, Headphones, LogIn } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { RecommendationSection } from '@/components/recommendations/RecommendationSection'
import { useAuth } from '@/lib/supabase/auth-context'

function HomePage() {
  const { user } = useAuth()

  return (
    <div className="flex-1 p-6 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Earbooks</h1>
        <p className="text-muted-foreground">
          Your audiobook companion with immersive visualizers
        </p>
      </div>

      {/* Recommendations for logged-in users */}
      <RecommendationSection />

      {/* Sign-in CTA for guests */}
      {!user && (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="text-base">Unlock Social Features</CardTitle>
            <CardDescription>
              Sign in to share books with friends, join book clubs, listen together,
              and get personalized recommendations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/login">
              <Button variant="outline" size="sm">
                <LogIn className="h-4 w-4 mr-2" />
                Sign In
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Link to="/search">
          <Card className="hover:bg-accent transition-colors cursor-pointer h-full">
            <CardHeader>
              <Search className="h-8 w-8 mb-2 text-primary" />
              <CardTitle>Discover</CardTitle>
              <CardDescription>
                Search thousands of free audiobooks from LibriVox, Internet Archive, and more
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link to="/library">
          <Card className="hover:bg-accent transition-colors cursor-pointer h-full">
            <CardHeader>
              <Library className="h-8 w-8 mb-2 text-primary" />
              <CardTitle>Your Library</CardTitle>
              <CardDescription>
                Access your saved audiobooks and pick up where you left off
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Card className="h-full">
          <CardHeader>
            <Headphones className="h-8 w-8 mb-2 text-primary" />
            <CardTitle>Visualizers</CardTitle>
            <CardDescription>
              Audio-reactive visual experiences that respond to the rhythm and mood of your book
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Start playing an audiobook, then enter the fullscreen visualizer for an immersive experience.
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-2">
        <h2 className="text-xl font-semibold">Getting Started</h2>
        <div className="space-y-1 text-sm text-muted-foreground">
          <p>1. Search for a book or import your own MP3 files</p>
          <p>2. Add it to your library and start listening</p>
          <p>3. Open the visualizer for an immersive experience</p>
        </div>
        <Link to="/search">
          <Button className="mt-4">
            <Search className="mr-2 h-4 w-4" />
            Start Searching
          </Button>
        </Link>
      </div>
    </div>
  )
}

export const Route = createFileRoute('/')({
  component: HomePage,
})
