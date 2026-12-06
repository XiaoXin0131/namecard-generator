import React from 'react';
import type { StudentRecord, TemplateConfig } from '../types/namecard';
import { getChineseFontFamily, getEnglishFontFamily } from '../utils/rosterParser';

interface NameCardPreviewProps {
  student: StudentRecord;
  config: TemplateConfig;
  cardWidthMm: number;
  cardHeightMm: number;
  scalePxPerMm: number;
}

export const NameCardPreview: React.FC<NameCardPreviewProps> = ({
  student,
  config,
  cardWidthMm,
  cardHeightMm,
  scalePxPerMm,
}) => {
  const px = (valMm: number) => `${valMm * scalePxPerMm}px`;
  const isCompactHeight = cardHeightMm < cardWidthMm;
  const cnFont = getChineseFontFamily(config.cnFont);
  const enFont = getEnglishFontFamily(config.enFont);

  const getBorderStyles = (): React.CSSProperties => {
    const r = px(config.cardCornerRadiusMm);
    const lw = `${Math.max(1, config.borderWidthMm * scalePxPerMm)}px`;
    switch (config.borderStyle) {
      case 'none':
        return { border: 'none', borderRadius: r };
      case 'dashed':
        return { border: `${lw} dashed ${config.borderColor}`, borderRadius: r };
      case 'double':
        return {
          border: `${lw} solid ${config.borderColor}`,
          outline: `${Math.max(1, config.borderWidthMm * 0.7 * scalePxPerMm)}px solid ${config.borderColor}`,
          outlineOffset: `-${1.4 * scalePxPerMm}px`,
          borderRadius: r,
        };
      case 'rounded-accent':
        return {
          border: `${Math.max(2, 0.8 * scalePxPerMm)}px solid ${config.accentColor}`,
          borderRadius: px(Math.max(3, config.cardCornerRadiusMm)),
        };
      default:
        return { border: `${lw} solid ${config.borderColor}`, borderRadius: r };
    }
  };

  // Auto-fit scaling for long Chinese or English names
  const cnLen = student.nameCn.trim().length;
  const cnFitRatio = cnLen > 4 ? Math.max(0.65, 4 / cnLen) : 1;
  const cnFontSizeMm = (isCompactHeight ? 6.8 : 9.2) * config.cnNameScale * cnFitRatio;

  const enLen = student.nameEn.trim().length;
  const enFitRatio = enLen > 24 ? Math.max(0.75, 24 / enLen) : 1;
  const enFontSizeMm = (isCompactHeight ? 3.3 : 4.05) * config.enNameScale * enFitRatio;

  const isDarkHeader = config.layoutPreset === 'bold';

  return (
    <div
      data-testid="student-name-card"
      style={{
        width: px(cardWidthMm),
        height: px(cardHeightMm),
        backgroundColor: '#FFFFFF',
        position: 'relative',
        overflow: 'hidden',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        ...getBorderStyles(),
      }}
    >
      {/* Preset Top Accent */}
      {config.layoutPreset === 'modern' && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: px(isCompactHeight ? 2.3 : 3.2),
            backgroundColor: config.accentColor,
          }}
        />
      )}
      {config.layoutPreset === 'bold' && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: isCompactHeight ? '35%' : '31%',
            backgroundColor: config.accentColor,
          }}
        />
      )}

      {/* Top-right Boxed Student Number */}
      {config.showStudentNo && student.studentNo && (
        <div
          style={{
            position: 'absolute',
            top: px(isCompactHeight ? 3.2 : 4.2),
            right: px(3.5),
            width: px(isCompactHeight ? 9 : 8.5),
            height: px(isCompactHeight ? 6.2 : 6.8),
            backgroundColor: '#FFFFFF',
            border: `${Math.max(1, 0.35 * scalePxPerMm)}px solid #111827`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: enFont,
            fontWeight: 700,
            fontSize: px(3.4),
            color: '#111827',
            zIndex: 2,
          }}
        >
          {student.studentNo}
        </div>
      )}

      {/* Logos */}
      <div
        style={{
          marginTop: px(isCompactHeight ? 3.2 : 4.2),
          height:
            config.showLogos && (config.showLogo1 || config.showLogo2)
              ? px(isCompactHeight ? 9.5 : 13.5)
              : px(isCompactHeight ? 2 : 5),
          padding: isDarkHeader ? `${px(0.8)} ${px(2.2)}` : 0,
          borderRadius: isDarkHeader ? px(2) : 0,
          backgroundColor: isDarkHeader ? 'rgba(255,255,255,0.95)' : 'transparent',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: px(3.2),
          zIndex: 1,
        }}
      >
        {config.showLogos && config.showLogo1 && config.logo1Url && (
          <img
            src={config.logo1Url}
            alt="学校校徽"
            referrerPolicy="no-referrer"
            style={{
              maxHeight: '100%',
              maxWidth: px(isCompactHeight ? 11 : 14),
              objectFit: 'contain',
            }}
          />
        )}
        {config.showLogos && config.showLogo2 && config.logo2Url && (
          <img
            src={config.logo2Url}
            alt="TS25标志"
            referrerPolicy="no-referrer"
            style={{
              maxHeight: '100%',
              maxWidth: px(isCompactHeight ? 11 : 14),
              objectFit: 'contain',
            }}
          />
        )}
      </div>

      {/* School Name */}
      {config.showSchoolName && (
        <div
          style={{
            marginTop: px(isCompactHeight ? 1.4 : 2.2),
            width: '90%',
            textAlign: 'center',
            color: isDarkHeader ? '#FFFFFF' : '#111827',
            zIndex: 1,
          }}
        >
          {config.schoolNameCn.trim() && (
            <div
              style={{
                fontFamily: cnFont,
                fontWeight: 700,
                fontSize: px(isCompactHeight ? 4.1 : 5.1),
                lineHeight: 1.15,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {config.schoolNameCn}
            </div>
          )}
          {config.schoolNameEn.trim() && (
            <div
              style={{
                marginTop: px(0.8),
                fontFamily: enFont,
                fontWeight: 800,
                fontSize: px(isCompactHeight ? 2.15 : 2.6),
                lineHeight: 1.15,
                letterSpacing: '0.015em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {config.schoolNameEn}
            </div>
          )}
        </div>
      )}

      {/* Class Badge Box */}
      {config.showClassBox && student.className && (
        <div
          style={{
            marginTop: px(isCompactHeight ? 2.4 : 3.6),
            width: px(isCompactHeight ? 34 : 33),
            height: px(isCompactHeight ? 9.8 : 14),
            border: `${Math.max(1.2, 0.45 * scalePxPerMm)}px solid ${
              config.layoutPreset === 'modern' ? config.accentColor : '#111827'
            }`,
            backgroundColor:
              config.layoutPreset === 'modern' ? `${config.accentColor}12` : '#FFFFFF',
            borderRadius: px(config.classBoxRadius),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: enFont,
            fontWeight: 800,
            fontSize: px(isCompactHeight ? 6.4 : 8.8),
            color: '#111827',
            lineHeight: 1,
            zIndex: 1,
          }}
        >
          {student.className}
        </div>
      )}

      {/* Student Chinese Name (leave completely blank if empty for teacher handwriting) */}
      <div
        style={{
          marginTop: px(isCompactHeight ? 2.4 : 4),
          width: '90%',
          minHeight: px(cnFontSizeMm * 1.12),
          textAlign: 'center',
          fontFamily: cnFont,
          fontWeight: 700,
          fontSize: px(cnFontSizeMm),
          lineHeight: 1.12,
          color: '#111827',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {student.nameCn.trim() ? student.nameCn.trim() : '\u00A0'}
      </div>

      {/* Student English Name */}
      <div
        style={{
          marginTop: px(isCompactHeight ? 1.6 : 2.5),
          width: '90%',
          textAlign: 'center',
          fontFamily: enFont,
          fontWeight: 800,
          fontSize: px(enFontSizeMm),
          lineHeight: 1.18,
          textTransform: 'uppercase',
          color: student.nameEn.trim() ? '#111827' : '#DC2626',
          wordBreak: 'break-word',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}
      >
        {student.nameEn.trim() || '(ENGLISH NAME MISSING)'}
      </div>

      {/* Parent Contact Footer */}
      {config.showContactSection && (() => {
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
        const phoneFontMm = isMultiLinePhone
          ? isCompactHeight
            ? 3.4
            : 4.1
          : isCompactHeight
            ? 4.0
            : 4.8;

        return (
          <div
            style={{
              marginTop: 'auto',
              marginBottom: px(isCompactHeight ? 3.5 : 5.0),
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                fontFamily: enFont,
                fontWeight: 700,
                fontSize: px(
                  rawPhone
                    ? isCompactHeight
                      ? 2.2
                      : 2.55
                    : isCompactHeight
                      ? 2.4
                      : 2.9
                ),
                letterSpacing: '0.02em',
                color: '#111827',
                textAlign: 'center',
                width: '92%',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {config.contactLabel.trim() || "PARENT'S CONTACT NUMBER:"}
            </div>

            {phoneLines.length > 0 ? (
              <div
                style={{
                  marginTop: px(0.9),
                  width: px(cardWidthMm - (isCompactHeight ? 14 : 9)),
                  borderBottom: `${Math.max(1.4, 0.45 * scalePxPerMm)}px solid #111827`,
                  paddingBottom: px(0.8),
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: px(0.4),
                }}
              >
                {phoneLines.map((line, idx) => {
                  const fitPhoneMm =
                    line.length > 14
                      ? Math.max(2.9, phoneFontMm * (14 / line.length))
                      : phoneFontMm;
                  return (
                    <div
                      key={idx}
                      style={{
                        fontFamily: enFont,
                        fontWeight: 800,
                        fontSize: px(fitPhoneMm),
                        lineHeight: 1.15,
                        letterSpacing: '0.02em',
                        color: '#111827',
                        textAlign: 'center',
                        width: '100%',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {line}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div
                style={{
                  marginTop: px(isCompactHeight ? 4.2 : 5.8),
                  width: px(cardWidthMm - (isCompactHeight ? 20 : 15)),
                  height: `${Math.max(1.4, 0.45 * scalePxPerMm)}px`,
                  backgroundColor: '#111827',
                }}
              />
            )}
          </div>
        );
      })()}
    </div>
  );
};
