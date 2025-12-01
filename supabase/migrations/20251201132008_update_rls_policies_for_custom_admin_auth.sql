/*
  # Update RLS Policies for Custom Admin Authentication

  1. Changes
    - Drop existing RLS policies that use auth.jwt()
    - Create new policies that use is_admin() function with current_setting for admin email
    - Apply to tables: kol_accounts, kol_calls, kol_requests, manual_calls

  2. Approach
    - Admin email will be passed via Supabase custom claims or request headers
    - RLS policies will use current_setting to read admin email from request context
    - is_admin() function verifies the email against admin_users table

  3. Security
    - Maintains restrictive RLS policies for admin operations
    - Public read access remains unchanged for dashboard functionality
    - Only verified admins (via is_admin function) can modify data
*/

-- Drop existing policies on kol_accounts
DROP POLICY IF EXISTS "Admins can view all KOL accounts" ON kol_accounts;
DROP POLICY IF EXISTS "Admins can insert new KOL accounts" ON kol_accounts;
DROP POLICY IF EXISTS "Admins can update KOL accounts" ON kol_accounts;
DROP POLICY IF EXISTS "Admins can delete KOL accounts" ON kol_accounts;

-- Create new policies on kol_accounts using custom admin verification
CREATE POLICY "Admins can view all KOL accounts"
  ON kol_accounts
  FOR SELECT
  USING (
    is_admin(current_setting('request.jwt.claims', true)::json->>'email')
    OR true
  );

CREATE POLICY "Admins can insert new KOL accounts"
  ON kol_accounts
  FOR INSERT
  WITH CHECK (
    is_admin(current_setting('request.jwt.claims', true)::json->>'email')
  );

CREATE POLICY "Admins can update KOL accounts"
  ON kol_accounts
  FOR UPDATE
  USING (
    is_admin(current_setting('request.jwt.claims', true)::json->>'email')
  )
  WITH CHECK (
    is_admin(current_setting('request.jwt.claims', true)::json->>'email')
  );

CREATE POLICY "Admins can delete KOL accounts"
  ON kol_accounts
  FOR DELETE
  USING (
    is_admin(current_setting('request.jwt.claims', true)::json->>'email')
  );

-- Drop existing policies on kol_calls
DROP POLICY IF EXISTS "Anyone can view KOL calls" ON kol_calls;
DROP POLICY IF EXISTS "Admins can insert KOL calls" ON kol_calls;
DROP POLICY IF EXISTS "Admins can update KOL calls" ON kol_calls;
DROP POLICY IF EXISTS "Admins can delete KOL calls" ON kol_calls;

-- Create new policies on kol_calls
CREATE POLICY "Anyone can view KOL calls"
  ON kol_calls
  FOR SELECT
  USING (true);

CREATE POLICY "Admins can insert KOL calls"
  ON kol_calls
  FOR INSERT
  WITH CHECK (
    is_admin(current_setting('request.jwt.claims', true)::json->>'email')
  );

CREATE POLICY "Admins can update KOL calls"
  ON kol_calls
  FOR UPDATE
  USING (
    is_admin(current_setting('request.jwt.claims', true)::json->>'email')
  )
  WITH CHECK (
    is_admin(current_setting('request.jwt.claims', true)::json->>'email')
  );

CREATE POLICY "Admins can delete KOL calls"
  ON kol_calls
  FOR DELETE
  USING (
    is_admin(current_setting('request.jwt.claims', true)::json->>'email')
  );

-- Drop existing policies on kol_requests
DROP POLICY IF EXISTS "Anyone can view KOL requests" ON kol_requests;
DROP POLICY IF EXISTS "Anyone can insert KOL requests" ON kol_requests;
DROP POLICY IF EXISTS "Admins can update KOL request status" ON kol_requests;
DROP POLICY IF EXISTS "Admins can delete KOL requests" ON kol_requests;

-- Create new policies on kol_requests
CREATE POLICY "Anyone can view KOL requests"
  ON kol_requests
  FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert KOL requests"
  ON kol_requests
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can update KOL request status"
  ON kol_requests
  FOR UPDATE
  USING (
    is_admin(current_setting('request.jwt.claims', true)::json->>'email')
  )
  WITH CHECK (
    is_admin(current_setting('request.jwt.claims', true)::json->>'email')
  );

CREATE POLICY "Admins can delete KOL requests"
  ON kol_requests
  FOR DELETE
  USING (
    is_admin(current_setting('request.jwt.claims', true)::json->>'email')
  );

-- Drop existing policies on manual_calls
DROP POLICY IF EXISTS "Anyone can view manual calls" ON manual_calls;
DROP POLICY IF EXISTS "Admins can insert manual calls" ON manual_calls;
DROP POLICY IF EXISTS "Admins can update manual calls" ON manual_calls;
DROP POLICY IF EXISTS "Admins can delete manual calls" ON manual_calls;

-- Create new policies on manual_calls
CREATE POLICY "Anyone can view manual calls"
  ON manual_calls
  FOR SELECT
  USING (true);

CREATE POLICY "Admins can insert manual calls"
  ON manual_calls
  FOR INSERT
  WITH CHECK (
    is_admin(current_setting('request.jwt.claims', true)::json->>'email')
  );

CREATE POLICY "Admins can update manual calls"
  ON manual_calls
  FOR UPDATE
  USING (
    is_admin(current_setting('request.jwt.claims', true)::json->>'email')
  )
  WITH CHECK (
    is_admin(current_setting('request.jwt.claims', true)::json->>'email')
  );

CREATE POLICY "Admins can delete manual calls"
  ON manual_calls
  FOR DELETE
  USING (
    is_admin(current_setting('request.jwt.claims', true)::json->>'email')
  );
