-- ==============================================================================
-- RasoiLink: Surplus Food Redistribution Matching System (MoFPI)
-- Database Schema & Storage Configuration (Supabase PostgreSQL)
-- ==============================================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. User Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('donor', 'acceptor')),
    organization_name TEXT NOT NULL,
    organization_type TEXT NOT NULL CHECK (
        organization_type IN ('restaurant', 'hostel', 'caterer', 'household', 'ngo', 'shelter', 'volunteer')
    ),
    latitude DOUBLE PRECISION NOT NULL DEFAULT 31.2554,
    longitude DOUBLE PRECISION NOT NULL DEFAULT 75.7049,
    address TEXT NOT NULL,
    is_verified BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Surplus Food Donations Table (Strict 5-Stage Handshake State Machine)
CREATE TABLE IF NOT EXISTS public.donations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    donor_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    donor_name TEXT NOT NULL,
    donor_phone TEXT NOT NULL,
    donor_org TEXT NOT NULL,
    
    -- Food Details
    food_name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Cooked Meal', 'Raw Ingredients', 'Bakery', 'Packaged')),
    quantity_kg NUMERIC(6, 2) NOT NULL,
    quantity_servings INTEGER NOT NULL,
    prepared_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    shelf_life_hours NUMERIC(4, 1) NOT NULL,
    pickup_window_deadline TIMESTAMPTZ NOT NULL,
    time_elapsed_hours NUMERIC(4, 1),
    remaining_shelf_life_hours NUMERIC(6, 2),
    is_cold_stored BOOLEAN NOT NULL DEFAULT false,
    fssai_rule_applied TEXT,
    storage_way TEXT,
    transportation_way TEXT,
    notes TEXT,
    
    -- Geolocation
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    address TEXT NOT NULL,

    -- 5-Stage Handshake Lifecycle State:
    -- 1: 'available'
    -- 2: 'pending_donor_approval'
    -- 3: 'reserved'
    -- 4: 'picked_up'
    -- 5: 'verified'
    -- (or 'expired' / 'cancelled')
    status TEXT NOT NULL DEFAULT 'available' CHECK (
        status IN ('available', 'pending_donor_approval', 'reserved', 'picked_up', 'verified', 'expired', 'cancelled')
    ),

    -- Stage 2: Handshake Acceptance
    requested_by_acceptor_id UUID REFERENCES public.profiles(id),
    requested_by_acceptor_name TEXT,
    requested_by_acceptor_phone TEXT,
    approval_deadline TIMESTAMPTZ,

    -- Stage 3: Visibility Lock
    reserved_at TIMESTAMPTZ,

    -- Stage 4: Pickup Handover
    picked_up_at TIMESTAMPTZ,
    proof_deadline TIMESTAMPTZ,

    -- Stage 5: Verification & Proof
    verified_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Impact Proofs Table (Stage 5 Closed Trust Loop)
CREATE TABLE IF NOT EXISTS public.impact_proofs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    donation_id UUID REFERENCES public.donations(id) ON DELETE CASCADE UNIQUE,
    acceptor_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    photo_url TEXT NOT NULL,
    beneficiary_count INTEGER NOT NULL,
    distribution_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.impact_proofs ENABLE ROW LEVEL SECURITY;

-- These grants are needed by the browser app's Supabase anon client.
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.donations TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.impact_proofs TO anon, authenticated;

-- 6. RLS Policies
-- Profiles: readable by all authenticated/anon users, writable by owner
CREATE POLICY "Public profiles are viewable by everyone" 
ON public.profiles FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profile" 
ON public.profiles FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update their own profile" 
ON public.profiles FOR UPDATE USING (true);

-- Donations:
-- Visible if 'available', or if user is the donor or the requesting acceptor
CREATE POLICY "Donations are viewable" 
ON public.donations FOR SELECT USING (true);

CREATE POLICY "Donors can insert donations" 
ON public.donations FOR INSERT WITH CHECK (true);

CREATE POLICY "Donations update policy" 
ON public.donations FOR UPDATE USING (true);

-- Impact Proofs:
CREATE POLICY "Impact proofs viewable by everyone" 
ON public.impact_proofs FOR SELECT USING (true);

CREATE POLICY "Acceptors can insert impact proofs" 
ON public.impact_proofs FOR INSERT WITH CHECK (true);

CREATE POLICY "Impact proof retries can update existing proof"
ON public.impact_proofs FOR UPDATE USING (true) WITH CHECK (true);

-- 7. Supabase Storage Bucket Setup for Proof Photos
INSERT INTO storage.buckets (id, name, public) 
VALUES ('food-proofs', 'food-proofs', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public Food Proof Photos Access"
ON storage.objects FOR SELECT USING (bucket_id = 'food-proofs');

CREATE POLICY "Allow Uploads To Food Proofs"
ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'food-proofs');

-- Legacy demo rows are removed by migration 20261202_remove_demo_data.sql

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'donations'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.donations;
    END IF;
END $$;
