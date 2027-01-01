-- Safely add blood_group mapping to public.hospitals without modifying existing rows.
-- Supports the 8 standard ABO/Rh blood groups: A+, A-, B+, B-, AB+, AB-, O+, O-.

ALTER TABLE public.hospitals
  ADD COLUMN IF NOT EXISTS blood_group text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'hospitals_blood_group_check'
      AND conrelid = 'public.hospitals'::regclass
  ) THEN
    ALTER TABLE public.hospitals
      ADD CONSTRAINT hospitals_blood_group_check
      CHECK (
        blood_group IS NULL
        OR blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')
      );
  END IF;
END $$;

-- Ensure blood_groups_available exists for compatibility with HospitalProfileSection.
-- Does not overwrite existing values.
ALTER TABLE public.hospitals
  ADD COLUMN IF NOT EXISTS blood_groups_available text[] DEFAULT '{}'::text[];
