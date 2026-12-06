import type {
  A4PageGeometry,
  ChineseFontKey,
  EnglishFontKey,
  OrientationMode,
  StudentRecord,
  TemplateConfig,
} from '../types/namecard';

export const CARDS_PER_PAGE = 8;

export function getA4PageGeometry(orientation: OrientationMode): A4PageGeometry {
  if (orientation === 'landscape') {
    const pageWidthMm = 297;
    const pageHeightMm = 210;
    const cols = 4;
    const rows = 2;
    const marginXMm = 6.5;
    const marginYMm = 6;
    const gapMm = 4;
    const cardWidthMm = (pageWidthMm - marginXMm * 2 - gapMm * (cols - 1)) / cols;
    const cardHeightMm = (pageHeightMm - marginYMm * 2 - gapMm * (rows - 1)) / rows;
    return {
      pageWidthMm,
      pageHeightMm,
      cols,
      rows,
      marginXMm,
      marginYMm,
      gapMm,
      cardWidthMm,
      cardHeightMm,
    };
  }

  const pageWidthMm = 210;
  const pageHeightMm = 297;
  const cols = 2;
  const rows = 4;
  const marginXMm = 7;
  const marginYMm = 6.5;
  const gapMm = 4;
  const cardWidthMm = (pageWidthMm - marginXMm * 2 - gapMm * (cols - 1)) / cols;
  const cardHeightMm = (pageHeightMm - marginYMm * 2 - gapMm * (rows - 1)) / rows;
  return {
    pageWidthMm,
    pageHeightMm,
    cols,
    rows,
    marginXMm,
    marginYMm,
    gapMm,
    cardWidthMm,
    cardHeightMm,
  };
}

export function paginateStudents(
  students: StudentRecord[],
  perPage: number = CARDS_PER_PAGE
): StudentRecord[][] {
  if (students.length === 0) return [];
  const pages: StudentRecord[][] = [];
  for (let i = 0; i < students.length; i += perPage) {
    pages.push(students.slice(i, i + perPage));
  }
  return pages;
}

export function getChineseFontFamily(font: ChineseFontKey): string {
  switch (font) {
    case 'kaiti':
      return '"KaiTi", "STKaiti", "BiauKai", "DFKai-SB", "Noto Serif SC", serif';
    case 'heiti':
      return '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
    case 'songti':
      return '"Noto Serif SC", "Songti SC", "SimSun", serif';
    case 'calligraphy':
      return '"Ma Shan Zheng", "KaiTi", "STKaiti", "Noto Serif SC", serif';
  }
}

export function getEnglishFontFamily(font: EnglishFontKey): string {
  switch (font) {
    case 'outfit':
      return '"Outfit", "Plus Jakarta Sans", Arial, sans-serif';
    case 'dmsans':
      return '"DM Sans", "Plus Jakarta Sans", Helvetica, sans-serif';
    case 'serif':
      return '"Noto Serif SC", Georgia, "Times New Roman", serif';
  }
}

interface ColumnMap {
  studentNo: number;
  className: number;
  nameCn: number;
  nameEn: number;
  parentPhone: number;
}

function normalizeHeader(cell: unknown): string {
  return String(cell ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s_:\-()（）/.]/g, '');
}

function detectHeaderMapping(row: unknown[]): ColumnMap | null {
  const map: ColumnMap = {
    studentNo: -1,
    className: -1,
    nameCn: -1,
    nameEn: -1,
    parentPhone: -1,
  };

  let matchedCount = 0;

  row.forEach((cell, idx) => {
    const h = normalizeHeader(cell);
    if (!h) return;

    if (
      map.studentNo === -1 &&
      (h === '编号' ||
        h === '序号' ||
        h === '学号' ||
        h === '座号' ||
        h === 'no' ||
        h === 'num' ||
        h === 'number' ||
        h === '#' ||
        h === 'bil')
    ) {
      map.studentNo = idx;
      matchedCount++;
    } else if (
      map.className === -1 &&
      (h === '班级' || h === '班别' || h === '班' || h === 'class' || h === 'kelas' || h === 'grade')
    ) {
      map.className = idx;
      matchedCount++;
    } else if (
      map.nameCn === -1 &&
      (h.includes('中文') ||
        h === '姓名' ||
        h === '华文姓名' ||
        h === '华文名' ||
        h === 'chinesename' ||
        h === 'namecn' ||
        h === 'cnname')
    ) {
      map.nameCn = idx;
      matchedCount++;
    } else if (
      map.nameEn === -1 &&
      (h.includes('英文') ||
        h.includes('马来') ||
        h === 'englishname' ||
        h === 'nameen' ||
        h === 'enname' ||
        h === 'nama' ||
        h === 'name')
    ) {
      map.nameEn = idx;
      matchedCount++;
    } else if (
      map.parentPhone === -1 &&
      (h.includes('电话') ||
        h.includes('手机') ||
        h.includes('联系') ||
        h.includes('家长') ||
        h.includes('phone') ||
        h.includes('contact') ||
        h.includes('telefon') ||
        h.includes('tel') ||
        h === 'hp' ||
        h === 'nohp' ||
        h.includes('ibubapa'))
    ) {
      map.parentPhone = idx;
      matchedCount++;
    }
  });

  if (matchedCount >= 2 || map.nameCn !== -1 || map.nameEn !== -1) {
    return map;
  }
  return null;
}

function hasChineseChars(text: string): boolean {
  return /[\u4e00-\u9fff]/.test(text);
}

function isLikelyClassCode(text: string): boolean {
  return /^\d{1,2}[A-Za-z\u4e00-\u9fff]{1,4}$/.test(text.trim());
}

function isLikelyNumber(text: string): boolean {
  return /^\d{1,4}$/.test(text.trim());
}

function isLikelyPhone(text: string): boolean {
  const trimmed = text.trim();
  const digitCount = (trimmed.match(/\d/g) || []).length;
  if (digitCount < 7) return false;
  return /^[+\d(]/.test(trimmed) && !hasChineseChars(trimmed);
}

function createId(index: number): string {
  return `stu-${Date.now().toString(36)}-${index}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Parses raw 2D table rows (from Excel, CSV, or pasted text) into StudentRecord[].
 * Handles:
 * - Header rows in Chinese / English / Malay in any column order
 * - Headerless tables by inferring studentNo, className, nameCn, nameEn
 */
export function parseTableRows(
  rows: unknown[][],
  defaultClassName: string = '1C'
): { students: StudentRecord[]; warnings: string[] } {
  const cleanedRows = rows
    .map((r) => r.map((cell) => String(cell ?? '').trim()))
    .filter((r) => r.some((cell) => cell.length > 0));

  if (cleanedRows.length === 0) {
    return { students: [], warnings: [] };
  }

  const headerMap = detectHeaderMapping(cleanedRows[0]);
  const dataRows = headerMap ? cleanedRows.slice(1) : cleanedRows;
  const warnings: string[] = [];
  const students: StudentRecord[] = [];

  dataRows.forEach((row, idx) => {
    let studentNo = '';
    let className = '';
    let nameCn = '';
    let nameEn = '';
    let parentPhone = '';

    if (headerMap) {
      studentNo = headerMap.studentNo >= 0 ? row[headerMap.studentNo] ?? '' : '';
      className = headerMap.className >= 0 ? row[headerMap.className] ?? '' : '';
      nameCn = headerMap.nameCn >= 0 ? row[headerMap.nameCn] ?? '' : '';
      nameEn = headerMap.nameEn >= 0 ? row[headerMap.nameEn] ?? '' : '';
      parentPhone = headerMap.parentPhone >= 0 ? row[headerMap.parentPhone] ?? '' : '';
    } else {
      // Smart headerless inference per row
      const nonEmpty = row.filter((c) => c.length > 0);
      if (nonEmpty.length === 1) {
        const val = nonEmpty[0];
        if (hasChineseChars(val)) nameCn = val;
        else nameEn = val;
      } else {
        for (const cell of nonEmpty) {
          if (!studentNo && isLikelyNumber(cell)) {
            studentNo = cell;
          } else if (!className && isLikelyClassCode(cell)) {
            className = cell;
          } else if (!parentPhone && isLikelyPhone(cell)) {
            parentPhone = cell;
          } else if (!nameCn && hasChineseChars(cell)) {
            nameCn = cell;
          } else if (!nameEn && /[A-Za-z]/.test(cell)) {
            nameEn = cell;
          }
        }
      }
    }

    if (!nameCn && !nameEn) {
      return;
    }

    const finalNo = studentNo || String(students.length + 1);
    const finalClass = (className || defaultClassName || '1C').toUpperCase();
    const finalEn = nameEn.toUpperCase();

    if (!finalEn) {
      warnings.push(
        `第 ${idx + 1} 位学生（编号 ${finalNo}）缺少英文名，可在下方表格补全`
      );
    }

    students.push({
      id: createId(students.length + 1),
      studentNo: finalNo,
      className: finalClass,
      nameCn,
      nameEn: finalEn,
      parentPhone,
    });
  });

  return { students, warnings };
}

/**
 * Parses pasted text from Excel (TSV), CSV, or plain lines.
 */
export function parsePastedRosterText(
  text: string,
  defaultClassName: string = '1C'
): { students: StudentRecord[]; warnings: string[] } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { students: [], warnings: [] };
  }

  const rows = lines.map((line) => {
    if (line.includes('\t')) {
      return line.split('\t').map((c) => c.trim());
    }
    if (line.includes(',')) {
      return splitCsvLine(line);
    }
    if (line.includes('|')) {
      return line.split('|').map((c) => c.trim());
    }
    return [line];
  });

  return parseTableRows(rows, defaultClassName);
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function validateRosterCompleteness(students: StudentRecord[]): {
  missingCnCount: number;
  missingEnCount: number;
  missingClassCount: number;
  isComplete: boolean;
} {
  let missingCnCount = 0;
  let missingEnCount = 0;
  let missingClassCount = 0;

  for (const s of students) {
    if (!s.nameCn.trim()) missingCnCount++;
    if (!s.nameEn.trim()) missingEnCount++;
    if (!s.className.trim()) missingClassCount++;
  }

  return {
    missingCnCount,
    missingEnCount,
    missingClassCount,
    isComplete:
      students.length > 0 &&
      missingCnCount === 0 &&
      missingEnCount === 0 &&
      missingClassCount === 0,
  };
}

export function createDefaultTemplateConfig(): TemplateConfig {
  return {
    orientation: 'landscape',
    layoutPreset: 'classic',
    schoolNameCn: '巴生中华小学',
    schoolNameEn: 'SJKC CHUNG HUA KLANG',
    showSchoolName: true,
    showLogos: true,
    logo1Url: './assets/logos/school_crest.png',
    logo2Url: './assets/logos/ts25_logo.png',
    showLogo1: true,
    showLogo2: true,
    showStudentNo: true,
    showClassBox: true,
    classBoxRadius: 3.5,
    cnFont: 'kaiti',
    enFont: 'outfit',
    cnNameScale: 1,
    enNameScale: 1,
    borderStyle: 'thin',
    borderColor: '#111827',
    borderWidthMm: 0.4,
    cardCornerRadiusMm: 0,
    showCutGuides: true,
    showContactSection: true,
    contactLabel: "PARENT'S CONTACT NUMBER:",
    contactDisplayMode: 'blank-line',
    accentColor: '#1E3A8A',
  };
}
