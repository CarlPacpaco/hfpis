-- HFPIS Supabase Schema (Local-First Architecture)
-- Purpose: Authentication and Centralized Audit Logging
-- Note: Clinical data is now stored exclusively in the local SQLite database.

-- 1. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  action TEXT NOT NULL,
  target_table TEXT,
  target_id TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- 2. Policies
-- Users can insert their own logs
CREATE POLICY "Users can insert audit logs" ON audit_logs 
  FOR INSERT TO authenticated 
  WITH CHECK (auth.uid() = user_id);

-- Only Admins can view audit logs
CREATE POLICY "Admins can view audit logs" ON audit_logs 
  FOR SELECT TO authenticated 
  USING (
    EXISTS (
      SELECT 1 FROM auth.users 
      WHERE auth.users.id = auth.uid() 
      AND auth.users.raw_app_meta_data->>'role' = 'Admin'
    )
  );
