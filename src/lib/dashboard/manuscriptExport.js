/**
 * Client-side manuscript export utilities for Paper Thoughts My Library:
 * - Poetry: Styled 1080x1350 parchment JPEG card via HTML5 Canvas
 * - Prose / Fiction: Typeset A4 PDF via dynamically imported jsPDF
 */

export function downloadManuscriptJPEG(sub, fallbackAuthorName = 'Anonymous') {
  const canvas = document.createElement('canvas');
  const width = 1080;
  const height = 1350;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Textured warm parchment gradient
  const bgGrad = ctx.createRadialGradient(width / 2, height / 2, 10, width / 2, height / 2, Math.max(width, height));
  bgGrad.addColorStop(0, '#FAF7F2');
  bgGrad.addColorStop(1, '#F3EAE0');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Outer burgundy frame
  ctx.strokeStyle = '#5E1914';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // Inner antique gold border
  ctx.strokeStyle = '#C5A059';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(34, 34, width - 68, height - 68);

  // Corner accents
  ctx.strokeStyle = '#C5A059';
  ctx.lineWidth = 3;
  const offset = 34;
  const len = 15;

  // Top-Left
  ctx.beginPath();
  ctx.moveTo(offset, offset + len);
  ctx.lineTo(offset, offset);
  ctx.lineTo(offset + len, offset);
  ctx.stroke();

  // Top-Right
  ctx.beginPath();
  ctx.moveTo(width - offset, offset + len);
  ctx.lineTo(width - offset, offset);
  ctx.lineTo(width - offset - len, offset);
  ctx.stroke();

  // Bottom-Left
  ctx.beginPath();
  ctx.moveTo(offset, height - offset - len);
  ctx.lineTo(offset, height - offset);
  ctx.lineTo(offset + len, height - offset);
  ctx.stroke();

  // Bottom-Right
  ctx.beginPath();
  ctx.moveTo(width - offset, height - offset - len);
  ctx.lineTo(width - offset, height - offset);
  ctx.lineTo(width - offset - len, height - offset);
  ctx.stroke();

  // Brand header & ornament
  ctx.fillStyle = '#5E1914';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('P A P E R   T H O U G H T S', width / 2, 80);

  ctx.fillStyle = '#C5A059';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('❖   ✦   ❖', width / 2, 118);

  // Title & epigraph
  ctx.fillStyle = '#5E1914';
  ctx.font = 'italic bold 44px Georgia, serif';
  ctx.fillText(sub.title || 'Untitled', width / 2, 175);

  ctx.fillStyle = '#6B5E4F';
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillText(sub.logline ? `"${sub.logline}"` : '', width / 2, 224);

  // Top divider
  ctx.strokeStyle = 'rgba(197, 160, 89, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(250, 285);
  ctx.lineTo(width - 250, 285);
  ctx.stroke();

  // Body text wrapping
  const rawLines = (sub.bodyText || '').split('\n');
  ctx.font = '22px Georgia, serif';
  const maxTextW = 860;

  const wrapText = (text, context, maxW) => {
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
  };

  const finalLines = [];
  for (const line of rawLines) {
    if (line.trim() === '') {
      finalLines.push('');
    } else {
      finalLines.push(...wrapText(line, ctx, maxTextW));
    }
  }

  let fontSize = 22;
  let lineHeight = fontSize * 1.65;
  let totalHeight = finalLines.length * lineHeight;
  const maxAvailableH = 780;

  if (totalHeight > maxAvailableH) {
    fontSize = Math.max(13, Math.floor(maxAvailableH / (finalLines.length * 1.65)));
    lineHeight = fontSize * 1.65;
    totalHeight = finalLines.length * lineHeight;
  }

  ctx.fillStyle = '#2C1A0E';
  ctx.font = `${fontSize}px Georgia, serif`;
  ctx.textAlign = 'center';

  const startY = 335 + (maxAvailableH - totalHeight) / 2;
  for (let i = 0; i < finalLines.length; i++) {
    if (finalLines[i] !== '') {
      ctx.fillText(finalLines[i], width / 2, startY + i * lineHeight);
    }
  }

  // Winged colophon close
  const closeY = 1175;
  ctx.strokeStyle = 'rgba(197, 160, 89, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 120, closeY);
  ctx.lineTo(width / 2 - 30, closeY);
  ctx.stroke();

  ctx.fillStyle = '#C5A059';
  ctx.font = '22px Georgia, serif';
  ctx.fillText('❦', width / 2, closeY + 2);

  ctx.beginPath();
  ctx.moveTo(width / 2 + 30, closeY);
  ctx.lineTo(width / 2 + 120, closeY);
  ctx.stroke();

  // Bottom divider
  ctx.strokeStyle = 'rgba(197, 160, 89, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(250, 1220);
  ctx.lineTo(width - 250, 1220);
  ctx.stroke();

  // Author attribution
  const authorName = sub.penName || sub.pen_name || fallbackAuthorName || 'Anonymous';
  ctx.fillStyle = '#5E1914';
  ctx.font = 'italic bold 24px Georgia, serif';
  ctx.fillText(`by ${authorName}`, width / 2, 1268);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
  const link = document.createElement('a');
  link.download = `${(sub.title || 'poem').replace(/\s+/g, '_')}_card.jpg`;
  link.href = dataUrl;
  link.click();
}

export async function downloadManuscriptPDF(sub, fallbackAuthorName = 'Anonymous') {
  try {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    const maxLineWidth = pageWidth - margin * 2;

    doc.setFont('times', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(94, 25, 20);
    doc.text(sub.title || 'Untitled Story', margin, 30);

    doc.setFont('times', 'italic');
    doc.setFontSize(10);
    doc.setTextColor(110, 110, 110);
    const subTitleStr = `${sub.genre} | "${sub.logline || ''}"`;
    const splitSubtitle = doc.splitTextToSize(subTitleStr, maxLineWidth);
    doc.text(splitSubtitle, margin, 37);

    const dividerY = 37 + splitSubtitle.length * 4;
    doc.setDrawColor(197, 160, 89);
    doc.setLineWidth(0.5);
    doc.line(margin, dividerY, pageWidth - margin, dividerY);

    doc.setFont('times', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(44, 26, 14);

    const textLines = doc.splitTextToSize(sub.bodyText || '', maxLineWidth);
    let y = dividerY + 8;
    const lineHeight = 6.5;

    for (let i = 0; i < textLines.length; i++) {
      if (y > pageHeight - margin) {
        doc.addPage();
        y = margin + 10;
      }
      doc.text(textLines[i], margin, y);
      y += lineHeight;
    }

    const totalPages = doc.internal.getNumberOfPages();
    const pdfAuthor = sub.penName || sub.pen_name || fallbackAuthorName || 'Anonymous';
    for (let j = 1; j <= totalPages; j++) {
      doc.setPage(j);
      doc.setFont('times', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(180, 180, 180);
      doc.text('PAPER THOUGHTS ARCHIVE', margin, 12);
      doc.line(margin, 14, pageWidth - margin, 14);

      doc.setFont('times', 'italic');
      doc.text(`by ${pdfAuthor}`, margin, pageHeight - 10);
      doc.text(`Page ${j} of ${totalPages}`, pageWidth - margin - 15, pageHeight - 10);
    }

    doc.save(`${(sub.title || 'story').replace(/\s+/g, '_')}.pdf`);
  } catch (err) {
    console.error('PDF generation failed:', err);
    alert('Failed to generate PDF. Please try again.');
  }
}

export function downloadManuscript(sub, fallbackAuthorName = 'Anonymous') {
  if ((sub?.genre || '').toLowerCase() === 'poetry') {
    downloadManuscriptJPEG(sub, fallbackAuthorName);
  } else {
    downloadManuscriptPDF(sub, fallbackAuthorName);
  }
}
