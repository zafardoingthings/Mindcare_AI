/*
  # Grant auth schema permissions to service_role

  This migration fixes the "Database error saving new user" issue by granting
  the necessary permissions to the service_role for the auth schema.

  1. Permissions
    - Grant USAGE on auth schema to service_role
    - Grant SELECT, INSERT, UPDATE, DELETE on all auth tables to service_role
*/

-- Grant permission to service_role on the auth schema
GRANT USAGE ON SCHEMA auth TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA auth TO service_role;