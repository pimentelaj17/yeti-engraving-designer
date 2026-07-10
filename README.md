# YETI 20oz Rambler — Engraving Designer

An interactive web tool where customers design a custom engraving for a YETI 20oz
Rambler tumbler (pick font, size, orientation, color, or upload a logo), see a live
preview on the tumbler, and email the finished design + engraving specs to your shop.

## What the customer can do
- Type text and choose from 10 fonts (script, serif, sans, heavy display)
- Adjust font size, rotation, and engraving color
- Choose orientation: horizontal, arched up, arched down, or vertical stacked
- Upload an image/logo and scale it
- Preview on different tumbler colors (Stainless, Black, Navy, etc.)
- Drag the design to reposition it, or use Left/Center/Right presets
- Send you the design — you receive an email with the **preview image**, any
  **uploaded artwork**, and a table of **engraving specs** (font, size, position, etc.)

## Setup

1. Install dependencies (already done if you ran `npm install`):
   ```
   npm install
   ```

2. Configure email. Copy the example file and fill in your details:
   ```
   copy .env.example .env
   ```
   Then edit `.env`:
   - `ORDER_TO_EMAIL` — where designs are sent (your shop inbox)
   - For **Gmail**, keep the Gmail SMTP settings and set `SMTP_USER` to your Gmail
     address and `SMTP_PASS` to a **Gmail App Password**
     (create one at https://myaccount.google.com/apppasswords — requires 2FA on).

3. Start the site:
   ```
   npm start
   ```
   Open http://localhost:3000

## Deploying free on Render

This repo includes `render.yaml` so Render sets everything up automatically.

1. Push this project to a GitHub repo (see below).
2. Go to https://dashboard.render.com -> **New** -> **Blueprint**.
3. Connect your GitHub repo. Render reads `render.yaml` and creates a free web service.
4. When prompted, fill in the secret env vars: `ORDER_TO_EMAIL`, `ORDER_FROM_EMAIL`,
   `SMTP_USER`, `SMTP_PASS` (Gmail App Password). The SMTP host/port are preset.
5. Click deploy. You get a public link like `https://yeti-engraving-designer.onrender.com`.
   Share that link on Etsy or anywhere.

### Push to GitHub
```
git remote add origin https://github.com/<your-username>/<repo-name>.git
git branch -M main
git push -u origin main
```

### Keep it awake (no cold starts)
Render's free tier sleeps after ~15 min idle. A sleeping app cannot wake itself,
so the ping must come from outside. Two free options:

**Option 1 - GitHub Actions (free on public repos, already included).**
This repo ships `.github/workflows/keep-awake.yml`, which pings every 10 minutes.
Turn it on after deploying:
1. In your GitHub repo: **Settings -> Secrets and variables -> Actions -> Variables**.
2. **New repository variable**: name `HEALTH_URL`, value your Render health URL, e.g.
   `https://yeti-engraving-designer.onrender.com/api/health`.

**Option 2 - External uptime monitor.**
Sign up free at https://uptimerobot.com (or https://cron-job.org) and add an
HTTP(s) monitor pointing at the same health URL, checked every 5 minutes. This also
alerts you if the site ever goes down.

### Other hosts
The app is a plain Node/Express server, so it also runs on any Node platform
(a VPS, etc.). Just set the same environment variables from `.env`.

## Files
- `server.js` — Express server + nodemailer email delivery
- `public/index.html` — page layout and controls
- `public/app.js` — canvas rendering of the tumbler, text/image, dragging, submit
- `public/styles.css` — styling
