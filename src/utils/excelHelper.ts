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
  const sampleRows = [
    ['编号', '班级', '中文姓名', '英文姓名', '家长电话'],
    ['1', '1C', '杨程皓', 'ADRIEL YEOH ZHENG HAO', '012-3456789'],
    ['2', '1C', '陈欣怡', 'CHLOE TAN XIN YI', '012-3456789 / 019-8765432'],
    ['3', '1C', '林子轩', 'JAYDEN LIM ZI XUAN', ''],
    ['4', '1C', '黄宇晨', 'ETHAN NG YU CHEN', ''],
    ['5', '1C', '李恩熙', 'SOPHIE LEE EN XI', ''],
    ['6', '1C', '张乐萱', 'EMILY CHONG LE XUAN', ''],
    ['7', '1C', '王俊凯', 'LUCAS WONG JUN KAI', ''],
    ['8', '1C', '郑可欣', 'HANNAH TEE KE XIN', ''],
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(sampleRows);
  worksheet['!cols'] = [
    { wch: 8 },
    { wch: 10 },
    { wch: 16 },
    { wch: 28 },
    { wch: 18 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, '一年级名卡名单');
  XLSX.writeFile(workbook, '一年级学生名卡名单范本.xlsx');
}
