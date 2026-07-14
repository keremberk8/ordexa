-- Remove password column from profiles table
-- This migration removes the password column as we're using Supabase Auth for authentication

-- Drop the password column from profiles table
ALTER TABLE profiles DROP COLUMN IF EXISTS password;

-- Add a comment to clarify that authentication is handled by Supabase Auth
COMMENT ON COLUMN profiles.id IS 'References auth.users(id) - Authentication is handled by Supabase Auth';
COMMENT ON TABLE profiles IS 'Extended user profile information - Authentication handled by Supabase Auth (auth.users)';
