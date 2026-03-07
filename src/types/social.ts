import type { SourceType } from './book'

/** Lightweight book reference stored in Supabase JSONB columns */
export interface BookRef {
  id: string
  sourceType: SourceType
  sourceId: string
  title: string
  authors: { firstName: string; lastName: string }[]
  coverUrl?: string
}

export interface Profile {
  id: string
  display_name: string
  avatar_url: string | null
  bio: string
  onboarding_completed: boolean
  invites_remaining: number
  created_at: string
  updated_at: string
}

export interface Invite {
  id: string
  inviter_id: string
  email: string
  status: 'pending' | 'accepted' | 'expired'
  created_at: string
  accepted_at: string | null
  invitee_id: string | null
}

export interface UserPreferences {
  user_id: string
  favorite_genres: string[]
  example_books: { title: string; author: string; isbn: string | null; coverUrl: string | null; openLibraryKey: string | null }[]
  reading_frequency: 'daily' | 'weekly' | 'monthly' | 'rarely' | null
  preferred_length: 'short' | 'medium' | 'long' | 'any' | null
  preferred_languages: string[]
  updated_at: string
}

export type FriendshipStatus = 'pending' | 'accepted' | 'declined' | 'blocked'

export interface Friendship {
  id: string
  requester_id: string
  addressee_id: string
  status: FriendshipStatus
  created_at: string
  updated_at: string
  /** Resolved profile of the other user (populated client-side) */
  profile?: Profile
}

export interface BookShare {
  id: string
  sender_id: string
  recipient_id: string
  book_ref: BookRef
  note: string
  read_at: string | null
  created_at: string
  /** Resolved sender profile */
  sender?: Profile
}

export interface BookClub {
  id: string
  name: string
  description: string
  cover_image_url: string | null
  owner_id: string
  current_book_ref: BookRef | null
  is_public: boolean
  invite_code: string
  created_at: string
  updated_at: string
  member_count?: number
}

export type ClubRole = 'owner' | 'moderator' | 'member'

export interface ClubMember {
  club_id: string
  user_id: string
  role: ClubRole
  joined_at: string
  profile?: Profile
}

export interface ClubDiscussion {
  id: string
  club_id: string
  author_id: string
  parent_id: string | null
  title: string | null
  body: string
  created_at: string
  updated_at: string
  author?: Profile
  reply_count?: number
}

export type RoomStatus = 'waiting' | 'active' | 'ended'

export interface ReadTogetherRoom {
  id: string
  name: string
  host_id: string
  club_id: string | null
  book_ref: BookRef
  status: RoomStatus
  max_participants: number
  created_at: string
  ended_at: string | null
  host?: Profile
  participant_count?: number
}

export interface RoomParticipant {
  room_id: string
  user_id: string
  joined_at: string
  left_at: string | null
  profile?: Profile
}

export interface ChatMessage {
  id: string
  room_id: string
  user_id: string
  message: string
  created_at: string
  profile?: Profile
}

export type ActivityType =
  | 'library_add'
  | 'listen_start'
  | 'listen_complete'
  | 'listen_progress'
  | 'search'
  | 'share'
  | 'bookmark'

export interface UserActivity {
  id: string
  user_id: string
  activity: ActivityType
  book_ref: BookRef | null
  metadata: Record<string, unknown>
  created_at: string
}

export type NotificationType =
  | 'friend_request'
  | 'friend_accepted'
  | 'book_shared'
  | 'club_invite'
  | 'club_discussion_reply'
  | 'room_invite'
  | 'recommendation'
  | 'book_transfer'

export interface Notification {
  id: string
  user_id: string
  type: NotificationType
  title: string
  body: string | null
  data: Record<string, unknown>
  read: boolean
  created_at: string
}

export interface RecommendationItem {
  bookRef: BookRef
  score: number
  reason: string
}

export interface RecommendationsCache {
  user_id: string
  content_based: RecommendationItem[]
  collaborative: RecommendationItem[]
  computed_at: string
}

/** Playback sync payload broadcast over Realtime */
export interface PlaybackSyncPayload {
  action: 'play' | 'pause' | 'seek' | 'chapter_change'
  chapterIndex: number
  currentTime: number
  isPlaying: boolean
  timestamp: number
}

/** Presence state for room participants */
export interface RoomPresence {
  userId: string
  displayName: string
  avatarUrl: string | null
  joinedAt: string
}
