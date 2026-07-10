import 'dotenv/config';
import express from 'express';
import nodemailer from 'nodemailer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
// Preview images are base64 PNGs, so allow a generous body size.
app.use(express.json({ limit: '15mb' }));
app.use(express.static(path.join(__dirname, 'public')));

function buildTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: String(process.env.SMTP_SECURE || 'true') === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function specRows(specs = {}) {
  const labels = {
    tumbler: 'Tumbler',
    mode: 'Design type',
    text: 'Engraving text',
    font: 'Font',
    fontSize: 'Font size (px)',
    orientation: 'Orientation',
    curve: 'Curve amount',
    color: 'Engraving color',
    tumblerColor: 'Tumbler color',
    align: 'Alignment',
    posX: 'Horizontal position (%)',
    posY: 'Vertical position (%)',
    rotation: 'Rotation (deg)',
    scale: 'Image scale (%)',
  };
  return Object.entries(labels)
    .filter(([key]) => specs[key] !== undefined && specs[key] !== '' && specs[key] !== null)
    .map(
      ([key, label]) =>
        `<tr><td style="padding:4px 12px;font-weight:600;color:#333;">${label}</td>` +
        `<td style="padding:4px 12px;color:#111;">${escapeHtml(specs[key])}</td></tr>`
    )
    .join('');
}

app.post('/api/order', async (req, res) => {
  try {
    const { name, email, notes, specs, previewImage, artworkImage } = req.body || {};

    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required.' });
    }
    const useResend = !!process.env.RESEND_API_KEY;
    if (!useResend && (!process.env.SMTP_HOST || !process.env.SMTP_USER)) {
      return res.status(500).json({
        error: 'Email is not configured on the server. Set RESEND_API_KEY (recommended) or SMTP_* vars.',
      });
    }

    const files = [];
    if (previewImage && previewImage.startsWith('data:image')) {
      files.push({ filename: 'tumbler-preview.png', base64: previewImage.split('base64,')[1] });
    }
    if (artworkImage && artworkImage.startsWith('data:image')) {
      const ext = artworkImage.substring(11, artworkImage.indexOf(';')) || 'png';
      files.push({ filename: `customer-artwork.${ext}`, base64: artworkImage.split('base64,')[1] });
    }

    const html = `
      <div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;">
        <h2 style="margin:0 0 4px;">New tumbler engraving design</h2>
        <p style="margin:0 0 16px;color:#555;">Submitted from your online design tool.</p>
        <table style="border-collapse:collapse;margin-bottom:16px;">
          <tr><td style="padding:4px 12px;font-weight:600;">Customer</td><td style="padding:4px 12px;">${escapeHtml(name)}</td></tr>
          <tr><td style="padding:4px 12px;font-weight:600;">Email</td><td style="padding:4px 12px;">${escapeHtml(email)}</td></tr>
          ${notes ? `<tr><td style="padding:4px 12px;font-weight:600;vertical-align:top;">Notes</td><td style="padding:4px 12px;white-space:pre-wrap;">${escapeHtml(notes)}</td></tr>` : ''}
        </table>
        <h3 style="margin:0 0 8px;">Engraving specs</h3>
        <table style="border-collapse:collapse;border:1px solid #eee;margin-bottom:16px;">
          ${specRows(specs)}
        </table>
        <p style="color:#555;">The tumbler preview image${files.length > 1 ? ' and the customer artwork are' : ' is'} attached to this email.</p>
      </div>`;

    const subject = `New tumbler design from ${name}`;
    const to = process.env.ORDER_TO_EMAIL || process.env.SMTP_USER;

    if (useResend) {
      const from = process.env.RESEND_FROM || 'Visionary Engraving <onboarding@resend.dev>';
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to,
          reply_to: email,
          subject,
          html,
          attachments: files.map((f) => ({ filename: f.filename, content: f.base64 })),
        }),
      });
      if (!resp.ok) {
        const detail = await resp.text();
        throw new Error(`Resend ${resp.status}: ${detail}`);
      }
    } else {
      const transporter = buildTransporter();
      await transporter.sendMail({
        from: process.env.ORDER_FROM_EMAIL || process.env.SMTP_USER,
        to,
        replyTo: email,
        subject,
        html,
        attachments: files.map((f) => ({ filename: f.filename, content: f.base64, encoding: 'base64' })),
      });
    }

    res.json({ ok: true });
  } catch (err) {
    console.error('Failed to send design email:', err);
    res.status(500).json({
      error: 'Could not send the design. Please try again.',
      detail: err.code || err.responseCode || err.message || null,
    });
  }
});

app.get('/api/health', (_req, res) => res.json({ ok: true }));

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  console.log(`Tumbler designer running at http://localhost:${port}`);
});
