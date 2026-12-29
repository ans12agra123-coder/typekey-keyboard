import React, {useState} from 'react';
import {Copy, Download, FileText, Search, Trash2} from 'lucide-react';
import type {TypewriterTheme} from '../data/themes';

export interface SavedNote {
  id: string;
  text: string;
  themeId: string;
  updatedAt: number;
}

interface NotesSheetProps {
  theme: TypewriterTheme;
  notes: SavedNote[];
  onOpen: (note: SavedNote) => void;
  onDelete: (id: string) => void;
  onCopyText: (text: string) => void;
  onExportNote: (note: SavedNote) => void;
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const NotesSheet: React.FC<NotesSheetProps> = ({
  theme,
  notes,
  onOpen,
  onDelete,
  onCopyText,
  onExportNote,
}) => {
  const [query, setQuery] = useState('');

  const filtered = notes.filter((n) =>
    n.text.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold leading-tight" style={{color: theme.appText}}>
            Saved Pages
          </h2>
          <p className="text-xs" style={{color: theme.appMuted}}>
            {notes.length} {notes.length === 1 ? 'draft' : 'drafts'} stored on this phone
          </p>
        </div>
      </div>

      {notes.length > 0 && (
        <div
          className="mb-3 flex items-center gap-2 rounded-xl border px-3"
          style={{
            backgroundColor: theme.surfaceBg,
            borderColor: theme.surfaceBorder,
          }}
        >
          <Search className="h-4 w-4 shrink-0" style={{color: theme.appMuted}} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search saved pages…"
            className="h-10 w-full bg-transparent text-sm focus:outline-none select-text"
            style={{color: theme.appText}}
          />
        </div>
      )}

      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto pb-4">
        {filtered.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center rounded-2xl border px-6 py-10 text-center"
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: theme.surfaceBorder,
            }}
          >
            <FileText className="mb-2 h-8 w-8 opacity-40" style={{color: theme.appMuted}} />
            <p className="text-sm font-medium" style={{color: theme.appText}}>
              {notes.length === 0 ? 'No saved pages yet' : 'No matching pages'}
            </p>
            <p className="mt-1 max-w-[240px] text-xs" style={{color: theme.appMuted}}>
              {notes.length === 0
                ? 'Type something and tap the Save icon on the paper bar to keep it offline.'
                : 'Try a different search word.'}
            </p>
          </div>
        ) : (
          filtered.map((note) => {
            const words = note.text.trim() ? note.text.trim().split(/\s+/).length : 0;
            return (
              <div
                key={note.id}
                className="flex flex-col rounded-2xl border p-3.5 transition-colors"
                style={{
                  backgroundColor: theme.surfaceBg,
                  borderColor: theme.surfaceBorder,
                }}
              >
                <button
                  type="button"
                  onClick={() => onOpen(note)}
                  className="text-left focus:outline-none"
                >
                  <p
                    className="font-typewriter line-clamp-2 text-sm leading-relaxed"
                    style={{color: theme.appText}}
                  >
                    {note.text}
                  </p>
                  <div
                    className="mt-2 flex items-center gap-2 text-[11px] tabular-nums"
                    style={{color: theme.appMuted}}
                  >
                    <span>{formatDate(note.updatedAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{words} words</span>
                  </div>
                </button>

                <div
                  className="mt-2.5 flex items-center justify-end gap-1 border-t pt-2"
                  style={{borderColor: theme.surfaceBorder}}
                >
                  <button
                    type="button"
                    onClick={() => onCopyText(note.text)}
                    className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium"
                    style={{color: theme.appText}}
                    aria-label="Copy draft"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onExportNote(note)}
                    className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium"
                    style={{color: theme.appText}}
                    aria-label="Download text file"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>.txt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(note.id)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg"
                    style={{color: theme.appMuted}}
                    aria-label="Delete draft"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
