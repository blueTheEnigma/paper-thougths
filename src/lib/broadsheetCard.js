/**
 * Shared client-side Broadsheet Card renderer (1080x1350 PNG/JPEG).
 * Supports both the classic Paper Thoughts parchment template AND an optional
 * author-uploaded cover image blended behind readable typography.
 */

function wrapText(text, ctx, maxW) {
  const words = String(text || '').split(' ');
  const lines = [];
  let line = '';
  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxW && n > 0) {
      lines.push(line.trim());
      line = words[n] + ' ';
    } else {
      line = testLine;
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

function loadImageSafe(src) {
  return new Promise((resolve) => {
    if (!src || typeof window === 'undefined') return resolve(null);
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Compress an uploaded image File/Blob client-side to a lightweight JPEG data URL
 * so cover art persists cleanly on serverless Vercel without external buckets.
 */
export function compressCoverImageFile(file, { maxW = 900, maxH = 1125, quality = 0.78 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      return reject(new Error('Please select a valid image file (PNG, JPG, WebP).'));
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Selected file could not be decoded as an image.'));
      img.onload = () => {
        const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Export and download a 1080x1350 Paper Thoughts Broadsheet Image Card.
 */
export async function exportBroadsheetCard({
  id,
  title = 'Untitled Manuscript',
  genre = 'Literature',
  logline = '',
  bodyText = '',
  authorName = 'Paper Thoughts Writer',
  coverImageUrl = null,
}) {
  if (typeof document === 'undefined') return;

  const canvas = document.createElement('canvas');
  const width = 1080;
  const height = 1350;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const coverImg = coverImageUrl ? await loadImageSafe(coverImageUrl) : null;

  if (coverImg) {
    // Draw custom cover image scaled to fill (cover mode)
    const scale = Math.max(width / coverImg.width, height / coverImg.height);
    const drawW = coverImg.width * scale;
    const drawH = coverImg.height * scale;
    ctx.drawImage(coverImg, (width - drawW) / 2, (height - drawH) / 2, drawW, drawH);

    // Rich burgundy-obsidian editorial scrim so typography stays crisp
    const scrim = ctx.createLinearGradient(0, 0, 0, height);
    scrim.addColorStop(0, 'rgba(20, 4, 10, 0.80)');
    scrim.addColorStop(0.5, 'rgba(32, 7, 14, 0.68)');
    scrim.addColorStop(1, 'rgba(18, 3, 8, 0.90)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, width, height);
  } else {
    // Classic Paper Thoughts Parchment Broadsheet
    const bgGrad = ctx.createRadialGradient(width / 2, height / 2, 10, width / 2, height / 2, Math.max(width, height));
    bgGrad.addColorStop(0, '#FAF7F2');
    bgGrad.addColorStop(1, '#F1E6D6');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);
  }

  const primaryInk = coverImg ? '#FBF7EE' : '#20070e';
  const bodyInk = coverImg ? 'rgba(251, 247, 238, 0.92)' : '#2C1A0E';
  const accentGold = coverImg ? '#F2A98A' : '#c96a42';
  const borderColor = coverImg ? 'rgba(242, 169, 138, 0.50)' : 'rgba(197, 160, 89, 0.50)';

  // Double border frame
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, width - 84, height - 84);
  ctx.strokeStyle = coverImg ? 'rgba(255,255,255,0.18)' : 'rgba(94, 25, 20, 0.16)';
  ctx.lineWidth = 1;
  ctx.strokeRect(56, 56, width - 112, height - 112);

  // Header brand
  ctx.fillStyle = accentGold;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAPER THOUGHTS  •  THE PAGE PIRATE', width / 2, 114);

  // Genre tag pill
  ctx.fillStyle = primaryInk;
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(String(genre || 'LITERATURE').toUpperCase(), width / 2, 152);

  // Title
  ctx.fillStyle = primaryInk;
  ctx.font = 'bold 54px Georgia, serif';
  const titleLines = wrapText(title, ctx, width - 190).slice(0, 3);
  let y = 240;
  for (const tLine of titleLines) {
    ctx.fillText(tLine, width / 2, y);
    y += 66;
  }

  // Top divider
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(260, y + 10);
  ctx.lineTo(width - 260, y + 10);
  ctx.stroke();

  // Body / Teaser Excerpt
  const excerptSource = (logline || bodyText || '').trim();
  const displayQuote = excerptSource.length > 360 ? `${excerptSource.slice(0, 357).trim()}...` : excerptSource;

  ctx.fillStyle = bodyInk;
  ctx.font = 'italic 34px Georgia, serif';
  const excerptLines = wrapText(`“${displayQuote.replace(/^["“]|["”]$/g, '')}”`, ctx, width - 210).slice(0, 12);
  let bodyY = Math.max(y + 95, 480);
  const lineH = 54;
  for (const line of excerptLines) {
    ctx.fillText(line, width / 2, bodyY);
    bodyY += lineH;
  }

  // Winged Colophon
  const closeY = 1135;
  ctx.strokeStyle = borderColor;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 140, closeY);
  ctx.lineTo(width / 2 - 35, closeY);
  ctx.stroke();

  ctx.fillStyle = accentGold;
  ctx.font = '24px Georgia, serif';
  ctx.fillText('❦', width / 2, closeY + 8);

  ctx.beginPath();
  ctx.moveTo(width / 2 + 35, closeY);
  ctx.lineTo(width / 2 + 140, closeY);
  ctx.stroke();

  // Author & Public Share Link
  ctx.fillStyle = primaryInk;
  ctx.font = 'italic bold 28px Georgia, serif';
  ctx.fillText(`by ${authorName || 'Paper Thoughts Writer'}`, width / 2, 1205);

  ctx.fillStyle = accentGold;
  ctx.font = 'bold 20px monospace';
  const sharePath = id ? `paperthoughts.org/read/${id}` : 'paperthoughts.org';
  ctx.fillText(`Read & leave a note: ${sharePath}`, width / 2, 1254);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const link = document.createElement('a');
  link.download = `${String(title || 'manuscript').replace(/\s+/g, '_')}_paper_thoughts.jpg`;
  link.href = dataUrl;
  link.click();
}
