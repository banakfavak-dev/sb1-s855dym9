/*
  # Create Admin Verification Function

  1. New Functions
    - `is_admin(admin_email text)` - Verifies if an email belongs to an admin user
      - Returns boolean: true if email exists in admin_users table, false otherwise
      - Used by RLS policies to check admin permissions without auth.jwt()

  2. Purpose
    - Replaces auth.jwt() checks in RLS policies with simpler email-based verification
    - Allows admin authentication using custom headers instead of Supabase Auth
    - Provides consistent admin verification across all protected tables

  3. Security Notes
    - Function is marked as SECURITY DEFINER to bypass RLS when checking admin_users table
    - Only checks if email exists in admin_users table, does not expose sensitive data
    - Must be used in combination with proper session management in the application layer
*/

-- Create function to verify if an email belongs to an admin user
CREATE OR REPLACE FUNCTION is_admin(admin_email text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM admin_users
    WHERE email = admin_email
  );
END;
$$;

-- Grant execute permission to authenticated and anon roles
GRANT EXECUTE ON FUNCTION is_admin(text) TO authenticated, anon;
