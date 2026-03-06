/** Auto-generated Supabase types placeholder.
 *  Replace with generated types via:
 *  npx supabase gen types typescript --project-id <id> > src/types/supabase.ts
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          display_name: string
          avatar_url: string | null
          bio: string
          onboarding_completed: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          display_name?: string
          avatar_url?: string | null
          bio?: string
          onboarding_completed?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          display_name?: string
          avatar_url?: string | null
          bio?: string
          onboarding_completed?: boolean
          updated_at?: string
        }
      }
      user_preferences: {
        Row: {
          user_id: string
          favorite_genres: string[]
          example_books: Json
          reading_frequency: string | null
          preferred_length: string | null
          preferred_languages: string[]
          updated_at: string
        }
        Insert: {
          user_id: string
          favorite_genres?: string[]
          example_books?: Json
          reading_frequency?: string | null
          preferred_length?: string | null
          preferred_languages?: string[]
          updated_at?: string
        }
        Update: {
          favorite_genres?: string[]
          example_books?: Json
          reading_frequency?: string | null
          preferred_length?: string | null
          preferred_languages?: string[]
          updated_at?: string
        }
      }
      friendships: {
        Row: {
          id: string
          requester_id: string
          addressee_id: string
          status: 'pending' | 'accepted' | 'declined' | 'blocked'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          requester_id: string
          addressee_id: string
          status?: 'pending' | 'accepted' | 'declined' | 'blocked'
          created_at?: string
          updated_at?: string
        }
        Update: {
          status?: 'pending' | 'accepted' | 'declined' | 'blocked'
          updated_at?: string
        }
      }
      book_shares: {
        Row: {
          id: string
          sender_id: string
          recipient_id: string
          book_ref: Json
          note: string
          read_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          sender_id: string
          recipient_id: string
          book_ref: Json
          note?: string
          read_at?: string | null
          created_at?: string
        }
        Update: {
          read_at?: string | null
        }
      }
      book_clubs: {
        Row: {
          id: string
          name: string
          description: string
          cover_image_url: string | null
          owner_id: string
          current_book_ref: Json | null
          is_public: boolean
          invite_code: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string
          cover_image_url?: string | null
          owner_id: string
          current_book_ref?: Json | null
          is_public?: boolean
          invite_code?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          name?: string
          description?: string
          cover_image_url?: string | null
          current_book_ref?: Json | null
          is_public?: boolean
          updated_at?: string
        }
      }
      club_members: {
        Row: {
          club_id: string
          user_id: string
          role: 'owner' | 'moderator' | 'member'
          joined_at: string
        }
        Insert: {
          club_id: string
          user_id: string
          role?: 'owner' | 'moderator' | 'member'
          joined_at?: string
        }
        Update: {
          role?: 'owner' | 'moderator' | 'member'
        }
      }
      club_discussions: {
        Row: {
          id: string
          club_id: string
          author_id: string
          parent_id: string | null
          title: string | null
          body: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          club_id: string
          author_id: string
          parent_id?: string | null
          title?: string | null
          body: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          title?: string | null
          body?: string
          updated_at?: string
        }
      }
      read_together_rooms: {
        Row: {
          id: string
          name: string
          host_id: string
          club_id: string | null
          book_ref: Json
          status: 'waiting' | 'active' | 'ended'
          max_participants: number
          created_at: string
          ended_at: string | null
        }
        Insert: {
          id?: string
          name: string
          host_id: string
          club_id?: string | null
          book_ref: Json
          status?: 'waiting' | 'active' | 'ended'
          max_participants?: number
          created_at?: string
          ended_at?: string | null
        }
        Update: {
          status?: 'waiting' | 'active' | 'ended'
          ended_at?: string | null
        }
      }
      room_participants: {
        Row: {
          room_id: string
          user_id: string
          joined_at: string
          left_at: string | null
        }
        Insert: {
          room_id: string
          user_id: string
          joined_at?: string
          left_at?: string | null
        }
        Update: {
          left_at?: string | null
        }
      }
      room_chat_messages: {
        Row: {
          id: string
          room_id: string
          user_id: string
          message: string
          created_at: string
        }
        Insert: {
          id?: string
          room_id: string
          user_id: string
          message: string
          created_at?: string
        }
        Update: never
      }
      user_activity: {
        Row: {
          id: string
          user_id: string
          activity: string
          book_ref: Json | null
          metadata: Json
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          activity: string
          book_ref?: Json | null
          metadata?: Json
          created_at?: string
        }
        Update: never
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          type: string
          title: string
          body: string | null
          data: Json
          read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: string
          title: string
          body?: string | null
          data?: Json
          read?: boolean
          created_at?: string
        }
        Update: {
          read?: boolean
        }
      }
      recommendations_cache: {
        Row: {
          user_id: string
          content_based: Json
          collaborative: Json
          computed_at: string
        }
        Insert: {
          user_id: string
          content_based?: Json
          collaborative?: Json
          computed_at?: string
        }
        Update: {
          content_based?: Json
          collaborative?: Json
          computed_at?: string
        }
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: {
      friendship_status: 'pending' | 'accepted' | 'declined' | 'blocked'
      club_role: 'owner' | 'moderator' | 'member'
      room_status: 'waiting' | 'active' | 'ended'
      activity_type: 'library_add' | 'listen_start' | 'listen_complete' | 'listen_progress' | 'search' | 'share' | 'bookmark'
      notification_type: 'friend_request' | 'friend_accepted' | 'book_shared' | 'club_invite' | 'club_discussion_reply' | 'room_invite' | 'recommendation'
    }
  }
}
