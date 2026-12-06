import React, { useRef } from 'react';
import { RotateCcw, Upload } from 'lucide-react';
import type {
  BorderStyleType,
  CardLayoutPreset,
  ChineseFontKey,
  EnglishFontKey,
  TemplateConfig,
} from '../types/namecard';
import { createDefaultTemplateConfig } from '../utils/rosterParser';

interface TemplatePanelProps {
  config: TemplateConfig;
  onChange: (next: TemplateConfig) => void;
}

const ACCENT_SWATCHES = [
  { label: '经典黑', value: '#111827' },
  { label: '校徽蓝', value: '#1E3A8A' },
  { label: '中华红', value: '#B91C1C' },
  { label: '森林绿', value: '#0F766E' },
  { label: '紫罗兰', value: '#6D28D9' },
];

export const TemplatePanel: React.FC<TemplatePanelProps> = ({ config, onChange }) => {
  const logo1InputRef = useRef<HTMLInputElement>(null);
  const logo2InputRef = useRef<HTMLInputElement>(null);

  const update = <K extends keyof TemplateConfig>(key: K, value: TemplateConfig[K]) => {
    onChange({ ...config, [key]: value });
  };

  const handleLogoUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'logo1Url' | 'logo2Url'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({
          ...config,
          showLogos: true,
          [target]: reader.result,
          [target === 'logo1Url' ? 'showLogo1' : 'showLogo2']: true,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const layoutOptions: { id: CardLayoutPreset; label: string; desc: string }[] = [
    { id: 'classic', label: '经典校徽版', desc: '与参考名卡一致' },
    { id: 'modern', label: '现代色带版', desc: '顶部色条点缀' },
    { id: 'bold', label: '醒目色块版', desc: '校名反白易辨认' },
  ];

  const borderOptions: { id: BorderStyleType; label: string }[] = [
    { id: 'thin', label: '经典细框' },
    { id: 'double', label: '双线礼框' },
    { id: 'dashed', label: '虚线框' },
    { id: 'rounded-accent', label: '圆角彩框' },
    { id: 'none', label: '无边框' },
  ];

  const cnFontOptions: { id: ChineseFontKey; label: string }[] = [
    { id: 'kaiti', label: '楷体（推荐）' },
    { id: 'heiti', label: '黑体（粗犷）' },
    { id: 'songti', label: '宋体（书卷）' },
    { id: 'calligraphy', label: '手写书法体' },
  ];

  const enFontOptions: { id: EnglishFontKey; label: string }[] = [
    { id: 'outfit', label: '几何无衬线 (Outfit)' },
    { id: 'dmsans', label: '标准黑体 (DM Sans)' },
    { id: 'serif', label: '经典衬线体 (Serif)' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">自定义名卡样式</h2>
        <button
          type="button"
          onClick={() => onChange(createDefaultTemplateConfig())}
          className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          恢复默认样板
        </button>
      </div>

      {/* 1. A4 Paper Orientation */}
      <div className="space-y-2">
        <span className="block text-xs font-medium text-slate-700">
          A4 纸张排版方式（每页固定 8 张相同大小）
        </span>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => update('orientation', 'landscape')}
            className={`px-3 py-2 rounded-md border text-xs font-medium text-left transition-colors cursor-pointer ${
              config.orientation === 'landscape'
                ? 'border-[#1E3A8A] bg-blue-50/70 text-[#1E3A8A]'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <div>A4 横向 (4列 × 2行)</div>
            <div className="text-[11px] opacity-75 mt-0.5">8张竖版名卡（推荐）</div>
          </button>
          <button
            type="button"
            onClick={() => update('orientation', 'portrait')}
            className={`px-3 py-2 rounded-md border text-xs font-medium text-left transition-colors cursor-pointer ${
              config.orientation === 'portrait'
                ? 'border-[#1E3A8A] bg-blue-50/70 text-[#1E3A8A]'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <div>A4 纵向 (2列 × 4行)</div>
            <div className="text-[11px] opacity-75 mt-0.5">8张横版桌面卡</div>
          </button>
        </div>
      </div>

      {/* 2. Layout Style */}
      <div className="space-y-2 pt-3 border-t border-slate-200">
        <span className="block text-xs font-medium text-slate-700">名卡排版风格</span>
        <div className="grid grid-cols-3 gap-1.5">
          {layoutOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => update('layoutPreset', opt.id)}
              className={`px-2 py-2 rounded-md border text-center transition-colors cursor-pointer ${
                config.layoutPreset === opt.id
                  ? 'border-[#1E3A8A] bg-blue-50/70 text-[#1E3A8A]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="text-xs font-semibold">{opt.label}</div>
              <div className="text-[10px] opacity-75 mt-0.5">{opt.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* 3. Fonts & Sizes */}
      <div className="space-y-3 pt-3 border-t border-slate-200">
        <span className="block text-xs font-medium text-slate-700">字体与字号调节</span>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="cn-font-select"
              className="block text-[11px] text-slate-600 mb-1"
            >
              中文字体
            </label>
            <select
              id="cn-font-select"
              value={config.cnFont}
              onChange={(e) => update('cnFont', e.target.value as ChineseFontKey)}
              className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
            >
              {cnFontOptions.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="en-font-select"
              className="block text-[11px] text-slate-600 mb-1"
            >
              英文与数字字体
            </label>
            <select
              id="en-font-select"
              value={config.enFont}
              onChange={(e) => update('enFont', e.target.value as EnglishFontKey)}
              className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
            >
              {enFontOptions.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="flex justify-between text-[11px] text-slate-600 mb-1">
              <label htmlFor="cn-size-range">中文名大小</label>
              <span className="tabular-nums">{Math.round(config.cnNameScale * 100)}%</span>
            </div>
            <input
              id="cn-size-range"
              type="range"
              min={0.8}
              max={1.25}
              step={0.05}
              value={config.cnNameScale}
              onChange={(e) => update('cnNameScale', Number(e.target.value))}
              className="w-full accent-[#1E3A8A]"
            />
          </div>
          <div>
            <div className="flex justify-between text-[11px] text-slate-600 mb-1">
              <label htmlFor="en-size-range">英文名大小</label>
              <span className="tabular-nums">{Math.round(config.enNameScale * 100)}%</span>
            </div>
            <input
              id="en-size-range"
              type="range"
              min={0.8}
              max={1.25}
              step={0.05}
              value={config.enNameScale}
              onChange={(e) => update('enNameScale', Number(e.target.value))}
              className="w-full accent-[#1E3A8A]"
            />
          </div>
        </div>
      </div>

      {/* 4. Borders & Cut Guides */}
      <div className="space-y-3 pt-3 border-t border-slate-200">
        <span className="block text-xs font-medium text-slate-700">名卡边框与裁剪线</span>
        <div className="flex flex-wrap gap-1.5">
          {borderOptions.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => update('borderStyle', b.id)}
              className={`px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                config.borderStyle === b.id
                  ? 'border-[#1E3A8A] bg-blue-50/70 text-[#1E3A8A]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-slate-600">边框/主题配色</span>
          <div className="flex items-center gap-1.5">
            {ACCENT_SWATCHES.map((swatch) => (
              <button
                key={swatch.value}
                type="button"
                aria-label={`选择颜色 ${swatch.label}`}
                title={swatch.label}
                onClick={() =>
                  onChange({
                    ...config,
                    borderColor: swatch.value,
                    accentColor: swatch.value,
                  })
                }
                style={{ backgroundColor: swatch.value }}
                className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                  config.borderColor === swatch.value
                    ? 'border-slate-900 scale-110'
                    : 'border-white shadow-sm'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={config.showCutGuides}
              onChange={(e) => update('showCutGuides', e.target.checked)}
              className="rounded border-slate-300 accent-[#1E3A8A]"
            />
            显示外圈裁剪虚线（方便印后沿线剪开）
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={config.showStudentNo}
              onChange={(e) => update('showStudentNo', e.target.checked)}
              className="rounded border-slate-300 accent-[#1E3A8A]"
            />
            右上角显示学生编号方框
          </label>
        </div>
      </div>

      {/* 5. School Info & Logos */}
      <div className="space-y-3 pt-3 border-t border-slate-200">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-700">学校名称与校徽</span>
          <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={config.showLogos}
              onChange={(e) => update('showLogos', e.target.checked)}
              className="rounded border-slate-300 accent-[#1E3A8A]"
            />
            显示校徽
          </label>
        </div>

        <div className="grid grid-cols-1 gap-2">
          <input
            type="text"
            aria-label="学校中文名称"
            value={config.schoolNameCn}
            onChange={(e) => update('schoolNameCn', e.target.value)}
            placeholder="学校中文名称"
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
          />
          <input
            type="text"
            aria-label="学校英文名称"
            value={config.schoolNameEn}
            onChange={(e) => update('schoolNameEn', e.target.value)}
            placeholder="学校英文名称"
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 uppercase focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
          />
        </div>

        {config.showLogos && (
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-md border border-slate-200 bg-slate-50 p-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <input
                  type="checkbox"
                  aria-label="显示左校徽"
                  checked={config.showLogo1}
                  onChange={(e) => update('showLogo1', e.target.checked)}
                  className="accent-[#1E3A8A]"
                />
                <img
                  src={config.logo1Url}
                  alt="左校徽"
                  className="w-6 h-6 object-contain shrink-0"
                />
                <span className="text-[11px] text-slate-600 truncate">校徽</span>
              </div>
              <input
                ref={logo1InputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleLogoUpload(e, 'logo1Url')}
              />
              <button
                type="button"
                onClick={() => logo1InputRef.current?.click()}
                className="text-[11px] text-[#1E3A8A] hover:underline shrink-0 cursor-pointer"
                title="更换校徽图片"
              >
                <Upload className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="rounded-md border border-slate-200 bg-slate-50 p-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <input
                  type="checkbox"
                  aria-label="显示右标志"
                  checked={config.showLogo2}
                  onChange={(e) => update('showLogo2', e.target.checked)}
                  className="accent-[#1E3A8A]"
                />
                <img
                  src={config.logo2Url}
                  alt="右标志"
                  className="w-6 h-6 object-contain shrink-0"
                />
                <span className="text-[11px] text-slate-600 truncate">TS25</span>
              </div>
              <input
                ref={logo2InputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleLogoUpload(e, 'logo2Url')}
              />
              <button
                type="button"
                onClick={() => logo2InputRef.current?.click()}
                className="text-[11px] text-[#1E3A8A] hover:underline shrink-0 cursor-pointer"
                title="更换右侧标志图片"
              >
                <Upload className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 6. Contact Line Settings */}
      <div className="space-y-2 pt-3 border-t border-slate-200">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-700">家长联系电话栏</span>
          <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={config.showContactSection}
              onChange={(e) => update('showContactSection', e.target.checked)}
              className="rounded border-slate-300 accent-[#1E3A8A]"
            />
            显示此栏
          </label>
        </div>

        {config.showContactSection && (
          <div className="space-y-2">
            <input
              type="text"
              aria-label="家长联系电话栏标题"
              value={config.contactLabel}
              onChange={(e) => update('contactLabel', e.target.value)}
              className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => update('contactDisplayMode', 'blank-line')}
                className={`px-2.5 py-1.5 rounded-md border text-xs font-medium cursor-pointer ${
                  config.contactDisplayMode === 'blank-line'
                    ? 'border-[#1E3A8A] bg-blue-50/70 text-[#1E3A8A]'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                留空横线（家长手写）
              </button>
              <button
                type="button"
                onClick={() => update('contactDisplayMode', 'fill-or-line')}
                className={`px-2.5 py-1.5 rounded-md border text-xs font-medium cursor-pointer ${
                  config.contactDisplayMode === 'fill-or-line'
                    ? 'border-[#1E3A8A] bg-blue-50/70 text-[#1E3A8A]'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                自动填入名单电话
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
