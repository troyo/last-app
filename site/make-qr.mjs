// Redraws src/static/qr-app.svg, the "scan with your phone" code shown to desktop visitors.
// It points at the App Store with its own campaign name (ct=website_qr), so App Store Connect
// can tell scans apart from button taps (ct=website). Only needed if the link ever changes:
//   npm i --no-save qrcode && node make-qr.mjs
import QRCode from 'qrcode';
import fs from 'node:fs';
const url = 'https://apps.apple.com/app/apple-store/id6836123951?pt=128427043&ct=website_qr&mt=8';
const svg = await QRCode.toString(url, { type: 'svg', errorCorrectionLevel: 'M', margin: 0, color: { dark: '#0b1a15', light: '#ffffff' } });
fs.writeFileSync(new URL('./src/static/qr-app.svg', import.meta.url), svg);
