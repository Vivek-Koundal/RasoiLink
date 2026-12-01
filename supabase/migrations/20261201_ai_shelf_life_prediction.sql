ALTER TABLE public.donations
    ADD COLUMN IF NOT EXISTS time_elapsed_hours NUMERIC(4, 1),
    ADD COLUMN IF NOT EXISTS remaining_shelf_life_hours NUMERIC(6, 2),
    ADD COLUMN IF NOT EXISTS is_cold_stored BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS fssai_rule_applied TEXT,
    ADD COLUMN IF NOT EXISTS storage_way TEXT,
    ADD COLUMN IF NOT EXISTS transportation_way TEXT;
