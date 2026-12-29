import React from 'react';
import {Check, CornerDownLeft, Delete, Smile} from 'lucide-react';
import type {TypewriterTheme} from '../data/themes';
import {PlatenAssembly} from './PlatenAssembly';

interface ThemePreviewCardProps {
  theme: TypewriterTheme;
  active: boolean;
  onSelect: (theme: TypewriterTheme) => void;
  appDark: boolean;
}

const PREVIEW_NUMS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
const PREVIEW_R1 = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];
const PREVIEW_R2 = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'];
const PREVIEW_R3 = ['Z', 'X', 'C', 'V', 'B', 'N', 'M'];

export const ThemePreviewCard: React.FC<ThemePreviewCardProps> = ({
  theme,
  active,
  onSelect,
  appDark,
}) => {
  const fontClass = theme.fontStyle === 'serif' ? 'font-key-serif' : 'font-key-sans';

  return (
    <button
      type="button"
      onClick={() => onSelect(theme)}
      className="group flex w-full flex-col overflow-hidden rounded-2xl border p-2 text-left transition-transform duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
      style={{
        backgroundColor: appDark ? '#1e2428' : '#ffffff',
        borderColor: active
          ? theme.accent
          : appDark
            ? 'rgba(255,255,255,0.1)'
            : 'rgba(0,0,0,0.09)',
        boxShadow: active
          ? `0 0 0 2px ${theme.accent}, 0 8px 20px rgba(0,0,0,0.12)`
          : '0 2px 8px rgba(0,0,0,0.05)',
      }}
      aria-pressed={active}
    >
      {/* Miniature realistic circular-key typewriter preview */}
      <div
        className="relative w-full overflow-hidden rounded-xl p-1.5"
        style={{
          backgroundColor: theme.metaColor,
          backgroundImage: theme.chassisBg,
          border: `1px solid ${theme.chassisBorder}`,
          boxShadow: `inset 0 1px 0 ${theme.chassisBevelLight}, inset 0 -2px 4px ${theme.chassisBevelDark}`,
        }}
      >
        <div
          className={`pointer-events-none absolute inset-0 texture-${theme.chassisTexture}`}
          aria-hidden="true"
        />
        <div className="relative z-[1]">
          <PlatenAssembly theme={theme} compact cursorRatio={0.56} />

          <div className={`flex flex-col gap-[2.5px] ${fontClass}`}>
            {/* Number row 1-0 */}
            <div className="flex items-center justify-center gap-[2px]">
              {PREVIEW_NUMS.map((n) => (
                <span
                  key={n}
                  className="flex aspect-square flex-1 items-center justify-center rounded-full text-[7px] font-bold leading-none sm:text-[8px]"
                  style={{
                    background: theme.keyBg,
                    color: theme.keyText,
                    boxShadow: `0 1px 0 ${theme.keySkirt}, inset 0 0.5px 0 ${theme.keyHighlight}`,
                  }}
                >
                  {n}
                </span>
              ))}
            </div>

            {/* Letter row 1 */}
            <div className="flex items-center justify-center gap-[2px]">
              {PREVIEW_R1.map((k) => (
                <span
                  key={k}
                  className="flex aspect-square flex-1 items-center justify-center rounded-full text-[7px] font-bold leading-none sm:text-[8px]"
                  style={{
                    background: theme.keyBg,
                    color: theme.keyText,
                    boxShadow: `0 1.2px 0 ${theme.keySkirt}, inset 0 0.5px 0 ${theme.keyHighlight}`,
                  }}
                >
                  {k}
                </span>
              ))}
            </div>

            {/* Letter row 2 */}
            <div className="flex items-center justify-center gap-[2px] px-[4.5%]">
              {PREVIEW_R2.map((k) => (
                <span
                  key={k}
                  className="flex aspect-square flex-1 items-center justify-center rounded-full text-[7px] font-bold leading-none sm:text-[8px]"
                  style={{
                    background: theme.keyBg,
                    color: theme.keyText,
                    boxShadow: `0 1.2px 0 ${theme.keySkirt}, inset 0 0.5px 0 ${theme.keyHighlight}`,
                  }}
                >
                  {k}
                </span>
              ))}
            </div>

            {/* Row 3 */}
            <div className="flex items-center justify-center gap-[2px]">
              <span
                className="flex h-[13px] w-[14%] items-center justify-center rounded-full sm:h-[16px]"
                style={{
                  background: theme.modBg,
                  color: theme.modText,
                  boxShadow: `0 1.2px 0 ${theme.modSkirt}`,
                }}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-2 w-2"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                >
                  <path d="M12 5l-7 8h4v6h6v-6h4l-7-8z" />
                </svg>
              </span>
              {PREVIEW_R3.map((k) => (
                <span
                  key={k}
                  className="flex aspect-square flex-1 items-center justify-center rounded-full text-[7px] font-bold leading-none sm:text-[8px]"
                  style={{
                    background: theme.keyBg,
                    color: theme.keyText,
                    boxShadow: `0 1.2px 0 ${theme.keySkirt}, inset 0 0.5px 0 ${theme.keyHighlight}`,
                  }}
                >
                  {k}
                </span>
              ))}
              <span
                className="flex h-[13px] w-[14%] items-center justify-center rounded-full sm:h-[16px]"
                style={{
                  background: theme.backBg,
                  color: theme.backText,
                  boxShadow: `0 1.2px 0 ${theme.backSkirt}`,
                }}
              >
                <Delete className="h-2 w-2" strokeWidth={2.5} />
              </span>
            </div>

            {/* Row 4 */}
            <div className="flex items-center justify-center gap-[2px]">
              <span
                className="flex h-[14px] w-[14%] items-center justify-center rounded-full text-[6px] font-bold sm:h-[17px]"
                style={{
                  background: theme.modBg,
                  color: theme.modText,
                  boxShadow: `0 1.2px 0 ${theme.modSkirt}`,
                }}
              >
                #+=
              </span>
              <span
                className="flex h-[14px] w-[14px] shrink-0 items-center justify-center rounded-full sm:h-[17px] sm:w-[17px]"
                style={{
                  background: theme.emojiBg,
                  color: theme.emojiText,
                  boxShadow: `0 1.2px 0 ${theme.keySkirt}`,
                }}
              >
                <Smile className="h-2 w-2" strokeWidth={2.2} />
              </span>
              <span
                className="h-[14px] flex-1 rounded-full sm:h-[17px]"
                style={{
                  background: theme.spaceBg,
                  boxShadow: `0 1.2px 0 ${theme.spaceSkirt}, inset 0 0.5px 0 ${theme.keyHighlight}`,
                }}
              />
              <span
                className="flex h-[14px] w-[14px] shrink-0 items-center justify-center rounded-full text-[8px] font-bold sm:h-[17px] sm:w-[17px]"
                style={{
                  background: theme.keyBg,
                  color: theme.keyText,
                  boxShadow: `0 1.2px 0 ${theme.keySkirt}`,
                }}
              >
                .
              </span>
              <span
                className="flex h-[14px] w-[19%] items-center justify-center rounded-full sm:h-[17px]"
                style={{
                  background: theme.enterBg,
                  color: theme.enterText,
                  boxShadow: `0 1.2px 0 ${theme.enterSkirt}`,
                }}
              >
                <CornerDownLeft className="h-2 w-2" strokeWidth={2.5} />
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Theme title row */}
      <div className="mt-2 flex items-center justify-between gap-2 px-1">
        <div className="min-w-0">
          <div
            className="truncate text-[14px] font-semibold leading-tight"
            style={{color: appDark ? '#f1f3f4' : '#1f2622'}}
          >
            {theme.name}
          </div>
          <div
            className="mt-0.5 truncate text-[11px]"
            style={{color: appDark ? '#9aa5ac' : '#65706a'}}
          >
            {theme.category}
          </div>
        </div>
        {active && (
          <span
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
            style={{
              backgroundColor: theme.accent,
              color: theme.accentText,
            }}
            aria-label="Active theme"
          >
            <Check className="h-3.5 w-3.5" strokeWidth={3} />
          </span>
        )}
      </div>
    </button>
  );
};
