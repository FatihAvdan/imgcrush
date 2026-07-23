const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const FIXTURES = path.join(__dirname, '..', 'test-fixtures', 'input');
const OUTPUT = path.join(__dirname, '..', 'test-fixtures', 'baseline');

fs.mkdirSync(FIXTURES, { recursive: true });
fs.mkdirSync(OUTPUT, { recursive: true });

async function generate() {
  // Small square (should be skipped under 100KB)
  await sharp({
    create: { width: 100, height: 100, channels: 3, background: { r: 255, g: 0, b: 0 } },
  }).jpeg({ quality: 95 }).toFile(path.join(FIXTURES, 'small.jpg'));

  // Medium JPEG
  await sharp({
    create: { width: 800, height: 600, channels: 3, background: { r: 0, g: 100, b: 200 } },
  }).jpeg({ quality: 95 }).toFile(path.join(FIXTURES, 'medium.jpg'));

  // Large JPEG (should need resize)
  await sharp({
    create: { width: 4000, height: 3000, channels: 3, background: { r: 50, g: 150, b: 50 } },
  }).jpeg({ quality: 100 }).toFile(path.join(FIXTURES, 'large.jpg'));

  // PNG
  await sharp({
    create: { width: 600, height: 400, channels: 4, background: { r: 100, g: 200, b: 50, alpha: 0.5 } },
  }).png({ quality: 100 }).toFile(path.join(FIXTURES, 'test.png'));

  // WebP
  await sharp({
    create: { width: 500, height: 500, channels: 3, background: { r: 200, g: 100, b: 0 } },
  }).webp({ quality: 90 }).toFile(path.join(FIXTURES, 'test.webp'));

  console.log('Fixtures generated in test-fixtures/input/');
}

generate().catch(console.error);
