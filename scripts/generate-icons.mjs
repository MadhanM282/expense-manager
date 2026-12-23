import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = path.join(root, 'public')

function iconSvg({ size, maskable }) {
  const pad = maskable ? size * 0.18 : size * 0.08
  const inner = size - pad * 2
  const r = maskable ? size * 0.22 : size * 0.22
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${maskable ? 0 : size * 0.22}" fill="#0E7C66"/>
  <rect x="${pad}" y="${pad}" width="${inner}" height="${inner}" rx="${r}" fill="#0B5F4E"/>
  <circle cx="${size * 0.5}" cy="${size * 0.5}" r="${inner * 0.34}" fill="#F4F1EA"/>
  <text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle"
    font-family="DejaVu Sans, Liberation Sans, sans-serif" font-size="${size * 0.34}" font-weight="700" fill="#0E7C66">₹</text>
</svg>`
}

async function writePng(name, size, maskable) {
  const svg = Buffer.from(iconSvg({ size, maskable }))
  await sharp(svg).png().toFile(path.join(publicDir, name))
}

await mkdir(publicDir, { recursive: true })
await writeFile(
  path.join(publicDir, 'favicon.svg'),
  iconSvg({ size: 64, maskable: false }),
)
await writePng('pwa-192.png', 192, false)
await writePng('pwa-512.png', 512, false)
await writePng('pwa-maskable-192.png', 192, true)
await writePng('pwa-maskable-512.png', 512, true)
await writePng('apple-touch-icon.png', 180, false)
console.log('Generated PWA icons')
