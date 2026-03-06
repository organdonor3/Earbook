import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

interface BookRef {
  id: string
  sourceType: string
  sourceId: string
  title: string
  authors: { firstName: string; lastName: string }[]
  coverUrl?: string
}

interface RecommendationItem {
  bookRef: BookRef
  score: number
  reason: string
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    )

    const authHeader = req.headers.get("Authorization")
    const token = authHeader?.replace("Bearer ", "")
    if (!token) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    // Get user preferences
    const { data: prefs } = await supabase
      .from("user_preferences")
      .select("*")
      .eq("user_id", user.id)
      .single()

    // Get user activity for collaborative filtering
    const { data: activity } = await supabase
      .from("user_activity")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100)

    const userBookIds = new Set(
      (activity ?? [])
        .filter((a: { book_ref: BookRef | null }) => a.book_ref)
        .map((a: { book_ref: BookRef }) => a.book_ref.id)
    )

    const contentBased: RecommendationItem[] = []

    // Content-based: Search LibriVox for books matching user genres
    if (prefs?.favorite_genres && prefs.favorite_genres.length > 0) {
      for (const genre of prefs.favorite_genres.slice(0, 5)) {
        try {
          const encodedGenre = encodeURIComponent(genre)
          const res = await fetch(
            `https://librivox.org/api/feed/audiobooks/?genre=${encodedGenre}&limit=5&format=json`
          )
          if (res.ok) {
            const data = await res.json()
            const books = data.books ?? []
            for (const book of books) {
              const bookId = `librivox-${book.id}`
              if (userBookIds.has(bookId)) continue

              const authors = (book.authors ?? []).map((a: { first_name: string; last_name: string }) => ({
                firstName: a.first_name ?? "",
                lastName: a.last_name ?? "",
              }))

              contentBased.push({
                bookRef: {
                  id: bookId,
                  sourceType: "librivox",
                  sourceId: String(book.id),
                  title: book.title ?? "Unknown",
                  authors,
                  coverUrl: undefined,
                },
                score: 3,
                reason: `Matches your interest in ${genre}`,
              })
            }
          }
        } catch {
          // Skip failed genre searches
        }
      }
    }

    // Deduplicate and take top 20
    const seen = new Set<string>()
    const uniqueContentBased = contentBased.filter((item) => {
      if (seen.has(item.bookRef.id)) return false
      seen.add(item.bookRef.id)
      return true
    }).slice(0, 20)

    // Collaborative filtering - only when enough user data exists
    const collaborative: RecommendationItem[] = []

    const { count: totalUserCount } = await supabase
      .from("user_activity")
      .select("user_id", { count: "exact", head: true })

    if ((totalUserCount ?? 0) >= 50) {
      const { data: similarActivity } = await supabase
        .from("user_activity")
        .select("user_id, book_ref")
        .neq("user_id", user.id)
        .limit(500)

      if (similarActivity) {
        const userBooks = new Map<string, Set<string>>()
        for (const a of similarActivity as { user_id: string; book_ref: BookRef | null }[]) {
          if (!a.book_ref) continue
          if (!userBooks.has(a.user_id)) userBooks.set(a.user_id, new Set())
          userBooks.get(a.user_id)!.add(a.book_ref.id)
        }

        const overlaps: { userId: string; overlap: number; books: Set<string> }[] = []
        for (const [otherUser, otherBooks] of userBooks) {
          let overlap = 0
          for (const bookId of userBookIds) {
            if (otherBooks.has(bookId)) overlap++
          }
          if (overlap > 0) overlaps.push({ userId: otherUser, overlap, books: otherBooks })
        }

        overlaps.sort((a, b) => b.overlap - a.overlap)

        const collabSeen = new Set<string>()
        for (const { books } of overlaps.slice(0, 20)) {
          for (const bookId of books) {
            if (userBookIds.has(bookId) || collabSeen.has(bookId)) continue
            collabSeen.add(bookId)

            const activityItem = (similarActivity as { book_ref: BookRef | null }[]).find(
              (a) => a.book_ref?.id === bookId
            )
            if (activityItem?.book_ref) {
              collaborative.push({
                bookRef: activityItem.book_ref,
                score: 2,
                reason: "Popular with readers like you",
              })
            }
          }
        }
      }
    }

    // Upsert recommendations cache
    const { error: upsertErr } = await supabase
      .from("recommendations_cache")
      .upsert({
        user_id: user.id,
        content_based: uniqueContentBased,
        collaborative: collaborative.slice(0, 20),
        computed_at: new Date().toISOString(),
      })

    if (upsertErr) throw upsertErr

    return new Response(
      JSON.stringify({
        content_based: uniqueContentBased.length,
        collaborative: collaborative.length,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    )
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    })
  }
})
