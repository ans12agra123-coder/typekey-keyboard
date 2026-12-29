import React from 'react';
import type {TypewriterTheme} from '../data/themes';

interface PlatenAssemblyProps {
  theme: TypewriterTheme;
  /** 0 to 1 normalized horizontal carriage position along the ruler */
  cursorRatio?: number;
  /** Optional subtle visual bounce when typing or returning carriage */
  compact?: boolean;
  lastKeyPulse?: number;
  returnPulse?: number;
}

export const PlatenAssembly: React.FC<PlatenAssemblyProps> = ({
  theme,
  cursorRatio = 0.45,
  compact = false,
  lastKeyPulse = 0,
  returnPulse = 0,
}) => {
  const clamped = Math.max(0.06, Math.min(0.94, cursorRatio));
  const rollerHeight = compact ? 18 : 30;
  const rulerHeight = compact ? 6 : 11;
  const tickCount = compact ? 28 : 48;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-[9px] ${compact ? 'mb-1.5' : 'mb-2.5'}`}
      style={{
        boxShadow: `inset 0 2px 6px rgba(0,0,0,0.6), 0 1px 0 ${theme.chassisBevelLight}`,
        background: '#111',
      }}
      aria-hidden="true"
    >
      {/* Platen cylinder housing */}
      <div
        className="relative flex w-full items-center overflow-hidden"
        style={{
          height: `${rollerHeight}px`,
          background: theme.rollerBg,
        }}
      >
        {/* Left platen metallic end-cap knob */}
        <div
          className="h-full shrink-0 border-r border-black/50"
          style={{
            width: compact ? '6px' : '11px',
            background: theme.rollerMetal,
          }}
        />

        {/* Right platen metallic end-cap knob */}
        <div
          className="absolute right-0 top-0 h-full shrink-0 border-l border-black/50"
          style={{
            width: compact ? '6px' : '11px',
            background: theme.rollerMetal,
          }}
        />

        {/* Paper wrapped tightly around roller cylinder */}
        <div
          className="absolute top-0 bottom-0 left-[22%] right-[12%]"
          style={{
            background: theme.paperStripBg,
            boxShadow: 'inset 0 -3px 6px rgba(0,0,0,0.22), inset 0 2px 4px rgba(0,0,0,0.25)',
          }}
        >
          {/* Subtle top paper shadow */}
          <div className="absolute inset-x-0 top-0 h-[30%] bg-gradient-to-b from-black/22 to-transparent" />
          {/* Subtle horizontal highlight across paper curvature */}
          <div className="absolute inset-x-0 top-[36%] h-[22%] bg-gradient-to-b from-white/50 to-transparent" />
        </div>

        {/* Twin exposed ribbon spools peeking on left & right */}
        {theme.platenStyle === 'twin-spool' && (
          <>
            <div
              className="absolute left-[10px] top-1/2 -translate-y-1/2 rounded-full border border-black/60"
              style={{
                width: compact ? '13px' : '24px',
                height: compact ? '13px' : '24px',
                background: `radial-gradient(circle at 38% 35%, ${theme.rollerAccent}, #181818 65%)`,
                boxShadow: '0 1px 4px rgba(0,0,0,0.65)',
              }}
            >
              <div
                className="absolute inset-[28%] rounded-full border border-black/50"
                style={{background: theme.rollerMetal}}
              />
            </div>
            <div
              className="absolute right-[10px] top-1/2 -translate-y-1/2 rounded-full border border-black/60"
              style={{
                width: compact ? '13px' : '24px',
                height: compact ? '13px' : '24px',
                background: `radial-gradient(circle at 38% 35%, ${theme.rollerAccent}, #181818 65%)`,
                boxShadow: '0 1px 4px rgba(0,0,0,0.65)',
              }}
            >
              <div
                className="absolute inset-[28%] rounded-full border border-black/50"
                style={{background: theme.rollerMetal}}
              />
            </div>
          </>
        )}

        {/* Paper bail rod across the roller */}
        {(theme.platenStyle === 'bail-wheel' || theme.platenStyle === 'chrome-bar') && (
          <div
            className="absolute inset-x-[6px] top-1/2 -translate-y-1/2 rounded-full"
            style={{
              height: compact ? '3px' : '4.5px',
              background: theme.rollerMetal,
              boxShadow: '0 1px 2px rgba(0,0,0,0.65)',
            }}
          />
        )}

        {/* Knurled roller wheel on bail bar (Retro Mint hero detail) */}
        {theme.platenStyle === 'bail-wheel' && (
          <div
            className="absolute left-[31%] top-1/2 -translate-y-1/2 rounded-[2px] border border-black/45"
            style={{
              width: compact ? '7px' : '12px',
              height: compact ? '11px' : '18px',
              background: `repeating-linear-gradient(0deg, rgba(255,255,255,0.45) 0px, rgba(255,255,255,0.45) 1px, rgba(0,0,0,0.35) 1px, rgba(0,0,0,0.35) 2.5px), ${theme.rollerMetal}`,
              boxShadow: '0 1px 3px rgba(0,0,0,0.6)',
            }}
          />
        )}

        {/* Twin clips on chrome tension bar */}
        {theme.platenStyle === 'chrome-bar' && (
          <>
            <div
              className="absolute left-[26%] top-1/2 -translate-y-1/2 rounded-[2px] border border-black/40"
              style={{
                width: compact ? '5px' : '9px',
                height: compact ? '9px' : '14px',
                background: theme.rollerMetal,
              }}
            />
            <div
              className="absolute right-[22%] top-1/2 -translate-y-1/2 rounded-[2px] border border-black/40"
              style={{
                width: compact ? '5px' : '9px',
                height: compact ? '9px' : '14px',
                background: theme.rollerMetal,
              }}
            />
          </>
        )}

        {/* Selectric spinning typeball element (Walnut Elite hero detail) */}
        {theme.platenStyle === 'typeball' && (
          <div
            className="absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 transition-transform duration-150"
            style={{
              left: compact ? '20%' : `${Math.max(14, Math.min(86, clamped * 100))}%`,
              transform: `translate(-50%, -50%) ${lastKeyPulse % 2 === 1 ? 'scale(1.06) rotate(8deg)' : 'scale(1) rotate(0deg)'}`,
            }}
          >
            {/* Brass cradle cup */}
            <div
              className="flex items-center justify-center rounded-full border border-black/60"
              style={{
                width: compact ? '14px' : '25px',
                height: compact ? '14px' : '25px',
                background: `radial-gradient(circle at 35% 30%, #4b4844 0%, #171614 68%, #070707 100%)`,
                boxShadow: `0 0 0 ${compact ? '1.5px' : '2.5px'} ${theme.rollerAccent}, 0 2px 5px rgba(0,0,0,0.75)`,
              }}
            >
              {/* Tiny metallic type glyphs ring */}
              <div
                className="rounded-full border border-dashed border-white/55"
                style={{
                  width: compact ? '8px' : '14px',
                  height: compact ? '8px' : '14px',
                  boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.2)',
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Carriage ruler scale with live moving pointer */}
      <div
        className="relative flex w-full items-end justify-between overflow-hidden border-t border-black/35 px-1.5"
        style={{
          height: `${rulerHeight}px`,
          background: theme.rulerBg,
        }}
      >
        {Array.from({length: tickCount}).map((_, idx) => {
          const major = idx % 8 === 0;
          const mid = idx % 4 === 0;
          return (
            <span
              key={idx}
              style={{
                width: '1px',
                height: major ? '72%' : mid ? '48%' : '30%',
                backgroundColor: theme.rulerTick,
                opacity: major ? 0.72 : 0.42,
              }}
            />
          );
        })}
        {/* Live red triangle carriage margin/cursor pointer */}
        <div
          className="absolute bottom-0 z-10 -translate-x-1/2 transition-all"
          style={{
            left: `${compact ? 56 : clamped * 100}%`,
            transitionDuration: returnPulse > 0 ? '260ms' : '90ms',
            width: 0,
            height: 0,
            borderLeft: compact ? '3px solid transparent' : '4.5px solid transparent',
            borderRight: compact ? '3px solid transparent' : '4.5px solid transparent',
            borderBottom: compact
              ? `4.5px solid ${theme.rulerPointer}`
              : `7px solid ${theme.rulerPointer}`,
          }}
        />
      </div>
    </div>
  );
};
