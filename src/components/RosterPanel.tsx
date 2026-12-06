import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { StudentRecord } from '../types/namecard';
import { downloadSampleExcelTemplate, parseExcelOrCsvFile } from '../utils/excelHelper';
import { parsePastedRosterText, validateRosterCompleteness } from '../utils/rosterParser';

interface RosterPanelProps {
  students: StudentRecord[];
  defaultClassName: string;
  onChangeDefaultClassName: (val: string) => void;
  onUpdateStudents: (students: StudentRecord[]) => void;
  onAutoEnablePhoneDisplay?: () => void;
  onLoadDemo: () => void;
}

export const RosterPanel: React.FC<RosterPanelProps> = ({
  students,
  defaultClassName,
  onChangeDefaultClassName,
  onUpdateStudents,
  onAutoEnablePhoneDisplay,
  onLoadDemo,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [uploadStatus, setUploadStatus] = useState<{
    type: 'success' | 'warning' | 'error';
    message: string;
    details?: string[];
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const completeness = validateRosterCompleteness(students);

  const handleFileProcess = async (file: File) => {
    try {
      const result = await parseExcelOrCsvFile(file, defaultClassName);
      if (result.students.length === 0) {
        setUploadStatus({
          type: 'error',
          message: '没有在文件里识别到学生名单，请确认表格内包含中文或英文姓名。',
        });
        return;
      }

      const phoneCount = result.students.filter((s) => s.parentPhone?.trim()).length;
      onUpdateStudents(result.students);
      if (phoneCount > 0) {
        onAutoEnablePhoneDisplay?.();
      }
      setUploadStatus({
        type: result.warnings.length > 0 ? 'warning' : 'success',
        message: `已成功导入 ${result.students.length} 位学生（工作表：${result.sheetName}）${
          phoneCount > 0 ? `，含 ${phoneCount} 笔家长电话并已自动填入名卡` : ''
        }`,
        details: result.warnings.slice(0, 3),
      });
    } catch {
      setUploadStatus({
        type: 'error',
        message: '读取文件失败，请确认上传的是 .xlsx、.xls 或 .csv 文件。',
      });
    }
  };

  const handlePasteImport = () => {
    const result = parsePastedRosterText(pasteText, defaultClassName);
    if (result.students.length === 0) {
      setUploadStatus({
        type: 'error',
        message: '没有识别到有效的名单内容，请从 Excel 复制至少一列姓名后再试。',
      });
      return;
    }

    const phoneCount = result.students.filter((s) => s.parentPhone?.trim()).length;
    onUpdateStudents(result.students);
    if (phoneCount > 0) {
      onAutoEnablePhoneDisplay?.();
    }
    setUploadStatus({
      type: result.warnings.length > 0 ? 'warning' : 'success',
      message: `已从粘贴内容导入 ${result.students.length} 位学生${
        phoneCount > 0 ? `（含 ${phoneCount} 笔家长电话，已自动填入名卡）` : ''
      }`,
      details: result.warnings.slice(0, 3),
    });
    setPasteText('');
    setShowPasteBox(false);
  };

  const handleAddStudent = () => {
    const nextNo = String(students.length + 1);
    const newStudent: StudentRecord = {
      id: `stu-${Date.now().toString(36)}`,
      studentNo: nextNo,
      className: defaultClassName.trim().toUpperCase() || '1C',
      nameCn: '',
      nameEn: '',
      parentPhone: '',
    };
    onUpdateStudents([...students, newStudent]);
  };

  const handleUpdateField = (
    id: string,
    field: keyof StudentRecord,
    value: string
  ) => {
    onUpdateStudents(
      students.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    );
  };

  const handleDeleteStudent = (id: string) => {
    onUpdateStudents(students.filter((s) => s.id !== id));
  };

  const handleApplyDefaultClassToAll = () => {
    const cls = defaultClassName.trim().toUpperCase();
    if (!cls) return;
    onUpdateStudents(students.map((s) => ({ ...s, className: cls })));
  };

  const handleAutoRenumber = () => {
    onUpdateStudents(
      students.map((s, idx) => ({ ...s, studentNo: String(idx + 1) }))
    );
  };

  return (
    <div className="space-y-5">
      {/* Step 1: Simple Upload / Paste Actions */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-semibold text-slate-900">导入学生名单</h2>
          <button
            type="button"
            onClick={downloadSampleExcelTemplate}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            下载空白 Excel 范本
          </button>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) handleFileProcess(file);
          }}
          className={`rounded-lg border border-dashed p-4 text-center transition-colors ${
            isDragging
              ? 'border-[#1E3A8A] bg-blue-50/60'
              : 'border-slate-300 bg-slate-50/70 hover:border-slate-400'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            aria-label="上传 Excel 或 CSV 学生名单"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileProcess(file);
              e.target.value = '';
            }}
          />
          <FileSpreadsheet className="w-7 h-7 text-[#1E3A8A] mx-auto mb-2" />
          <p className="text-xs text-slate-600 mb-3">
            拖放 Excel / CSV 文件到这里，或点击下方按钮选择文件
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#1E3A8A] text-white text-xs font-medium hover:bg-[#172E6E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              上传 Excel 名单
            </button>
            <button
              type="button"
              onClick={() => setShowPasteBox((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              {showPasteBox ? '收起粘贴框' : '从 Excel 复制粘贴'}
            </button>
          </div>
        </div>

        {showPasteBox && (
          <div className="mt-3 p-3 rounded-lg border border-slate-200 bg-white space-y-2.5">
            <label
              htmlFor="paste-roster-textarea"
              className="block text-xs font-medium text-slate-700"
            >
              在 Excel 选中名单复制 (Ctrl+C)，然后粘贴到下方（支持编号、班级、中文名、英文名、家长电话）：
            </label>
            <textarea
              id="paste-roster-textarea"
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={`例如：\n1\t1C\t杨程皓\tADRIEL YEOH ZHENG HAO\t012-3456789\n2\t1C\t陈欣怡\tCHLOE TAN XIN YI\t019-8765432`}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPasteBox(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handlePasteImport}
                className="px-3.5 py-1.5 rounded-md bg-[#1E3A8A] text-white text-xs font-medium hover:bg-[#172E6E] cursor-pointer"
              >
                确认导入名单
              </button>
            </div>
          </div>
        )}

        {uploadStatus && (
          <div
            role="status"
            className={`mt-3 rounded-lg border px-3 py-2.5 text-xs ${
              uploadStatus.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-800'
                : uploadStatus.type === 'warning'
                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            <div className="flex items-start gap-2">
              {uploadStatus.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-medium">{uploadStatus.message}</p>
                {uploadStatus.details && uploadStatus.details.length > 0 && (
                  <ul className="mt-1 list-disc list-inside space-y-0.5 text-[11px]">
                    {uploadStatus.details.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Completeness Alert */}
      {students.length > 0 &&
        (completeness.missingEnCount > 0 || completeness.missingClassCount > 0) && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <p className="font-semibold">有资料尚未填写完整：</p>
                <p className="mt-0.5 text-amber-800">
                  {completeness.missingEnCount > 0 &&
                    `缺少英文名 ${completeness.missingEnCount} 位`}
                  {completeness.missingEnCount > 0 &&
                    completeness.missingClassCount > 0 &&
                    ' · '}
                  {completeness.missingClassCount > 0 &&
                    `缺少班级 ${completeness.missingClassCount} 位`}
                  ，您可以直接在下方表格补充。
                </p>
              </div>
            </div>
          </div>
        )}

      {students.length > 0 && completeness.missingCnCount > 0 && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
          提示：有 {completeness.missingCnCount} 位学生中文名留空，名卡上对应位置将直接空出供手写。
        </div>
      )}

      {/* Default Class & Quick Tools */}
      <div className="pt-2 border-t border-slate-200">
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label
              htmlFor="default-class-input"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              默认班级（上传无班级列时自动填入）
            </label>
            <input
              id="default-class-input"
              type="text"
              value={defaultClassName}
              onChange={(e) => onChangeDefaultClassName(e.target.value.toUpperCase())}
              placeholder="例如 1C"
              className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
            />
          </div>
          <button
            type="button"
            onClick={handleApplyDefaultClassToAll}
            disabled={students.length === 0}
            className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            全班套用
          </button>
          <button
            type="button"
            onClick={handleAutoRenumber}
            disabled={students.length === 0}
            className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            自动编号
          </button>
        </div>
      </div>

      {/* Inline Editable Roster List */}
      <div className="pt-2 border-t border-slate-200">
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs font-semibold text-slate-900 tabular-nums">
            学生名单（共 {students.length} 人 · 需 {Math.ceil(students.length / 8)} 张 A4 纸）
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onLoadDemo}
              className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              示例名单
            </button>
            {students.length > 0 && (
              <button
                type="button"
                onClick={() => onUpdateStudents([])}
                className="text-xs text-red-600 hover:text-red-700 cursor-pointer"
              >
                清空
              </button>
            )}
          </div>
        </div>

        {students.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-5 text-center">
            <p className="text-xs text-slate-600 mb-3">
              目前还没有学生名单。您可以上传 Excel，或手动添加学生。
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleAddStudent}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#1E3A8A] text-white text-xs font-medium hover:bg-[#172E6E] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                添加第一位学生
              </button>
              <button
                type="button"
                onClick={onLoadDemo}
                className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                载入示例名单
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
            {students.map((student, index) => (
              <div
                key={student.id}
                className="rounded-md border border-slate-200 bg-white p-2.5 space-y-2"
              >
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    aria-label={`第 ${index + 1} 位学生编号`}
                    value={student.studentNo}
                    onChange={(e) =>
                      handleUpdateField(student.id, 'studentNo', e.target.value)
                    }
                    placeholder="号"
                    className="w-12 rounded border border-slate-300 px-2 py-1 text-xs text-center font-medium tabular-nums focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
                  />
                  <input
                    type="text"
                    aria-label={`第 ${index + 1} 位学生班级`}
                    value={student.className}
                    onChange={(e) =>
                      handleUpdateField(
                        student.id,
                        'className',
                        e.target.value.toUpperCase()
                      )
                    }
                    placeholder="班级"
                    className="w-14 rounded border border-slate-300 px-2 py-1 text-xs text-center font-semibold uppercase focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
                  />
                  <input
                    type="text"
                    aria-label={`第 ${index + 1} 位学生中文名`}
                    value={student.nameCn}
                    onChange={(e) =>
                      handleUpdateField(student.id, 'nameCn', e.target.value)
                    }
                    placeholder="中文名（留空供手写）"
                    className="flex-1 min-w-0 rounded border border-slate-300 px-2 py-1 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
                  />
                  <button
                    type="button"
                    aria-label={`删除学生 ${student.nameCn || student.nameEn || index + 1}`}
                    onClick={() => handleDeleteStudent(student.id)}
                    className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <input
                  type="text"
                  aria-label={`第 ${index + 1} 位学生英文名`}
                  value={student.nameEn}
                  onChange={(e) =>
                    handleUpdateField(
                      student.id,
                      'nameEn',
                      e.target.value.toUpperCase()
                    )
                  }
                  placeholder="英文姓名（例如 ADRIEL YEOH ZHENG HAO）"
                  className={`w-full rounded border px-2 py-1 text-xs uppercase focus:outline-none focus:ring-1 focus:ring-[#1E3A8A] ${
                    !student.nameEn.trim()
                      ? 'border-amber-400 bg-amber-50/40'
                      : 'border-slate-300'
                  }`}
                />

                <input
                  type="text"
                  aria-label={`第 ${index + 1} 位学生家长电话`}
                  value={student.parentPhone ?? ''}
                  onChange={(e) =>
                    handleUpdateField(student.id, 'parentPhone', e.target.value)
                  }
                  placeholder="家长电话（选填，留空则在名卡上保留手写横线）"
                  className="w-full rounded border border-slate-200 bg-slate-50/50 px-2 py-1 text-xs text-slate-700 tabular-nums focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#1E3A8A]"
                />
              </div>
            ))}
          </div>
        )}

        {students.length > 0 && (
          <button
            type="button"
            onClick={handleAddStudent}
            className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-md border border-dashed border-slate-300 text-xs font-medium text-slate-700 hover:border-[#1E3A8A] hover:text-[#1E3A8A] bg-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            添加一位学生
          </button>
        )}
      </div>
    </div>
  );
};
