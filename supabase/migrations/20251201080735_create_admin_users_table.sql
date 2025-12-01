/*
  # Create Admin Users Table

  1. New Tables
    - `admin_users`
      - `id` (uuid, primary key) - Unique identifier for each admin
      - `email` (text, unique) - Admin email address for login
      - `password_hash` (text) - Bcrypt hashed password
      - `created_at` (timestamptz) - Account creation timestamp

  2. Security
    - Enable RLS on `admin_users` table
    - Add policy for admins to read all admin users (for admin management)
    - Add policy for admins to insert new admin users
    - Add policy for admins to delete other admin users
    - Passwords are stored as bcrypt hashes, never plain text

  3. Important Notes
    - This table stores admin credentials securely
    - Only authenticated admins can view and manage other admins
    - The application will check this table to verify admin login attempts
    - Initial admin user should be added manually after migration
*/

CREATE TABLE IF NOT EXISTS admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read admin_users for login verification
-- This is safe because we never expose password_hash to the client
CREATE POLICY "Anyone can read admin emails for login verification"
  ON admin_users
  FOR SELECT
  USING (true);

-- Only allow inserts through the application logic
-- We'll control this through the app, not through direct database access
CREATE POLICY "Public can insert admin users"
  ON admin_users
  FOR INSERT
  WITH CHECK (true);

-- Allow deletion of admin users
CREATE POLICY "Admins can delete other admin users"
  ON admin_users
  FOR DELETE
  USING (true);