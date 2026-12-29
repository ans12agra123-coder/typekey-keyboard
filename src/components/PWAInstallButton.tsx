import React, {useState} from 'react';
import {Download, Share, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import type {TypewriterTheme} from '../data/themes';

interface PWAInstallButtonProps {
  theme: TypewriterTheme;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({theme, compact = false}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition-transform active:scale-[0.98] ${
          compact ? 'h-9 px-3 text-xs' : 'min-h-[46px] w-full px-4 text-sm'
        }`}
        style={{
          backgroundColor: theme.accent,
          color: theme.accentText,
        }}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{isIOS ? 'Add to Home Screen' : isInstallable ? 'Install App' : 'Use on Phone'}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl p-5 shadow-2xl"
            style={{
              backgroundColor: theme.surfaceBg,
              color: theme.appText,
              border: `1px solid ${theme.surfaceBorder}`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="install-guide-title" className="font-display text-lg font-semibold">
                  Install TypeKey on Phone
                </h3>
                <p className="mt-1 text-xs" style={{color: theme.appMuted}}>
                  Launch full-screen offline like a native keyboard app.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                style={{color: theme.appMuted}}
                aria-label="Close install guide"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              {isIOS ? (
                <>
                  <div className="flex items-start gap-3">
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                      style={{backgroundColor: theme.accent, color: theme.accentText}}
                    >
                      1
                    </span>
                    <p>
                      Tap the <strong>Share</strong> icon{' '}
                      <Share className="inline h-3.5 w-3.5 align-text-bottom" /> in Safari's bottom
                      bar.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                      style={{backgroundColor: theme.accent, color: theme.accentText}}
                    >
                      2
                    </span>
                    <p>
                      Scroll down and tap <strong>Add to Home Screen</strong>.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                      style={{backgroundColor: theme.accent, color: theme.accentText}}
                    >
                      3
                    </span>
                    <p>
                      Tap <strong>Add</strong> — TypeKey opens cleanly with sound and no browser
                      bars.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-start gap-3">
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                      style={{backgroundColor: theme.accent, color: theme.accentText}}
                    >
                      1
                    </span>
                    <p>Open this page in Chrome (Android) or Safari (iPhone).</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                      style={{backgroundColor: theme.accent, color: theme.accentText}}
                    >
                      2
                    </span>
                    <p>
                      Open the browser menu and select <strong>Install app</strong> or{' '}
                      <strong>Add to Home Screen</strong>.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                      style={{backgroundColor: theme.accent, color: theme.accentText}}
                    >
                      3
                    </span>
                    <p>Works offline with all vintage themes and mechanical typewriter sounds.</p>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 h-11 w-full rounded-xl text-sm font-semibold transition-transform active:scale-[0.98]"
              style={{backgroundColor: theme.accent, color: theme.accentText}}
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
