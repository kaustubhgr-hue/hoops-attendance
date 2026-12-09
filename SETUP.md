# Team Attendance: setup (about 10 minutes)

## 1. Install Node.js
Download the LTS version from https://nodejs.org and install it.

## 2. Create the Supabase backend (free)
1. Go to https://supabase.com, sign up, click **New project**. Pick any name and a database password (save it).
2. Wait about 2 minutes for it to finish setting up.
3. Open `supabase/schema.sql` from this folder. At the bottom, replace the 3 example emails with the real admin emails.
4. In Supabase, open **SQL Editor** → **New query**. Paste the whole file and click **Run**. You should see "Success".
5. Go to **Authentication → Sign In / Providers → Email** and turn **off** "Confirm email" (simpler for now, so no confirmation emails).
6. Go to **Project Settings → API** (or "Data API" / "API Keys"). Copy the **Project URL** and the **anon public** key.

## 3. Connect the app
1. In this folder, copy `.env.example` to a new file named `.env`.
2. Paste your URL and anon key into it.

## 4. Run it
Open a terminal in this folder and run:

```
npm install
npm run dev
```

Open http://localhost:5173

## 5. First use
1. **Admin Login** tab → **Create your account** with one of the admin emails.
2. **Players** → add each player (name, jersey, their email).
3. **Past data** → download template → fill Attended/Total (e.g. 40 and 62) → upload → confirm.
4. **Mark attendance** after each practice or match.
5. Players open the site → **Player Login** → **Create your account** with the email you added.

## How % is calculated
- Present and Late count as attended. Absent counts as missed.
- Excused is left out entirely (it doesn't lower anyone's %).
- Overall = past totals + everything marked in the app.

## Adding or removing admins later
In Supabase SQL Editor:
```
insert into admin_emails (email) values ('new.admin@email.com');
```
That person then creates their account on the Admin tab.
