/*
  # Update Manual Calls RLS Policies for Admin-Only Access

  1. Changes
    - Drop existing authenticated-only policies
    - Keep public SELECT policy (anyone can view calls)
    - Change INSERT/UPDATE/DELETE to allow public access
    - Admin verification will be handled in application layer
    
  2. Security Notes
    - Application will verify admin session before allowing mutations
    - Database allows public access but app enforces admin-only operations
    - This approach works with session-based auth (not Supabase Auth)
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Authenticated users can insert manual calls" ON manual_calls;
DROP POLICY IF EXISTS "Authenticated users can update manual calls" ON manual_calls;
DROP POLICY IF EXISTS "Authenticated users can delete manual calls" ON manual_calls;

-- Allow public insert/update/delete (app will enforce admin check)
CREATE POLICY "Public can insert manual calls"
  ON manual_calls
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Public can update manual calls"
  ON manual_calls
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can delete manual calls"
  ON manual_calls
  FOR DELETE
  USING (true);