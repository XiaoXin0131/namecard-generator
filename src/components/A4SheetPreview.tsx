import React from 'react';
import type { StudentRecord, TemplateConfig } from '../types/namecard';
import { getA4PageGeometry } from '../utils/rosterParser';
import { NameCardPreview } from './NameCardPreview';

interface A4SheetPreviewProps {
  students: StudentRecord[];
  config: TemplateConfig;
  scalePxPerMm: number;
  pageNumber: number;
  totalPages: number;
  isPrintMode?: boolean;
}

export const A4SheetPreview: React.FC<A4SheetPreviewProps> = ({
  students,
  config,
  scalePxPerMm,
  pageNumber,
  totalPages,
  isPrintMode = false,
}) => {
  const geo = getA4PageGeometry(config.orientation);
  const px = (mmVal: number) => `${mmVal * scalePxPerMm}px`;

  // Pad to 8 slots so grid proportions remain visibly identical
  const slots: (StudentRecord | null)[] = Array.from({ length: 8 }, (_, idx) => {
    return students[idx] ?? null;
  });

  return (
    <div className="flex flex-col items-center">
      <div
        data-testid="a4-sheet-canvas"
        data-card-width-mm={geo.cardWidthMm.toFixed(2)}
        data-card-height-mm={geo.cardHeightMm.toFixed(2)}
        style={{
          width: px(geo.pageWidthMm),
          height: px(geo.pageHeightMm),
          backgroundColor: '#FFFFFF',
          padding: `${px(geo.marginYMm)} ${px(geo.marginXMm)}`,
          boxSizing: 'border-box',
          display: 'grid',
          gridTemplateColumns: `repeat(${geo.cols}, ${px(geo.cardWidthMm)})`,
          gridTemplateRows: `repeat(${geo.rows}, ${px(geo.cardHeightMm)})`,
          gap: px(geo.gapMm),
        }}
        className={
          isPrintMode
            ? ''
            : 'shadow-md border border-slate-200 transition-transform duration-200'
        }
      >
        {slots.map((student, idx) => {
          if (!student) {
            return (
              <div
                key={`empty-slot-${idx}`}
                style={{
                  width: px(geo.cardWidthMm),
                  height: px(geo.cardHeightMm),
                  border: config.showCutGuides
                    ? '1px dashed #CBD5E1'
                    : isPrintMode
                      ? 'none'
                      : '1px dashed #E2E8F0',
                  boxSizing: 'border-box',
                }}
                className="flex items-center justify-center text-xs text-slate-300 select-none"
              >
                {isPrintMode ? '' : '空白名卡位'}
              </div>
            );
          }

          return (
            <div
              key={student.id}
              style={{
                width: px(geo.cardWidthMm),
                height: px(geo.cardHeightMm),
                outline: config.showCutGuides ? '1px dashed #CBD5E1' : 'none',
                boxSizing: 'border-box',
              }}
            >
              <NameCardPreview
                student={student}
                config={config}
                cardWidthMm={geo.cardWidthMm}
                cardHeightMm={geo.cardHeightMm}
                scalePxPerMm={scalePxPerMm}
              />
            </div>
          );
        })}
      </div>

      {!isPrintMode && (
        <div className="mt-2.5 text-xs text-slate-500 tabular-nums">
          第 {pageNumber} / {totalPages} 页 · A4{' '}
          {config.orientation === 'landscape' ? '横向 (297×210mm)' : '纵向 (210×297mm)'} · 每张名卡{' '}
          {geo.cardWidthMm.toFixed(1)} × {geo.cardHeightMm.toFixed(1)} mm（大小完全一致）
        </div>
      )}
    </div>
  );
};
