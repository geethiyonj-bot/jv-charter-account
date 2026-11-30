# J V CHARTER ACCOUNT

A Vite + React starter for a company financial workspace.

## Included
- Responsive dashboard with income, expenses, profit/loss, margin and charts.
- Manual transaction entry.
- Upload handling for PDF, XLSX, XLS, CSV, JSON, XML, SQL, TXT, DOCX and common image formats.
- Browser-side text extraction for text-based PDFs and spreadsheet reading.
- CSV/XLSX transaction import when columns include Date, Description, Type (income/expense), Amount.
- Supabase email-link authentication, private file storage and tenant-aware database policies.
- Sample demo transactions for preview.

## Important limitations
This is a starter MVP, not a certified accounting product. PDF extraction is text-only; scanned PDFs need OCR. DOCX and image files are accepted but not parsed yet. PDF figures are not automatically treated as transactions because arbitrary PDF layouts cannot be safely interpreted without document-specific extraction and human verification. Live IDS/IPS, malware scanning, automatic threat blocking, Tally direct integration, GST filing, statutory audit and AI accounting conclusions are NOT implemented. Do not use demo calculations as certified financial statements.

## 1. Run locally
Install Node.js 20 or later. In this folder:
```bash
npm install
cp .env.example .env
npm run dev
```
For a UI preview, leave Supabase values empty and click "Preview with sample data".

## 2. Configure Supabase
1. Create a new Supabase project only for J V Charter Account.
2. Open SQL Editor and run `supabase/schema.sql`.
3. In Authentication > URL Configuration, add your Vercel domain to Site URL / Redirect URLs.
4. Copy Project URL and anon/publishable key into `.env` (local) and Vercel Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. In Supabase SQL Editor, sign in to the app first, then create the first company and membership. Use SQL Editor with your authenticated user UUID:
```sql
-- Find the user UUID in Authentication > Users.
insert into public.companies(name, created_by)
values ('Your Company Name', 'YOUR_AUTH_USER_UUID')
returning id;
-- Use the returned company UUID:
insert into public.company_members(company_id, user_id, role)
values ('YOUR_COMPANY_UUID', 'YOUR_AUTH_USER_UUID', 'owner');
```
6. The storage bucket is created as private by the SQL script.

## 3. Deploy to GitHub and Vercel
1. Create a NEW GitHub repository named `jv-charter-account`.
2. Upload the contents of this folder (not the ZIP file itself).
3. In Vercel, choose Add New > Project and import that repository.
4. Framework preset: Vite. Build command: `npm run build`. Output directory: `dist`.
5. Add the two Supabase environment variables in Vercel Project Settings > Environment Variables.
6. Deploy. After deployment, add the exact Vercel domain to Supabase Auth redirect URLs.

## 4. Spreadsheet format for transaction import
Use these columns:
| Date | Description | Type | Amount |
|---|---|---|---:|
| 2026-11-01 | Customer receipt | income | 25000 |
| 2026-11-02 | Supplier payment | expense | 9000 |

## Security notes
- Never put Supabase service-role keys in browser code, GitHub, or Vercel `VITE_` variables.
- Only the Supabase anon/publishable key belongs in the frontend.
- Review RLS policies and test with two separate company users before uploading real financial data.
- Use MFA, backups, retention controls, audit logging and a security review before production use.


## Bible verse display
A readable Bible verse banner appears on the sign-in screen and inside the workspace. It changes automatically every 18 seconds, pauses while the user hovers over it or focuses its controls, and includes previous/next buttons. The displayed verses use public-domain King James Version wording.
