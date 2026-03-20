/*
  # Avatar Storage & Content Moderation System

  1. Storage Bucket
    - Create `avatars` bucket for user profile pictures
    - Enable RLS for secure access
    - Configure policies for upload, read, and delete

  2. New Tables
    - `avatar_moderation_queue` - Queue for avatar moderation review
    - `avatar_reports` - User reports for inappropriate avatars

  3. Security
    - Enable RLS on all new tables
    - Storage policies for user avatars
    - Admin-only access to moderation queue

  4. Indexes
    - Performance indexes on foreign keys and status fields
*/

-- Create avatars storage bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS Policies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Users can upload own avatar'
  ) THEN
    CREATE POLICY "Users can upload own avatar"
    ON storage.objects
    FOR INSERT
    TO authenticated
    WITH CHECK (
      bucket_id = 'avatars' AND
      (storage.foldername(name))[1] = auth.uid()::text
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Users can update own avatar'
  ) THEN
    CREATE POLICY "Users can update own avatar"
    ON storage.objects
    FOR UPDATE
    TO authenticated
    USING (
      bucket_id = 'avatars' AND
      (storage.foldername(name))[1] = auth.uid()::text
    )
    WITH CHECK (
      bucket_id = 'avatars' AND
      (storage.foldername(name))[1] = auth.uid()::text
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Users can delete own avatar'
  ) THEN
    CREATE POLICY "Users can delete own avatar"
    ON storage.objects
    FOR DELETE
    TO authenticated
    USING (
      bucket_id = 'avatars' AND
      (storage.foldername(name))[1] = auth.uid()::text
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Anyone can view avatars'
  ) THEN
    CREATE POLICY "Anyone can view avatars"
    ON storage.objects
    FOR SELECT
    TO public
    USING (bucket_id = 'avatars');
  END IF;
END $$;

-- Create avatar moderation queue table
CREATE TABLE IF NOT EXISTS avatar_moderation_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'flagged', 'ai_rejected')),
  ai_score numeric CHECK (ai_score >= 0 AND ai_score <= 1),
  ai_flags jsonb DEFAULT '{}',
  reviewed_by uuid REFERENCES user_profiles(id) ON DELETE SET NULL,
  review_notes text,
  created_at timestamptz DEFAULT now(),
  reviewed_at timestamptz
);

ALTER TABLE avatar_moderation_queue ENABLE ROW LEVEL SECURITY;

-- Create avatar reports table
CREATE TABLE IF NOT EXISTS avatar_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  reported_user_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  avatar_url text NOT NULL,
  reason text NOT NULL CHECK (reason IN ('inappropriate', 'offensive', 'spam', 'not_real_person', 'other')),
  description text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'action_taken', 'dismissed')),
  reviewed_by uuid REFERENCES user_profiles(id) ON DELETE SET NULL,
  review_notes text,
  created_at timestamptz DEFAULT now(),
  reviewed_at timestamptz
);

ALTER TABLE avatar_reports ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'avatar_moderation_queue' AND policyname = 'Users can view own avatar moderation status'
  ) THEN
    CREATE POLICY "Users can view own avatar moderation status"
    ON avatar_moderation_queue FOR SELECT TO authenticated
    USING (user_id = auth.uid());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'avatar_moderation_queue' AND policyname = 'Users can submit avatar for moderation'
  ) THEN
    CREATE POLICY "Users can submit avatar for moderation"
    ON avatar_moderation_queue FOR INSERT TO authenticated
    WITH CHECK (user_id = auth.uid());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'avatar_moderation_queue' AND policyname = 'Admins can view all moderation queue'
  ) THEN
    CREATE POLICY "Admins can view all moderation queue"
    ON avatar_moderation_queue FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'avatar_moderation_queue' AND policyname = 'Admins can update moderation queue'
  ) THEN
    CREATE POLICY "Admins can update moderation queue"
    ON avatar_moderation_queue FOR UPDATE TO authenticated
    USING (EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid()))
    WITH CHECK (EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'avatar_reports' AND policyname = 'Users can report avatars'
  ) THEN
    CREATE POLICY "Users can report avatars"
    ON avatar_reports FOR INSERT TO authenticated
    WITH CHECK (reporter_user_id = auth.uid() AND reporter_user_id != reported_user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'avatar_reports' AND policyname = 'Users can view own reports'
  ) THEN
    CREATE POLICY "Users can view own reports"
    ON avatar_reports FOR SELECT TO authenticated
    USING (reporter_user_id = auth.uid());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'avatar_reports' AND policyname = 'Admins can view all reports'
  ) THEN
    CREATE POLICY "Admins can view all reports"
    ON avatar_reports FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'avatar_reports' AND policyname = 'Admins can update reports'
  ) THEN
    CREATE POLICY "Admins can update reports"
    ON avatar_reports FOR UPDATE TO authenticated
    USING (EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid()))
    WITH CHECK (EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid()));
  END IF;
END $$;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_avatar_moderation_user_id ON avatar_moderation_queue(user_id);
CREATE INDEX IF NOT EXISTS idx_avatar_moderation_status ON avatar_moderation_queue(status);
CREATE INDEX IF NOT EXISTS idx_avatar_moderation_created_at ON avatar_moderation_queue(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_avatar_reports_reporter ON avatar_reports(reporter_user_id);
CREATE INDEX IF NOT EXISTS idx_avatar_reports_reported ON avatar_reports(reported_user_id);
CREATE INDEX IF NOT EXISTS idx_avatar_reports_status ON avatar_reports(status);
CREATE INDEX IF NOT EXISTS idx_avatar_reports_created_at ON avatar_reports(created_at DESC);

-- Add avatar_status to user_profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'avatar_status'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN avatar_status text DEFAULT 'none' CHECK (avatar_status IN ('none', 'pending', 'approved', 'rejected'));
  END IF;
END $$;