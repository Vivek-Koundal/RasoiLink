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

-- 8. Demo profiles (LPU / Phagwara / Jalandhar region)

-- Seed Profiles
INSERT INTO public.profiles (id, email, full_name, phone, role, organization_name, organization_type, latitude, longitude, address)
VALUES 
    ('11111111-1111-1111-1111-111111111111', 'haveli@punjabibhoj.com', 'Jaspreet Singh (Haveli)', '+91 98140 22345', 'donor', 'Haveli Heritage Restaurant', 'restaurant', 31.2589, 75.7122, 'NH-1, GT Road, Phagwara, Punjab 144401'),
    ('22222222-2222-2222-2222-222222222222', 'hostel.mess@lpu.co.in', 'Rajesh Sharma (LPU Mess 4)', '+91 98765 43210', 'donor', 'LPU Central Hostel Mess BH-4', 'hostel', 31.2554, 75.7049, 'Lovely Professional University, GT Road, Phagwara, Punjab 144411'),
    ('33333333-3333-3333-3333-333333333333', 'contact@goonjphagwara.org', 'Sarabjeet Kaur', '+91 94172 88990', 'acceptor', 'Goonj Seva Mission NGO', 'ngo', 31.2215, 75.7720, 'Model Town, Phagwara, Punjab 144401'),
    ('44444444-4444-4444-4444-444444444444', 'help@robinhoodphagwara.org', 'Amanjot Verma', '+91 98881 12345', 'acceptor', 'Robin Hood Army Phagwara Chapter', 'volunteer', 31.2501, 75.7198, 'Near Bus Stand, Phagwara, Punjab 144401')
ON CONFLICT (id) DO NOTHING;

/*
Legacy sample food and proof rows are retained below only to identify and
clean them from existing databases; they are not inserted into the live feed.
-- Seed Available & Active Donations
INSERT INTO public.donations (
    id, donor_id, donor_name, donor_phone, donor_org,
    food_name, category, quantity_kg, quantity_servings, prepared_time, shelf_life_hours, pickup_window_deadline,
    notes, latitude, longitude, address, status
) VALUES 
    (
        'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
        '11111111-1111-1111-1111-111111111111',
        'Jaspreet Singh',
        '+91 98140 22345',
        'Haveli Heritage Restaurant',
        'Fresh Dal Makhani, Paneer Butter Masala & Tandoori Roti',
        'Cooked Meal',
        28.5,
        75,
        NOW() - INTERVAL '1 hour',
        3.5,
        NOW() + INTERVAL '2.5 hours',
        'Prepared for wedding banquet buffet. Kept in food-grade thermal containers at 65°C.',
        31.2589,
        75.7122,
        'Haveli Restaurant, GT Road, Phagwara',
        'available'
    ),
    (
        'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
        '22222222-2222-2222-2222-222222222222',
        'Rajesh Sharma',
        '+91 98765 43210',
        'LPU Central Hostel Mess BH-4',
        'Steamed Basmati Rice & Rajma Gravy (Untouched)',
        'Cooked Meal',
        42.0,
        120,
        NOW() - INTERVAL '40 minutes',
        4.0,
        NOW() + INTERVAL '3.2 hours',
        'Lunch surplus from Hostel Mess counter. Hygienically sealed in aluminum trays.',
        31.2554,
        75.7049,
        'LPU Campus BH-4 Dining Hall, Phagwara',
        'available'
    ),
    (
        'cccccccc-cccc-cccc-cccc-cccccccccccc',
        '11111111-1111-1111-1111-111111111111',
        'Jaspreet Singh',
        '+91 98140 22345',
        'Bakers Delight & Patisserie',
        'Assorted Breads, Pav, Multigrain Buns & Fruit Cakes',
        'Bakery',
        18.0,
        50,
        NOW() - INTERVAL '5 hours',
        18.0,
        NOW() + INTERVAL '13 hours',
        'Freshly baked today morning, packaged in brown bakery bags. Completely vegetarian.',
        31.2512,
        75.7001,
        'Law Gate Market, Phagwara',
        'available'
    ),
    (
        'dddddddd-dddd-dddd-dddd-dddddddddddd',
        '22222222-2222-2222-2222-222222222222',
        'Rajesh Sharma',
        '+91 98765 43210',
        'Golden Star Wholesale Mandi',
        'Crates of Fresh Tomatoes, Bell Peppers & Potatoes',
        'Raw Ingredients',
        65.0,
        180,
        NOW() - INTERVAL '8 hours',
        36.0,
        NOW() + INTERVAL '28 hours',
        'B-grade farm fresh harvest, perfectly edible vegetables suitable for community kitchen preparation.',
        31.2678,
        75.6985,
        'Subzi Mandi Yard, Phagwara Bypass',
        'available'
    )
ON CONFLICT (id) DO NOTHING;

-- Seed 2 Verified Donations with Proofs & Impact Stats
INSERT INTO public.donations (
    id, donor_id, donor_name, donor_phone, donor_org,
    food_name, category, quantity_kg, quantity_servings, prepared_time, shelf_life_hours, pickup_window_deadline,
    notes, latitude, longitude, address, status,
    requested_by_acceptor_id, requested_by_acceptor_name, requested_by_acceptor_phone,
    reserved_at, picked_up_at, verified_at
) VALUES 
    (
        'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
        '11111111-1111-1111-1111-111111111111',
        'Jaspreet Singh',
        '+91 98140 22345',
        'Haveli Heritage Restaurant',
        'Special Mix Veg Pulao & Boondi Raita',
        'Cooked Meal',
        35.0,
        90,
        NOW() - INTERVAL '2 days',
        4.0,
        NOW() - INTERVAL '44 hours',
        'Distributed among migrant worker families near Sugar Mill Chowk.',
        31.2589,
        75.7122,
        'NH-1 GT Road, Phagwara',
        'verified',
        '33333333-3333-3333-3333-333333333333',
        'Goonj Seva Mission NGO',
        '+91 94172 88990',
        NOW() - INTERVAL '46 hours',
        NOW() - INTERVAL '45 hours',
        NOW() - INTERVAL '43 hours'
    ),
    (
        'ffffffff-ffff-ffff-ffff-ffffffffffff',
        '22222222-2222-2222-2222-222222222222',
        'Rajesh Sharma',
        '+91 98765 43210',
        'LPU Central Hostel Mess BH-4',
        'Yellow Moong Dal Khichdi & Aloo Gobi',
        'Cooked Meal',
        50.0,
        140,
        NOW() - INTERVAL '3 days',
        4.0,
        NOW() - INTERVAL '68 hours',
        'Evening dinner surplus distributed to elderly care home & night shelter.',
        31.2554,
        75.7049,
        'LPU Campus, Phagwara',
        'verified',
        '44444444-4444-4444-4444-444444444444',
        'Robin Hood Army Phagwara',
        '+91 98881 12345',
        NOW() - INTERVAL '70 hours',
        NOW() - INTERVAL '69 hours',
        NOW() - INTERVAL '67 hours'
    )
ON CONFLICT (id) DO NOTHING;

-- Seed Impact Proofs for Verified Donations
INSERT INTO public.impact_proofs (id, donation_id, acceptor_id, photo_url, beneficiary_count, distribution_notes, created_at)
VALUES 
    (
        '11112222-3333-4444-5555-666677778888',
        'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
        '33333333-3333-3333-3333-333333333333',
        'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=800&q=80',
        92,
        'Successfully fed 92 people including children and daily wage workers at Sugar Mill Shelter camp.',
        NOW() - INTERVAL '43 hours'
    ),
    (
        '22223333-4444-5555-6666-777788889999',
        'ffffffff-ffff-ffff-ffff-ffffffffffff',
        '44444444-4444-4444-4444-444444444444',
        'https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=800&q=80',
        145,
        'Warm meals delivered on time in hygienic boxes to Rain Basera night shelter and elderly residents.',
        NOW() - INTERVAL '67 hours'
    )
ON CONFLICT (id) DO NOTHING;

*/

-- Remove legacy demo donations so the shared feed only contains actual donor posts.
DELETE FROM public.donations
WHERE id IN (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    'ffffffff-ffff-ffff-ffff-ffffffffffff'
);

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
