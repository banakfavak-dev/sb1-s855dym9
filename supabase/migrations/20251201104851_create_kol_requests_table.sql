/*
  # Create KOL Request Submission System

  1. New Tables
    - `kol_requests`
      - `id` (uuid, primary key)
      - `account_handle` (text) - Requested X username without @ symbol
      - `requester_name` (text) - Name of person requesting
      - `requester_email` (text) - Email for notifications
      - `reason` (text, nullable) - Why this KOL should be tracked
      - `status` (text) - 'pending', 'approved', or 'rejected'
      - `reviewed_at` (timestamptz, nullable) - When admin reviewed
      - `reviewed_by` (text, nullable) - Admin email who reviewed
      - `rejection_reason` (text, nullable) - Reason if rejected
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on kol_requests table
    - Allow public to insert requests (anyone can submit)
    - Only admins can view and update requests
    - Track duplicate requests prevention

  3. Indexes
    - Index on status for filtering pending requests
    - Index on account_handle for duplicate checking
    - Index on requester_email for tracking user submissions
    - Index on created_at for sorting

  4. Notes
    - Users can submit requests for KOLs not in the system
    - Admins review and approve/reject through admin panel
    - Requesters can be notified via email when processed
*/

-- Create kol_requests table
CREATE TABLE IF NOT EXISTS kol_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_handle text NOT NULL,
  requester_name text NOT NULL,
  requester_email text NOT NULL,
  reason text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_at timestamptz,
  reviewed_by text,
  rejection_reason text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_kol_requests_status ON kol_requests(status);
CREATE INDEX IF NOT EXISTS idx_kol_requests_handle ON kol_requests(account_handle);
CREATE INDEX IF NOT EXISTS idx_kol_requests_email ON kol_requests(requester_email);
CREATE INDEX IF NOT EXISTS idx_kol_requests_created ON kol_requests(created_at DESC);

-- Enable RLS
ALTER TABLE kol_requests ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can insert requests (public submission)
CREATE POLICY "Anyone can submit KOL requests"
  ON kol_requests FOR INSERT
  TO public
  WITH CHECK (true);

-- Policy: Only admins can view all requests
CREATE POLICY "Admins can view all KOL requests"
  ON kol_requests FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.email = (SELECT auth.jwt() ->> 'email')
    )
  );

-- Policy: Only admins can update requests
CREATE POLICY "Admins can update KOL requests"
  ON kol_requests FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.email = (SELECT auth.jwt() ->> 'email')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.email = (SELECT auth.jwt() ->> 'email')
    )
  );

-- Policy: Only admins can delete requests
CREATE POLICY "Admins can delete KOL requests"
  ON kol_requests FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.email = (SELECT auth.jwt() ->> 'email')
    )
  );

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS update_kol_requests_updated_at ON kol_requests;
CREATE TRIGGER update_kol_requests_updated_at
  BEFORE UPDATE ON kol_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create function to check for recent duplicate requests
CREATE OR REPLACE FUNCTION check_recent_duplicate_request(
  p_account_handle text,
  p_requester_email text
)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM kol_requests
    WHERE account_handle = p_account_handle
      AND requester_email = p_requester_email
      AND created_at > now() - interval '7 days'
      AND status = 'pending'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;