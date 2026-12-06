import { jsPDF } from 'jspdf';
import type { A4PageGeometry, StudentRecord, TemplateConfig } from '../types/namecard';
import {
  getA4PageGeometry,
  getChineseFontFamily,
  getEnglishFontFamily,
  paginateStudents,
} from './rosterParser';

const DPI = 200;
const MM_TO_PX = DPI / 25.4;

function mm(val: number): number {
  return val * MM_TO_PX;
}

async function loadImage(url: string): Promise<HTMLImageElement | null> {
  if (!url) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  baseFontPx: number,
  minFontPx: number,
  maxWidthPx: number,
  fontTemplate: (sizePx: number) => string
): number {
  let size = baseFontPx;
  while (size > minFontPx) {
    ctx.font = fontTemplate(size);
    if (ctx.measureText(text).width <= maxWidthPx) {
      return size;
    }
    size -= 1;
  }
  return minFontPx;
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  startY: number,
  maxWidthPx: number,
  lineHeightPx: number,
  fontPx: number,
  fontTemplate: (sizePx: number) => string
): void {
  ctx.font = fontTemplate(fontPx);
  if (ctx.measureText(text).width <= maxWidthPx) {
    ctx.fillText(text, centerX, startY);
    return;
  }

  // Split words for multi-line wrapping (for long English names)
  const words = text.split(/\s+/);
  if (words.length <= 1) {
    const fitted = fitFontSize(ctx, text, fontPx, fontPx * 0.65, maxWidthPx, fontTemplate);
    ctx.font = fontTemplate(fitted);
    ctx.fillText(text, centerX, startY);
    return;
  }

  const lines: string[] = [];
  let currentLine = words[0];
  for (let i = 1; i < words.length; i++) {
    const testLine = `${currentLine} ${words[i]}`;
    if (ctx.measureText(testLine).width <= maxWidthPx) {
      currentLine = testLine;
    } else {
      lines.push(currentLine);
      currentLine = words[i];
    }
  }
  lines.push(currentLine);

  const visibleLines = lines.slice(0, 2);
  const offset = visibleLines.length === 2 ? -lineHeightPx * 0.45 : 0;
  visibleLines.forEach((line, idx) => {
    const fitted = fitFontSize(ctx, line, fontPx, fontPx * 0.72, maxWidthPx, fontTemplate);
    ctx.font = fontTemplate(fitted);
    ctx.fillText(line, centerX, startY + offset + idx * lineHeightPx);
  });
}

function drawCardBorder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  config: TemplateConfig
): void {
  const r = mm(config.cardCornerRadiusMm);
  const lw = mm(config.borderWidthMm);

  if (config.borderStyle === 'none') return;

  ctx.save();
  ctx.strokeStyle = config.borderColor || '#111827';
  ctx.lineWidth = Math.max(1, lw);

  if (config.borderStyle === 'dashed') {
    ctx.setLineDash([mm(2.2), mm(1.5)]);
    drawRoundedRectPath(ctx, x, y, w, h, r);
    ctx.stroke();
  } else if (config.borderStyle === 'double') {
    drawRoundedRectPath(ctx, x, y, w, h, r);
    ctx.stroke();
    const inset = mm(1.4);
    ctx.lineWidth = Math.max(1, lw * 0.7);
    drawRoundedRectPath(
      ctx,
      x + inset,
      y + inset,
      w - inset * 2,
      h - inset * 2,
      Math.max(0, r - inset)
    );
    ctx.stroke();
  } else if (config.borderStyle === 'rounded-accent') {
    ctx.strokeStyle = config.accentColor || '#1E3A8A';
    ctx.lineWidth = Math.max(2, mm(0.8));
    drawRoundedRectPath(ctx, x, y, w, h, Math.max(mm(3), r));
    ctx.stroke();
  } else {
    // 'thin' or 'solid'
    drawRoundedRectPath(ctx, x, y, w, h, r);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCutGuides(
  ctx: CanvasRenderingContext2D,
  geo: A4PageGeometry
): void {
  ctx.save();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1;
  ctx.setLineDash([mm(1.5), mm(1.5)]);

  for (let row = 0; row < geo.rows; row++) {
    for (let col = 0; col < geo.cols; col++) {
      const x = mm(geo.marginXMm + col * (geo.cardWidthMm + geo.gapMm));
      const y = mm(geo.marginYMm + row * (geo.cardHeightMm + geo.gapMm));
      const w = mm(geo.cardWidthMm);
      const h = mm(geo.cardHeightMm);
      ctx.strokeRect(x, y, w, h);
    }
  }
  ctx.restore();
}

function drawImageContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  centerX: number,
  topY: number,
  maxW: number,
  maxH: number
): number {
  const ratio = Math.min(maxW / img.width, maxH / img.height);
  const drawW = img.width * ratio;
  const drawH = img.height * ratio;
  ctx.drawImage(img, centerX - drawW / 2, topY + (maxH - drawH) / 2, drawW, drawH);
  return drawW;
}

function drawSingleCard(
  ctx: CanvasRenderingContext2D,
  student: StudentRecord,
  x: number,
  y: number,
  w: number,
  h: number,
  config: TemplateConfig,
  logo1: HTMLImageElement | null,
  logo2: HTMLImageElement | null
): void {
  ctx.save();

  // Clip to card bounds
  drawRoundedRectPath(ctx, x, y, w, h, mm(config.cardCornerRadiusMm));
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.clip();

  const cnFont = getChineseFontFamily(config.cnFont);
  const enFont = getEnglishFontFamily(config.enFont);
  const isCompactHeight = h < w; // Landscape card in A4 portrait mode
  const scaleY = isCompactHeight ? 0.72 : 1;

  // Modern header strip if preset is 'modern' or 'bold'
  if (config.layoutPreset === 'modern') {
    ctx.fillStyle = config.accentColor || '#1E3A8A';
    ctx.fillRect(x, y, w, mm(3.2 * scaleY));
  } else if (config.layoutPreset === 'bold') {
    ctx.fillStyle = config.accentColor || '#1E3A8A';
    ctx.fillRect(x, y, w, h * (isCompactHeight ? 0.35 : 0.31));
  }

  // Top-right boxed student number
  if (config.showStudentNo && student.studentNo) {
    const boxW = mm(isCompactHeight ? 9 : 8.5);
    const boxH = mm(isCompactHeight ? 6.2 : 6.8);
    const bx = x + w - mm(3.5) - boxW;
    const by = y + mm(isCompactHeight ? 3.2 : 4.2);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = Math.max(1.2, mm(0.35));
    ctx.strokeRect(bx, by, boxW, boxH);

    ctx.fillStyle = '#111827';
    ctx.font = `700 ${mm(3.4)}px ${enFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(student.studentNo, bx + boxW / 2, by + boxH / 2 + 1);
  }

  let cursorY = y + mm(isCompactHeight ? 3.5 : 4.5);

  // Logos row
  const activeLogo1 = config.showLogos && config.showLogo1 ? logo1 : null;
  const activeLogo2 = config.showLogos && config.showLogo2 ? logo2 : null;

  if (activeLogo1 || activeLogo2) {
    const logoH = mm(isCompactHeight ? 9.5 : 13.5);
    const logoMaxW = mm(isCompactHeight ? 11 : 14);
    const centerX = x + w / 2;

    if (config.layoutPreset === 'bold') {
      const pillW = activeLogo1 && activeLogo2 ? logoMaxW * 2 + mm(7.5) : logoMaxW + mm(4.4);
      const pillH = logoH + mm(1.6);
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      drawRoundedRectPath(ctx, centerX - pillW / 2, cursorY - mm(0.8), pillW, pillH, mm(2));
      ctx.fill();
    }

    if (activeLogo1 && activeLogo2) {
      const gap = mm(3.2);
      drawImageContain(ctx, activeLogo1, centerX - logoMaxW / 2 - gap / 2, cursorY, logoMaxW, logoH);
      drawImageContain(ctx, activeLogo2, centerX + logoMaxW / 2 + gap / 2, cursorY, logoMaxW, logoH);
    } else if (activeLogo1) {
      drawImageContain(ctx, activeLogo1, centerX, cursorY, logoMaxW, logoH);
    } else if (activeLogo2) {
      drawImageContain(ctx, activeLogo2, centerX, cursorY, logoMaxW, logoH);
    }
    cursorY += logoH + mm(isCompactHeight ? 1.8 : 2.6);
  } else {
    cursorY += mm(isCompactHeight ? 4 : 7);
  }

  // School Name CN + EN
  if (config.showSchoolName) {
    const isDarkHeader = config.layoutPreset === 'bold';
    ctx.fillStyle = isDarkHeader ? '#FFFFFF' : '#111827';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    if (config.schoolNameCn.trim()) {
      const cnSchoolBase = mm(isCompactHeight ? 4.2 : 5.2);
      const cnSchoolSize = fitFontSize(
        ctx,
        config.schoolNameCn,
        cnSchoolBase,
        mm(3),
        w - mm(10),
        (s) => `700 ${s}px ${cnFont}`
      );
      ctx.font = `700 ${cnSchoolSize}px ${cnFont}`;
      ctx.fillText(config.schoolNameCn, x + w / 2, cursorY);
      cursorY += cnSchoolSize + mm(1.2);
    }

    if (config.schoolNameEn.trim()) {
      const enSchoolBase = mm(isCompactHeight ? 2.2 : 2.65);
      const enSchoolSize = fitFontSize(
        ctx,
        config.schoolNameEn.toUpperCase(),
        enSchoolBase,
        mm(1.8),
        w - mm(8),
        (s) => `800 ${s}px ${enFont}`
      );
      ctx.font = `800 ${enSchoolSize}px ${enFont}`;
      ctx.fillText(config.schoolNameEn.toUpperCase(), x + w / 2, cursorY);
      cursorY += enSchoolSize + mm(isCompactHeight ? 2 : 3);
    }
  } else {
    cursorY += mm(2);
  }

  // Class Box
  if (config.showClassBox && student.className) {
    const classBoxW = mm(isCompactHeight ? 34 : 33);
    const classBoxH = mm(isCompactHeight ? 9.8 : 14);
    const cx = x + (w - classBoxW) / 2;
    const cy = cursorY + mm(0.6);

    ctx.fillStyle =
      config.layoutPreset === 'modern' ? `${config.accentColor}12` : '#FFFFFF';
    drawRoundedRectPath(ctx, cx, cy, classBoxW, classBoxH, mm(config.classBoxRadius));
    ctx.fill();

    ctx.strokeStyle =
      config.layoutPreset === 'modern' ? config.accentColor : '#111827';
    ctx.lineWidth = Math.max(1.4, mm(0.45));
    ctx.stroke();

    ctx.fillStyle = '#111827';
    ctx.font = `800 ${mm(isCompactHeight ? 6.4 : 8.8)}px ${enFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(student.className, cx + classBoxW / 2, cy + classBoxH / 2 + 1);

    cursorY += classBoxH + mm(isCompactHeight ? 2.6 : 4.5);
  } else {
    cursorY += mm(3);
  }

  // Student Chinese Name (preserve blank vertical space if empty for handwriting)
  const nameMaxWidth = w - mm(8);
  const baseCn = mm((isCompactHeight ? 6.8 : 9.2) * config.cnNameScale);
  if (student.nameCn.trim()) {
    const cnSize = fitFontSize(
      ctx,
      student.nameCn,
      baseCn,
      mm(4.5),
      nameMaxWidth,
      (s) => `700 ${s}px ${cnFont}`
    );
    ctx.fillStyle = '#111827';
    ctx.font = `700 ${cnSize}px ${cnFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(student.nameCn, x + w / 2, cursorY);
    cursorY += cnSize + mm(isCompactHeight ? 1.8 : 2.8);
  } else {
    cursorY += baseCn * 1.12 + mm(isCompactHeight ? 1.8 : 2.8);
  }

  // Student English Name
  if (student.nameEn.trim()) {
    const baseEn = mm((isCompactHeight ? 3.3 : 4.05) * config.enNameScale);
    const lineH = mm(isCompactHeight ? 3.8 : 4.7);
    ctx.fillStyle = '#111827';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    drawWrappedText(
      ctx,
      student.nameEn.toUpperCase(),
      x + w / 2,
      cursorY,
      nameMaxWidth,
      lineH,
      baseEn,
      (s) => `800 ${s}px ${enFont}`
    );
  }

  // Parent Contact Footer
  if (config.showContactSection) {
    const rawPhone =
      config.contactDisplayMode === 'fill-or-line' && student.parentPhone
        ? student.parentPhone.trim()
        : '';
    const phoneLines = rawPhone
      ? rawPhone.includes('/') && rawPhone.length > 15
        ? rawPhone
            .split('/')
            .map((p) => p.trim())
            .filter(Boolean)
            .slice(0, 2)
        : [rawPhone]
      : [];
    const isMultiLinePhone = phoneLines.length > 1;

    const footerBottom = y + h - mm(isCompactHeight ? 3.5 : 5.0);
    const labelText = config.contactLabel.trim() || "PARENT'S CONTACT NUMBER:";
    const labelSizeBase = rawPhone
      ? mm(isCompactHeight ? 2.2 : 2.55)
      : mm(isCompactHeight ? 2.4 : 2.9);

    const lineMarginX = phoneLines.length > 0
      ? mm(isCompactHeight ? 7 : 4.5)
      : mm(isCompactHeight ? 10 : 7.5);
    const phoneMaxW = w - lineMarginX * 2;

    if (phoneLines.length > 0) {
      const targetPhoneMm = isMultiLinePhone
        ? isCompactHeight
          ? 3.4
          : 4.1
        : isCompactHeight
          ? 4.0
          : 4.8;
      const lineGap = mm(0.8);
      const renderedSizes = phoneLines.map((line) =>
        fitFontSize(
          ctx,
          line,
          mm(targetPhoneMm),
          mm(2.8),
          phoneMaxW,
          (s) => `800 ${s}px ${enFont}`
        )
      );
      const totalPhonesHeight =
        renderedSizes.reduce((acc, s) => acc + s * 1.15, 0) +
        (phoneLines.length - 1) * lineGap;
      const labelY = footerBottom - mm(1.2) - totalPhonesHeight - labelSizeBase - mm(1.0);

      ctx.fillStyle = '#111827';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const labelSize = fitFontSize(
        ctx,
        labelText,
        labelSizeBase,
        mm(1.8),
        w - mm(6),
        (s) => `700 ${s}px ${enFont}`
      );
      ctx.font = `700 ${labelSize}px ${enFont}`;
      ctx.fillText(labelText, x + w / 2, labelY);

      let phoneCursorY = labelY + labelSize + mm(1.1);
      phoneLines.forEach((line, idx) => {
        const size = renderedSizes[idx];
        ctx.font = `800 ${size}px ${enFont}`;
        ctx.fillText(line, x + w / 2, phoneCursorY);
        phoneCursorY += size * 1.15 + lineGap;
      });
    } else {
      const labelY = footerBottom - mm(isCompactHeight ? 5.8 : 8.0);
      ctx.fillStyle = '#111827';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const labelSize = fitFontSize(
        ctx,
        labelText,
        labelSizeBase,
        mm(1.8),
        w - mm(6),
        (s) => `700 ${s}px ${enFont}`
      );
      ctx.font = `700 ${labelSize}px ${enFont}`;
      ctx.fillText(labelText, x + w / 2, labelY);
    }

    ctx.strokeStyle = '#111827';
    ctx.lineWidth = Math.max(1.5, mm(0.45));
    ctx.beginPath();
    ctx.moveTo(x + lineMarginX, footerBottom);
    ctx.lineTo(x + w - lineMarginX, footerBottom);
    ctx.stroke();
  }

  ctx.restore();

  // Draw border on top of clipped card
  drawCardBorder(ctx, x, y, w, h, config);
}

async function buildRosterPdf(
  students: StudentRecord[],
  config: TemplateConfig,
  onProgress?: (currentPage: number, totalPages: number) => void
): Promise<jsPDF> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const [logo1, logo2] = await Promise.all([
    config.showLogos && config.showLogo1 ? loadImage(config.logo1Url) : Promise.resolve(null),
    config.showLogos && config.showLogo2 ? loadImage(config.logo2Url) : Promise.resolve(null),
  ]);

  const geo = getA4PageGeometry(config.orientation);
  const pages = paginateStudents(students, 8);

  const pdf = new jsPDF({
    orientation: config.orientation,
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(mm(geo.pageWidthMm));
  canvas.height = Math.round(mm(geo.pageHeightMm));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('无法初始化绘图画布，请更换现代浏览器重试。');
  }

  for (let pageIdx = 0; pageIdx < pages.length; pageIdx++) {
    onProgress?.(pageIdx + 1, pages.length);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (config.showCutGuides) {
      drawCutGuides(ctx, geo);
    }

    const pageStudents = pages[pageIdx];
    pageStudents.forEach((stu, slotIdx) => {
      const row = Math.floor(slotIdx / geo.cols);
      const col = slotIdx % geo.cols;
      const x = mm(geo.marginXMm + col * (geo.cardWidthMm + geo.gapMm));
      const y = mm(geo.marginYMm + row * (geo.cardHeightMm + geo.gapMm));
      const w = mm(geo.cardWidthMm);
      const h = mm(geo.cardHeightMm);

      drawSingleCard(ctx, stu, x, y, w, h, config, logo1, logo2);
    });

    const dataUrl = canvas.toDataURL('image/jpeg', 0.96);
    if (pageIdx > 0) {
      pdf.addPage('a4', config.orientation);
    }
    pdf.addImage(dataUrl, 'JPEG', 0, 0, geo.pageWidthMm, geo.pageHeightMm);

    await new Promise((r) => setTimeout(r, 10));
  }

  return pdf;
}

export async function exportRosterToPdf(
  students: StudentRecord[],
  config: TemplateConfig,
  filename: string = '一年级学生名卡_A4打印.pdf',
  onProgress?: (currentPage: number, totalPages: number) => void
): Promise<void> {
  if (students.length === 0) return;
  const pdf = await buildRosterPdf(students, config, onProgress);
  pdf.save(filename);
}

export async function createPrintablePdfBlob(
  students: StudentRecord[],
  config: TemplateConfig,
  filename: string = '一年级学生名卡_A4打印.pdf',
  onProgress?: (currentPage: number, totalPages: number) => void
): Promise<{ blobUrl: string; download: () => void }> {
  const pdf = await buildRosterPdf(students, config, onProgress);
  pdf.autoPrint();
  const blob = pdf.output('blob');
  const blobUrl = URL.createObjectURL(blob);
  return {
    blobUrl,
    download: () => pdf.save(filename),
  };
}
