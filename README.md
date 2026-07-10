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

## Deploying
Host on any Node platform (Render, Railway, Fly.io, a VPS, etc.). Set the same
environment variables from `.env` in the host's config. The tool is a single
Express app that serves the static front-end and handles the `/api/order` email send.

## Files
- `server.js` — Express server + nodemailer email delivery
- `public/index.html` — page layout and controls
- `public/app.js` — canvas rendering of the tumbler, text/image, dragging, submit
- `public/styles.css` — styling
