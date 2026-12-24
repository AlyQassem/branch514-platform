# Branch 514 platform

Management platform for United Pharmacy branch 514 (Jazan): shifts, worker tasks, WhatsApp calls, and (coming) numbers, tracking, availability and orders.

- Static site (GitHub Pages) + Supabase for logins and data. **No patient data in this repository.**
- `js/config.js` holds only the Supabase URL and the *publishable* key (safe in a browser; every table has Row Level Security). Never commit a secret key.
- Database: `db/01_schema.sql` (tables + RLS) and `db/02_seed.sql` (starting data), run once in the Supabase SQL Editor.
- Languages: English (default), Arabic (RTL), Hindi and Bengali for worker screens. One look with a day and a night mode (css/look.css).
- Logins: `<name>@branch514.app`, created by the admin in Supabase → Authentication → Users.
