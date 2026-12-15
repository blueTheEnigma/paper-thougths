import { DEFAULT_PROSE_NOTE } from '@/lib/anthologyDefaults';
import { ARCHETYPES } from '@/lib/archetypesData';
import { SIGNS } from '@/lib/zodiacData';

/**
 * Resolve archetype or zodiac title cleanly for author badges.
 */
export const formatAuthorBadge = (val) => {
  if (!val) return null;
  const raw = String(val).trim();
  const lower = raw.toLowerCase();
  if (['writer', 'member', 'reader', 'author'].includes(lower)) return null;

  if (ARCHETYPES[lower]) return ARCHETYPES[lower].name;
  if (ARCHETYPES[raw]) return ARCHETYPES[raw].name;

  const signMatch =
    SIGNS[raw] || Object.values(SIGNS).find((s) => s.name.toLowerCase() === lower);
  if (signMatch) return `${signMatch.name} (Zodiac)`;

  return raw;
};

export function formatLaureateMonth(my) {
  if (!my) return 'October 2026';
  if (my.includes('-')) {
    const [y, m] = my.split('-');
    const date = new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1);
    return date.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  }
  return my;
}

export function buildLaureateWhatsAppBroadcast({
  ordinalRank,
  categoryLabel,
  monthDisplay,
  title,
  authorName,
  chapterName,
  editorCitation,
  editorName,
}) {
  return (
    `🌿 *PAPER THOUGHTS MONTHLY LAUREATE REVEAL* 🌿\n\n` +
    `We are thrilled to celebrate our *${ordinalRank} ${categoryLabel} Laureate* for ${monthDisplay}:\n\n` +
    `🏆 *"${title}"*\n` +
    `✍️ *Author:* ${authorName} (${chapterName} Chapter)\n\n` +
    `❦ *Chief Editor's Citation:*\n` +
    `_"${editorCitation}"_\n` +
    `— ${editorName}, Chief Creative Director\n\n` +
    `📖 Read the winning manuscript freely on the Living Anthology:\n` +
    `https://paperthoughts.org/anthology\n\n` +
    `#PaperThoughts #MonthlyAnthology #LiterarySanctuary`
  );
}

export function buildLaureateInstagramCaption({
  ordinalRank,
  categoryLabel,
  monthDisplay,
  title,
  authorName,
  editorCitation,
  editorName,
}) {
  return (
    `✦ THE LIVING ANTHOLOGY · ${monthDisplay.toUpperCase()} LAUREATE ✦\n\n` +
    `Crown him. Crown her. Crown the words that refused to stay silent.\n\n` +
    `Announcing the ${ordinalRank} Winner in ${categoryLabel}:\n` +
    `"${title}" by @${authorName.toLowerCase().replace(/\s+/g, '')}\n\n` +
    `" ${editorCitation} "\n` +
    `— Chief Editor's Citation · ${editorName}\n\n` +
    `The full manuscript has been inducted into the permanent Paper Thoughts Anthology.\n` +
    `No paywall. No sign-in gates. Read it now via the link in our bio.\n\n` +
    `—\n` +
    `#PaperThoughts #AfricanLiterature #CreativeWriting #LiteraryMagazine #ShortStory #Poetry #WritersCommunity #BookClub`
  );
}

/**
 * High-Resolution 1080x1350 PNG Exporter using HTML5 Canvas (Instagram Carousel 4:5 Ready).
 */
export const exportLaureateCardPNG = async ({
  face = 'front',
  category = 'Short Story',
  rank = 1,
  title = 'Untitled Manuscript',
  authorName = 'Paper Thoughts Author',
  authorArchetype = null,
  chapterName = 'Sanctuary',
  monthYear = 'October 2026',
  editorCitation = DEFAULT_PROSE_NOTE,
}) => {
  if (typeof document === 'undefined') return;

  const ordinalRank = rank === 1 ? '1st Place' : rank === 2 ? '2nd Place' : '3rd Place';
  const categoryLabel = category === 'poem' || category === 'Poetry' ? 'Poem' : 'Short Story';
  const monthDisplay = formatLaureateMonth(monthYear);
  const formattedArchetype = formatAuthorBadge(authorArchetype);
  const chapterByline = formattedArchetype
    ? `${chapterName} Chapter · ${formattedArchetype}`
    : `${chapterName} Chapter`;

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');

  const wrapLines = (text, maxWidth, font) => {
    ctx.font = font;
    const words = String(text || '').trim().split(/\s+/);
    const lines = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const test = cur ? `${cur} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxWidth && cur) {
        lines.push(cur);
        cur = words[i];
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  };

  const drawParchmentBackdrop = () => {
    ctx.fillStyle = '#FBF7EE';
    ctx.fillRect(0, 0, 1080, 1350);

    const peachGrad = ctx.createRadialGradient(920, 180, 20, 920, 180, 500);
    peachGrad.addColorStop(0, 'rgba(242, 169, 138, 0.28)');
    peachGrad.addColorStop(1, 'rgba(251, 247, 238, 0)');
    ctx.fillStyle = peachGrad;
    ctx.fillRect(0, 0, 1080, 1350);

    const copperGrad = ctx.createRadialGradient(160, 1180, 20, 160, 1180, 500);
    copperGrad.addColorStop(0, 'rgba(201, 106, 66, 0.16)');
    copperGrad.addColorStop(1, 'rgba(251, 247, 238, 0)');
    ctx.fillStyle = copperGrad;
    ctx.fillRect(0, 0, 1080, 1350);
  };

  const drawCardFrames = (outerColor, innerColor, flourishColor) => {
    ctx.strokeStyle = outerColor;
    ctx.lineWidth = 3;
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(44, 44, 992, 1262, 28);
      ctx.stroke();
    } else {
      ctx.strokeRect(44, 44, 992, 1262);
    }

    ctx.strokeStyle = innerColor;
    ctx.lineWidth = 1;
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(62, 62, 956, 1226, 20);
      ctx.stroke();
    } else {
      ctx.strokeRect(62, 62, 956, 1226);
    }

    ctx.strokeStyle = flourishColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(44, 92); ctx.lineTo(92, 92); ctx.lineTo(92, 44);
    ctx.moveTo(1036, 92); ctx.lineTo(988, 92); ctx.lineTo(988, 44);
    ctx.moveTo(44, 1258); ctx.lineTo(92, 1258); ctx.lineTo(92, 1306);
    ctx.moveTo(1036, 1258); ctx.lineTo(988, 1258); ctx.lineTo(988, 1306);
    ctx.stroke();
  };

  drawParchmentBackdrop();
  drawCardFrames('#c96a42', 'rgba(32, 7, 14, 0.15)', '#c96a42');

  if (face === 'front') {
    ctx.fillStyle = '#c96a42';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦   P A P E R   T H O U G H T S   ✦', 540, 145);

    ctx.fillStyle = 'rgba(32, 7, 14, 0.6)';
    ctx.font = '600 20px monospace';
    ctx.fillText(`${monthDisplay.toUpperCase()} EDITION`, 540, 185);

    ctx.strokeStyle = 'rgba(201, 106, 66, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(380, 215);
    ctx.lineTo(700, 215);
    ctx.stroke();

    const badgeText = `🌿 ${ordinalRank.toUpperCase()} · ${categoryLabel.toUpperCase()} 🌿`;
    ctx.font = 'bold 22px Georgia, serif';
    const badgeWidth = Math.max(480, ctx.measureText(badgeText).width + 80);
    const badgeX = 540 - badgeWidth / 2;

    ctx.fillStyle = 'rgba(201, 106, 66, 0.08)';
    ctx.strokeStyle = '#c96a42';
    ctx.lineWidth = 1.5;
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(badgeX, 275, badgeWidth, 52, 26);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeRect(badgeX, 275, badgeWidth, 52);
    }

    ctx.fillStyle = '#c96a42';
    ctx.fillText(badgeText, 540, 310);

    const titleFont = 'bold 56px Georgia, serif';
    const titleLines = wrapLines(`"${title}"`, 840, titleFont);
    const titleLineHeight = 72;

    let titleStartY = 510;
    if (titleLines.length === 1) titleStartY = 530;
    else if (titleLines.length === 2) titleStartY = 490;
    else if (titleLines.length >= 3) titleStartY = 450;

    ctx.fillStyle = '#20070e';
    ctx.font = titleFont;
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, 540, titleStartY + idx * titleLineHeight);
    });

    const titleEndY = titleStartY + (titleLines.length - 1) * titleLineHeight;

    ctx.strokeStyle = 'rgba(201, 106, 66, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(480, titleEndY + 55);
    ctx.lineTo(600, titleEndY + 55);
    ctx.stroke();

    ctx.fillStyle = 'rgba(32, 7, 14, 0.5)';
    ctx.font = '500 20px monospace';
    ctx.fillText('AUTHORED BY', 540, titleEndY + 105);

    ctx.fillStyle = '#20070e';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillText(authorName, 540, titleEndY + 160);

    ctx.fillStyle = '#c96a42';
    ctx.font = 'italic 26px Georgia, serif';
    ctx.fillText(chapterByline, 540, titleEndY + 205);

    ctx.strokeStyle = 'rgba(32, 7, 14, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(120, 1170);
    ctx.lineTo(960, 1170);
    ctx.stroke();

    ctx.fillStyle = 'rgba(32, 7, 14, 0.8)';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('INDUCTED INTO THE LIVING ANTHOLOGY', 540, 1215);

    ctx.fillStyle = '#c96a42';
    ctx.font = '20px Georgia, serif';
    ctx.fillText('paperthoughts.org/anthology', 540, 1255);
  } else {
    ctx.fillStyle = '#c96a42';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText("❦   EDITOR'S CITATION   ❦", 540, 145);

    ctx.fillStyle = 'rgba(32, 7, 14, 0.6)';
    ctx.font = '600 20px monospace';
    ctx.fillText(`LAUREATE CITATION · ${monthDisplay.toUpperCase()}`, 540, 185);

    ctx.strokeStyle = 'rgba(201, 106, 66, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(380, 215);
    ctx.lineTo(700, 215);
    ctx.stroke();

    ctx.fillStyle = '#c96a42';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`ON "${title.toUpperCase()}" · ${ordinalRank.toUpperCase()}`, 540, 280);

    ctx.fillStyle = 'rgba(32, 7, 14, 0.7)';
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillText(`By ${authorName}`, 540, 320);

    ctx.fillStyle = 'rgba(201, 106, 66, 0.35)';
    ctx.font = '120px Georgia, serif';
    ctx.fillText('“', 540, 440);

    const citFont = 'italic 38px Georgia, serif';
    const citLines = wrapLines(`"${editorCitation}"`, 840, citFont);
    const citLineHeight = 58;
    const citStartY = 510;

    ctx.fillStyle = '#20070e';
    ctx.font = citFont;
    citLines.forEach((line, idx) => {
      ctx.fillText(line, 540, citStartY + idx * citLineHeight);
    });

    const citEndY = citStartY + (citLines.length - 1) * citLineHeight;

    ctx.strokeStyle = 'rgba(201, 106, 66, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(480, citEndY + 70);
    ctx.lineTo(600, citEndY + 70);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(32, 7, 14, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(120, 1170);
    ctx.lineTo(960, 1170);
    ctx.stroke();

    ctx.fillStyle = 'rgba(32, 7, 14, 0.8)';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('THE LIVING ANTHOLOGY', 540, 1215);

    ctx.fillStyle = '#c96a42';
    ctx.font = '20px Georgia, serif';
    ctx.fillText('paperthoughts.org/anthology', 540, 1255);
  }

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  const safeTitle = (title || 'manuscript')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 30)
    .replace(/^-+|-+$/g, '');
  const catSlug = category === 'poem' || category === 'Poetry' ? 'Poetry' : 'Prose';
  const rankSlug = rank === 1 ? '1st' : rank === 2 ? '2nd' : '3rd';
  const faceLabel = face === 'front' ? 'Winner-Card' : 'Editors-Remark';

  link.download = `PT-${catSlug}-${rankSlug}-${safeTitle}-${faceLabel}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
