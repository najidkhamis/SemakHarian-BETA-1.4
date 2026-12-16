import { useState } from 'react';
import { Check, Lock, LogIn, LogOut, Pencil, Plus, RotateCcw, Smile, Users, X } from 'lucide-react';
import { TopBar } from './TopBar';
import { DailyTask, FamilyProfile, UserRole } from '../types';
import { MAX_CHILDREN, MAX_PARENTS } from '../data/initialTasks';
import { MAX_PROFILE_NAME_LENGTH } from '../utils/firestoreValidation';

interface ModeSelectScreenProps {
  childrenList: FamilyProfile[];
  parentsList: FamilyProfile[];
  activeChildId: string;
  activeParentId: string;
  tasks: DailyTask[];
  onSelectChild: (childId: string) => void;
  onSelectParent: (parentId: string) => void;
  onAddChild: (name: string) => void;
  onAddParent: (name: string) => void;
  onRenameProfile: (role: UserRole, profileId: string, newName: string) => void;
  onRemoveProfile: (role: UserRole, profileId: string) => void;
  onSelectRole: (role: UserRole) => void;
  onResetDemo: () => void;
  userEmail?: string | null;
  userDisplayName?: string | null;
  isCloudSynced: boolean;
  hasParentPassword: boolean;
  authLoading?: boolean;
  onSignInGoogle?: () => void;
  onSignOut?: () => void;
}

function formatMalayDate(date: Date): string {
  const formatted = new Intl.DateTimeFormat('ms-MY', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function ModeSelectScreen({
  childrenList,
  parentsList,
  activeChildId,
  activeParentId,
  tasks,
  onSelectChild,
  onSelectParent,
  onAddChild,
  onAddParent,
  onRenameProfile,
  onRemoveProfile,
  onSelectRole,
  onResetDemo,
  userEmail,
  userDisplayName,
  isCloudSynced,
  hasParentPassword,
  authLoading = false,
  onSignInGoogle,
  onSignOut,
}: ModeSelectScreenProps) {
  const [newChildName, setNewChildName] = useState('');
  const [newParentName, setNewParentName] = useState('');
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const selectedChild =
    childrenList.find((c) => c.id === activeChildId) ?? childrenList[0];
  const selectedParent =
    parentsList.find((p) => p.id === activeParentId) ?? parentsList[0];

  const selectedChildTasks = tasks.filter((t) => t.childId === selectedChild.id);
  const selectedChildDone = selectedChildTasks.filter((t) => t.completed).length;

  const totalCompleted = tasks.filter((t) => t.completed).length;
  const unacknowledgedCount = tasks.filter(
    (t) => t.completed && !t.acknowledgedByParent
  ).length;
  const todayLabel = formatMalayDate(new Date());

  function handleCreateChild(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newChildName.trim();
    if (!trimmed || childrenList.length >= MAX_CHILDREN) return;
    onAddChild(trimmed);
    setNewChildName('');
  }

  function handleCreateParent(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newParentName.trim();
    if (!trimmed || parentsList.length >= MAX_PARENTS) return;
    onAddParent(trimmed);
    setNewParentName('');
  }

  function startRename(profile: FamilyProfile) {
    setEditingProfileId(profile.id);
    setEditingName(profile.name);
  }

  function commitRename(role: UserRole, profileId: string) {
    const trimmed = editingName.trim();
    if (trimmed) {
      onRenameProfile(role, profileId, trimmed);
    }
    setEditingProfileId(null);
    setEditingName('');
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <TopBar title="SemakHarian" rightLabel="Mod Keluarga" rightIsStaticBadge />

      <main className="flex-1 w-full max-w-5xl mx-auto px-5 pt-6 pb-10 flex flex-col justify-between gap-8">
        <div>
          <section className="mb-6">
            <p className="text-sm font-medium text-on-surface-variant mb-1">
              {todayLabel}
            </p>
            <h1 className="font-display text-[28px] leading-[36px] tracking-[-0.02em] font-bold text-on-surface [text-wrap:balance]">
              Pilih Mod Pengguna
            </h1>
            <p className="text-sm text-on-surface-variant mt-1.5 max-w-2xl">
              Sila pilih peranan dan nama anda (sehingga {MAX_CHILDREN} Anak dan{' '}
              {MAX_PARENTS} Ibu Bapa) untuk meneruskan aktiviti harian keluarga.
            </p>
          </section>

          <section
            aria-label="Pilihan Mod"
            className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch"
          >
            {/* Card 1: Anak (up to 10) */}
            <article className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-5 flex flex-col justify-between gap-5">
              <div className="flex flex-col gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary-fixed text-primary flex items-center justify-center shrink-0">
                    <Smile className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="font-display text-lg font-semibold text-on-surface">
                        Anak
                      </h2>
                      <span className="text-xs font-medium text-on-surface-variant tabular-nums">
                        {childrenList.length}/{MAX_CHILDREN} didaftarkan
                      </span>
                    </div>
                    <p className="text-sm text-on-surface-variant mt-1">
                      Semak aktiviti harian &amp; tekan butang Buat Sekarang!
                    </p>
                    <p className="text-xs font-medium text-primary mt-2 tabular-nums">
                      {selectedChild.name}: {selectedChildDone} daripada{' '}
                      {selectedChildTasks.length} aktiviti selesai
                    </p>
                  </div>
                </div>

                {/* Child profile selector */}
                <div className="pt-3 border-t border-outline-variant/50 flex flex-col gap-2.5">
                  <span className="text-xs font-medium text-on-surface-variant">
                    Pilih nama anak:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {childrenList.map((child) => {
                      const isSelected = child.id === selectedChild.id;
                      const isEditing = editingProfileId === child.id;

                      if (isEditing) {
                        return (
                          <div
                            key={child.id}
                            className="inline-flex items-center gap-1 bg-surface-container-low border border-primary rounded-lg p-1"
                          >
                            <input
                              type="text"
                              value={editingName}
                              maxLength={MAX_PROFILE_NAME_LENGTH}
                              onChange={(e) => setEditingName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  commitRename('child', child.id);
                                } else if (e.key === 'Escape') {
                                  setEditingProfileId(null);
                                }
                              }}
                              aria-label="Tukar nama anak"
                              className="w-28 h-8 px-2 text-xs bg-surface-container-lowest rounded border border-outline-variant focus:outline-none focus:border-primary"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => commitRename('child', child.id)}
                              aria-label="Simpan nama"
                              className="w-8 h-8 flex items-center justify-center rounded bg-primary text-on-primary"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={child.id}
                          className={`inline-flex items-center rounded-lg border transition-colors ${
                            isSelected
                              ? 'bg-primary-fixed border-primary/50 text-on-primary-fixed'
                              : 'bg-surface border-outline-variant text-on-surface hover:bg-surface-container-low'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onSelectChild(child.id)}
                            className="min-h-[38px] px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
                          >
                            {child.name}
                          </button>
                          {isSelected && (
                            <button
                              type="button"
                              onClick={() => startRename(child)}
                              aria-label={`Ubah nama ${child.name}`}
                              className="w-7 h-8 flex items-center justify-center text-primary hover:text-on-primary-fixed"
                            >
                              <Pencil className="w-3 h-3" aria-hidden="true" />
                            </button>
                          )}
                          {childrenList.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onRemoveProfile('child', child.id)}
                              aria-label={`Padam ${child.name}`}
                              className="w-7 h-8 pr-1 flex items-center justify-center text-on-surface-variant hover:text-error"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {childrenList.length < MAX_CHILDREN ? (
                    <form
                      onSubmit={handleCreateChild}
                      className="flex items-center gap-2 pt-1"
                    >
                      <input
                        type="text"
                        value={newChildName}
                        maxLength={MAX_PROFILE_NAME_LENGTH}
                        onChange={(e) => setNewChildName(e.target.value)}
                        placeholder={`Tambah nama anak (${childrenList.length}/${MAX_CHILDREN})...`}
                        className="flex-1 min-w-0 h-10 px-3 rounded-lg bg-surface border border-outline-variant text-xs text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!newChildName.trim()}
                        className="min-h-[40px] px-3 rounded-lg bg-surface-container-low border border-outline-variant text-xs font-semibold text-primary hover:bg-surface-container disabled:opacity-50 inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Tambah</span>
                      </button>
                    </form>
                  ) : (
                    <p className="text-xs text-on-surface-variant">
                      Had maksimum {MAX_CHILDREN} anak telah dicapai.
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSelectRole('child')}
                className="w-full min-h-[52px] px-4 rounded-xl bg-primary text-on-primary font-semibold text-base flex items-center justify-center gap-2 hover:bg-primary-container active:scale-[0.98] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span>Masuk sebagai {selectedChild.name}</span>
              </button>
            </article>

            {/* Card 2: Ibu Bapa (up to 2) */}
            <article className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-5 flex flex-col justify-between gap-5">
              <div className="flex flex-col gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary-fixed text-primary flex items-center justify-center shrink-0">
                    <Users className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="font-display text-lg font-semibold text-on-surface">
                        Ibu Bapa
                      </h2>
                      <span className="text-xs font-medium text-on-surface-variant tabular-nums">
                        {parentsList.length}/{MAX_PARENTS} didaftarkan
                      </span>
                    </div>
                    <p className="text-sm text-on-surface-variant mt-1">
                      Tetapkan aktiviti harian &amp; pantau status anak
                    </p>
                    <p className="text-xs font-medium text-secondary mt-2 tabular-nums">
                      {unacknowledgedCount > 0
                        ? `${unacknowledgedCount} bukti menunggu semakan`
                        : totalCompleted > 0
                          ? 'Semua bukti semasa sudah dilihat'
                          : 'Tiada bukti dihantar setakat ini'}
                    </p>
                  </div>
                </div>

                {/* Parent profile selector */}
                <div className="pt-3 border-t border-outline-variant/50 flex flex-col gap-2.5">
                  <span className="text-xs font-medium text-on-surface-variant">
                    Pilih nama ibu bapa:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {parentsList.map((parent) => {
                      const isSelected = parent.id === selectedParent.id;
                      const isEditing = editingProfileId === parent.id;

                      if (isEditing) {
                        return (
                          <div
                            key={parent.id}
                            className="inline-flex items-center gap-1 bg-surface-container-low border border-primary rounded-lg p-1"
                          >
                            <input
                              type="text"
                              value={editingName}
                              maxLength={MAX_PROFILE_NAME_LENGTH}
                              onChange={(e) => setEditingName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  commitRename('parent', parent.id);
                                } else if (e.key === 'Escape') {
                                  setEditingProfileId(null);
                                }
                              }}
                              aria-label="Tukar nama ibu bapa"
                              className="w-28 h-8 px-2 text-xs bg-surface-container-lowest rounded border border-outline-variant focus:outline-none focus:border-primary"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => commitRename('parent', parent.id)}
                              aria-label="Simpan nama"
                              className="w-8 h-8 flex items-center justify-center rounded bg-primary text-on-primary"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={parent.id}
                          className={`inline-flex items-center rounded-lg border transition-colors ${
                            isSelected
                              ? 'bg-primary-fixed border-primary/50 text-on-primary-fixed'
                              : 'bg-surface border-outline-variant text-on-surface hover:bg-surface-container-low'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onSelectParent(parent.id)}
                            className="min-h-[38px] px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
                          >
                            {parent.name}
                          </button>
                          {isSelected && (
                            <button
                              type="button"
                              onClick={() => startRename(parent)}
                              aria-label={`Ubah nama ${parent.name}`}
                              className="w-7 h-8 flex items-center justify-center text-primary hover:text-on-primary-fixed"
                            >
                              <Pencil className="w-3 h-3" aria-hidden="true" />
                            </button>
                          )}
                          {parentsList.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                onRemoveProfile('parent', parent.id)
                              }
                              aria-label={`Padam ${parent.name}`}
                              className="w-7 h-8 pr-1 flex items-center justify-center text-on-surface-variant hover:text-error"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {parentsList.length < MAX_PARENTS ? (
                    <form
                      onSubmit={handleCreateParent}
                      className="flex items-center gap-2 pt-1"
                    >
                      <input
                        type="text"
                        value={newParentName}
                        maxLength={MAX_PROFILE_NAME_LENGTH}
                        onChange={(e) => setNewParentName(e.target.value)}
                        placeholder={`Tambah ibu/bapa (${parentsList.length}/${MAX_PARENTS})...`}
                        className="flex-1 min-w-0 h-10 px-3 rounded-lg bg-surface border border-outline-variant text-xs text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!newParentName.trim()}
                        className="min-h-[40px] px-3 rounded-lg bg-surface-container-low border border-outline-variant text-xs font-semibold text-primary hover:bg-surface-container disabled:opacity-50 inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Tambah</span>
                      </button>
                    </form>
                  ) : (
                    <p className="text-xs text-on-surface-variant">
                      Had maksimum {MAX_PARENTS} ibu bapa telah dicapai.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => onSelectRole('parent')}
                  className="w-full min-h-[52px] px-4 rounded-xl bg-primary text-on-primary font-semibold text-base flex items-center justify-center gap-2 hover:bg-primary-container active:scale-[0.98] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>Masuk sebagai {selectedParent.name}</span>
                </button>
                <p className="text-[11px] text-center text-on-surface-variant">
                  {hasParentPassword
                    ? 'Dilindungi kata laluan ibu/bapa'
                    : 'Anda akan diminta menetapkan kata laluan ibu/bapa'}
                </p>
              </div>
            </article>
          </section>
        </div>

        <footer className="pt-4 border-t border-outline-variant/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs text-on-surface-variant">
              {isCloudSynced
                ? `Akaun Google: ${userDisplayName || userEmail || 'Log Masuk'}`
                : 'SemakHarian · Simpanan tempatan'}
            </p>
            {isCloudSynced && onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Log Keluar</span>
              </button>
            )}
            {!isCloudSynced && onSignInGoogle && (
              <button
                type="button"
                disabled={authLoading}
                onClick={onSignInGoogle}
                className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-lg bg-primary-fixed text-on-primary-fixed text-xs font-semibold hover:brightness-95 transition-all disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {authLoading ? 'Sedang log masuk...' : 'Log Masuk Google'}
                </span>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tetapkan semula contoh</span>
          </button>
        </footer>
      </main>
    </div>
  );
}
