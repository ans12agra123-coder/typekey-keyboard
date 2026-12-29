import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  FileText,
  Keyboard,
  Palette,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import {
  TYPEWRITER_THEMES,
  getThemeById,
  type SoundProfileId,
  type TypewriterTheme,
} from './data/themes';
import {typewriterAudio} from './audio/typewriterAudio';
import {TypewriterKeyboard} from './components/TypewriterKeyboard';
import {ThemePreviewCard} from './components/ThemePreviewCard';
import {PaperSheet} from './components/PaperSheet';
import {NotesSheet, type SavedNote} from './components/NotesSheet';
import {SoundSettingsPanel} from './components/SoundSettingsPanel';
import {PWAInstallButton} from './components/PWAInstallButton';
import {useOnlineStatus} from './hooks/usePWAInstall';

type AppTab = 'type' | 'themes' | 'notes' | 'sound';
type SideTab = 'themes' | 'notes' | 'sound';
type ThemeCategory = 'All' | TypewriterTheme['category'];

const STORAGE_KEYS = {
  themeId: 'typekey.themeId',
  soundProfile: 'typekey.soundProfile',
  volume: 'typekey.volume',
  muted: 'typekey.muted',
  bellEnabled: 'typekey.bellEnabled',
  hapticsEnabled: 'typekey.hapticsEnabled',
  showKeyPopup: 'typekey.showKeyPopup',
  paperFont: 'typekey.paperFont',
  draft: 'typekey.draft',
  notes: 'typekey.notes',
} as const;

const THEME_CATEGORIES: ThemeCategory[] = [
  'All',
  'Classic',
  'Wood & Metal',
  'Pastel',
  'Dark',
];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [themeId, setThemeId] = useState<string>(() =>
    readStorage(STORAGE_KEYS.themeId, 'retro-mint'),
  );
  const [soundProfile, setSoundProfile] = useState<SoundProfileId>(() =>
    readStorage(STORAGE_KEYS.soundProfile, 'mechanical'),
  );
  const [volume, setVolume] = useState<number>(() =>
    readStorage(STORAGE_KEYS.volume, 0.85),
  );
  const [muted, setMuted] = useState<boolean>(() =>
    readStorage(STORAGE_KEYS.muted, false),
  );
  const [bellEnabled, setBellEnabled] = useState<boolean>(() =>
    readStorage(STORAGE_KEYS.bellEnabled, true),
  );
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(() =>
    readStorage(STORAGE_KEYS.hapticsEnabled, true),
  );
  const [showKeyPopup, setShowKeyPopup] = useState<boolean>(() =>
    readStorage(STORAGE_KEYS.showKeyPopup, true),
  );
  const [paperFont, setPaperFont] = useState<'courier' | 'vintage'>(() =>
    readStorage(STORAGE_KEYS.paperFont, 'courier'),
  );
  const [text, setText] = useState<string>(() =>
    readStorage(STORAGE_KEYS.draft, ''),
  );
  const [history, setHistory] = useState<string[]>([]);
  const [notes, setNotes] = useState<SavedNote[]>(() =>
    readStorage(STORAGE_KEYS.notes, []),
  );

  const [mobileTab, setMobileTab] = useState<AppTab>('type');
  const [desktopSideTab, setDesktopSideTab] = useState<SideTab>('themes');
  const [categoryFilter, setCategoryFilter] = useState<ThemeCategory>('All');
  const [copied, setCopied] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [externalActiveKey, setExternalActiveKey] = useState<string | null>(null);
  const [lastKeyPulse, setLastKeyPulse] = useState(0);
  const [returnPulse, setReturnPulse] = useState(0);

  const externalKeyTimer = useRef<number | null>(null);
  const toastTimer = useRef<number | null>(null);
  const isOnline = useOnlineStatus();

  const theme = useMemo(() => getThemeById(themeId), [themeId]);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 1900);
  }, []);

  // Persist user preferences and draft locally
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.themeId, JSON.stringify(themeId));
      window.localStorage.setItem(STORAGE_KEYS.soundProfile, JSON.stringify(soundProfile));
      window.localStorage.setItem(STORAGE_KEYS.volume, JSON.stringify(volume));
      window.localStorage.setItem(STORAGE_KEYS.muted, JSON.stringify(muted));
      window.localStorage.setItem(STORAGE_KEYS.bellEnabled, JSON.stringify(bellEnabled));
      window.localStorage.setItem(STORAGE_KEYS.hapticsEnabled, JSON.stringify(hapticsEnabled));
      window.localStorage.setItem(STORAGE_KEYS.showKeyPopup, JSON.stringify(showKeyPopup));
      window.localStorage.setItem(STORAGE_KEYS.paperFont, JSON.stringify(paperFont));
      window.localStorage.setItem(STORAGE_KEYS.draft, JSON.stringify(text));
      window.localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(notes));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    themeId,
    soundProfile,
    volume,
    muted,
    bellEnabled,
    hapticsEnabled,
    showKeyPopup,
    paperFont,
    text,
    notes,
  ]);

  // Sync mobile browser status bar color to active typewriter theme
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme.metaColor);
    document.body.style.backgroundColor = theme.appBg;
  }, [theme]);

  const effectiveVolume = muted ? 0 : volume;

  // Live carriage ruler pointer ratio (0.06 -> 0.94) based on current line length
  const cursorRatio = useMemo(() => {
    const lastBreak = text.lastIndexOf('\n');
    const currentLineLen = lastBreak === -1 ? text.length : text.length - lastBreak - 1;
    const maxCols = 42;
    return 0.08 + Math.min(currentLineLen / maxCols, 1) * 0.84;
  }, [text]);

  const pushHistory = useCallback((snapshot: string) => {
    setHistory((prev) => [...prev.slice(-24), snapshot]);
  }, []);

  const handleChar = useCallback(
    (char: string) => {
      typewriterAudio.play('char', soundProfile, effectiveVolume, bellEnabled);
      setLastKeyPulse((p) => p + 1);
      setText((prev) => {
        // Subtle margin warning bell at col 36
        const lastBreak = prev.lastIndexOf('\n');
        const col = lastBreak === -1 ? prev.length : prev.length - lastBreak - 1;
        if (bellEnabled && col === 35 && effectiveVolume > 0) {
          typewriterAudio.play('bell', soundProfile, effectiveVolume * 0.65, true);
        }
        return prev + char;
      });
    },
    [bellEnabled, effectiveVolume, soundProfile],
  );

  const handleSpace = useCallback(() => {
    typewriterAudio.play('space', soundProfile, effectiveVolume, bellEnabled);
    setLastKeyPulse((p) => p + 1);
    setText((prev) => prev + ' ');
  }, [bellEnabled, effectiveVolume, soundProfile]);

  const handleBackspace = useCallback(() => {
    typewriterAudio.play('backspace', soundProfile, effectiveVolume, bellEnabled);
    setText((prev) => {
      if (!prev.length) return prev;
      // Handle multi-codepoint emoji deletion cleanly
      const chars = Array.from(prev);
      chars.pop();
      return chars.join('');
    });
  }, [bellEnabled, effectiveVolume, soundProfile]);

  const handleEnter = useCallback(() => {
    typewriterAudio.play('enter', soundProfile, effectiveVolume, bellEnabled);
    setReturnPulse((p) => p + 1);
    setText((prev) => prev + '\n');
  }, [bellEnabled, effectiveVolume, soundProfile]);

  const handleShiftSound = useCallback(() => {
    typewriterAudio.play('shift', soundProfile, effectiveVolume, bellEnabled);
  }, [bellEnabled, effectiveVolume, soundProfile]);

  const handleModeSound = useCallback(() => {
    typewriterAudio.play('mode', soundProfile, effectiveVolume, bellEnabled);
  }, [bellEnabled, effectiveVolume, soundProfile]);

  // Physical keyboard support for desktop typing & instant visual feedback
  useEffect(() => {
    const flashKey = (k: string) => {
      setExternalActiveKey(k);
      if (externalKeyTimer.current !== null) window.clearTimeout(externalKeyTimer.current);
      externalKeyTimer.current = window.setTimeout(() => setExternalActiveKey(null), 110);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        flashKey('BACKSPACE');
        handleBackspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        flashKey('ENTER');
        handleEnter();
      } else if (e.key === ' ') {
        e.preventDefault();
        flashKey(' ');
        handleSpace();
      } else if (e.key === 'Shift') {
        flashKey('SHIFT');
        handleShiftSound();
      } else if (e.key.length === 1) {
        flashKey(e.key);
        handleChar(e.key);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBackspace, handleChar, handleEnter, handleShiftSound, handleSpace]);

  const handleSelectTheme = (next: TypewriterTheme) => {
    setThemeId(next.id);
    setSoundProfile(next.soundProfile);
    typewriterAudio.play('char', next.soundProfile, muted ? 0 : Math.max(0.4, volume), bellEnabled);
    showToast(`${next.name} applied`);
  };

  const handleCopy = async (content = text) => {
    if (!content.trim()) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      showToast('Copied to clipboard');
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      showToast('Copy failed — select text manually');
    }
  };

  const handleShare = async () => {
    if (!text.trim()) return;
    if (navigator.share) {
      try {
        await navigator.share({title: 'TypeKey Note', text});
      } catch {
        // User dismissed share sheet
      }
    } else {
      await handleCopy(text);
    }
  };

  const handleSaveNote = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const entry: SavedNote = {
      id: `${Date.now()}`,
      text,
      themeId: theme.id,
      updatedAt: Date.now(),
    };
    setNotes((prev) => [entry, ...prev]);
    setSavedToast(true);
    showToast('Page saved offline');
    typewriterAudio.play('bell', soundProfile, effectiveVolume * 0.75, true);
    window.setTimeout(() => setSavedToast(false), 1400);
  };

  const handleClear = () => {
    if (!text.length) return;
    pushHistory(text);
    setText('');
    setReturnPulse((p) => p + 1);
    typewriterAudio.play('backspace', soundProfile, effectiveVolume, bellEnabled);
    showToast('Paper cleared');
  };

  const handleUndo = () => {
    if (!history.length) return;
    const prevText = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setText(prevText);
    typewriterAudio.play('shift', soundProfile, effectiveVolume, bellEnabled);
  };

  const handleOpenNote = (note: SavedNote) => {
    if (text.trim()) pushHistory(text);
    setText(note.text);
    setThemeId(note.themeId);
    setMobileTab('type');
    showToast('Page loaded');
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    showToast('Page deleted');
  };

  const handleExportNote = (note: SavedNote) => {
    const blob = new Blob([note.text], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `typekey-note-${note.id.slice(-5)}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Downloaded .txt');
  };

  const filteredThemes = useMemo(
    () =>
      categoryFilter === 'All'
        ? TYPEWRITER_THEMES
        : TYPEWRITER_THEMES.filter((t) => t.category === categoryFilter),
    [categoryFilter],
  );

  const renderThemesBrowser = () => (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="mb-3 flex shrink-0 items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold leading-tight" style={{color: theme.appText}}>
            {TYPEWRITER_THEMES.length} Typewriter Themes
          </h2>
          <p className="text-xs" style={{color: theme.appMuted}}>
            Tap any model to switch its look, platen, and key sound.
          </p>
        </div>
      </div>

      {/* Category filter segmented row */}
      <div className="no-scrollbar mb-3 flex shrink-0 items-center gap-1.5 overflow-x-auto pb-0.5">
        {THEME_CATEGORIES.map((cat) => {
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className="h-9 shrink-0 whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition-colors"
              style={{
                borderColor: active ? theme.accent : theme.surfaceBorder,
                backgroundColor: active ? theme.accent : theme.surfaceBg,
                color: active ? theme.accentText : theme.appText,
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* 2-column grid matching the user's reference screenshot */}
      <div className="min-h-0 flex-1 overflow-y-auto pb-5">
        <div className="grid grid-cols-2 gap-3">
          {filteredThemes.map((t) => (
            <ThemePreviewCard
              key={t.id}
              theme={t}
              active={t.id === theme.id}
              onSelect={handleSelectTheme}
              appDark={theme.isDarkApp}
            />
          ))}
        </div>
      </div>
    </div>
  );

  const renderSoundPanel = () => (
    <SoundSettingsPanel
      theme={theme}
      soundProfile={soundProfile}
      onSelectSound={(id) => {
        setSoundProfile(id);
        typewriterAudio.play('char', id, muted ? 0 : Math.max(0.45, volume), bellEnabled);
      }}
      volume={volume}
      onVolumeChange={(v) => {
        setVolume(v);
        if (muted && v > 0) setMuted(false);
      }}
      muted={muted}
      onToggleMute={() => setMuted((m) => !m)}
      bellEnabled={bellEnabled}
      onToggleBell={() => setBellEnabled((b) => !b)}
      onTestBell={() => typewriterAudio.play('bell', soundProfile, Math.max(0.55, volume), true)}
      hapticsEnabled={hapticsEnabled}
      onToggleHaptics={() => setHapticsEnabled((h) => !h)}
      showKeyPopup={showKeyPopup}
      onToggleKeyPopup={() => setShowKeyPopup((s) => !s)}
      paperFont={paperFont}
      onChangePaperFont={setPaperFont}
    />
  );

  const renderNotesPanel = () => (
    <NotesSheet
      theme={theme}
      notes={notes}
      onOpen={handleOpenNote}
      onDelete={handleDeleteNote}
      onCopyText={handleCopy}
      onExportNote={handleExportNote}
    />
  );

  return (
    <div
      className="flex h-[100dvh] w-full flex-col overflow-hidden transition-colors duration-200"
      style={{backgroundColor: theme.appBg, color: theme.appText}}
      onPointerDown={() => typewriterAudio.unlock()}
    >
      {/* Compact single-row Top Bar (<= 54px for phone vertical space) */}
      <header
        className="flex h-[54px] shrink-0 items-center justify-between gap-3 border-b px-3.5 pt-[env(safe-area-inset-top)] sm:px-5"
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.surfaceBorder,
        }}
      >
        {/* Zone 1: Brand title wordmark */}
        <div className="font-display whitespace-nowrap shrink-0 text-[20px] font-bold tracking-tight">
          TypeKey
        </div>

        {/* Zone 2: Mobile inline section switcher / Desktop workspace links */}
        <nav
          className="flex items-center gap-0.5 rounded-xl p-1 lg:hidden"
          style={{backgroundColor: theme.isDarkApp ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'}}
          aria-label="Primary navigation"
        >
          {(
            [
              {id: 'type', label: 'Type', Icon: Keyboard},
              {id: 'themes', label: 'Themes', Icon: Palette},
              {id: 'notes', label: 'Notes', Icon: FileText},
              {id: 'sound', label: 'Sound', Icon: SlidersHorizontal},
            ] as const
          ).map(({id, label, Icon}) => {
            const active = mobileTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setMobileTab(id)}
                aria-label={label}
                title={label}
                className="flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-[11.5px] font-semibold transition-colors"
                style={{
                  backgroundColor: active ? theme.accent : 'transparent',
                  color: active ? theme.accentText : theme.appMuted,
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </nav>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Studio panel">
          {(
            [
              {id: 'themes', label: `Themes (${TYPEWRITER_THEMES.length})`},
              {id: 'notes', label: `Saved Pages (${notes.length})`},
              {id: 'sound', label: 'Sound & Feel'},
            ] as const
          ).map(({id, label}) => {
            const active = desktopSideTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setDesktopSideTab(id)}
                className="whitespace-nowrap border-b-2 py-1 text-sm font-semibold transition-colors"
                style={{
                  borderColor: active ? theme.accent : 'transparent',
                  color: active ? theme.appText : theme.appMuted,
                }}
              >
                {label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Mute + Desktop install CTA */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden lg:block">
            <PWAInstallButton theme={theme} compact />
          </div>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors"
            style={{
              borderColor: theme.surfaceBorder,
              color: muted ? theme.appMuted : theme.appText,
            }}
            aria-label={muted ? 'Unmute typewriter sound' : 'Mute typewriter sound'}
            title={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto flex min-h-0 w-full max-w-[1440px] flex-1 flex-col overflow-hidden lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(380px,0.9fr)] lg:gap-6 lg:p-5">
        {/* LEFT COLUMN (Always visible on desktop; visible when tab === 'type' on mobile) */}
        <section
          className={`min-h-0 flex-1 flex-col overflow-hidden ${
            mobileTab === 'type' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Paper Sheet */}
          <div className="flex min-h-0 flex-1 flex-col px-2.5 pt-2.5 pb-2 lg:px-0 lg:pt-0 lg:pb-3">
            <PaperSheet
              theme={theme}
              text={text}
              paperFont={paperFont}
              onCopy={() => handleCopy(text)}
              onShare={handleShare}
              onSave={handleSaveNote}
              onClear={handleClear}
              onUndo={handleUndo}
              canUndo={history.length > 0}
              copied={copied}
              saved={savedToast}
              returnPulse={returnPulse}
            />

            {/* Quick 15-theme swatch scroller right above the keyboard for effortless mobile switching */}
            <div className="no-scrollbar mt-2 flex shrink-0 items-center gap-2 overflow-x-auto py-0.5">
              {TYPEWRITER_THEMES.map((t) => {
                const active = t.id === theme.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSelectTheme(t)}
                    className="flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 text-[11.5px] font-semibold transition-transform active:scale-95"
                    style={{
                      backgroundColor: active ? t.metaColor : theme.surfaceBg,
                      borderColor: active ? t.chassisBorder : theme.surfaceBorder,
                      color: active ? '#ffffff' : theme.appText,
                      boxShadow: active ? '0 2px 6px rgba(0,0,0,0.18)' : undefined,
                    }}
                  >
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-black/20"
                      style={{background: t.chassisBg}}
                      aria-hidden="true"
                    />
                    <span
                      style={{
                        color:
                          active &&
                          (t.id === 'ivory-brass' ||
                            t.id === 'sakura-porcelain' ||
                            t.id === 'sky-olivetti' ||
                            t.id === 'lavender-mist')
                            ? '#241c1a'
                            : active
                              ? '#ffffff'
                              : theme.appText,
                      }}
                    >
                      {t.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Skeuomorphic Typewriter Keyboard anchored cleanly in thumb zone */}
          <div className="shrink-0">
            <TypewriterKeyboard
              theme={theme}
              onChar={handleChar}
              onBackspace={handleBackspace}
              onEnter={handleEnter}
              onSpace={handleSpace}
              onShiftSound={handleShiftSound}
              onModeSound={handleModeSound}
              cursorRatio={cursorRatio}
              showKeyPopup={showKeyPopup}
              hapticsEnabled={hapticsEnabled}
              externalActiveKey={externalActiveKey}
              lastKeyPulse={lastKeyPulse}
              returnPulse={returnPulse}
            />
          </div>
        </section>

        {/* RIGHT / SECONDARY PANEL (Always visible on desktop; switched tabs on mobile) */}
        <aside
          className={`min-h-0 flex-1 flex-col overflow-hidden px-3.5 pt-3.5 lg:flex lg:px-0 lg:pt-0 ${
            mobileTab !== 'type' ? 'flex' : 'hidden'
          }`}
        >
          {/* Mobile renders selected secondary tab */}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:hidden">
            {mobileTab === 'themes' && renderThemesBrowser()}
            {mobileTab === 'notes' && renderNotesPanel()}
            {mobileTab === 'sound' && renderSoundPanel()}
          </div>

          {/* Desktop renders active side tab */}
          <div className="hidden min-h-0 flex-1 flex-col overflow-hidden lg:flex">
            {desktopSideTab === 'themes' && renderThemesBrowser()}
            {desktopSideTab === 'notes' && renderNotesPanel()}
            {desktopSideTab === 'sound' && renderSoundPanel()}
          </div>
        </aside>
      </main>

      {/* Non-intrusive transient toast */}
      {toastMsg && (
        <div
          className="pointer-events-none fixed top-[62px] left-1/2 z-40 -translate-x-1/2 rounded-xl px-3.5 py-2 text-xs font-semibold shadow-lg"
          style={{
            backgroundColor: theme.isDarkApp ? '#f3f1eb' : '#1c2420',
            color: theme.isDarkApp ? '#19201c' : '#faf8f2',
          }}
          role="status"
          aria-live="polite"
        >
          {toastMsg}
        </div>
      )}

      {/* Offline indicator when device loses connectivity */}
      {!isOnline && (
        <div className="fixed bottom-3 left-3 z-50 flex items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-medium text-white shadow-lg">
          <WifiOff className="h-3.5 w-3.5" />
          <span>Offline mode</span>
        </div>
      )}
    </div>
  );
}
