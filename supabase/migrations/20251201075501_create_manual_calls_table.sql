/*
  # Create Manual Trading Calls Table

  1. New Tables
    - `manual_calls`
      - `id` (uuid, primary key) - Unique identifier for each call
      - `coin_symbol` (text) - Cryptocurrency symbol (e.g., BTC, ETH)
      - `coin_name` (text) - Full cryptocurrency name
      - `call_type` (text) - Type of call: 'spot' or 'futures'
      - `risk_level` (text) - Risk level: 'high risk', 'medium risk', 'low risk'
      - `entry_price` (numeric) - Entry price for the trade
      - `stop_loss` (numeric) - Stop loss price
      - `targets` (jsonb) - Array of target objects with price and percentage
      - `current_price` (numeric, nullable) - Current market price
      - `status` (text) - Call status: 'active', 'completed', 'stopped'
      - `category` (text) - Category: 'all', 'pins', 'scalp', 'hold'
      - `leverage` (text, nullable) - Leverage for futures (e.g., '10x')
      - `is_pinned` (boolean) - Whether the call is pinned
      - `created_at` (timestamptz) - Creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp

  2. Security
    - Enable RLS on `manual_calls` table
    - Add policy for anyone to read calls (public dashboard)
    - Add policy for authenticated users to manage calls
*/

CREATE TABLE IF NOT EXISTS manual_calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coin_symbol text NOT NULL,
  coin_name text NOT NULL,
  call_type text NOT NULL CHECK (call_type IN ('spot', 'futures')),
  risk_level text NOT NULL CHECK (risk_level IN ('high risk', 'medium risk', 'low risk')),
  entry_price numeric NOT NULL,
  stop_loss numeric NOT NULL,
  targets jsonb NOT NULL DEFAULT '[]'::jsonb,
  current_price numeric,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'stopped')),
  category text NOT NULL DEFAULT 'all' CHECK (category IN ('all', 'pins', 'scalp', 'hold')),
  leverage text,
  is_pinned boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE manual_calls ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read manual calls"
  ON manual_calls
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert manual calls"
  ON manual_calls
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update manual calls"
  ON manual_calls
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete manual calls"
  ON manual_calls
  FOR DELETE
  TO authenticated
  USING (true);

CREATE INDEX IF NOT EXISTS idx_manual_calls_call_type ON manual_calls(call_type);
CREATE INDEX IF NOT EXISTS idx_manual_calls_category ON manual_calls(category);
CREATE INDEX IF NOT EXISTS idx_manual_calls_is_pinned ON manual_calls(is_pinned);
CREATE INDEX IF NOT EXISTS idx_manual_calls_created_at ON manual_calls(created_at DESC);
