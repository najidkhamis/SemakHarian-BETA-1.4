import { Cloud, LogIn, ShieldCheck } from 'lucide-react';
import { TopBar } from './TopBar';

interface AuthGateScreenProps {
  authLoading: boolean;
  authError: string | null;
  onSignInGoogle: () => void;
  onContinueLocal: () => void;
}

export function AuthGateScreen({
  authLoading,
  authError,
  onSignInGoogle,
  onContinueLocal,
}: AuthGateScreenProps) {
  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <TopBar title="SemakHarian" rightLabel="Mod Keluarga" rightIsStaticBadge />

      <main className="flex-1 w-full max-w-lg mx-auto px-5 py-10 flex items-center justify-center">
        <section className="w-full bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary-fixed text-primary flex items-center justify-center shrink-0">
              <Cloud className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-on-surface leading-tight">
                Simpan &amp; Selaras Keluarga
              </h1>
              <p className="text-sm text-on-surface-variant mt-1.5 leading-relaxed">
                Log masuk dengan akaun Google keluarga untuk menyimpan senarai
                aktiviti anak dan pantauan ibu bapa merentas peranti.
              </p>
            </div>
          </div>

          <div className="bg-surface-container-low rounded-xl p-4 flex items-start gap-3 text-xs text-on-surface-variant leading-relaxed">
            <ShieldCheck
              className="w-4 h-4 text-secondary shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              Data aktiviti harian disimpan dengan selamat di awan dan hanya
              boleh diakses oleh akaun Google yang log masuk.
            </span>
          </div>

          {authError && (
            <p
              role="alert"
              className="text-xs font-medium text-error bg-error-container/50 rounded-lg px-3 py-2.5"
            >
              {authError}
            </p>
          )}

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              disabled={authLoading}
              onClick={onSignInGoogle}
              className="w-full min-h-[52px] px-4 rounded-xl bg-primary text-on-primary font-semibold text-base flex items-center justify-center gap-2 hover:bg-primary-container active:scale-[0.98] disabled:opacity-60 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <LogIn className="w-5 h-5" aria-hidden="true" />
              <span>
                {authLoading ? 'Sedang log masuk...' : 'Log Masuk dengan Google'}
              </span>
            </button>

            <button
              type="button"
              onClick={onContinueLocal}
              className="w-full min-h-[44px] px-4 rounded-xl text-sm font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors"
            >
              Teruskan dengan Simpanan Tempatan
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
