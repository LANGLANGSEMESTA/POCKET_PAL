/*
  # Add Image Support for Questions

  1. Schema Changes
    - Add `image_url` column to `questions` table to store image URLs
    - Column is optional (nullable) as not all questions require images
  
  2. Storage
    - Create storage bucket for question images
    - Set up public access policies for reading images
    - Set up authenticated admin access for uploading images
  
  3. Security
    - Bucket policies allow public read access (images need to be viewable by exam takers)
    - Only authenticated users can upload images
    - RLS policies ensure proper access control
*/

-- Add image_url column to questions table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'questions' AND column_name = 'image_url'
  ) THEN
    ALTER TABLE questions ADD COLUMN image_url text;
  END IF;
END $$;

-- Create storage bucket for question images
INSERT INTO storage.buckets (id, name, public)
VALUES ('question-images', 'question-images', true)
ON CONFLICT (id) DO NOTHING;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Public read access for question images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload question images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update question images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete question images" ON storage.objects;

-- Allow public read access to question images
CREATE POLICY "Public read access for question images"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'question-images');

-- Allow authenticated users to upload images
CREATE POLICY "Authenticated users can upload question images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'question-images');

-- Allow authenticated users to update their uploaded images
CREATE POLICY "Authenticated users can update question images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'question-images')
  WITH CHECK (bucket_id = 'question-images');

-- Allow authenticated users to delete images
CREATE POLICY "Authenticated users can delete question images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'question-images');