import { useState } from 'react';
import { ShieldAlert, ShieldCheck, Trash2, X } from 'lucide-react';
import { TRANSLATIONS, type Lang } from '../i18n/translations';
import {
  clearCustomSupabaseConfig,
  getActiveSupabaseConfig,
  saveCustomSupabaseConfig,
} from '../lib/supabaseClient';

interface SupabaseSetupModalProps {
  lang: Lang;
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export default function SupabaseSetupModal({
  lang,
  open,
  onClose,
  onSaved,
}: SupabaseSetupModalProps) {
  const t = TRANSLATIONS[lang].supabaseModal;
  const existing = getActiveSupabaseConfig();
  const [url, setUrl] = useState(existing?.source === 'custom' ? existing.url : '');
  const [anonKey, setAnonKey] = useState(existing?.source === 'custom' ? existing.anonKey : '');
  const [error, setError] = useState('');

  if (!open) return null;

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      saveCustomSupabaseConfig({ url, anonKey });
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Konfigurasi tidak sah.');
    }
  }

  function handleClear() {
    clearCustomSupabaseConfig();
    setUrl('');
    setAnonKey('');
    setError('');
    onSaved();
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="supabase-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
    >
      <div className="w-full max-w-[440px] glass-strong rounded-t-3xl sm:rounded-3xl p-6 safe-bottom shadow-2xl max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[var(--accent)]" />
            <h2
              id="supabase-modal-title"
              className="font-serif-display text-xl font-semibold text-[var(--text-primary)]"
            >
              {t.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
            aria-label={TRANSLATIONS[lang].khatam.closeAria}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mb-4 p-3.5 rounded-2xl bg-[var(--gold-soft)] border border-[var(--gold)]/30 flex gap-2.5">
          <ShieldAlert className="w-5 h-5 text-[var(--gold)] shrink-0 mt-0.5" />
          <p className="text-[13px] leading-relaxed text-[var(--text-primary)]">
            <strong>{t.warningLead}</strong> {t.warningBody}
          </p>
        </div>

        {existing?.source === 'env' && (
          <div className="mb-4 p-3.5 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/25 text-[13px] text-[var(--text-primary)]">
            {t.envNotice}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1.5">
              {t.urlLabel}
            </label>
            <input
              type="url"
              required
              placeholder="https://xxxxx.supabase.co"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)]/80 text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30 focus:border-[var(--accent)]"
            />
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1.5">
              {t.keyLabel}
            </label>
            <textarea
              required
              rows={3}
              placeholder="eyJhbGciOiJIUzI1NiIs..."
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)]/80 text-[var(--text-primary)] font-mono focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30 focus:border-[var(--accent)]"
            />
          </div>

          {error && (
            <p className="text-[13px] font-medium text-[var(--danger)] bg-[var(--danger-soft)] border border-[var(--danger)]/25 rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          <div className="flex gap-2.5 pt-1">
            {existing?.source === 'custom' && (
              <button
                type="button"
                onClick={handleClear}
                className="min-h-[48px] px-4 rounded-xl border border-[var(--danger)]/35 text-[var(--danger)] font-semibold text-sm flex items-center gap-1.5 hover:bg-[var(--danger-soft)]"
              >
                <Trash2 className="w-4 h-4" />
                {t.removeBtn}
              </button>
            )}
            <button
              type="submit"
              className="flex-1 min-h-[48px] rounded-xl bg-[var(--accent)] text-white font-semibold text-sm hover:bg-[var(--accent-hover)] transition"
            >
              {t.saveBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
