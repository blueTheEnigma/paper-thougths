/**
 * High-resolution 1080x1450 Literary Natal Chart Canvas Poster Generator.
 */

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    if (src.startsWith('http://') || src.startsWith('https://')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => {
      console.warn('Could not load image for canvas:', src);
      resolve(null);
    };
    img.src = src;
  });
}

function wrapText(text, context, maxW) {
  if (!text) return [];
  const words = text.split(' ');
  if (words.length <= 1) return [text];
  const lines = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const w = words[i];
    if (context.measureText(current + ' ' + w).width < maxW) {
      current += ' ' + w;
    } else {
      lines.push(current);
      current = w;
    }
  }
  lines.push(current);
  return lines;
}

export async function exportNatalChartPoster(chartResult) {
  const {
    sunSign,
    moonSign,
    risingSign,
    isCusp,
    cuspSignName,
    chosenElement,
    chosenRealm,
    chosenHouse,
    chosenMedium,
  } = chartResult;

  const canvas = document.createElement('canvas');
  const width = 1080;
  const height = 1450;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // 1. Background gradient
  const bgGrad = ctx.createRadialGradient(width / 2, height / 2, 50, width / 2, height / 2, 900);
  bgGrad.addColorStop(0, '#240810');
  bgGrad.addColorStop(0.65, '#0E0206');
  bgGrad.addColorStop(1, '#040002');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Celestial gold dust
  const stars = [
    { x: 90, y: 110, r: 1.5, a: 0.7 },
    { x: 260, y: 70, r: 1, a: 0.5 },
    { x: 820, y: 90, r: 2, a: 0.8 },
    { x: 980, y: 180, r: 1.2, a: 0.6 },
    { x: 120, y: 920, r: 1.5, a: 0.5 },
    { x: 960, y: 940, r: 2, a: 0.7 },
    { x: 540, y: 1390, r: 1.5, a: 0.9 },
    { x: 300, y: 1370, r: 1.2, a: 0.6 },
    { x: 780, y: 1360, r: 1.4, a: 0.6 },
  ];
  stars.forEach((s) => {
    ctx.fillStyle = `rgba(242, 169, 138, ${s.a})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  });

  // 3. Double borders + corners
  ctx.strokeStyle = '#FAF7F2';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  ctx.strokeStyle = '#C5A059';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(38, 38, width - 76, height - 76);

  const drawCorner = (cx, cy, flipX, flipY) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
    ctx.strokeStyle = '#C5A059';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(0, 0);
    ctx.lineTo(18, 0);
    ctx.stroke();
    ctx.restore();
  };
  drawCorner(44, 44, false, false);
  drawCorner(width - 44, 44, true, false);
  drawCorner(44, height - 44, false, true);
  drawCorner(width - 44, height - 44, true, true);

  // 4. Header
  ctx.fillStyle = '#C5A059';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('P A P E R   T H O U G H T S', width / 2, 75);

  ctx.fillStyle = '#FAF7F2';
  ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText('LITERARY NATAL CHART', width / 2, 120);

  ctx.fillStyle = '#F2A98A';
  ctx.font = 'italic bold 38px Georgia, serif';
  ctx.fillText(isCusp ? cuspSignName : `The ${sunSign.name}`, width / 2, 168);

  ctx.fillStyle = 'rgba(250, 247, 242, 0.85)';
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText(`“${sunSign.tagline}”`, width / 2, 202);

  // 5. Artworks
  const [sunImg, moonImg, risingImg] = await Promise.all([
    loadImage(sunSign.image),
    loadImage(moonSign.image),
    loadImage(risingSign.image),
  ]);

  // 6. Triad cards
  const triadCards = [
    {
      badge: '☀️ BOOK SUN',
      name: `The ${sunSign.name}`,
      tag: 'Primary Essence',
      desc: sunSign.description,
      sub: `Official Identity • ${sunSign.emoji}`,
      img: sunImg,
      x: 52,
      isPrimary: true,
    },
    {
      badge: '🌙 BOOK MOON',
      name: `The ${moonSign.name}`,
      tag: 'Inner Driver',
      desc: moonSign.description,
      sub: `Emotional Reader • ${chosenElement}`,
      img: moonImg,
      x: 388,
      isPrimary: false,
    },
    {
      badge: '⬆️ BOOK RISING',
      name: `The ${risingSign.name}`,
      tag: 'Reading Persona',
      desc: risingSign.description,
      sub: `Outward Style • ${chosenRealm}`,
      img: risingImg,
      x: 724,
      isPrimary: false,
    },
  ];

  const cardW = 304;
  const cardH = 635;
  const cardY = 228;

  triadCards.forEach((card) => {
    ctx.fillStyle = '#FFF5EC';
    ctx.beginPath();
    ctx.roundRect(card.x, cardY, cardW, cardH, 20);
    ctx.fill();

    ctx.strokeStyle = card.isPrimary ? '#C5A059' : 'rgba(44, 26, 14, 0.2)';
    ctx.lineWidth = card.isPrimary ? 2.5 : 1.5;
    ctx.stroke();

    ctx.fillStyle = card.isPrimary ? '#5C1A2E' : '#2C1A0E';
    ctx.beginPath();
    ctx.roundRect(card.x, cardY, cardW, 46, [20, 20, 0, 0]);
    ctx.fill();

    ctx.fillStyle = card.isPrimary ? '#F2A98A' : '#FAF7F2';
    ctx.font = 'bold 14px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(card.badge, card.x + cardW / 2, cardY + 28);

    const imgX = card.x + 16;
    const imgY = cardY + 58;
    const imgW = cardW - 32;
    const imgH = 200;

    if (card.img) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(imgX, imgY, imgW, imgH, 12);
      ctx.clip();
      ctx.drawImage(card.img, imgX, imgY, imgW, imgH);
      ctx.restore();

      ctx.strokeStyle = 'rgba(44, 26, 14, 0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(imgX, imgY, imgW, imgH, 12);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#1A060E';
      ctx.beginPath();
      ctx.roundRect(imgX, imgY, imgW, imgH, 12);
      ctx.fill();

      ctx.fillStyle = '#F2A98A';
      ctx.font = 'bold 36px Georgia, serif';
      ctx.fillText('✦', card.x + cardW / 2, imgY + 110);
    }

    ctx.fillStyle = '#5C1A2E';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(card.name, card.x + cardW / 2, cardY + 295);

    ctx.fillStyle = '#C96A42';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.fillText(card.tag.toUpperCase(), card.x + cardW / 2, cardY + 316);

    ctx.fillStyle = '#2C1A0E';
    ctx.font = '13px Georgia, serif';
    const descLines = wrapText(card.desc, ctx, cardW - 36);
    let textY = cardY + 348;
    descLines.slice(0, 8).forEach((line) => {
      ctx.fillText(line, card.x + cardW / 2, textY);
      textY += 19;
    });

    const badgeY = cardY + cardH - 52;
    ctx.fillStyle = 'rgba(92, 26, 46, 0.08)';
    ctx.beginPath();
    ctx.roundRect(card.x + 16, badgeY, cardW - 32, 34, 10);
    ctx.fill();

    ctx.strokeStyle = 'rgba(201, 106, 66, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#5C1A2E';
    ctx.font = 'italic bold 11px Georgia, serif';
    ctx.fillText(card.sub, card.x + cardW / 2, badgeY + 22);
  });

  // 7. Talisman badges
  const talismanY = 885;
  const talismans = [
    { label: 'ELEMENT', val: chosenElement },
    { label: 'REALM', val: chosenRealm },
    { label: 'HOUSE', val: chosenHouse },
    { label: 'MEDIUM', val: chosenMedium },
  ];
  const talW = 226;
  const talH = 58;
  const talGap = 16;
  const talStartX = 52;

  talismans.forEach((t, i) => {
    const tx = talStartX + i * (talW + talGap);
    ctx.fillStyle = 'rgba(255, 245, 236, 0.08)';
    ctx.beginPath();
    ctx.roundRect(tx, talismanY, talW, talH, 12);
    ctx.fill();

    ctx.strokeStyle = 'rgba(242, 169, 138, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = 'rgba(250, 247, 242, 0.65)';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t.label, tx + talW / 2, talismanY + 23);

    ctx.fillStyle = '#F2A98A';
    ctx.font = 'bold 13px Georgia, serif';
    const displayVal = t.val.length > 20 ? t.val.substring(0, 18) + '…' : t.val;
    ctx.fillText(displayVal, tx + talW / 2, talismanY + 44);
  });

  // 8. Superpower & Kryptonite
  const superY = 965;
  const superW = 472;
  const superH = 115;

  const drawTraitCard = (x, label, labelColor, value) => {
    ctx.fillStyle = '#FFF5EC';
    ctx.beginPath();
    ctx.roundRect(x, superY, superW, superH, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(44, 26, 14, 0.15)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = labelColor;
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + superW / 2, superY + 28);

    ctx.fillStyle = '#2C1A0E';
    ctx.font = 'italic 13px Georgia, serif';
    const lines = wrapText(`“${value}”`, ctx, superW - 40);
    let y = superY + 56;
    lines.slice(0, 2).forEach((line) => {
      ctx.fillText(line, x + superW / 2, y);
      y += 20;
    });
  };

  drawTraitCard(52, '⚡ LITERARY SUPERPOWER', '#047857', sunSign.superpower);
  drawTraitCard(556, '🥀 LITERARY KRYPTONITE', '#BE123C', sunSign.kryptonite);

  // 9. Footer
  ctx.fillStyle = '#C5A059';
  ctx.font = '16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('❖   ✦   ❖', width / 2, 1370);

  ctx.fillStyle = 'rgba(250, 247, 242, 0.75)';
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillText('DISCOVER YOUR LITERARY ZODIAC CHART AT PAPERTHOUGHTS.ORG', width / 2, 1400);

  // 10. Download
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error('Failed to generate poster image.'));
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = `paper_thoughts_zodiac_${sunSign.name.toLowerCase().replace(/\s+/g, '_')}.jpg`;
        link.href = blobUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
        resolve();
      },
      'image/jpeg',
      0.95
    );
  });
}
