-- Safe, idempotent backfill for public.hospitals.blood_group using exact
-- spreadsheet mappings matched by both registration_license_id and email.
--
-- Safety guarantees:
-- 1. Does NOT delete, recreate, truncate, or modify any existing column values.
-- 2. Updates ONLY blood_group, and ONLY where blood_group IS NULL.
-- 3. Matches strictly on (registration_license_id, profiles.email).
-- 4. Leaves all unmatched existing hospital records untouched.
-- 5. Does NOT assign random or dummy blood groups.

BEGIN;

-- Count before backfill
SELECT
  COUNT(*) AS total_hospitals_before,
  COUNT(*) FILTER (WHERE blood_group IS NOT NULL) AS with_blood_group_before,
  COUNT(*) FILTER (WHERE blood_group IS NULL) AS without_blood_group_before
FROM public.hospitals;

-- Backfill blood_group strictly from verified spreadsheet rows 14-28
WITH mapping(registration_license_id, email, blood_group) AS (
  VALUES
    ('TEST-LIC-0014', 'mira.mali@example.com',      'AB-'),
    ('TEST-LIC-0015', 'neha.thakur@example.com',    'O+'),
    ('TEST-LIC-0016', 'nikhil.mehta@example.com',   'O-'),
    ('TEST-LIC-0017', 'pooja.singh@example.com',    'A+'),
    ('TEST-LIC-0018', 'rohan.kale@example.com',     'A-'),
    ('TEST-LIC-0019', 'saanvi.sawant@example.com',  'B+'),
    ('TEST-LIC-0020', 'sahil.rane@example.com',     'B-'),
    ('TEST-LIC-0021', 'tanvi.nair@example.com',     'AB+'),
    ('TEST-LIC-0022', 'vedant.verma@example.com',   'AB-'),
    ('TEST-LIC-0023', 'yash.gupte@example.com',     'O+'),
    ('TEST-LIC-0024', 'zoya.salunkhe@example.com',  'O-'),
    ('TEST-LIC-0025', 'aakash.dhole@example.com',   'A+'),
    ('TEST-LIC-0026', 'bhakti.saxena@example.com',  'A-'),
    ('TEST-LIC-0027', 'chetan.khan@example.com',    'B+'),
    ('TEST-LIC-0028', 'gauri.shaikh@example.com',   'B-')
)
UPDATE public.hospitals AS h
SET blood_group = m.blood_group
FROM mapping AS m
JOIN public.profiles AS p
  ON LOWER(p.email) = LOWER(m.email)
WHERE h.user_id = p.id
  AND h.registration_license_id = m.registration_license_id
  AND h.blood_group IS NULL;

-- Count after backfill
SELECT
  COUNT(*) AS total_hospitals_after,
  COUNT(*) FILTER (WHERE blood_group IS NOT NULL) AS with_blood_group_after,
  COUNT(*) FILTER (WHERE blood_group IS NULL) AS without_blood_group_after
FROM public.hospitals;

COMMIT;

-- Optional per-record check (read-only)
-- SELECT h.registration_license_id, p.email, h.hospital_name, h.blood_group
-- FROM public.hospitals h
-- LEFT JOIN public.profiles p ON p.id = h.user_id
-- ORDER BY h.registration_license_id;
