---
name: org-chart-data-model
description: Knowledge about OrgMap's data model for organizational charts
---

# OrgMap Data Model

## Database Schema

### Companies Table
- `id` (UUID PK) — Unique company identifier
- `name` (VARCHAR 255) — Company name
- `domain` (VARCHAR 255) — Company domain (e.g., microsoft.com)
- `website_url` (TEXT) — Full website URL
- `industry` (VARCHAR 255) — Industry category
- `logo_url` (TEXT) — Company logo URL
- `created_at`, `updated_at` (TIMESTAMP)

### Employees Table
- `id` (UUID PK) — Unique employee identifier
- `company_id` (UUID FK → companies) — Which company they belong to
- `full_name` (VARCHAR 255) — Full name
- `title` (VARCHAR 255) — Job title
- `department` (VARCHAR 255) — Department name
- `email` (VARCHAR 255) — Email address
- `linkedin_url` (TEXT) — LinkedIn profile URL
- `profile_image_url` (TEXT) — Profile photo URL
- `seniority_level` (VARCHAR 50) — One of: c_suite, vp, director, manager, senior, mid, junior
- `source` (VARCHAR 50) — Data source: linkedin, website, manual
- `confidence_score` (FLOAT) — AI confidence 0.0-1.0
- `is_manually_edited` (BOOLEAN) — Whether user has manually edited this record

### Reporting Relationships Table
- `id` (UUID PK)
- `employee_id` (UUID FK → employees) — The employee (reports to manager)
- `manager_id` (UUID FK → employees, nullable) — The manager (null = root/CEO)
- `relationship_type` (VARCHAR 50) — "direct" or "dotted_line"
- `source` (VARCHAR 50) — "ai_inferred" or "manual"
- `confidence_score` (FLOAT) — Confidence of the relationship

## Querying the Org Tree
Use recursive CTEs to traverse the hierarchy:
```sql
WITH RECURSIVE org_tree AS (
    SELECT e.id, e.full_name, e.title, e.department, r.manager_id, 0 AS depth
    FROM employees e
    LEFT JOIN reporting_relationships r ON r.employee_id = e.id
    WHERE r.manager_id IS NULL AND e.company_id = :company_id

    UNION ALL

    SELECT e.id, e.full_name, e.title, e.department, r.manager_id, ot.depth + 1
    FROM employees e
    JOIN reporting_relationships r ON r.employee_id = e.id
    JOIN org_tree ot ON r.manager_id = ot.id
)
SELECT * FROM org_tree ORDER BY depth, full_name;
```

## Key Rules
- Manual edits (`is_manually_edited = TRUE`) are NEVER overwritten by scraping
- Each employee can have exactly ONE direct reporting relationship
- Employees can additionally have dotted-line relationships
- Confidence scores below 0.5 should be flagged in the UI
