-- ============================================================================
-- Migration 007: Change Membership ID prefix/format from HUD-0001 to HICT-001
-- ============================================================================

-- 1. Convert any existing HUD-XXXX IDs to HICT-XXX
UPDATE public.members
SET membership_id = 'HICT-' || LPAD(SUBSTRING(membership_id FROM 5)::INTEGER::TEXT, 3, '0')
WHERE membership_id ~ '^HUD-[0-9]+$';

-- 2. Update sequential Membership ID generator to HICT-001, HICT-002, ...
CREATE OR REPLACE FUNCTION public.get_next_membership_id()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  max_num INTEGER;
  next_num INTEGER;
BEGIN
  SELECT COALESCE(
    MAX(
      CASE
        WHEN membership_id ~ '^HICT-[0-9]+$'
        THEN SUBSTRING(membership_id FROM 6)::INTEGER
        ELSE 0
      END
    ),
    0
  )
  INTO max_num
  FROM public.members;

  SELECT gs
  INTO next_num
  FROM generate_series(1, max_num + 1) AS gs
  WHERE NOT EXISTS (
    SELECT 1
    FROM public.members m
    WHERE m.membership_id = 'HICT-' || LPAD(gs::TEXT, 3, '0')
  )
  ORDER BY gs ASC
  LIMIT 1;

  RETURN 'HICT-' || LPAD(next_num::TEXT, 3, '0');
END;
$$;
