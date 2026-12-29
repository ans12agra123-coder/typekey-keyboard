import React, {useEffect, useRef} from 'react';
import {Check, Copy, RotateCcw, Save, Share2, Trash2} from 'lucide-react';
import type {TypewriterTheme} from '../data/themes';

interface PaperSheetProps {
  theme: TypewriterTheme;
  text: string;
  paperFont: 'courier' | 'vintage';
  onCopy: () => void;
  onShare: () => void;
  onSave: () => void;
  onClear: () => void;
  onUndo: () => void;
  canUndo: boolean;
  copied: boolean;
  saved: boolean;
  returnPulse: number;
}

export const PaperSheet: React.FC<PaperSheetProps> = ({
  theme,
  text,
  paperFont,
  onCopy,
  onShare,
  onSave,
  onClear,
  onUndo,
  canUndo,
  copied,
  saved,
  returnPulse,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [text]);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const charCount = text.length;
  const fontClass = paperFont === 'vintage' ? 'font-vintage' : 'font-typewriter';

  return (
    <div
      className="paper-grain relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border shadow-sm"
      style={{
        backgroundColor: theme.paperBg,
        borderColor: theme.surfaceBorder,
        boxShadow: '0 4px 18px rgba(0,0,0,0.06), inset 0 -10px 24px rgba(0,0,0,0.03)',
      }}
    >
      {/* Subtle vertical margin rule */}
      <div
        className="pointer-events-none absolute top-0 bottom-0 left-7 w-px sm:left-9"
        style={{backgroundColor: theme.paperMargin}}
        aria-hidden="true"
      />

      {/* Compact paper toolbar */}
      <div
        className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-1.5 sm:px-4"
        style={{borderColor: theme.paperLine}}
      >
        <div
          className="flex min-w-0 items-center gap-1.5 text-[11.5px] font-medium tabular-nums"
          style={{color: theme.appMuted}}
        >
          <span className="truncate">{theme.name}</span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap">{wordCount} w</span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap">{charCount} ch</span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="flex h-9 w-9 items-center justify-center rounded-lg transition-colors disabled:opacity-30"
            style={{color: theme.appText}}
            aria-label="Undo last edit"
            title="Undo"
          >
            <RotateCcw className="h-[16px] w-[16px]" />
          </button>

          <button
            type="button"
            onClick={onSave}
            disabled={!text.trim()}
            className="flex h-9 w-9 items-center justify-center rounded-lg transition-colors disabled:opacity-30"
            style={{color: saved ? theme.accent : theme.appText}}
            aria-label="Save note"
            title="Save"
          >
            {saved ? <Check className="h-[17px] w-[17px]" /> : <Save className="h-[16px] w-[16px]" />}
          </button>

          <button
            type="button"
            onClick={onShare}
            disabled={!text.trim()}
            className="flex h-9 w-9 items-center justify-center rounded-lg transition-colors disabled:opacity-30"
            style={{color: theme.appText}}
            aria-label="Share text"
            title="Share"
          >
            <Share2 className="h-[16px] w-[16px]" />
          </button>

          <button
            type="button"
            onClick={onCopy}
            disabled={!text.trim()}
            className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors disabled:opacity-35"
            style={{
              backgroundColor: copied ? theme.accent : 'rgba(128,128,128,0.12)',
              color: copied ? theme.accentText : theme.appText,
            }}
            aria-label="Copy typed text"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClear}
            disabled={!text.length}
            className="flex h-9 w-9 items-center justify-center rounded-lg transition-colors disabled:opacity-30"
            style={{color: theme.appMuted}}
            aria-label="Clear paper"
            title="Clear"
          >
            <Trash2 className="h-[15px] w-[15px]" />
          </button>
        </div>
      </div>

      {/* Live typed sheet */}
      <div
        ref={scrollRef}
        className={`relative min-h-0 flex-1 overflow-y-auto px-4 py-3 pl-9 sm:px-6 sm:py-4 sm:pl-12 ${
          returnPulse > 0 ? 'animate-carriage-feed' : ''
        }`}
        key={returnPulse > 0 ? `feed-${returnPulse % 2}` : 'feed-0'}
        style={{
          backgroundImage: `repeating-linear-gradient(to bottom, transparent 0px, transparent 31px, ${theme.paperLine} 31px, ${theme.paperLine} 32px)`,
          backgroundPosition: '0 12px',
          backgroundAttachment: 'local',
        }}
      >
        <div
          className={`whitespace-pre-wrap break-words text-[16.5px] leading-[32px] tracking-[0.015em] sm:text-[18px] ${fontClass}`}
          style={{color: theme.paperInk}}
        >
          {text ? (
            <>
              <span>{text}</span>
              <span
                className="animate-ink-blink ml-[1px] inline-block h-[19px] w-[2.5px] align-[-3px]"
                style={{backgroundColor: theme.rulerPointer}}
                aria-hidden="true"
              />
            </>
          ) : (
            <span className="flex items-start gap-1 opacity-45">
              <span
                className="animate-ink-blink mt-[6px] inline-block h-[19px] w-[2.5px] shrink-0"
                style={{backgroundColor: theme.rulerPointer}}
                aria-hidden="true"
              />
              <span>Start typing on the keys below…</span>
            </span>
          )}
        </div>
      </div>

      {/* 1-tap quick send bar for WhatsApp & other apps */}
      {text.trim().length > 0 && (
        <div
          className="flex shrink-0 items-center justify-end gap-2 border-t px-3 py-1.5 sm:px-4"
          style={{borderColor: theme.paperLine}}
        >
          <a
            href={`https://wa.me/?text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold text-white transition-transform active:scale-[0.97]"
            style={{backgroundColor: '#1f8a4c'}}
            aria-label="Send message to WhatsApp"
          >
            <span>Send to WhatsApp</span>
          </a>
          <button
            type="button"
            onClick={onShare}
            className="flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-semibold transition-colors"
            style={{borderColor: theme.surfaceBorder, color: theme.appText}}
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Other Apps</span>
          </button>
        </div>
      )}
    </div>
  );
};
