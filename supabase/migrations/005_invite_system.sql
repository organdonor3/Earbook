-- Add invites_remaining to profiles (default 5 for new users)
ALTER TABLE profiles ADD COLUMN invites_remaining integer NOT NULL DEFAULT 5;

-- Backfill existing users
UPDATE profiles SET invites_remaining = 5;

-- Invites table
CREATE TABLE invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inviter_id uuid NOT NULL REFERENCES profiles(id),
  email text NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'expired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  accepted_at timestamptz,
  invitee_id uuid REFERENCES profiles(id)
);

-- Indexes
CREATE INDEX idx_invites_email ON invites(email);
CREATE INDEX idx_invites_inviter ON invites(inviter_id);

-- RLS
ALTER TABLE invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own invites"
  ON invites FOR SELECT
  USING (inviter_id = auth.uid());

CREATE POLICY "Users can create invites"
  ON invites FOR INSERT
  WITH CHECK (inviter_id = auth.uid());
