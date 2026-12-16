import { useEffect, useState } from 'react';
import { CheckCircle2, Maximize2, Send, X } from 'lucide-react';
import { TopBar } from './TopBar';
import { ActivityImage } from './ActivityImage';
import { DailyTask, FamilyProfile } from '../types';
import { MAX_REPLY_LENGTH } from '../utils/firestoreValidation';

interface ActivityDetailScreenProps {
  task: DailyTask;
  activeParent: FamilyProfile;
  onBackToMonitor: () => void;
  onSwitchMode: () => void;
  onToggleAcknowledge: (taskId: string, parentReply?: string) => void;
}

const QUICK_REPLIES = [
  'Bagus sekali!',
  'Terima kasih ya, kemas!',
  'Jangan lupa minum air & rehat.',
];

export function ActivityDetailScreen({
  task,
  activeParent,
  onBackToMonitor,
  onSwitchMode,
  onToggleAcknowledge,
}: ActivityDetailScreenProps) {
  const [replyText, setReplyText] = useState(task.parentReply ?? '');
  const [isZoomed, setIsZoomed] = useState(false);

  const senderName = task.completedByName || task.childName;

  useEffect(() => {
    setReplyText(task.parentReply ?? '');
  }, [task.id, task.parentReply]);

  useEffect(() => {
    if (!isZoomed) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setIsZoomed(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isZoomed]);

  function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    onToggleAcknowledge(task.id, replyText);
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <TopBar
        title="SemakHarian"
        showBack
        onBack={onBackToMonitor}
        rightLabel="Tukar Mod"
        onRightAction={onSwitchMode}
      />

      <main className="flex-1 w-full max-w-4xl mx-auto px-5 py-6 flex flex-col gap-6">
        <section className="flex flex-col gap-1">
          <p className="text-xs font-semibold text-primary">Perincian Aktiviti</p>
          <h1 className="font-display text-[22px] leading-[28px] tracking-[-0.01em] font-semibold text-on-surface">
            {task.title}
          </h1>
          <p className="text-sm text-on-surface-variant tabular-nums">
            Dihantar oleh {senderName} · {task.completedAt || task.scheduledTime}
          </p>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 relative w-full overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
            <ActivityImage
              src={task.photoUrl || task.defaultPhotoUrl}
              alt={`Bukti gambar untuk ${task.title}`}
              className="w-full aspect-[4/3] object-cover block"
            />
            <button
              type="button"
              onClick={() => setIsZoomed(true)}
              aria-label="Besarkan gambar bukti"
              className="absolute bottom-3 right-3 min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-lowest/95 border border-outline-variant text-xs font-medium text-on-surface hover:bg-surface-container-low active:scale-95 transition-all"
            >
              <Maximize2 className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span>Besarkan</span>
            </button>
          </section>

          <div className="lg:col-span-5 flex flex-col justify-between gap-5">
            <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col gap-2">
              <span className="text-xs font-medium text-on-surface-variant">
                {task.note ? `Nota daripada ${senderName}` : `Status daripada ${senderName}`}
              </span>
              <p className="text-base text-on-surface leading-relaxed">
                {task.note
                  ? `"${task.note}"`
                  : `Aktiviti ini telah ditanda selesai oleh ${senderName} pada ${task.completedAt || task.scheduledTime}.`}
              </p>
            </section>

            <form
              onSubmit={handleSendReply}
              className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col gap-3"
            >
              <label
                htmlFor="parent-reply-input"
                className="text-xs font-medium text-on-surface-variant"
              >
                Kata semangat daripada {activeParent.name} untuk {senderName}
              </label>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_REPLIES.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => setReplyText(phrase)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                      replyText === phrase
                        ? 'bg-primary-fixed text-on-primary-fixed'
                        : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {phrase}
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  id="parent-reply-input"
                  type="text"
                  maxLength={MAX_REPLY_LENGTH}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Tulis mesej ringkas untuk ${senderName}...`}
                  className="flex-1 min-w-0 h-11 px-3 rounded-lg bg-surface border border-outline-variant text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Hantar mesej dan tanda dilihat"
                  className="min-h-[44px] px-3.5 rounded-lg bg-primary-fixed text-on-primary-fixed text-xs font-semibold inline-flex items-center gap-1.5 hover:brightness-95 active:scale-95 transition-all shrink-0"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Hantar</span>
                </button>
              </div>
            </form>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => onToggleAcknowledge(task.id)}
                className={`w-full min-h-[52px] px-6 rounded-xl font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  task.acknowledgedByParent
                    ? 'bg-secondary-container text-on-secondary-container'
                    : 'bg-primary text-on-primary hover:bg-primary-container'
                }`}
              >
                {task.acknowledgedByParent ? (
                  <>
                    <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                    <span>
                      Sudah Dilihat ({task.acknowledgedByName || activeParent.name})
                    </span>
                  </>
                ) : (
                  <span>Tanda Sudah Dilihat ({activeParent.name})</span>
                )}
              </button>

              <button
                type="button"
                onClick={onBackToMonitor}
                className="w-full min-h-[44px] rounded-xl text-sm font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors"
              >
                Kembali ke Pantauan Hari Ini
              </button>
            </div>
          </div>
        </div>
      </main>

      {isZoomed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Paparan penuh gambar: ${task.title}`}
          onClick={() => setIsZoomed(false)}
          className="fixed inset-0 z-40 bg-on-surface/80 backdrop-blur-sm p-4 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl bg-surface-container-lowest rounded-2xl overflow-hidden border border-outline-variant"
          >
            <button
              type="button"
              onClick={() => setIsZoomed(false)}
              aria-label="Tutup paparan penuh"
              className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-surface-container-lowest/90 border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container-low"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
            <ActivityImage
              src={task.photoUrl || task.defaultPhotoUrl}
              alt={`Bukti gambar penuh untuk ${task.title}`}
              className="w-full max-h-[80vh] object-contain bg-surface"
            />
          </div>
        </div>
      )}
    </div>
  );
}
