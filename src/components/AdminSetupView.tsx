import { useState } from 'react';
import { Eye, EyeOff, Lock, Plus, Trash2, Unlock } from 'lucide-react';
import {
  SCHEMA_LIMITS,
  type FamilyMemberId,
  type FamilyMemberRecord,
  type LiveSessionRecord,
  type QuestionKind,
  type QuestionRecord,
  type VotingCategoryRecord,
} from '../types/family';
import { MemberPortrait } from './MemberPortrait';
import { StorybookButton } from './StorybookButton';

interface AdminSetupViewProps {
  adminUid: string;
  members: FamilyMemberRecord[];
  questions: QuestionRecord[];
  categories: VotingCategoryRecord[];
  liveSession: LiveSessionRecord | null;
  onInitMembers: () => Promise<void>;
  onReleaseMember: (memberId: FamilyMemberId, ownerUid: string) => Promise<void>;
  onCreateQuestion: (params: {
    prompt: string;
    kind: QuestionKind;
    options: string[];
    sortOrder: number;
    createdBy: string;
  }) => Promise<string>;
  onToggleQuestion: (id: string, isActive: boolean) => Promise<void>;
  onDeleteQuestion: (id: string) => Promise<void>;
  onCreateCategory: (params: {
    title: string;
    sortOrder: number;
    createdBy: string;
  }) => Promise<string>;
  onUpdateCategory: (
    id: string,
    updates: Partial<Pick<VotingCategoryRecord, 'isOpen' | 'isRevealed'>>,
  ) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
  onUpdateSession: (params: {
    wrappedUnlocked: boolean;
    currentSlideIndex: number;
    isSyncActive: boolean;
  }) => Promise<void>;
}

const QUESTION_KINDS: { id: QuestionKind; label: string }[] = [
  { id: 'text', label: 'Text' },
  { id: 'single', label: 'Single' },
  { id: 'multi', label: 'Multi' },
  { id: 'member', label: 'Member' },
];

export function AdminSetupView({
  adminUid,
  members,
  questions,
  categories,
  liveSession,
  onInitMembers,
  onReleaseMember,
  onCreateQuestion,
  onToggleQuestion,
  onDeleteQuestion,
  onCreateCategory,
  onUpdateCategory,
  onDeleteCategory,
  onUpdateSession,
}: AdminSetupViewProps) {
  const [prompt, setPrompt] = useState('');
  const [kind, setKind] = useState<QuestionKind>('text');
  const [optionsText, setOptionsText] = useState('');
  const [categoryTitle, setCategoryTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wrappedUnlocked = Boolean(liveSession?.wrappedUnlocked);
  const isSyncActive = Boolean(liveSession?.isSyncActive);
  const currentSlideIndex = liveSession?.currentSlideIndex ?? 0;

  const runAction = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddQuestion = async () => {
    const clean = prompt.trim();
    if (!clean) return;
    const options =
      kind === 'single' || kind === 'multi'
        ? optionsText
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean)
            .slice(0, SCHEMA_LIMITS.OPTIONS_MAX)
        : [];
    await runAction(async () => {
      await onCreateQuestion({
        prompt: clean,
        kind,
        options,
        sortOrder: questions.length,
        createdBy: adminUid,
      });
      setPrompt('');
      setOptionsText('');
    });
  };

  const handleAddCategory = async () => {
    const clean = categoryTitle.trim();
    if (!clean) return;
    await runAction(async () => {
      await onCreateCategory({
        title: clean,
        sortOrder: categories.length,
        createdBy: adminUid,
      });
      setCategoryTitle('');
    });
  };

  return (
    <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-10 pb-20 sm:py-14 space-y-8 animate-rise">
      {/* Header panel */}
      <div className="surface-storybook rounded-[2rem] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-5 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -left-12 w-64 h-40 rounded-full bg-[radial-gradient(ellipse,rgba(232,44,59,0.28)_0%,transparent_72%)] blur-2xl"
        />
        <h1 className="relative z-10 font-heading text-[clamp(2.4rem,5vw,3.75rem)] leading-none text-white drop-shadow-[0_6px_24px_rgba(200,22,36,0.45)]">
          Setup
        </h1>
        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <StorybookButton
            type="button"
            variant={wrappedUnlocked ? 'primary' : 'secondary'}
            disabled={busy}
            onClick={() =>
              runAction(() =>
                onUpdateSession({
                  wrappedUnlocked: !wrappedUnlocked,
                  currentSlideIndex,
                  isSyncActive,
                }),
              )
            }
            className="min-h-[46px] px-5 text-sm"
          >
            {wrappedUnlocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            Wrapped: {wrappedUnlocked ? 'Open' : 'Locked'}
          </StorybookButton>

          <StorybookButton
            type="button"
            variant={isSyncActive ? 'selected' : 'garnet'}
            disabled={busy}
            onClick={() =>
              runAction(() =>
                onUpdateSession({
                  wrappedUnlocked,
                  currentSlideIndex,
                  isSyncActive: !isSyncActive,
                }),
              )
            }
            className="min-h-[46px] px-5 text-sm"
          >
            Sync: {isSyncActive ? 'On' : 'Off'}
          </StorybookButton>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="px-5 py-3.5 rounded-2xl border border-[#ff6b78]/65 bg-gradient-to-r from-[#5e0d17]/85 to-[#2b060b]/90 text-sm text-white shadow-[0_0_24px_rgba(232,44,59,0.28)]"
        >
          {error}
        </div>
      )}

      {/* Family slots */}
      <div className="surface-storybook rounded-[2rem] p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4 mb-6">
          <h2 className="font-heading text-3xl text-white">Family</h2>
          <StorybookButton
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => runAction(onInitMembers)}
            className="min-h-[42px] px-5 text-xs sm:text-sm"
          >
            Sync
          </StorybookButton>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {members.map((member) => (
            <div
              key={member.id}
              className="rounded-[1.5rem] border border-white/15 bg-gradient-to-b from-[#24080e]/86 to-[#0b0305]/94 p-4 flex flex-col items-center gap-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_12px_28px_rgba(0,0,0,0.52)]"
            >
              <MemberPortrait
                name={member.name}
                photoPath={member.photoPath}
                size="md"
                highlighted={Boolean(member.ownerUid)}
              />
              <span className="font-body text-2xl text-white leading-none">{member.name}</span>
              <span className="text-xs text-[#ccb8ba]">
                {member.ownerUid ? 'Saved' : 'Open'}
              </span>
              {member.ownerUid && (
                <StorybookButton
                  type="button"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => runAction(() => onReleaseMember(member.id, member.ownerUid))}
                  className="min-h-[38px] px-4 py-1.5 text-xs mt-auto"
                >
                  Reset
                </StorybookButton>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Questions manager */}
      <div className="surface-storybook rounded-[2rem] p-6 sm:p-8 space-y-6">
        <h2 className="font-heading text-3xl text-white">Questions</h2>

        <div className="space-y-4">
          <input
            type="text"
            value={prompt}
            maxLength={SCHEMA_LIMITS.PROMPT_MAX}
            onChange={(e) => setPrompt(e.target.value)}
            aria-label="Question"
            className="input-storybook w-full min-h-[50px] rounded-2xl px-4 py-2.5 text-base text-white placeholder:text-[#9c8488]"
          />

          <div className="flex flex-wrap items-center gap-2.5">
            {QUESTION_KINDS.map((item) => (
              <StorybookButton
                key={item.id}
                type="button"
                variant={kind === item.id ? 'selected' : 'secondary'}
                onClick={() => setKind(item.id)}
                className="min-h-[42px] px-5 py-2 text-sm"
              >
                {item.label}
              </StorybookButton>
            ))}
          </div>

          {(kind === 'single' || kind === 'multi') && (
            <textarea
              value={optionsText}
              onChange={(e) => setOptionsText(e.target.value)}
              rows={3}
              aria-label="Options"
              className="input-storybook w-full rounded-2xl px-4 py-3 text-sm text-white placeholder:text-[#9c8488]"
            />
          )}

          <StorybookButton
            type="button"
            variant="primary"
            disabled={busy || !prompt.trim()}
            onClick={handleAddQuestion}
            className="min-h-[46px] px-7 text-sm"
          >
            <Plus className="w-4 h-4" />
            Add
          </StorybookButton>
        </div>

        <div className="space-y-2.5">
          {questions.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-2xl border border-white/12 bg-black/38 px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-base text-white break-words">{q.prompt}</div>
                <div className="text-xs text-[#c7b2b5] tabular-nums mt-0.5">
                  {idx + 1} · {q.kind}
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <StorybookButton
                  type="button"
                  variant={q.isActive ? 'complete' : 'secondary'}
                  disabled={busy}
                  onClick={() => runAction(() => onToggleQuestion(q.id, !q.isActive))}
                  className="min-h-[40px] px-4 py-1.5 text-xs"
                >
                  {q.isActive ? 'Open' : 'Hidden'}
                </StorybookButton>
                <button
                  type="button"
                  disabled={busy}
                  aria-label="Delete"
                  onClick={() => runAction(() => onDeleteQuestion(q.id))}
                  className="btn-sb-icon w-10 h-10 shrink-0 disabled:opacity-40"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Voting categories manager */}
      <div className="surface-storybook rounded-[2rem] p-6 sm:p-8 space-y-6">
        <h2 className="font-heading text-3xl text-white">Voting</h2>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={categoryTitle}
            maxLength={SCHEMA_LIMITS.CATEGORY_TITLE_MAX}
            onChange={(e) => setCategoryTitle(e.target.value)}
            aria-label="Voting"
            className="input-storybook flex-1 min-h-[50px] rounded-2xl px-4 py-2.5 text-base text-white placeholder:text-[#9c8488]"
          />
          <StorybookButton
            type="button"
            variant="primary"
            disabled={busy || !categoryTitle.trim()}
            onClick={handleAddCategory}
            className="min-h-[50px] px-7 text-sm whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add
          </StorybookButton>
        </div>

        <div className="space-y-2.5">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="rounded-2xl border border-white/12 bg-black/38 px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <span className="text-base text-white break-words">{cat.title}</span>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <StorybookButton
                  type="button"
                  variant={cat.isOpen ? 'complete' : 'secondary'}
                  disabled={busy}
                  onClick={() =>
                    runAction(() => onUpdateCategory(cat.id, { isOpen: !cat.isOpen }))
                  }
                  className="min-h-[40px] px-4 py-1.5 text-xs"
                >
                  {cat.isOpen ? 'Open' : 'Closed'}
                </StorybookButton>
                <StorybookButton
                  type="button"
                  variant={cat.isRevealed ? 'garnet' : 'secondary'}
                  disabled={busy}
                  onClick={() =>
                    runAction(() => onUpdateCategory(cat.id, { isRevealed: !cat.isRevealed }))
                  }
                  className="min-h-[40px] px-4 py-1.5 text-xs"
                >
                  {cat.isRevealed ? (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      Reveal
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      Hide
                    </>
                  )}
                </StorybookButton>
                <button
                  type="button"
                  disabled={busy}
                  aria-label="Delete"
                  onClick={() => runAction(() => onDeleteCategory(cat.id))}
                  className="btn-sb-icon w-10 h-10 shrink-0 disabled:opacity-40"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
