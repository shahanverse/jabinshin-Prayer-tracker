# 🕌 Prayer Tracker — Full Deployment Guide
### Shin & Jabin's shared prayer tracker with real-time sync

---

## What you'll set up
- **Supabase** — free cloud database (stores both your prayer data)
- **Vercel** — free hosting (gives you a link to open on any phone)
- **GitHub** — free code host (connects Supabase + Vercel together)

Total time: ~20 minutes. All free. No credit card needed.

---

## PART 1 — Supabase (the database)

### Step 1 — Create a Supabase account
1. Go to **https://supabase.com**
2. Click **Start your project** → sign up with GitHub or email
3. Click **New project**
4. Fill in:
   - **Name:** `prayer-tracker`
   - **Database Password:** make a strong password and save it somewhere
   - **Region:** pick the one closest to you (e.g. Southeast Asia)
5. Click **Create new project** — wait about 60 seconds for it to spin up

### Step 2 — Create the database table
1. In your Supabase project, click **SQL Editor** in the left sidebar
2. Click **New query**
3. Paste this exactly and click **Run**:

```sql
CREATE TABLE prayers (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  person      text NOT NULL,
  date        text NOT NULL,
  checks      jsonb NOT NULL DEFAULT '{}',
  updated_at  timestamptz DEFAULT now(),
  UNIQUE (person, date)
);

ALTER TABLE prayers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all" ON prayers
  FOR ALL USING (true) WITH CHECK (true);
```

You should see "Success. No rows returned." — that means it worked ✅

### Step 3 — Get your API keys
1. Click **Project Settings** (gear icon ⚙️) in the left sidebar
2. Click **API**
3. Copy and save these two values somewhere (you'll need them soon):
   - **Project URL** — looks like `https://abcdefgh.supabase.co`
   - **anon public** key — a long string starting with `eyJ...`

---

## PART 2 — GitHub (code hosting)

### Step 4 — Create a GitHub account
1. Go to **https://github.com** and sign up if you don't have an account

### Step 5 — Upload the project
1. Go to **https://github.com/new**
2. Repository name: `prayer-tracker`
3. Set to **Private** (so only you can see the code)
4. Click **Create repository**
5. On your computer, open the `prayer-app` folder you downloaded
6. Follow the commands GitHub shows you under **"…or push an existing repository"**

> **If you're not comfortable with Git commands**, the easiest alternative:
> - Install **GitHub Desktop** from https://desktop.github.com
> - Open it → File → Add local repository → pick your `prayer-app` folder
> - Click **Publish repository** → name it `prayer-tracker` → set to Private → Publish

---

## PART 3 — Vercel (the website)

### Step 6 — Create a Vercel account
1. Go to **https://vercel.com**
2. Click **Sign Up** → continue with **GitHub** (easiest)

### Step 7 — Deploy the app
1. On Vercel dashboard, click **Add New → Project**
2. Find `prayer-tracker` from your GitHub repos and click **Import**
3. Before clicking Deploy, click **Environment Variables** and add:

| Name | Value |
|------|-------|
| `VITE_SUPABASE_URL` | your Project URL from Step 3 |
| `VITE_SUPABASE_ANON_KEY` | your anon key from Step 3 |

4. Click **Deploy** — wait about 1 minute
5. Vercel gives you a link like `https://prayer-tracker-abc123.vercel.app`

**That link is your app!** Open it on both your phones. 🎉

---

## PART 4 — Using the app

### Both of you open the same link
- Shin opens `https://your-link.vercel.app` on his phone
- Jabin opens `https://your-link.vercel.app` on her phone

### How it works
- When Shin taps a prayer ✅, Jabin's screen updates **in real time** (no refresh needed)
- When Jabin taps a prayer ✅, Shin sees it immediately too
- Data is saved to the cloud — nothing is lost if you close the browser
- Resets automatically every midnight for a fresh day
- Monthly dashboard shows both your full history

### Add it to your home screen (feels like an app)
**iPhone:** Open the link in Safari → tap the Share button → "Add to Home Screen"
**Android:** Open in Chrome → tap the 3-dot menu → "Add to Home Screen"

---

## Troubleshooting

**"Could not connect to database" warning shows**
→ Double-check your environment variables in Vercel → Settings → Environment Variables
→ Make sure there are no extra spaces when you paste the keys
→ After fixing, go to Vercel → Deployments → click the 3 dots → Redeploy

**Prayer times not loading**
→ This uses a free prayer times API — make sure you have internet connection

**Changes not syncing in real time**
→ Make sure Realtime is enabled: Supabase → Database → Replication → check `prayers` table is toggled on

---

## Summary of links
- Your app: given by Vercel after deployment
- Supabase dashboard: https://supabase.com/dashboard
- Vercel dashboard: https://vercel.com/dashboard
