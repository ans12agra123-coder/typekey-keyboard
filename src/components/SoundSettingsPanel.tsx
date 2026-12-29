import React from 'react';
import {Bell, Check, Smartphone, Volume2, VolumeX} from 'lucide-react';
import {SOUND_PROFILES, type SoundProfileId, type TypewriterTheme} from '../data/themes';
import {PWAInstallButton} from './PWAInstallButton';

interface SoundSettingsPanelProps {
  theme: TypewriterTheme;
  soundProfile: SoundProfileId;
  onSelectSound: (id: SoundProfileId) => void;
  volume: number;
  onVolumeChange: (v: number) => void;
  muted: boolean;
  onToggleMute: () => void;
  bellEnabled: boolean;
  onToggleBell: () => void;
  onTestBell: () => void;
  hapticsEnabled: boolean;
  onToggleHaptics: () => void;
  showKeyPopup: boolean;
  onToggleKeyPopup: () => void;
  paperFont: 'courier' | 'vintage';
  onChangePaperFont: (f: 'courier' | 'vintage') => void;
}

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
  theme: TypewriterTheme;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  label,
  description,
  checked,
  onToggle,
  theme,
}) => (
  <button
    type="button"
    onClick={onToggle}
    className="flex w-full items-center justify-between gap-3 py-3 text-left"
    role="switch"
    aria-checked={checked}
  >
    <div className="min-w-0">
      <div className="text-sm font-medium" style={{color: theme.appText}}>
        {label}
      </div>
      <div className="text-xs" style={{color: theme.appMuted}}>
        {description}
      </div>
    </div>
    <span
      className="relative flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors"
      style={{
        backgroundColor: checked ? theme.accent : theme.isDarkApp ? '#33404a' : '#d4d8d5',
      }}
    >
      <span
        className="h-5 w-5 rounded-full bg-white shadow transition-transform"
        style={{transform: checked ? 'translateX(20px)' : 'translateX(0px)'}}
      />
    </span>
  </button>
);

export const SoundSettingsPanel: React.FC<SoundSettingsPanelProps> = ({
  theme,
  soundProfile,
  onSelectSound,
  volume,
  onVolumeChange,
  muted,
  onToggleMute,
  bellEnabled,
  onToggleBell,
  onTestBell,
  hapticsEnabled,
  onToggleHaptics,
  showKeyPopup,
  onToggleKeyPopup,
  paperFont,
  onChangePaperFont,
}) => {
  return (
    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pb-6">
      {/* Volume & Mute */}
      <section
        className="rounded-2xl border p-4"
        style={{backgroundColor: theme.surfaceBg, borderColor: theme.surfaceBorder}}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold" style={{color: theme.appText}}>
              Keystroke Volume
            </h3>
            <p className="text-xs tabular-nums" style={{color: theme.appMuted}}>
              {muted ? 'Muted' : `${Math.round(volume * 100)}% volume`}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            className="flex h-10 w-10 items-center justify-center rounded-xl border"
            style={{borderColor: theme.surfaceBorder, color: theme.appText}}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
          >
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </div>

        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={muted ? 0 : volume}
          onChange={(e) => onVolumeChange(Number(e.target.value))}
          className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg"
          style={{
            accentColor: theme.accent,
            backgroundColor: theme.isDarkApp ? '#313d46' : '#dfe3e0',
          }}
          aria-label="Keystroke volume slider"
        />

        <div className="mt-3 flex items-center justify-between gap-2 pt-1">
          <span className="text-xs" style={{color: theme.appMuted}}>
            Test carriage return bell
          </span>
          <button
            type="button"
            onClick={onTestBell}
            className="flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold"
            style={{borderColor: theme.surfaceBorder, color: theme.appText}}
          >
            <Bell className="h-3.5 w-3.5" />
            <span>Ring Bell</span>
          </button>
        </div>
      </section>

      {/* Sound Profiles */}
      <section>
        <h3 className="mb-2 px-1 text-sm font-semibold" style={{color: theme.appText}}>
          Mechanical Sound Profile
        </h3>
        <div
          className="divide-y rounded-2xl border"
          style={{
            backgroundColor: theme.surfaceBg,
            borderColor: theme.surfaceBorder,
          }}
        >
          {SOUND_PROFILES.map((profile) => {
            const active = soundProfile === profile.id;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => onSelectSound(profile.id)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors"
                style={{borderColor: theme.surfaceBorder}}
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium" style={{color: theme.appText}}>
                    {profile.name}
                  </div>
                  <div className="text-xs" style={{color: theme.appMuted}}>
                    {profile.description}
                  </div>
                </div>
                {active && (
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                    style={{backgroundColor: theme.accent, color: theme.accentText}}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Paper Ink Font */}
      <section
        className="rounded-2xl border p-4"
        style={{backgroundColor: theme.surfaceBg, borderColor: theme.surfaceBorder}}
      >
        <h3 className="text-sm font-semibold" style={{color: theme.appText}}>
          Ink Typeface
        </h3>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onChangePaperFont('courier')}
            className="font-typewriter flex h-11 items-center justify-center rounded-xl border text-sm font-bold transition-colors"
            style={{
              borderColor: paperFont === 'courier' ? theme.accent : theme.surfaceBorder,
              backgroundColor: paperFont === 'courier' ? theme.accent : 'transparent',
              color: paperFont === 'courier' ? theme.accentText : theme.appText,
            }}
          >
            Courier
          </button>
          <button
            type="button"
            onClick={() => onChangePaperFont('vintage')}
            className="font-vintage flex h-11 items-center justify-center rounded-xl border text-sm transition-colors"
            style={{
              borderColor: paperFont === 'vintage' ? theme.accent : theme.surfaceBorder,
              backgroundColor: paperFont === 'vintage' ? theme.accent : 'transparent',
              color: paperFont === 'vintage' ? theme.accentText : theme.appText,
            }}
          >
            Vintage Ink
          </button>
        </div>
      </section>

      {/* Feel & Toggles */}
      <section
        className="divide-y rounded-2xl border px-4"
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.surfaceBorder,
        }}
      >
        <ToggleRow
          label="Carriage Bell on Return"
          description="Classic brass ding when starting a new line"
          checked={bellEnabled}
          onToggle={onToggleBell}
          theme={theme}
        />
        <ToggleRow
          label="Phone Vibration"
          description="Subtle haptic tap on supported mobile devices"
          checked={hapticsEnabled}
          onToggle={onToggleHaptics}
          theme={theme}
        />
        <ToggleRow
          label="Key Press Pop-Up"
          description="Show enlarged letter bubble above your thumb"
          checked={showKeyPopup}
          onToggle={onToggleKeyPopup}
          theme={theme}
        />
      </section>

      {/* Phone Install & System Keyboard Note */}
      <section
        className="space-y-3 rounded-2xl border p-4"
        style={{backgroundColor: theme.surfaceBg, borderColor: theme.surfaceBorder}}
      >
        <div className="flex items-start gap-3">
          <Smartphone className="mt-0.5 h-5 w-5 shrink-0" style={{color: theme.accent}} />
          <div>
            <h3 className="text-sm font-semibold" style={{color: theme.appText}}>
              Install on Your Phone
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed" style={{color: theme.appMuted}}>
              Add TypeKey to your home screen for full-screen offline typing with sound.
            </p>
          </div>
        </div>
        <PWAInstallButton theme={theme} />
        <p
          className="border-t pt-3 text-xs leading-relaxed"
          style={{borderColor: theme.surfaceBorder, color: theme.appMuted}}
        >
          <strong style={{color: theme.appText}}>WhatsApp &amp; Instagram:</strong> Browser apps
          cannot replace Android or iPhone system keyboards directly. Use{' '}
          <strong style={{color: theme.appText}}>Send to WhatsApp</strong>,{' '}
          <strong style={{color: theme.appText}}>Other Apps</strong>, or{' '}
          <strong style={{color: theme.appText}}>Copy</strong> to paste your typed message. A
          system-wide keyboard across every app requires a native Android{' '}
          <span className="font-mono text-[11px]">InputMethodService</span> or iOS Keyboard
          Extension app.
        </p>
      </section>
    </div>
  );
};
