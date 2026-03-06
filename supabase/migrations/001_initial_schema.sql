-- Earbooks: Full Schema Migration
-- Creates all tables, indexes, RLS policies, triggers, and enums
-- for the account & social features system.

-------------------------------------------------
-- ENUMS
-------------------------------------------------

CREATE TYPE friendship_status AS ENUM ('pending', 'accepted', 'declined', 'blocked');
CREATE TYPE club_role AS ENUM ('owner', 'moderator', 'member');
CREATE TYPE room_status AS ENUM ('waiting', 'active', 'ended');
CREATE TYPE activity_type AS ENUM ('library_add', 'listen_start', 'listen_complete', 'listen_progress', 'search', 'share', 'bookmark');
CREATE TYPE notification_type AS ENUM ('friend_request', 'friend_accepted', 'book_shared', 'club_invite', 'club_discussion_reply', 'room_invite', 'recommendation');

-------------------------------------------------
-- PROFILES
-------------------------------------------------

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  bio TEXT DEFAULT '',
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_profiles_display_name ON profiles(display_name);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_select" ON profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "profiles_update" ON profiles FOR UPDATE TO authenticated USING (id = auth.uid());

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, display_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-------------------------------------------------
-- USER PREFERENCES
-------------------------------------------------

CREATE TABLE user_preferences (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  favorite_genres TEXT[] NOT NULL DEFAULT '{}',
  example_books JSONB NOT NULL DEFAULT '[]',
  reading_frequency TEXT CHECK (reading_frequency IN ('daily','weekly','monthly','rarely')),
  preferred_length TEXT CHECK (preferred_length IN ('short','medium','long','any')),
  preferred_languages TEXT[] NOT NULL DEFAULT '{English}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "prefs_select" ON user_preferences FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "prefs_insert" ON user_preferences FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "prefs_update" ON user_preferences FOR UPDATE TO authenticated USING (user_id = auth.uid());

-------------------------------------------------
-- FRIENDSHIPS
-------------------------------------------------

CREATE TABLE friendships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  addressee_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status friendship_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(requester_id, addressee_id),
  CHECK (requester_id != addressee_id)
);

CREATE INDEX idx_friendships_addressee ON friendships(addressee_id, status);
CREATE INDEX idx_friendships_requester ON friendships(requester_id, status);

ALTER TABLE friendships ENABLE ROW LEVEL SECURITY;
CREATE POLICY "friendships_select" ON friendships FOR SELECT TO authenticated
  USING (requester_id = auth.uid() OR addressee_id = auth.uid());
CREATE POLICY "friendships_insert" ON friendships FOR INSERT TO authenticated
  WITH CHECK (requester_id = auth.uid());
CREATE POLICY "friendships_update" ON friendships FOR UPDATE TO authenticated
  USING (requester_id = auth.uid() OR addressee_id = auth.uid());
CREATE POLICY "friendships_delete" ON friendships FOR DELETE TO authenticated
  USING (requester_id = auth.uid() OR addressee_id = auth.uid());

-------------------------------------------------
-- BOOK SHARES
-------------------------------------------------

CREATE TABLE book_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  book_ref JSONB NOT NULL,
  note TEXT DEFAULT '',
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_book_shares_recipient ON book_shares(recipient_id, created_at DESC);
CREATE INDEX idx_book_shares_sender ON book_shares(sender_id, created_at DESC);

ALTER TABLE book_shares ENABLE ROW LEVEL SECURITY;
CREATE POLICY "shares_select" ON book_shares FOR SELECT TO authenticated
  USING (sender_id = auth.uid() OR recipient_id = auth.uid());
CREATE POLICY "shares_insert" ON book_shares FOR INSERT TO authenticated
  WITH CHECK (sender_id = auth.uid());
CREATE POLICY "shares_update" ON book_shares FOR UPDATE TO authenticated
  USING (recipient_id = auth.uid());

-------------------------------------------------
-- BOOK CLUBS
-------------------------------------------------

CREATE TABLE book_clubs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  cover_image_url TEXT,
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  current_book_ref JSONB,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  invite_code TEXT UNIQUE DEFAULT upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_book_clubs_owner ON book_clubs(owner_id);

ALTER TABLE book_clubs ENABLE ROW LEVEL SECURITY;

-------------------------------------------------
-- CLUB MEMBERS
-------------------------------------------------

CREATE TABLE club_members (
  club_id UUID NOT NULL REFERENCES book_clubs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role club_role NOT NULL DEFAULT 'member',
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (club_id, user_id)
);

CREATE INDEX idx_club_members_user ON club_members(user_id);

ALTER TABLE club_members ENABLE ROW LEVEL SECURITY;

-- Deferred RLS policies for book_clubs (requires club_members to exist)
CREATE POLICY "clubs_select" ON book_clubs FOR SELECT TO authenticated
  USING (
    is_public = TRUE OR
    owner_id = auth.uid() OR
    EXISTS (SELECT 1 FROM club_members WHERE club_id = book_clubs.id AND user_id = auth.uid())
  );
CREATE POLICY "clubs_insert" ON book_clubs FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid());
CREATE POLICY "clubs_update" ON book_clubs FOR UPDATE TO authenticated
  USING (owner_id = auth.uid());
CREATE POLICY "clubs_delete" ON book_clubs FOR DELETE TO authenticated
  USING (owner_id = auth.uid());

-- RLS policies for club_members
CREATE POLICY "members_select" ON club_members FOR SELECT TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (SELECT 1 FROM club_members cm WHERE cm.club_id = club_members.club_id AND cm.user_id = auth.uid())
  );
CREATE POLICY "members_insert" ON club_members FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "members_delete" ON club_members FOR DELETE TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (SELECT 1 FROM club_members cm WHERE cm.club_id = club_members.club_id AND cm.user_id = auth.uid() AND cm.role IN ('owner','moderator'))
  );

-------------------------------------------------
-- CLUB DISCUSSIONS
-------------------------------------------------

CREATE TABLE club_discussions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES book_clubs(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES club_discussions(id) ON DELETE CASCADE,
  title TEXT,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_discussions_club ON club_discussions(club_id, created_at DESC);
CREATE INDEX idx_discussions_parent ON club_discussions(parent_id, created_at);

ALTER TABLE club_discussions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "discussions_select" ON club_discussions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM club_members WHERE club_id = club_discussions.club_id AND user_id = auth.uid()));
CREATE POLICY "discussions_insert" ON club_discussions FOR INSERT TO authenticated
  WITH CHECK (
    author_id = auth.uid() AND
    EXISTS (SELECT 1 FROM club_members WHERE club_id = club_discussions.club_id AND user_id = auth.uid())
  );
CREATE POLICY "discussions_update" ON club_discussions FOR UPDATE TO authenticated
  USING (author_id = auth.uid());
CREATE POLICY "discussions_delete" ON club_discussions FOR DELETE TO authenticated
  USING (author_id = auth.uid());

-------------------------------------------------
-- READ TOGETHER ROOMS
-------------------------------------------------

CREATE TABLE read_together_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  host_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  club_id UUID REFERENCES book_clubs(id) ON DELETE SET NULL,
  book_ref JSONB NOT NULL,
  status room_status NOT NULL DEFAULT 'waiting',
  max_participants INT NOT NULL DEFAULT 10,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ
);

CREATE INDEX idx_rooms_host ON read_together_rooms(host_id);
CREATE INDEX idx_rooms_status ON read_together_rooms(status) WHERE status != 'ended';

ALTER TABLE read_together_rooms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rooms_select" ON read_together_rooms FOR SELECT TO authenticated USING (true);
CREATE POLICY "rooms_insert" ON read_together_rooms FOR INSERT TO authenticated WITH CHECK (host_id = auth.uid());
CREATE POLICY "rooms_update" ON read_together_rooms FOR UPDATE TO authenticated USING (host_id = auth.uid());

-------------------------------------------------
-- ROOM PARTICIPANTS
-------------------------------------------------

CREATE TABLE room_participants (
  room_id UUID NOT NULL REFERENCES read_together_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  left_at TIMESTAMPTZ,
  PRIMARY KEY (room_id, user_id)
);

ALTER TABLE room_participants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "participants_select" ON room_participants FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM room_participants rp WHERE rp.room_id = room_participants.room_id AND rp.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM read_together_rooms r WHERE r.id = room_participants.room_id AND r.host_id = auth.uid())
  );
CREATE POLICY "participants_insert" ON room_participants FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "participants_update" ON room_participants FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

-------------------------------------------------
-- ROOM CHAT MESSAGES
-------------------------------------------------

CREATE TABLE room_chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES read_together_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_room_chat ON room_chat_messages(room_id, created_at);

ALTER TABLE room_chat_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "chat_select" ON room_chat_messages FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM room_participants rp WHERE rp.room_id = room_chat_messages.room_id AND rp.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM read_together_rooms r WHERE r.id = room_chat_messages.room_id AND r.host_id = auth.uid())
  );
CREATE POLICY "chat_insert" ON room_chat_messages FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid() AND (
      EXISTS (SELECT 1 FROM room_participants rp WHERE rp.room_id = room_chat_messages.room_id AND rp.user_id = auth.uid())
      OR EXISTS (SELECT 1 FROM read_together_rooms r WHERE r.id = room_chat_messages.room_id AND r.host_id = auth.uid())
    )
  );

-------------------------------------------------
-- USER ACTIVITY (for recommendation engine)
-------------------------------------------------

CREATE TABLE user_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  activity activity_type NOT NULL,
  book_ref JSONB,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_activity_user ON user_activity(user_id, created_at DESC);
CREATE INDEX idx_activity_book ON user_activity((book_ref->>'id'), activity);
CREATE INDEX idx_activity_type ON user_activity(activity, created_at DESC);

ALTER TABLE user_activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY "activity_insert" ON user_activity FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "activity_select" ON user_activity FOR SELECT TO authenticated USING (user_id = auth.uid());

-------------------------------------------------
-- NOTIFICATIONS
-------------------------------------------------

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  data JSONB DEFAULT '{}',
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user ON notifications(user_id, read, created_at DESC);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notif_select" ON notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "notif_insert" ON notifications FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "notif_update" ON notifications FOR UPDATE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "notif_delete" ON notifications FOR DELETE TO authenticated USING (user_id = auth.uid());

-------------------------------------------------
-- RECOMMENDATIONS CACHE
-------------------------------------------------

CREATE TABLE recommendations_cache (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  content_based JSONB NOT NULL DEFAULT '[]',
  collaborative JSONB NOT NULL DEFAULT '[]',
  computed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE recommendations_cache ENABLE ROW LEVEL SECURITY;
CREATE POLICY "recs_select" ON recommendations_cache FOR SELECT TO authenticated USING (user_id = auth.uid());

-------------------------------------------------
-- STORAGE BUCKET FOR AVATARS
-------------------------------------------------

INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true);

CREATE POLICY "avatar_upload" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "avatar_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "avatar_read" ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'avatars');

-------------------------------------------------
-- ENABLE REALTIME
-------------------------------------------------

ALTER PUBLICATION supabase_realtime ADD TABLE room_chat_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
