export type OrientationMode = 'landscape' | 'portrait';

export type CardLayoutPreset = 'classic' | 'modern' | 'bold';

export type BorderStyleType =
  | 'none'
  | 'thin'
  | 'solid'
  | 'double'
  | 'dashed'
  | 'rounded-accent';

export type ChineseFontKey = 'kaiti' | 'heiti' | 'songti' | 'calligraphy';
export type EnglishFontKey = 'outfit' | 'dmsans' | 'serif';

export interface StudentRecord {
  id: string;
  studentNo: string;
  className: string;
  nameCn: string;
  nameEn: string;
  parentPhone?: string;
}

export interface TemplateConfig {
  orientation: OrientationMode;
  layoutPreset: CardLayoutPreset;
  schoolNameCn: string;
  schoolNameEn: string;
  showSchoolName: boolean;
  showLogos: boolean;
  logo1Url: string;
  logo2Url: string;
  showLogo1: boolean;
  showLogo2: boolean;
  showStudentNo: boolean;
  showClassBox: boolean;
  classBoxRadius: number; // mm
  cnFont: ChineseFontKey;
  enFont: EnglishFontKey;
  cnNameScale: number; // 0.8 to 1.25
  enNameScale: number; // 0.8 to 1.25
  borderStyle: BorderStyleType;
  borderColor: string;
  borderWidthMm: number;
  cardCornerRadiusMm: number;
  showCutGuides: boolean;
  showContactSection: boolean;
  contactLabel: string;
  contactDisplayMode: 'blank-line' | 'fill-or-line';
  accentColor: string;
}

export interface A4PageGeometry {
  pageWidthMm: number;
  pageHeightMm: number;
  cols: number;
  rows: number;
  marginXMm: number;
  marginYMm: number;
  gapMm: number;
  cardWidthMm: number;
  cardHeightMm: number;
}
