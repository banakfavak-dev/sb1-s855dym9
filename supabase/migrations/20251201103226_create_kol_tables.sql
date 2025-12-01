/*
  # Create KOL (Key Opinion Leader) Tracking Tables

  1. New Tables
    - `kol_accounts`
      - `id` (uuid, primary key)
      - `account_handle` (text, unique) - X/Twitter handle without @ symbol
      - `account_name` (text) - Display name of the KOL
      - `follower_count` (integer) - Number of followers (optional)
      - `account_url` (text) - Full URL to X/Twitter profile
      - `is_active` (boolean) - Whether to track this KOL
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `kol_calls`
      - `id` (uuid, primary key)
      - `kol_account_id` (uuid, foreign key) - References kol_accounts
      - `coin_symbol` (text) - Crypto symbol (e.g., BTC, ETH)
      - `coin_name` (text) - Full coin name
      - `coin_gecko_id` (text) - CoinGecko ID for price fetching
      - `call_price` (decimal) - Price when the call was made
      - `call_timestamp` (timestamptz) - When the KOL made the call
      - `current_price` (decimal) - Latest price (updated periodically)
      - `price_change_percentage` (decimal) - Calculated percentage change
      - `status` (text) - 'active' or 'closed'
      - `exit_price` (decimal, nullable) - Price when position was closed
      - `exit_timestamp` (timestamptz, nullable) - When the call was closed
      - `notes` (text, nullable) - Additional notes about the call
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on both tables
    - Public read access for all users
    - Only authenticated admin users can insert/update/delete

  3. Indexes
    - Index on kol_account_id for faster lookups
    - Index on status for filtering active calls
    - Index on call_timestamp for sorting
*/

-- Create kol_accounts table
CREATE TABLE IF NOT EXISTS kol_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_handle text UNIQUE NOT NULL,
  account_name text NOT NULL,
  follower_count integer DEFAULT 0,
  account_url text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create kol_calls table
CREATE TABLE IF NOT EXISTS kol_calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kol_account_id uuid NOT NULL REFERENCES kol_accounts(id) ON DELETE CASCADE,
  coin_symbol text NOT NULL,
  coin_name text NOT NULL,
  coin_gecko_id text NOT NULL,
  call_price decimal(20, 8) NOT NULL,
  call_timestamp timestamptz NOT NULL,
  current_price decimal(20, 8),
  price_change_percentage decimal(10, 2),
  status text DEFAULT 'active' CHECK (status IN ('active', 'closed')),
  exit_price decimal(20, 8),
  exit_timestamp timestamptz,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_kol_calls_account_id ON kol_calls(kol_account_id);
CREATE INDEX IF NOT EXISTS idx_kol_calls_status ON kol_calls(status);
CREATE INDEX IF NOT EXISTS idx_kol_calls_timestamp ON kol_calls(call_timestamp DESC);

-- Enable RLS
ALTER TABLE kol_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE kol_calls ENABLE ROW LEVEL SECURITY;

-- Policies for kol_accounts
CREATE POLICY "Anyone can view KOL accounts"
  ON kol_accounts FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Only admins can insert KOL accounts"
  ON kol_accounts FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.email = (SELECT auth.jwt() ->> 'email')
    )
  );

CREATE POLICY "Only admins can update KOL accounts"
  ON kol_accounts FOR UPDATE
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

CREATE POLICY "Only admins can delete KOL accounts"
  ON kol_accounts FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.email = (SELECT auth.jwt() ->> 'email')
    )
  );

-- Policies for kol_calls
CREATE POLICY "Anyone can view KOL calls"
  ON kol_calls FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Only admins can insert KOL calls"
  ON kol_calls FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.email = (SELECT auth.jwt() ->> 'email')
    )
  );

CREATE POLICY "Only admins can update KOL calls"
  ON kol_calls FOR UPDATE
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

CREATE POLICY "Only admins can delete KOL calls"
  ON kol_calls FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.email = (SELECT auth.jwt() ->> 'email')
    )
  );

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
DROP TRIGGER IF EXISTS update_kol_accounts_updated_at ON kol_accounts;
CREATE TRIGGER update_kol_accounts_updated_at
  BEFORE UPDATE ON kol_accounts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_kol_calls_updated_at ON kol_calls;
CREATE TRIGGER update_kol_calls_updated_at
  BEFORE UPDATE ON kol_calls
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();