import React, {useCallback, useEffect, useRef, useState} from 'react';
import {CornerDownLeft, Delete, Smile} from 'lucide-react';
import type {TypewriterTheme} from '../data/themes';
import {PlatenAssembly} from './PlatenAssembly';

export type KeyboardLayer = 'letters' | 'numbers' | 'emoji';

interface TypewriterKeyboardProps {
  theme: TypewriterTheme;
  onChar: (char: string) => void;
  onBackspace: () => void;
  onEnter: () => void;
  onSpace: () => void;
  onShiftSound: () => void;
  onModeSound: () => void;
  cursorRatio: number;
  showKeyPopup: boolean;
  hapticsEnabled: boolean;
  externalActiveKey?: string | null;
  lastKeyPulse: number;
  returnPulse: number;
}

const TOP_NUMBER_ROW = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

const LETTER_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

const SYMBOL_ROWS = [
  ['-', '/', ':', ';', '(', ')', '₹', '&', '@', '"'],
  ['[', ']', '{', '}', '#', '%', '^', '*', '+', '='],
  ['_', '\\', '|', '~', '<', '>', '?'],
];

const EMOJI_ROWS = [
  ['😊', '❤️', '✨', '🙏', '🔥', '😂', '🥰', '🎉', '👏', '💯'],
  ['☕', '📝', '💌', '🌸', '🌙', '⭐', '🎵', '📌', '💡'],
  ['👍', '😍', '🤝', '🌈', '🕊️', '📖', '⌛'],
];

/** Primary hint + selectable alternate symbols on long-press */
const LONG_PRESS_SYMBOLS: Record<string, string[]> = {
  // Top number row
  '1': ['!', '¹', '½'],
  '2': ['@', '²', '⅔'],
  '3': ['#', '³', '⅓'],
  '4': ['$', '₹', '€', '£'],
  '5': ['%', '‰'],
  '6': ['^', '°'],
  '7': ['&', '§'],
  '8': ['*', '×', '•'],
  '9': ['(', '[', '{'],
  '0': [')', ']', '}'],
  // Row 1 letters
  q: ['@', '%'],
  w: ['#', '₩'],
  e: ['€', '£', '='],
  r: ['&', '®'],
  t: ['*', '™', '+'],
  y: ['-', '_', '¥'],
  u: ['+', '±'],
  i: ['(', '['],
  o: [')', ']'],
  p: ['/', '\\'],
  // Row 2 letters
  a: ['!', '@', '&'],
  s: ['$', '₹', '§'],
  d: [':', ';'],
  f: [';', ':'],
  g: ['"', '“', '”'],
  h: ["'", '‘', '’'],
  j: ['?', '¿'],
  k: [',', ';'],
  l: ['.', '…'],
  // Row 3 letters
  z: ['_', '-'],
  x: ['=', '≠', '×'],
  c: ['%', '©', '¢'],
  v: ['^', '|'],
  b: ['~', '`'],
  n: ['<', '≤'],
  m: ['>', '≥'],
  '.': [',', '?', '!', '…'],
};

interface LongPressState {
  keyId: string;
  options: string[];
  selectedIndex: number;
  rect: DOMRect;
  expanded: boolean;
}

export const TypewriterKeyboard: React.FC<TypewriterKeyboardProps> = ({
  theme,
  onChar,
  onBackspace,
  onEnter,
  onSpace,
  onShiftSound,
  onModeSound,
  cursorRatio,
  showKeyPopup,
  hapticsEnabled,
  externalActiveKey,
  lastKeyPulse,
  returnPulse,
}) => {
  const [layer, setLayer] = useState<KeyboardLayer>('letters');
  const [shiftMode, setShiftMode] = useState<'off' | 'once' | 'caps'>('once');
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [popup, setPopup] = useState<LongPressState | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const lastShiftTapRef = useRef<number>(0);
  const backspaceTimerRef = useRef<number | null>(null);
  const backspaceIntervalRef = useRef<number | null>(null);

  // Refs for accurate gesture resolution across pointer events
  const longPressTimerRef = useRef<number | null>(null);
  const activeGestureRef = useRef<{
    pointerId: number;
    keyId: string;
    rawChar: string;
    isLetter: boolean;
    startX: number;
    options: string[];
    expanded: boolean;
    selectedIndex: number;
    rect: DOMRect;
  } | null>(null);

  const fontClass = theme.fontStyle === 'serif' ? 'font-key-serif' : 'font-key-sans';

  const vibrate = useCallback(
    (ms = 10) => {
      if (hapticsEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(ms);
        } catch {
          // Ignore unsupported haptic APIs
        }
      }
    },
    [hapticsEnabled],
  );

  const clearLongPressTimer = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const stopBackspaceRepeat = useCallback(() => {
    if (backspaceTimerRef.current !== null) {
      window.clearTimeout(backspaceTimerRef.current);
      backspaceTimerRef.current = null;
    }
    if (backspaceIntervalRef.current !== null) {
      window.clearInterval(backspaceIntervalRef.current);
      backspaceIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopBackspaceRepeat();
      clearLongPressTimer();
    };
  }, [clearLongPressTimer, stopBackspaceRepeat]);

  const handleKeyPointerDown = (
    raw: string,
    isLetter: boolean,
    e: React.PointerEvent<HTMLButtonElement>,
  ) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Some browsers reject capture on synthetic events
    }

    clearLongPressTimer();
    const displayLabel = isLetter && shiftMode !== 'off' ? raw.toUpperCase() : raw;
    const options = LONG_PRESS_SYMBOLS[raw] ?? [];

    let relativeRect = new DOMRect(0, 0, 36, 36);
    if (containerRef.current) {
      const keyRect = e.currentTarget.getBoundingClientRect();
      const parentRect = containerRef.current.getBoundingClientRect();
      relativeRect = new DOMRect(
        keyRect.left - parentRect.left,
        keyRect.top - parentRect.top,
        keyRect.width,
        keyRect.height,
      );
    }

    activeGestureRef.current = {
      pointerId: e.pointerId,
      keyId: raw,
      rawChar: displayLabel,
      isLetter,
      startX: e.clientX,
      options,
      expanded: false,
      selectedIndex: 0,
      rect: relativeRect,
    };

    setPressedKey(raw);
    vibrate(8);

    if (showKeyPopup && layer !== 'emoji') {
      setPopup({
        keyId: raw,
        options: [displayLabel],
        selectedIndex: 0,
        rect: relativeRect,
        expanded: false,
      });
    }

    // Open long-press symbol selector after 320ms hold
    if (options.length > 0) {
      longPressTimerRef.current = window.setTimeout(() => {
        const g = activeGestureRef.current;
        if (!g || g.keyId !== raw) return;
        g.expanded = true;
        g.selectedIndex = 0;
        vibrate(18);
        onShiftSound();
        setPopup({
          keyId: raw,
          options: g.options,
          selectedIndex: 0,
          rect: g.rect,
          expanded: true,
        });
      }, 320);
    }
  };

  const handleKeyPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const g = activeGestureRef.current;
    if (!g || !g.expanded || g.options.length <= 1) return;
    const deltaX = e.clientX - g.startX;
    const step = 34;
    const offset = Math.round(deltaX / step);
    const nextIdx = Math.max(0, Math.min(g.options.length - 1, offset));
    if (nextIdx !== g.selectedIndex) {
      g.selectedIndex = nextIdx;
      vibrate(5);
      setPopup({
        keyId: g.keyId,
        options: g.options,
        selectedIndex: nextIdx,
        rect: g.rect,
        expanded: true,
      });
    }
  };

  const finishKeyGesture = (commit: boolean) => {
    clearLongPressTimer();
    const g = activeGestureRef.current;
    activeGestureRef.current = null;
    setPressedKey(null);
    setPopup(null);

    if (!g || !commit) return;

    if (g.expanded && g.options.length > 0) {
      const symbol = g.options[g.selectedIndex] ?? g.options[0];
      onChar(symbol);
      return;
    }

    onChar(g.rawChar);
    if (g.isLetter && shiftMode === 'once') {
      setShiftMode('off');
    }
  };

  const handleShiftPress = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setPressedKey('SHIFT');
    vibrate(10);
    onShiftSound();

    const now = Date.now();
    if (now - lastShiftTapRef.current < 300) {
      setShiftMode((prev) => (prev === 'caps' ? 'off' : 'caps'));
      lastShiftTapRef.current = 0;
    } else {
      setShiftMode((prev) => (prev === 'off' ? 'once' : 'off'));
      lastShiftTapRef.current = now;
    }
  };

  const handleBackspaceDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setPressedKey('BACKSPACE');
    vibrate(10);
    onBackspace();
    stopBackspaceRepeat();
    backspaceTimerRef.current = window.setTimeout(() => {
      backspaceIntervalRef.current = window.setInterval(() => {
        onBackspace();
      }, 65);
    }, 380);
  };

  const handleBackspaceUp = () => {
    stopBackspaceRepeat();
    setPressedKey(null);
  };

  const activeRows =
    layer === 'letters'
      ? LETTER_ROWS
      : layer === 'numbers'
        ? SYMBOL_ROWS
        : EMOJI_ROWS;

  const isKeyDown = (id: string) =>
    pressedKey === id ||
    (externalActiveKey !== undefined &&
      externalActiveKey !== null &&
      externalActiveKey.toLowerCase() === id.toLowerCase());

  const makeKeycapStyle = (
    variant: 'char' | 'number' | 'mod' | 'back' | 'enter' | 'space' | 'emoji',
    down: boolean,
    circular: boolean,
  ): React.CSSProperties => {
    const map = {
      char: {
        bg: theme.keyBg,
        skirt: theme.keySkirt,
        highlight: theme.keyHighlight,
        color: theme.keyText,
        border: theme.keyBorder,
      },
      number: {
        bg: theme.keyBg,
        skirt: theme.keySkirt,
        highlight: theme.keyHighlight,
        color: theme.keyText,
        border: theme.keyBorder,
      },
      mod: {
        bg: theme.modBg,
        skirt: theme.modSkirt,
        highlight: theme.modHighlight,
        color: theme.modText,
        border: 'rgba(0,0,0,0.22)',
      },
      back: {
        bg: theme.backBg,
        skirt: theme.backSkirt,
        highlight: theme.backHighlight,
        color: theme.backText,
        border: 'rgba(0,0,0,0.22)',
      },
      enter: {
        bg: theme.enterBg,
        skirt: theme.enterSkirt,
        highlight: theme.enterHighlight,
        color: theme.enterText,
        border: 'rgba(0,0,0,0.22)',
      },
      space: {
        bg: theme.spaceBg,
        skirt: theme.spaceSkirt,
        highlight: theme.keyHighlight,
        color: theme.keyText,
        border: theme.keyBorder,
      },
      emoji: {
        bg: theme.emojiBg,
        skirt: theme.keySkirt,
        highlight: theme.keyHighlight,
        color: theme.emojiText,
        border: theme.keyBorder,
      },
    }[variant];

    const rimShadow =
      circular
        ? down
          ? `inset 0 2px 4px rgba(0,0,0,0.26), 0 0 0 1.5px ${map.border}, 0 1px 0 ${map.skirt}, 0 2px 3px rgba(0,0,0,0.28)`
          : `inset 0 2px 1px ${map.highlight}, inset 0 -2px 3px rgba(0,0,0,0.1), 0 0 0 1.5px ${map.border}, 0 3px 0 ${map.skirt}, 0 5px 7px rgba(0,0,0,0.3)`
        : down
          ? `inset 0 2px 3px rgba(0,0,0,0.24), 0 1px 0 ${map.skirt}, 0 2px 3px rgba(0,0,0,0.25)`
          : `inset 0 1.5px 0 ${map.highlight}, inset 0 -1.5px 2px rgba(0,0,0,0.08), 0 3px 0 ${map.skirt}, 0 5px 7px rgba(0,0,0,0.28)`;

    return {
      background: map.bg,
      color: map.color,
      borderRadius: '9999px',
      border: circular ? `1px solid ${map.highlight}` : `1px solid ${map.border}`,
      transform: down ? 'translateY(2.5px) scale(0.96)' : 'translateY(0px) scale(1)',
      boxShadow: rimShadow,
      touchAction: 'manipulation',
      WebkitUserSelect: 'none',
      userSelect: 'none',
    };
  };

  // Clamp floating popup horizontally so edge keys never clip off screen
  const getPopupLeft = () => {
    if (!popup || !containerRef.current) return '50%';
    const center = popup.rect.left + popup.rect.width / 2;
    const parentW = containerRef.current.clientWidth || 360;
    const estWidth = popup.expanded ? popup.options.length * 40 + 16 : 44;
    const minLeft = estWidth / 2 + 8;
    const maxLeft = parentW - estWidth / 2 - 8;
    return `${Math.max(minLeft, Math.min(maxLeft, center))}px`;
  };

  const renderCircularKey = (
    raw: string,
    isLetter: boolean,
    isNumberRow = false,
  ) => {
    const label = isLetter ? raw.toUpperCase() : raw;
    const down = isKeyDown(raw);
    const hint = !isNumberRow && layer !== 'emoji' ? LONG_PRESS_SYMBOLS[raw]?.[0] : LONG_PRESS_SYMBOLS[raw]?.[0];

    return (
      <button
        key={`${isNumberRow ? 'num-' : ''}${raw}`}
        type="button"
        onPointerDown={(e) => handleKeyPointerDown(raw, isLetter, e)}
        onPointerMove={handleKeyPointerMove}
        onPointerUp={() => finishKeyGesture(true)}
        onPointerCancel={() => finishKeyGesture(false)}
        className={`relative flex aspect-square max-h-[42px] min-w-0 max-w-[42px] flex-1 flex-col items-center justify-center transition-transform duration-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:max-h-[46px] sm:max-w-[46px] ${fontClass}`}
        style={makeKeycapStyle(isNumberRow ? 'number' : 'char', down, true)}
        aria-label={
          hint
            ? `Key ${label}, hold for ${hint}`
            : layer === 'emoji'
              ? `Emoji ${raw}`
              : `Key ${label}`
        }
      >
        {/* Subtle top secondary symbol hint */}
        {hint && (layer !== 'emoji' || isNumberRow) && (
          <span
            className="pointer-events-none absolute top-[11%] text-[7.5px] font-bold leading-none opacity-55 sm:text-[8.5px]"
            aria-hidden="true"
          >
            {hint}
          </span>
        )}
        <span
          className={
            layer === 'emoji' && !isNumberRow
              ? 'text-[16px] leading-none sm:text-[18px]'
              : isNumberRow
                ? 'pt-[5px] text-[13.5px] font-bold leading-none sm:text-[15px]'
                : hint
                  ? 'pt-[4px] text-[13.5px] font-bold leading-none sm:text-[15.5px]'
                  : 'text-[14px] font-bold leading-none sm:text-[16px]'
          }
        >
          {label}
        </span>
      </button>
    );
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full select-none rounded-t-[22px] px-2 pt-2.5 pb-[max(0.7rem,env(safe-area-inset-bottom))] sm:rounded-[22px] sm:px-3.5 sm:pt-3 sm:pb-3.5"
      style={{
        backgroundColor: theme.metaColor,
        backgroundImage: theme.chassisBg,
        border: `1.5px solid ${theme.chassisBorder}`,
        boxShadow: `inset 0 2px 0 ${theme.chassisBevelLight}, inset 0 -3px 8px ${theme.chassisBevelDark}, ${theme.chassisShadow}`,
      }}
    >
      {/* Tactile surface texture overlay */}
      <div
        className={`pointer-events-none absolute inset-0 rounded-[inherit] texture-${theme.chassisTexture}`}
        aria-hidden="true"
      />

      {/* Floating keypress preview & long-press symbol picker */}
      {popup && (
        <div
          className={`pointer-events-none absolute z-30 flex items-center justify-center gap-1 rounded-full border px-2 font-bold shadow-2xl ${fontClass}`}
          style={{
            left: getPopupLeft(),
            top: `${popup.rect.top - 52}px`,
            minWidth: '44px',
            height: '44px',
            transform: 'translateX(-50%)',
            background: theme.keyBg,
            color: theme.keyText,
            borderColor: theme.keyBorder,
            boxShadow: `0 8px 22px rgba(0,0,0,0.36), inset 0 1px 0 ${theme.keyHighlight}`,
          }}
        >
          {popup.options.map((opt, idx) => {
            const activeOpt = popup.expanded && idx === popup.selectedIndex;
            return (
              <span
                key={`${opt}-${idx}`}
                className="flex h-8 w-8 items-center justify-center rounded-full transition-colors"
                style={{
                  backgroundColor: activeOpt ? theme.accent : 'transparent',
                  color: activeOpt ? theme.accentText : theme.keyText,
                  fontSize: popup.expanded ? '1.05rem' : '1.25rem',
                }}
              >
                {opt}
              </span>
            );
          })}
        </div>
      )}

      {/* Platen roller + keybed content above texture overlay */}
      <div className="relative z-[1]">
        <PlatenAssembly
          theme={theme}
          cursorRatio={cursorRatio}
          lastKeyPulse={lastKeyPulse}
          returnPulse={returnPulse}
        />

        <div className="flex flex-col gap-[6px] sm:gap-[7px]">
          {/* Dedicated Top Number Row: 1 2 3 4 5 6 7 8 9 0 */}
          <div className="flex w-full items-center justify-center gap-[4px] sm:gap-[6px]">
            {TOP_NUMBER_ROW.map((num) => renderCircularKey(num, false, true))}
          </div>

          {/* Row 1 */}
          <div className="flex w-full items-center justify-center gap-[4px] sm:gap-[6px]">
            {activeRows[0].map((ch) => renderCircularKey(ch, layer === 'letters'))}
          </div>

          {/* Row 2 */}
          <div
            className={`flex w-full items-center justify-center gap-[4px] sm:gap-[6px] ${
              layer === 'letters' || layer === 'emoji' ? 'px-[4.6%]' : ''
            }`}
          >
            {activeRows[1].map((ch) => renderCircularKey(ch, layer === 'letters'))}
          </div>

          {/* Row 3: Round-pill Shift + Circular letter keys + Round-pill Backspace */}
          <div className="flex w-full items-center justify-center gap-[4px] sm:gap-[6px]">
            <button
              type="button"
              onPointerDown={handleShiftPress}
              onPointerUp={() => setPressedKey(null)}
              onPointerLeave={() => setPressedKey(null)}
              onPointerCancel={() => setPressedKey(null)}
              className="flex h-[34px] w-[13%] shrink-0 items-center justify-center transition-transform duration-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:h-[42px]"
              style={{
                ...makeKeycapStyle('mod', isKeyDown('SHIFT'), false),
                filter:
                  shiftMode === 'caps' && layer === 'letters' ? 'brightness(1.16)' : undefined,
              }}
              aria-label={
                shiftMode === 'caps'
                  ? 'Caps lock active'
                  : shiftMode === 'once'
                    ? 'Shift active'
                    : 'Shift'
              }
            >
              <svg
                viewBox="0 0 24 24"
                className="h-[17px] w-[17px] sm:h-[19px] sm:w-[19px]"
                fill={shiftMode === 'off' ? 'none' : 'currentColor'}
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinejoin="round"
              >
                <path d="M12 4l-7.5 8.5H9v6h6v-6h4.5L12 4z" />
                {shiftMode === 'caps' && (
                  <line x1="8" y1="21.5" x2="16" y2="21.5" strokeWidth="2.2" />
                )}
              </svg>
            </button>

            <div className="flex min-w-0 flex-1 items-center justify-center gap-[4px] sm:gap-[6px]">
              {activeRows[2].map((ch) => renderCircularKey(ch, layer === 'letters'))}
            </div>

            <button
              type="button"
              onPointerDown={handleBackspaceDown}
              onPointerUp={handleBackspaceUp}
              onPointerLeave={handleBackspaceUp}
              onPointerCancel={handleBackspaceUp}
              className="flex h-[34px] w-[13%] shrink-0 items-center justify-center transition-transform duration-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:h-[42px]"
              style={makeKeycapStyle('back', isKeyDown('BACKSPACE'), false)}
              aria-label="Backspace"
            >
              <Delete className="h-[17px] w-[17px] sm:h-[19px] sm:w-[19px]" strokeWidth={2.2} />
            </button>
          </div>

          {/* Row 4: Symbols toggle, Emoji, Spacebar, Period, Return */}
          <div className="flex w-full items-center justify-center gap-[5px] sm:gap-[6px]">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                setPressedKey('MODE');
                vibrate(10);
                onModeSound();
                setLayer((prev) => (prev === 'letters' ? 'numbers' : 'letters'));
              }}
              onPointerUp={() => setPressedKey(null)}
              onPointerLeave={() => setPressedKey(null)}
              onPointerCancel={() => setPressedKey(null)}
              className={`flex h-[38px] w-[14%] shrink-0 items-center justify-center transition-transform duration-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:h-[44px] ${fontClass}`}
              style={makeKeycapStyle('mod', isKeyDown('MODE'), false)}
              aria-label={layer === 'letters' ? 'Switch to symbols' : 'Switch to letters'}
            >
              <span className="text-[12px] font-bold leading-none tracking-tight sm:text-[13px]">
                {layer === 'letters' ? '#+=' : 'ABC'}
              </span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                setPressedKey('EMOJI');
                vibrate(10);
                onModeSound();
                setLayer((prev) => (prev === 'emoji' ? 'letters' : 'emoji'));
              }}
              onPointerUp={() => setPressedKey(null)}
              onPointerLeave={() => setPressedKey(null)}
              onPointerCancel={() => setPressedKey(null)}
              className="flex h-[38px] w-[38px] shrink-0 items-center justify-center transition-transform duration-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:h-[44px] sm:w-[44px]"
              style={makeKeycapStyle('emoji', isKeyDown('EMOJI') || layer === 'emoji', true)}
              aria-label="Toggle emoji keyboard"
            >
              <Smile className="h-[17px] w-[17px] sm:h-[19px] sm:w-[19px]" strokeWidth={2.1} />
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                setPressedKey(' ');
                vibrate(10);
                onSpace();
              }}
              onPointerUp={() => setPressedKey(null)}
              onPointerLeave={() => setPressedKey(null)}
              onPointerCancel={() => setPressedKey(null)}
              className={`flex h-[38px] min-w-0 flex-1 items-center justify-center transition-transform duration-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:h-[44px] ${fontClass}`}
              style={makeKeycapStyle('space', isKeyDown(' '), false)}
              aria-label="Spacebar"
            >
              <span className="truncate px-2 text-[10.5px] font-semibold tracking-wide opacity-45 sm:text-[11px]">
                {theme.name} · hold keys for symbols
              </span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => handleKeyPointerDown('.', false, e)}
              onPointerMove={handleKeyPointerMove}
              onPointerUp={() => finishKeyGesture(true)}
              onPointerCancel={() => finishKeyGesture(false)}
              className={`flex h-[38px] w-[38px] shrink-0 items-center justify-center transition-transform duration-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:h-[44px] sm:w-[44px] ${fontClass}`}
              style={makeKeycapStyle('char', isKeyDown('.'), true)}
              aria-label="Period, hold for comma, question, exclamation"
            >
              <span className="pb-1 text-[20px] font-bold leading-none">.</span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                setPressedKey('ENTER');
                vibrate(12);
                onEnter();
              }}
              onPointerUp={() => setPressedKey(null)}
              onPointerLeave={() => setPressedKey(null)}
              onPointerCancel={() => setPressedKey(null)}
              className="flex h-[38px] w-[17.5%] shrink-0 items-center justify-center transition-transform duration-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:h-[44px]"
              style={makeKeycapStyle('enter', isKeyDown('ENTER'), false)}
              aria-label="Return / Enter"
            >
              <CornerDownLeft className="h-[18px] w-[18px] sm:h-[20px] sm:w-[20px]" strokeWidth={2.3} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
