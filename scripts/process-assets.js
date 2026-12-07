const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const ASSETS_SRC = path.resolve(__dirname, '..', 'assets-src');
const PUBLIC_UI = path.resolve(__dirname, '..', 'public', 'assets', 'ui');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

async function main() {
  ensureDir(PUBLIC_UI);

  let allOk = true;

  // --- Task 1: Process logo.png ---
  console.log('🔄 Processing logo.png...');
  try {
    const logoSrc = path.join(ASSETS_SRC, 'logo.png');
    if (!fs.existsSync(logoSrc)) {
      console.log('⚠️  logo.png not found in assets-src, skipping');
      allOk = false;
    } else {
      const metadata = await sharp(logoSrc).metadata();
      console.log(`   Source size: ${fs.statSync(logoSrc).size} bytes (${metadata.width}x${metadata.height})`);

      // Chroma-key magenta to transparent with flatten,
      // then resize to 1024 wide, output as WebP
      // Note: flatten with magenta background makes #FF00FF transparent
      // We MUST NOT key green - the letters contain green, so only magenta is transparent
      await sharp(logoSrc)
        .extract({ left: 0, top: 0, width: metadata.width, height: metadata.height })
        .resize(1024, null, { kernel: sharp.kernel.nearest })
        .flatten({ background: { r: 255, g: 0, b: 255, alpha: 0 } })
        .webp({ quality: 80 })
        .toFile(path.join(PUBLIC_UI, 'logo.webp'));

      const procMeta = fs.statSync(path.join(PUBLIC_UI, 'logo.webp'));
      console.log(`   ✅ Output: logo.webp (${procMeta.size} bytes)`);
    }
  } catch (err) {
    console.error('❌ Error processing logo:', err.message);
    allOk = false;
  }

  // --- Task 1b: Copy app-icon.png as 1024 source ---
  console.log('🔄 Copying app-icon.png...');
  try {
    const iconSrc = path.join(ASSETS_SRC, 'app-icon.png');
    if (!fs.existsSync(iconSrc)) {
      console.log('⚠️  app-icon.png not found in assets-src, skipping copy');
      allOk = false;
    } else {
      fs.copyFileSync(iconSrc, path.join(PUBLIC_UI, 'app-icon-1024.png'));
      const outMeta = fs.statSync(path.join(PUBLIC_UI, 'app-icon-1024.png'));
      console.log(`   ✅ Output: app-icon-1024.png (${outMeta.size} bytes)`);
    }
  } catch (err) {
    console.error('❌ Error copying icon:', err.message);
    allOk = false;
  }

  if (allOk) {
    console.log('\n✅ Assets processing complete');
  } else {
    console.log('\n⚠️  Assets processing completed with warnings');
  }

  process.exit(0);
}

main().catch(err => {
  console.error('❌ Fatal error:', err);
  process.exit(1);
});