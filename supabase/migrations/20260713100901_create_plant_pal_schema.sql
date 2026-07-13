/*
# Plant Pal AI — Core Schema Migration

## Overview
Migrates the Plant Pal AI backend from SQLite/FastAPI to Supabase Postgres.
Creates all tables needed for the plant health monitoring app with per-user
data isolation via Row Level Security.

## New Tables

### profiles
- `id` (uuid, PK, references auth.users) — one row per signed-up user
- `full_name` (text, not null)
- `created_at` (timestamptz, default now())

### plants
- `id` (uuid, PK)
- `user_id` (uuid, FK → auth.users, default auth.uid())
- `name` (text, not null)
- `species` (text, nullable)
- `location` (text, nullable)
- `health_status` (text, default 'healthy')
- `humidity_pct` (int, nullable)
- `temperature_c` (int, nullable)
- `light_hours` (int, nullable)
- `soil_ph` (float, nullable)
- `watering_interval_days` (int, default 7)
- `last_watered_at` (date, nullable)
- `next_water_due` (date, nullable)
- `notes` (text, nullable)
- `image_url` (text, nullable)
- `created_at` (timestamptz, default now())
- `updated_at` (timestamptz, default now())

### disease_history
- `id` (uuid, PK)
- `plant_id` (uuid, FK → plants, nullable, ON DELETE SET NULL)
- `user_id` (uuid, FK → auth.users, default auth.uid())
- `image_path` (text, nullable)
- `disease` (text, not null)
- `confidence` (float, not null)
- `description`, `causes`, `prevention`, `organic_treatment`,
  `chemical_medicine`, `fertilizer` (all text, nullable)
- `highlight_image_path` (text, nullable)
- `created_at` (timestamptz, default now())

### notifications
- `id` (uuid, PK)
- `user_id` (uuid, FK → auth.users, default auth.uid())
- `title` (text, not null)
- `message` (text, not null)
- `category` (text, default 'general')
- `is_read` (boolean, default false)
- `created_at` (timestamptz, default now())

### care_logs
- `id` (uuid, PK)
- `plant_id` (uuid, FK → plants, ON DELETE CASCADE)
- `action` (text, not null)
- `detail` (text, nullable)
- `created_at` (timestamptz, default now())

## Security
- RLS enabled on ALL tables.
- Owner-scoped CRUD policies on all tables using auth.uid().
- care_logs scoped through parent plant ownership check.

## Notes
1. profiles.id is auto-created from auth.users via trigger.
2. All user_id columns default to auth.uid() so inserts work without
   the client explicitly passing user_id.
3. care_logs uses EXISTS subquery to verify plant ownership.
*/

-- profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "delete_own_profile" ON profiles;
CREATE POLICY "delete_own_profile" ON profiles FOR DELETE
  TO authenticated USING (auth.uid() = id);

-- plants table
CREATE TABLE IF NOT EXISTS plants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  species text,
  location text,
  health_status text NOT NULL DEFAULT 'healthy',
  humidity_pct int CHECK (humidity_pct >= 0 AND humidity_pct <= 100),
  temperature_c int,
  light_hours int,
  soil_ph float,
  watering_interval_days int NOT NULL DEFAULT 7,
  last_watered_at date,
  next_water_due date,
  notes text,
  image_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE plants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_plants" ON plants;
CREATE POLICY "select_own_plants" ON plants FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_plants" ON plants;
CREATE POLICY "insert_own_plants" ON plants FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_plants" ON plants;
CREATE POLICY "update_own_plants" ON plants FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_plants" ON plants;
CREATE POLICY "delete_own_plants" ON plants FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- disease_history table
CREATE TABLE IF NOT EXISTS disease_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plant_id uuid REFERENCES plants(id) ON DELETE SET NULL,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  image_path text,
  disease text NOT NULL,
  confidence float NOT NULL,
  description text,
  causes text,
  prevention text,
  organic_treatment text,
  chemical_medicine text,
  fertilizer text,
  highlight_image_path text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE disease_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_disease_history" ON disease_history;
CREATE POLICY "select_own_disease_history" ON disease_history FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_disease_history" ON disease_history;
CREATE POLICY "insert_own_disease_history" ON disease_history FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_disease_history" ON disease_history;
CREATE POLICY "update_own_disease_history" ON disease_history FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_disease_history" ON disease_history;
CREATE POLICY "delete_own_disease_history" ON disease_history FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_notifications" ON notifications;
CREATE POLICY "select_own_notifications" ON notifications FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_notifications" ON notifications;
CREATE POLICY "insert_own_notifications" ON notifications FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_notifications" ON notifications;
CREATE POLICY "update_own_notifications" ON notifications FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_notifications" ON notifications;
CREATE POLICY "delete_own_notifications" ON notifications FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- care_logs table
CREATE TABLE IF NOT EXISTS care_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plant_id uuid NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  action text NOT NULL,
  detail text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE care_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_care_logs" ON care_logs;
CREATE POLICY "select_own_care_logs" ON care_logs FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM plants WHERE plants.id = care_logs.plant_id AND plants.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "insert_own_care_logs" ON care_logs;
CREATE POLICY "insert_own_care_logs" ON care_logs FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM plants WHERE plants.id = care_logs.plant_id AND plants.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "update_own_care_logs" ON care_logs;
CREATE POLICY "update_own_care_logs" ON care_logs FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM plants WHERE plants.id = care_logs.plant_id AND plants.user_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM plants WHERE plants.id = care_logs.plant_id AND plants.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "delete_own_care_logs" ON care_logs;
CREATE POLICY "delete_own_care_logs" ON care_logs FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM plants WHERE plants.id = care_logs.plant_id AND plants.user_id = auth.uid())
  );

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_plants_user_id ON plants(user_id);
CREATE INDEX IF NOT EXISTS idx_disease_history_user_id ON disease_history(user_id);
CREATE INDEX IF NOT EXISTS idx_disease_history_plant_id ON disease_history(plant_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_care_logs_plant_id ON care_logs(plant_id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Auto-update updated_at on plants
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS plants_updated_at ON plants;
CREATE TRIGGER plants_updated_at
  BEFORE UPDATE ON plants
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();