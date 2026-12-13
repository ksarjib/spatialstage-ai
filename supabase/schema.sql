-- SpatialStage AI Database Schema
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    plan_tier TEXT NOT NULL DEFAULT 'free' CHECK (plan_tier IN ('free', 'pro', 'agency')),
    credits_remaining INTEGER NOT NULL DEFAULT 10,
    stripe_customer_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Room projects
CREATE TABLE IF NOT EXISTS room_projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT 'Untitled Room',
    original_image_url TEXT,
    decluttered_image_url TEXT,
    depth_map_url TEXT,
    room_dimensions JSONB DEFAULT '{"width_m": 5.0, "depth_m": 4.0}'::jsonb,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'processing', 'staged', 'exported')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Staged items
CREATE TABLE IF NOT EXISTS staged_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES room_projects(id) ON DELETE CASCADE,
    catalog_sku TEXT NOT NULL,
    glb_url TEXT,
    position_x REAL NOT NULL DEFAULT 0,
    position_y REAL NOT NULL DEFAULT 0,
    position_z REAL NOT NULL DEFAULT 0,
    rotation_y REAL NOT NULL DEFAULT 0,
    scale REAL NOT NULL DEFAULT 1.0,
    material_override TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_room_projects_user_id ON room_projects(user_id);
CREATE INDEX IF NOT EXISTS idx_staged_items_project_id ON staged_items(project_id);

-- Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE staged_items ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile"
    ON profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
    ON profiles FOR UPDATE
    USING (auth.uid() = id);

-- Room projects policies
CREATE POLICY "Users can view own projects"
    ON room_projects FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own projects"
    ON room_projects FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own projects"
    ON room_projects FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own projects"
    ON room_projects FOR DELETE
    USING (auth.uid() = user_id);

-- Staged items policies (via project ownership)
CREATE POLICY "Users can view items in own projects"
    ON staged_items FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM room_projects
            WHERE room_projects.id = staged_items.project_id
            AND room_projects.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert items in own projects"
    ON staged_items FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM room_projects
            WHERE room_projects.id = staged_items.project_id
            AND room_projects.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update items in own projects"
    ON staged_items FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM room_projects
            WHERE room_projects.id = staged_items.project_id
            AND room_projects.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete items in own projects"
    ON staged_items FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM room_projects
            WHERE room_projects.id = staged_items.project_id
            AND room_projects.user_id = auth.uid()
        )
    );

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email)
    VALUES (NEW.id, NEW.email);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
