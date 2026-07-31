import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const orig = path.join(
  'C:/Users/DEV-BT/.cursor/projects/c-Users-DEV-BT-Desktop-Quiz-app/assets',
  'c__Users_DEV-BT_AppData_Roaming_Cursor_User_workspaceStorage_6879f5b608b41c816507b48e139df246_images_image-f4252911-8ade-4923-a7bf-ed144fb51c00.png'
);
const assets = path.join(root, 'src', 'assets');
const pub = path.join(root, 'public');

const { data, info } = await sharp(orig).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const out = Buffer.from(data);

for (let i = 0; i < out.length; i += 4) {
  const r = out[i];
  const g = out[i + 1];
  const b = out[i + 2];
  const orangeScore = r - b + Math.max(0, r - g) * 0.35;
  const isOrange = r > 150 && orangeScore > 45 && b < 160;
  if (isOrange) {
    const strength = Math.min(1, orangeScore / 120);
    out[i] = 245;
    out[i + 1] = 130;
    out[i + 2] = 32;
    out[i + 3] = Math.round(255 * Math.max(0.35, strength));
  } else {
    out[i + 3] = 0;
  }
}

const base = await sharp(out, {
  raw: { width: info.width, height: info.height, channels: 4 },
}).png().toBuffer();

const techW = 220;
const techH = 70;
const techSvg = `
<svg width="${techW}" height="${techH}" viewBox="0 0 ${techW} ${techH}" xmlns="http://www.w3.org/2000/svg">
  <text
    x="0"
    y="52"
    fill="#f58220"
    font-family="Arial Black, Arial, Helvetica, sans-serif"
    font-weight="900"
    font-size="52"
    letter-spacing="2"
  >TECH</text>
</svg>`;

const techPng = await sharp(Buffer.from(techSvg))
  .resize(techW, techH, { fit: 'fill' })
  .png()
  .toBuffer();

const composed = await sharp(base)
  .composite([{ input: techPng, left: 310, top: 70 }])
  .png()
  .toBuffer();

const trimmed = await sharp(composed).trim({ threshold: 8 }).png().toBuffer();
const meta = await sharp(trimmed).metadata();
const final = await sharp(trimmed)
  .resize({ width: Math.round(meta.width * 1.5), kernel: sharp.kernel.lanczos3 })
  .png()
  .toBuffer();

fs.copyFileSync(orig, path.join(assets, 'bali-logo-source.png'));
fs.writeFileSync(path.join(assets, 'bali-logo.png'), final);
fs.writeFileSync(path.join(assets, 'bali-logo-dark.png'), final);
fs.mkdirSync(pub, { recursive: true });
fs.writeFileSync(path.join(pub, 'bali-logo.png'), final);

const m = await sharp(final).metadata();
console.log('final logo', m.width, 'x', m.height, final.length, 'bytes');
