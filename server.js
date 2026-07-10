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
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
      return res.status(500).json({
        error: 'Email is not configured on the server. Copy .env.example to .env and fill it in.',
      });
    }

    const attachments = [];
    if (previewImage && previewImage.startsWith('data:image')) {
      attachments.push({
        filename: 'tumbler-preview.png',
        content: previewImage.split('base64,')[1],
        encoding: 'base64',
        cid: 'preview',
      });
    }
    if (artworkImage && artworkImage.startsWith('data:image')) {
      const ext = artworkImage.substring(11, artworkImage.indexOf(';')) || 'png';
      attachments.push({
        filename: `customer-artwork.${ext}`,
        content: artworkImage.split('base64,')[1],
        encoding: 'base64',
      });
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
        <h3 style="margin:0 0 8px;">Preview</h3>
        ${attachments.some((a) => a.cid === 'preview') ? '<img src="cid:preview" alt="Tumbler preview" style="max-width:320px;border:1px solid #ddd;border-radius:8px;" />' : '<p>No preview image attached.</p>'}
      </div>`;

    const transporter = buildTransporter();
    await transporter.sendMail({
      from: process.env.ORDER_FROM_EMAIL || process.env.SMTP_USER,
      to: process.env.ORDER_TO_EMAIL || process.env.SMTP_USER,
      replyTo: email,
      subject: `New tumbler design from ${name}`,
      html,
      attachments,
    });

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
