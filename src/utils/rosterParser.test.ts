import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARDS_PER_PAGE,
  getA4PageGeometry,
  paginateStudents,
  parsePastedRosterText,
  parseTableRows,
  validateRosterCompleteness,
} from './rosterParser';

test('A4 landscape geometry fits exactly 8 identical cards in 4x2 grid within 297x210mm', () => {
  const geo = getA4PageGeometry('landscape');
  assert.equal(geo.pageWidthMm, 297);
  assert.equal(geo.pageHeightMm, 210);
  assert.equal(geo.cols, 4);
  assert.equal(geo.rows, 2);
  assert.equal(geo.cols * geo.rows, 8);

  const totalWidth =
    geo.marginXMm * 2 + geo.cols * geo.cardWidthMm + (geo.cols - 1) * geo.gapMm;
  const totalHeight =
    geo.marginYMm * 2 + geo.rows * geo.cardHeightMm + (geo.rows - 1) * geo.gapMm;

  assert.ok(Math.abs(totalWidth - 297) < 0.001);
  assert.ok(Math.abs(totalHeight - 210) < 0.001);
  assert.ok(geo.cardWidthMm > 60 && geo.cardHeightMm > 90);
});

test('A4 portrait geometry fits exactly 8 identical cards in 2x4 grid within 210x297mm', () => {
  const geo = getA4PageGeometry('portrait');
  assert.equal(geo.pageWidthMm, 210);
  assert.equal(geo.pageHeightMm, 297);
  assert.equal(geo.cols * geo.rows, 8);

  const totalWidth =
    geo.marginXMm * 2 + geo.cols * geo.cardWidthMm + (geo.cols - 1) * geo.gapMm;
  const totalHeight =
    geo.marginYMm * 2 + geo.rows * geo.cardHeightMm + (geo.rows - 1) * geo.gapMm;

  assert.ok(Math.abs(totalWidth - 210) < 0.001);
  assert.ok(Math.abs(totalHeight - 297) < 0.001);
});

test('parseTableRows maps Chinese & English header columns regardless of column order', () => {
  const rows = [
    ['英文姓名', '班级', '中文姓名', '编号', '家长电话'],
    ['Adriel Yeoh Zheng Hao', '1c', '杨程皓', '1', '012-3456789'],
    ['Chloe Tan Xin Yi', '1c', '陈欣怡', '2', ''],
  ];

  const { students, warnings } = parseTableRows(rows);
  assert.equal(warnings.length, 0);
  assert.equal(students.length, 2);
  assert.equal(students[0].studentNo, '1');
  assert.equal(students[0].className, '1C');
  assert.equal(students[0].nameCn, '杨程皓');
  assert.equal(students[0].nameEn, 'ADRIEL YEOH ZHENG HAO');
  assert.equal(students[0].parentPhone, '012-3456789');
});

test('parsePastedRosterText handles headerless TSV pasted from Excel and auto-assigns numbers', () => {
  const tsv = [
    '杨程皓\tADRIEL YEOH ZHENG HAO\t1C',
    '林子轩\tJAYDEN LIM ZI XUAN\t1C',
    '张语桐\tCHLOE CHONG YU TONG\t1C',
  ].join('\n');

  const { students, warnings } = parsePastedRosterText(tsv, '1C');
  assert.equal(warnings.length, 0);
  assert.equal(students.length, 3);
  assert.deepEqual(
    students.map((s) => s.studentNo),
    ['1', '2', '3']
  );
  assert.equal(students[1].nameCn, '林子轩');
  assert.equal(students[1].nameEn, 'JAYDEN LIM ZI XUAN');
});

test('parsePastedRosterText tracks missing English name warning while allowing blank Chinese name', () => {
  const csv = [
    '编号,班级,中文姓名,英文姓名',
    '1,1C,杨程皓,',
    '2,1C,,RYAN TAN',
  ].join('\n');

  const { students, warnings } = parsePastedRosterText(csv, '1C');
  assert.equal(students.length, 2);
  assert.equal(warnings.length, 1);

  const check = validateRosterCompleteness(students);
  assert.equal(check.isComplete, false);
  assert.equal(check.missingEnCount, 1);
  assert.equal(check.missingCnCount, 1);
});

test('paginateStudents splits roster into pages of 8 cards', () => {
  const { students } = parsePastedRosterText(
    Array.from({ length: 18 }, (_, i) => `${i + 1}\t1C\t学生${i + 1}\tSTUDENT ${i + 1}`).join('\n')
  );
  const pages = paginateStudents(students, CARDS_PER_PAGE);
  assert.equal(pages.length, 3);
  assert.equal(pages[0].length, 8);
  assert.equal(pages[1].length, 8);
  assert.equal(pages[2].length, 2);
});

test('parseTableRows and parsePastedRosterText handle Malay/English/Chinese phone headers and dual phone numbers', () => {
  const withHeader = parseTableRows([
    ['Bil', 'Kelas', 'Nama', '中文姓名', 'No. Tel Ibu Bapa'],
    ['1', '1C', 'ADRIEL YEOH ZHENG HAO', '杨程皓', '012-3456789'],
    ['2', '1C', 'CHLOE TAN XIN YI', '陈欣怡', '012-3456789 / 019-8765432'],
  ]);
  assert.equal(withHeader.students[0].parentPhone, '012-3456789');
  assert.equal(withHeader.students[1].parentPhone, '012-3456789 / 019-8765432');

  const headerless = parsePastedRosterText(
    [
      '1\t1C\t杨程皓\tADRIEL YEOH ZHENG HAO\t012-3456789 (Mom)',
      '2\t1C\t陈欣怡\tCHLOE TAN XIN YI\t0198765432',
    ].join('\n')
  );
  assert.equal(headerless.students[0].nameEn, 'ADRIEL YEOH ZHENG HAO');
  assert.equal(headerless.students[0].parentPhone, '012-3456789 (Mom)');
  assert.equal(headerless.students[1].parentPhone, '0198765432');
});
