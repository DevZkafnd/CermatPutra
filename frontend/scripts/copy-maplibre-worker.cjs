const fs = require('node:fs');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');

const sourceDirectory = path.join(
  projectRoot,
  'node_modules',
  'maplibre-gl',
  'dist'
);

const destinationDirectory = path.join(
  projectRoot,
  'public',
  'maplibre'
);

const files = [
  'maplibre-gl-worker.mjs',
  'maplibre-gl-shared.mjs',
];

fs.mkdirSync(destinationDirectory, { recursive: true });

for (const file of files) {
  const source = path.join(sourceDirectory, file);
  const destination = path.join(destinationDirectory, file);

  if (!fs.existsSync(source)) {
    throw new Error(`Worker MapLibre tidak ditemukan: ${source}`);
  }

  fs.copyFileSync(source, destination);
  console.log(`Copied: ${file}`);
}

console.log('MapLibre worker berhasil disiapkan.');