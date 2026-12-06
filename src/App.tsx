import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileDown,
  Palette,
  Printer,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { A4SheetPreview } from './components/A4SheetPreview';
import { RosterPanel } from './components/RosterPanel';
import { TemplatePanel } from './components/TemplatePanel';
import { DEFAULT_DEMO_ROSTER } from './data/defaultRoster';
import type { StudentRecord, TemplateConfig } from './types/namecard';
import { createPrintablePdfBlob, exportRosterToPdf } from './utils/pdfExporter';
import {
  CARDS_PER_PAGE,
  createDefaultTemplateConfig,
  getA4PageGeometry,
  paginateStudents,
} from './utils/rosterParser';

type ActiveTab = 'roster' | 'template';

export default function App() {
  const [students, setStudents] = useState<StudentRecord[]>(DEFAULT_DEMO_ROSTER);
  const [defaultClassName, setDefaultClassName] = useState('1C');
  const [config, setConfig] = useState<TemplateConfig>(() => createDefaultTemplateConfig());
  const [activeTab, setActiveTab] = useState<ActiveTab>('roster');
  const [currentPage, setCurrentPage] = useState(1);
  const [zoomPercent, setZoomPercent] = useState(95);
  const [isExporting, setIsExporting] = useState(false);
  const [isPreparingPrint, setIsPreparingPrint] = useState(false);
  const [exportProgress, setExportProgress] = useState('');
  const [exportError, setExportError] = useState('');
  const [printNotice, setPrintNotice] = useState('');
  const [printPdfUrl, setPrintPdfUrl] = useState<string | null>(null);
  const [printFilename, setPrintFilename] = useState('一年级学生名卡_打印版.pdf');

  const pages = useMemo(
    () => paginateStudents(students, CARDS_PER_PAGE),
    [students]
  );
  const totalPages = Math.max(1, pages.length);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    return () => {
      if (printPdfUrl) {
        URL.revokeObjectURL(printPdfUrl);
      }
    };
  }, [printPdfUrl]);

  useEffect(() => {
    setPrintNotice('');
    setPrintPdfUrl(null);
  }, [students, config]);

  const activePageStudents = pages[currentPage - 1] ?? [];
  const geo = getA4PageGeometry(config.orientation);

  // Base scale: fit A4 nicely into desktop viewport (~820px wide for landscape)
  const basePxPerMm = config.orientation === 'landscape' ? 2.75 : 2.3;
  const scalePxPerMm = basePxPerMm * (zoomPercent / 100);

  const handleExportPdf = async () => {
    if (students.length === 0 || isExporting || isPreparingPrint) return;
    setExportError('');
    setIsExporting(true);
    try {
      const classSlug = students[0]?.className || defaultClassName || '一年级';
      await exportRosterToPdf(
        students,
        config,
        `学生名卡_${classSlug}_共${students.length}人.pdf`,
        (cur, total) => setExportProgress(`正在生成第 ${cur}/${total} 页...`)
      );
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : '导出 PDF 时出现问题，请重试。'
      );
    } finally {
      setIsExporting(false);
      setExportProgress('');
    }
  };

  const handleDirectPrint = async () => {
    if (students.length === 0 || isPreparingPrint || isExporting) return;
    setExportError('');
    setPrintNotice('');

    let printTriggered = false;
    const onBeforePrint = () => {
      printTriggered = true;
    };
    window.addEventListener('beforeprint', onBeforePrint, { once: true });

    try {
      window.print();
    } catch {
      printTriggered = false;
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
    window.removeEventListener('beforeprint', onBeforePrint);

    if (printTriggered) {
      return;
    }

    // Fallback when running inside a sandboxed preview iframe that blocks window.print()
    setIsPreparingPrint(true);
    try {
      const classSlug = students[0]?.className || defaultClassName || '一年级';
      const filename = `学生名卡_${classSlug}_打印版.pdf`;
      const { blobUrl, download } = await createPrintablePdfBlob(
        students,
        config,
        filename,
        (cur, total) => setExportProgress(`正在准备第 ${cur}/${total} 页打印文件...`)
      );
      setPrintFilename(filename);
      setPrintPdfUrl(blobUrl);
      setPrintNotice(
        '当前预览窗口受浏览器安全限制无法直接呼出打印机，已为您自动生成可直接打印的 PDF 文件。'
      );
      download();
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : '准备打印文件时出现问题，请改用右侧“导出 PDF 打印文件”。'
      );
    } finally {
      setIsPreparingPrint(false);
      setExportProgress('');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F8] text-slate-900">
      {/* Top Bar: Clean 3-zone header */}
      <header className="no-print bg-white border-b border-slate-200 px-4 lg:px-6 h-14 flex items-center justify-between gap-6 sticky top-0 z-20">
        <div className="text-base lg:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          一年级学生名卡生成器
        </div>

        <nav
          aria-label="主要操作步骤"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={() => setActiveTab('roster')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeTab === 'roster'
                ? 'border-[#1E3A8A] text-[#1E3A8A]'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            第一步：上传与编辑名单
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('template')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeTab === 'template'
                ? 'border-[#1E3A8A] text-[#1E3A8A]'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            第二步：调整排版与边框
          </button>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDirectPrint}
            disabled={students.length === 0 || isPreparingPrint || isExporting}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            {isPreparingPrint ? exportProgress || '准备打印中...' : '直接打印'}
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={students.length === 0 || isExporting || isPreparingPrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#1E3A8A] text-white text-xs font-semibold hover:bg-[#172E6E] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            {isExporting ? exportProgress || '正在导出...' : '导出 PDF 打印文件'}
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="no-print flex-1 flex flex-col lg:flex-row max-w-[1600px] w-full mx-auto">
        {/* Left Control Sidebar */}
        <aside className="w-full lg:w-[390px] xl:w-[410px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
          {/* Segmented Tab Switch */}
          <div className="p-3 border-b border-slate-200 bg-slate-50/70">
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setActiveTab('roster')}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'roster'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                ① 学生名单 ({students.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('template')}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'template'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                ② 自定义模板
              </button>
            </div>
          </div>

          <div className="p-4 lg:p-5 flex-1 overflow-y-auto">
            {activeTab === 'roster' ? (
              <RosterPanel
                students={students}
                defaultClassName={defaultClassName}
                onChangeDefaultClassName={setDefaultClassName}
                onUpdateStudents={(next) => {
                  setStudents(next);
                  setCurrentPage(1);
                }}
                onAutoEnablePhoneDisplay={() =>
                  setConfig((prev) => ({
                    ...prev,
                    showContactSection: true,
                    contactDisplayMode: 'fill-or-line',
                  }))
                }
                onLoadDemo={() => {
                  setStudents(DEFAULT_DEMO_ROSTER);
                  setCurrentPage(1);
                }}
              />
            ) : (
              <TemplatePanel config={config} onChange={setConfig} />
            )}
          </div>
        </aside>

        {/* Right Live A4 Preview Viewport */}
        <section className="flex-1 flex flex-col min-w-0 bg-[#F4F6F8]">
          {/* Preview Toolbar */}
          <div className="px-4 lg:px-6 py-3 bg-white/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-600 tabular-nums">
              <span className="font-semibold text-slate-900">A4 打印预览</span>
              <span aria-hidden="true">·</span>
              <span>每页 8 张完全等大名卡</span>
              <span aria-hidden="true">·</span>
              <span>共 {pages.length} 页</span>
            </div>

            <div className="flex items-center gap-3">
              {/* Page Navigator */}
              <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-md p-0.5">
                <button
                  type="button"
                  aria-label="上一页"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2 text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap">
                  第 {currentPage} / {totalPages} 页
                </span>
                <button
                  type="button"
                  aria-label="下一页"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 rounded text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Zoom Controls */}
              <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-md p-0.5">
                <button
                  type="button"
                  aria-label="缩小预览"
                  onClick={() => setZoomPercent((z) => Math.max(60, z - 10))}
                  className="p-1.5 rounded text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="px-1.5 text-xs font-medium text-slate-700 tabular-nums w-11 text-center">
                  {zoomPercent}%
                </span>
                <button
                  type="button"
                  aria-label="放大预览"
                  onClick={() => setZoomPercent((z) => Math.min(130, z + 10))}
                  className="p-1.5 rounded text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {exportError && (
            <div className="mx-4 lg:mx-6 mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
              {exportError}
            </div>
          )}

          {printNotice && (
            <div
              role="status"
              data-testid="direct-print-fallback-banner"
              className="mx-4 lg:mx-6 mt-4 rounded-md border border-blue-200 bg-blue-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-800"
            >
              <span className="leading-relaxed">{printNotice}</span>
              <div className="flex items-center gap-2 shrink-0">
                {printPdfUrl && (
                  <>
                    <a
                      href={printPdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1E3A8A] text-white font-semibold hover:bg-[#172E6E] whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      在新窗口打开并打印
                    </a>
                    <a
                      href={printPdfUrl}
                      download={printFilename}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 font-medium hover:bg-slate-50 whitespace-nowrap"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      重新下载打印版 PDF
                    </a>
                  </>
                )}
                <button
                  type="button"
                  aria-label="关闭打印提示"
                  onClick={() => setPrintNotice('')}
                  className="p-1 rounded text-slate-500 hover:bg-blue-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* A4 Canvas Area */}
          <div className="flex-1 overflow-auto p-4 lg:p-6 flex items-start justify-center">
            {students.length === 0 ? (
              <div className="my-auto max-w-md rounded-lg border border-slate-200 bg-white p-8 text-center">
                <h3 className="text-base font-semibold text-slate-900 mb-2">
                  还没有待生成的学生名单
                </h3>
                <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                  请在左侧“学生名单”中上传 Excel 名单、粘贴姓名，或先载入一年级示例名单查看效果。
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setStudents(DEFAULT_DEMO_ROSTER);
                    setActiveTab('roster');
                  }}
                  className="px-4 py-2 rounded-md bg-[#1E3A8A] text-white text-xs font-medium hover:bg-[#172E6E] cursor-pointer"
                >
                  载入示例名单并预览
                </button>
              </div>
            ) : (
              <A4SheetPreview
                students={activePageStudents}
                config={config}
                scalePxPerMm={scalePxPerMm}
                pageNumber={currentPage}
                totalPages={totalPages}
              />
            )}
          </div>
        </section>
      </main>

      <footer className="no-print bg-white border-t border-slate-200 py-2.5 px-6 text-center text-xs text-slate-400 tracking-wide select-none">
        Inovasi Cikgu Lee · SJKC CHUNG HUA KLANG
      </footer>

      {/* Hidden Print-Only Container for Direct Browser Printing */}
      <div className="hidden print-only-container">
        <style>{`@page { size: A4 ${config.orientation}; margin: 0; }`}</style>
        {pages.map((pageStudents, idx) => (
          <div
            key={`print-page-${idx}`}
            className="print-sheet"
            style={{
              width: `${geo.pageWidthMm}mm`,
              height: `${geo.pageHeightMm}mm`,
            }}
          >
            <A4SheetPreview
              students={pageStudents}
              config={config}
              scalePxPerMm={96 / 25.4}
              pageNumber={idx + 1}
              totalPages={pages.length}
              isPrintMode
            />
          </div>
        ))}
      </div>
    </div>
  );
}
