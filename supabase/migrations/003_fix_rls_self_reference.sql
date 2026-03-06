-- Fix self-referential RLS policies that cause infinite recursion (500 errors)
-- The members_select policy on club_members contains:
--   EXISTS (SELECT 1 FROM club_members cm WHERE ...)
-- which triggers the same RLS policy on the inner query, causing infinite recursion.
-- Same pattern on members_delete and participants_select.
--
-- Fix: SECURITY DEFINER helper functions that bypass RLS.

-- Helper: check club membership bypassing RLS
CREATE OR REPLACE FUNCTION is_club_member(p_club_id UUID, p_user_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM club_members WHERE club_id = p_club_id AND user_id = p_user_id
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper: check club moderator/owner bypassing RLS
CREATE OR REPLACE FUNCTION is_club_moderator(p_club_id UUID, p_user_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM club_members
    WHERE club_id = p_club_id AND user_id = p_user_id AND role IN ('owner', 'moderator')
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper: check room participation bypassing RLS
CREATE OR REPLACE FUNCTION is_room_participant(p_room_id UUID, p_user_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM room_participants WHERE room_id = p_room_id AND user_id = p_user_id
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Fix club_members policies
DROP POLICY "members_select" ON club_members;
CREATE POLICY "members_select" ON club_members FOR SELECT TO authenticated
  USING (is_club_member(club_id, auth.uid()));

DROP POLICY "members_delete" ON club_members;
CREATE POLICY "members_delete" ON club_members FOR DELETE TO authenticated
  USING (
    user_id = auth.uid() OR
    is_club_moderator(club_id, auth.uid())
  );

-- Fix book_clubs SELECT policy (references club_members which had broken RLS)
DROP POLICY "clubs_select" ON book_clubs;
CREATE POLICY "clubs_select" ON book_clubs FOR SELECT TO authenticated
  USING (
    is_public = TRUE OR
    owner_id = auth.uid() OR
    is_club_member(id, auth.uid())
  );

-- Fix club_discussions policies (reference club_members which had broken RLS)
DROP POLICY "discussions_select" ON club_discussions;
CREATE POLICY "discussions_select" ON club_discussions FOR SELECT TO authenticated
  USING (is_club_member(club_id, auth.uid()));

DROP POLICY "discussions_insert" ON club_discussions;
CREATE POLICY "discussions_insert" ON club_discussions FOR INSERT TO authenticated
  WITH CHECK (
    author_id = auth.uid() AND
    is_club_member(club_id, auth.uid())
  );

-- Fix room_participants SELECT policy (self-referential)
DROP POLICY "participants_select" ON room_participants;
CREATE POLICY "participants_select" ON room_participants FOR SELECT TO authenticated
  USING (
    is_room_participant(room_id, auth.uid()) OR
    EXISTS (SELECT 1 FROM read_together_rooms r WHERE r.id = room_participants.room_id AND r.host_id = auth.uid())
  );

-- Fix room_chat_messages policies (reference room_participants which had broken RLS)
DROP POLICY "chat_select" ON room_chat_messages;
CREATE POLICY "chat_select" ON room_chat_messages FOR SELECT TO authenticated
  USING (
    is_room_participant(room_id, auth.uid()) OR
    EXISTS (SELECT 1 FROM read_together_rooms r WHERE r.id = room_chat_messages.room_id AND r.host_id = auth.uid())
  );

DROP POLICY "chat_insert" ON room_chat_messages;
CREATE POLICY "chat_insert" ON room_chat_messages FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid() AND (
      is_room_participant(room_id, auth.uid()) OR
      EXISTS (SELECT 1 FROM read_together_rooms r WHERE r.id = room_chat_messages.room_id AND r.host_id = auth.uid())
    )
  );
