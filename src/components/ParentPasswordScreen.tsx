import { useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import { TopBar } from './TopBar';
import {
  MAX_PARENT_PASSWORD_LENGTH,
  MIN_PARENT_PASSWORD_LENGTH,
} from '../utils/passcode';

interface ParentPasswordScreenProps {
  mode: 'setup' | 'unlock';
  purpose: 'enter-parent' | 'reset-demo';
  parentName: string;
  onCancel: () => void;
  onSetupPassword: (password: string) => Promise<void>;
  onVerifyPassword: (password: string) => Promise<boolean>;
}

export function ParentPasswordScreen({
  mode,
  purpose,
  parentName,
  onCancel,
  onSetupPassword,
  onVerifyPassword,
}: ParentPasswordScreenProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSetup = mode === 'setup';
  const isReset = purpose === 'reset-demo';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (isSetup) {
      if (password.length < MIN_PARENT_PASSWORD_LENGTH) {
        setError(
          `Kata laluan mestilah sekurang-kurangnya ${MIN_PARENT_PASSWORD_LENGTH} aksara.`
        );
        return;
      }
      if (password !== confirmPassword) {
        setError('Pengesahan kata laluan tidak sepadan.');
        return;
      }
      setSubmitting(true);
      try {
        await onSetupPassword(password);
      } catch {
        setError('Gagal menyimpan kata laluan. Sila cuba lagi.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!password) {
      setError('Sila masukkan kata laluan ibu/bapa.');
      return;
    }

    setSubmitting(true);
    try {
      const ok = await onVerifyPassword(password);
      if (!ok) {
        setError('Kata laluan tidak sah. Sila cuba lagi.');
      }
    } catch {
      setError('Gagal mengesahkan kata laluan. Sila cuba lagi.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <TopBar
        title="SemakHarian"
        showBack
        onBack={onCancel}
        rightLabel="Kembali"
        onRightAction={onCancel}
      />

      <main className="flex-1 w-full max-w-md mx-auto px-5 py-10 flex items-center justify-center">
        <form
          onSubmit={handleSubmit}
          className="w-full bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-5"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-primary-fixed text-primary flex items-center justify-center shrink-0">
              {isSetup ? (
                <KeyRound className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Lock className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-on-surface leading-tight">
                {isSetup
                  ? 'Tetapkan Kata Laluan Ibu/Bapa'
                  : isReset
                    ? 'Sahkan Kata Laluan Ibu/Bapa'
                    : `Masuk sebagai ${parentName}`}
              </h1>
              <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                {isSetup
                  ? 'Lindungi Mod Ibu/Bapa supaya hanya ibu atau bapa boleh meluluskan (Approve) aktiviti dan mengubah jadual.'
                  : isReset
                    ? 'Masukkan kata laluan ibu/bapa untuk menetapkan semula data contoh.'
                    : 'Masukkan kata laluan ibu/bapa untuk membuka paparan pantauan dan pengesahan.'}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="parent-password-input"
                className="text-xs font-medium text-on-surface"
              >
                {isSetup ? 'Kata laluan baharu' : 'Kata laluan'}
              </label>
              <div className="relative">
                <input
                  id="parent-password-input"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={isSetup ? MIN_PARENT_PASSWORD_LENGTH : 1}
                  maxLength={MAX_PARENT_PASSWORD_LENGTH}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    isSetup
                      ? `Minimum ${MIN_PARENT_PASSWORD_LENGTH} aksara`
                      : 'Masukkan kata laluan...'
                  }
                  autoFocus
                  className="w-full h-11 pl-3 pr-11 rounded-lg bg-surface border border-outline-variant text-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? 'Sembunyikan kata laluan' : 'Tunjuk kata laluan'
                  }
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-md text-on-surface-variant hover:text-on-surface"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {isSetup && (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="parent-password-confirm"
                  className="text-xs font-medium text-on-surface"
                >
                  Sahkan kata laluan
                </label>
                <input
                  id="parent-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={MIN_PARENT_PASSWORD_LENGTH}
                  maxLength={MAX_PARENT_PASSWORD_LENGTH}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Taip semula kata laluan"
                  className="w-full h-11 px-3 rounded-lg bg-surface border border-outline-variant text-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs font-medium text-error bg-error-container/50 rounded-lg px-3 py-2"
            >
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container active:scale-[0.98] disabled:opacity-60 transition-all"
            >
              {submitting
                ? 'Sedang mengesahkan...'
                : isSetup
                  ? 'Tetapkan & Masuk Mod Ibu/Bapa'
                  : isReset
                    ? 'Sahkan & Tetapkan Semula'
                    : 'Buka Mod Ibu/Bapa'}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="w-full min-h-[42px] px-4 rounded-xl text-xs font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors"
            >
              Batal
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
