-- Patients with a recent abnormal lab result
WITH recent_labs AS (
    SELECT
        p.patient_id,
        p.mrn,
        l.test_name,
        l.value,
        l.unit,
        l.collected_at,
        ROW_NUMBER() OVER (
            PARTITION BY p.patient_id, l.test_name
            ORDER BY l.collected_at DESC
        ) AS rn
    FROM patients AS p
    JOIN lab_results AS l ON l.patient_id = p.patient_id
    WHERE l.collected_at >= NOW() - INTERVAL '30 days'
)
SELECT
    mrn,
    test_name,
    value,
    unit,
    collected_at
FROM recent_labs
WHERE rn = 1
  AND value IS NOT NULL
ORDER BY collected_at DESC
LIMIT 100;
