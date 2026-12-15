export const VIBE_TAGS = [
  'All',
  'Soul-Crushing',
  'Poetic Fire',
  'Dark Academia',
  'Mind-Bender',
  'Heart-Warmer',
  'Page-Turner',
  'Philosophical',
  'African Lore',
  'Classic',
];

/**
 * 1-Click 1080x1350 Pitch Broadsheet JPEG exporter.
 */
export function downloadPitchCard(pitch) {
  const canvas = document.createElement('canvas');
  const width = 1080;
  const height = 1350;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Background gradient
  const bgGrad = ctx.createRadialGradient(
    width / 2,
    height / 2,
    10,
    width / 2,
    height / 2,
    Math.max(width, height)
  );
  bgGrad.addColorStop(0, '#FAF7F2');
  bgGrad.addColorStop(1, '#F3EAE0');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Frame borders
  ctx.strokeStyle = '#5E1914';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  ctx.strokeStyle = '#C5A059';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(34, 34, width - 68, height - 68);

  // Header Brand
  ctx.fillStyle = '#5E1914';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('P A P E R   T H O U G H T S', width / 2, 80);

  ctx.fillStyle = '#C5A059';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('❖   THE CONVINCE-ME ARENA   ❖', width / 2, 115);

  // Book Title & Author
  ctx.fillStyle = '#5E1914';
  ctx.font = 'italic bold 44px Georgia, serif';
  ctx.fillText(pitch.bookTitle || 'Untitled Book', width / 2, 180);

  ctx.fillStyle = '#C96A42';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(`by ${pitch.bookAuthor || 'Unknown Author'}`, width / 2, 225);

  // Top Divider
  ctx.strokeStyle = 'rgba(197, 160, 89, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(250, 265);
  ctx.lineTo(width - 250, 265);
  ctx.stroke();

  const wrap = (text, maxW) => {
    const words = (text || '').split(' ');
    if (words.length <= 1) return [text || ''];
    const lines = [];
    let cur = words[0];
    for (let i = 1; i < words.length; i++) {
      if (ctx.measureText(cur + ' ' + words[i]).width < maxW) {
        cur += ' ' + words[i];
      } else {
        lines.push(cur);
        cur = words[i];
      }
    }
    lines.push(cur);
    return lines;
  };

  // Section 1: The Hook Line
  ctx.fillStyle = '#5E1914';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('✦ WHY YOUR SOUL NEEDS THIS ✦', width / 2, 320);

  ctx.fillStyle = '#2C1A0E';
  ctx.font = 'italic 24px Georgia, serif';
  const hookLines = wrap(`"${pitch.hookLine}"`, 840);
  let curY = 365;
  hookLines.forEach((l) => {
    ctx.fillText(l, width / 2, curY);
    curY += 36;
  });

  // Section 2: The Emotional Aftertaste
  curY += 30;
  ctx.fillStyle = '#C96A42';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('✦ THE EMOTIONAL AFTERTASTE ✦', width / 2, curY);

  curY += 40;
  ctx.fillStyle = '#2C1A0E';
  ctx.font = '22px Georgia, serif';
  const aftertasteLines = wrap(pitch.aftertaste, 840);
  aftertasteLines.forEach((l) => {
    ctx.fillText(l, width / 2, curY);
    curY += 34;
  });

  // Section 3: Killer Quote
  if (pitch.killerQuote) {
    curY += 30;
    ctx.fillStyle = '#8B7355';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText('✦ RESONANT EXCERPT ✦', width / 2, curY);

    curY += 38;
    ctx.fillStyle = '#5E1914';
    ctx.font = 'italic 20px Georgia, serif';
    const quoteLines = wrap(`“${pitch.killerQuote}”`, 820);
    quoteLines.forEach((l) => {
      ctx.fillText(l, width / 2, curY);
      curY += 32;
    });
  }

  // Winged Colophon
  const colophonY = 1175;
  ctx.strokeStyle = 'rgba(197, 160, 89, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 120, colophonY);
  ctx.lineTo(width / 2 - 30, colophonY);
  ctx.stroke();

  ctx.fillStyle = '#C5A059';
  ctx.font = '22px Georgia, serif';
  ctx.fillText('❦', width / 2, colophonY + 2);

  ctx.beginPath();
  ctx.moveTo(width / 2 + 30, colophonY);
  ctx.lineTo(width / 2 + 120, colophonY);
  ctx.stroke();

  // Bottom Divider
  ctx.beginPath();
  ctx.moveTo(250, 1220);
  ctx.lineTo(width - 250, 1220);
  ctx.stroke();

  // Attribution
  ctx.fillStyle = '#5E1914';
  ctx.font = 'italic bold 24px Georgia, serif';
  ctx.fillText(`Pitched by ${pitch.authorName || 'Clubhouse Scribe'}`, width / 2, 1268);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
  const link = document.createElement('a');
  link.download = `${(pitch.bookTitle || 'book').replace(/\s+/g, '_')}_pitch_card.jpg`;
  link.href = dataUrl;
  link.click();
}
