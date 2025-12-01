/*
  # Simplify Admin RLS Policies

  1. Changes
    - Remove complex admin verification from RLS policies
    - Allow INSERT/UPDATE/DELETE operations for service role (used by admin)
    - Keep public read access for all users
    - Admins will use service role key for write operations

  2. Approach
    - Public (anon) role can only SELECT (read)
    - Service role bypasses RLS completely (used by admin operations)
    - Application layer controls admin authentication via localStorage sessions
    - Simple and effective - no complex RLS logic needed

  3. Security
    - Service role key is only used server-side or by verified admins
    - Public users can only read data via anon key
    - Admin session verification happens in application layer before using service role
*/

-- Drop all existing policies
DROP POLICY IF EXISTS "Admins can view all KOL accounts" ON kol_accounts;
DROP POLICY IF EXISTS "Admins can insert new KOL accounts" ON kol_accounts;
DROP POLICY IF EXISTS "Admins can update KOL accounts" ON kol_accounts;
DROP POLICY IF EXISTS "Admins can delete KOL accounts" ON kol_accounts;
DROP POLICY IF EXISTS "Anyone can view KOL calls" ON kol_calls;
DROP POLICY IF EXISTS "Admins can insert KOL calls" ON kol_calls;
DROP POLICY IF EXISTS "Admins can update KOL calls" ON kol_calls;
DROP POLICY IF EXISTS "Admins can delete KOL calls" ON kol_calls;
DROP POLICY IF EXISTS "Anyone can view KOL requests" ON kol_requests;
DROP POLICY IF EXISTS "Anyone can insert KOL requests" ON kol_requests;
DROP POLICY IF EXISTS "Admins can update KOL request status" ON kol_requests;
DROP POLICY IF EXISTS "Admins can delete KOL requests" ON kol_requests;
DROP POLICY IF EXISTS "Anyone can view manual calls" ON manual_calls;
DROP POLICY IF EXISTS "Admins can insert manual calls" ON manual_calls;
DROP POLICY IF EXISTS "Admins can update manual calls" ON manual_calls;
DROP POLICY IF EXISTS "Admins can delete manual calls" ON manual_calls;

-- KOL Accounts - Public read only
CREATE POLICY "Public can view KOL accounts"
  ON kol_accounts
  FOR SELECT
  USING (true);

-- KOL Calls - Public read only
CREATE POLICY "Public can view KOL calls"
  ON kol_calls
  FOR SELECT
  USING (true);

-- KOL Requests - Public can read and create requests
CREATE POLICY "Public can view KOL requests"
  ON kol_requests
  FOR SELECT
  USING (true);

CREATE POLICY "Public can create KOL requests"
  ON kol_requests
  FOR INSERT
  WITH CHECK (true);

-- Manual Calls - Public read only
CREATE POLICY "Public can view manual calls"
  ON manual_calls
  FOR SELECT
  USING (true);
