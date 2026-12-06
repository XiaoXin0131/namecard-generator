import * as XLSX from 'xlsx';
import type { StudentRecord } from '../types/namecard';
import { parseTableRows } from './rosterParser';

export async function parseExcelOrCsvFile(
  file: File,
  defaultClassName: string = '1C'
): Promise<{ students: StudentRecord[]; warnings: string[]; sheetName: string }> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return { students: [], warnings: ['文件里没有找到工作表，请检查文件内容。'], sheetName: '' };
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    blankrows: false,
  });

  const parsed = parseTableRows(rows, defaultClassName);
  return {
    ...parsed,
    sheetName: firstSheetName,
  };
}

export function downloadSampleExcelTemplate(): void {
  const templateRows = [['编号', '班级', '中文姓名', '英文姓名', '家长电话']];

  const worksheet = XLSX.utils.aoa_to_sheet(templateRows);
  worksheet['!cols'] = [
    { wch: 8 },
    { wch: 10 },
    { wch: 16 },
    { wch: 28 },
    { wch: 22 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, '一年级名卡名单');
  XLSX.writeFile(workbook, '一年级学生名卡名单范本.xlsx');
}
