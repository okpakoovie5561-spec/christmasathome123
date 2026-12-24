import { useEffect, useState } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  FAMILY_MEMBERS,
  SCHEMA_LIMITS,
  type AppView,
  type FamilyMemberId,
  type QuestionRecord,
  type ResponseRecord,
} from '../types/family';
import { isResponseAnswered } from '../logic/questionnaire';
import { MemberPortrait } from './MemberPortrait';

interface QuestionnaireViewProps {
  questions: QuestionRecord[];
  responses: ResponseRecord[];
  activeMemberId: FamilyMemberId | '';
  ownerUid: string;
  isAdmin: boolean;
  onSaveResponse: (params: {
    questionId: string;
    memberId: FamilyMemberId;
    ownerUid: string;
    textValue: string;
    selectedOptions: string[];
    selectedMemberId: FamilyMemberId | '';
    existingCreatedAt?: boolean;
  }) => Promise<void>;
  onNavigate: (view: AppView) => void;
}

export function QuestionnaireView({
  questions,
  responses,
  activeMemberId,
  ownerUid,
  isAdmin,
  onSaveResponse,
  onNavigate,
}: QuestionnaireViewProps) {
  const activeQuestions = questions.filter((q) => q.isActive);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [textValue, setTextValue] = useState('');
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<FamilyMemberId | ''>('');
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const safeIndex = Math.min(currentIndex, Math.max(0, activeQuestions.length - 1));
  const currentQuestion = activeQuestions[safeIndex];
  const existingResponse =
    currentQuestion && activeMemberId
      ? responses.find(
          (r) => r.questionId === currentQuestion.id && r.memberId === activeMemberId,
        )
      : undefined;

  useEffect(() => {
    setTextValue(existingResponse?.textValue ?? '');
    setSelectedOptions(existingResponse?.selectedOptions ?? []);
    setSelectedMemberId(existingResponse?.selectedMemberId ?? '');
    setSavedFlag(false);
    setError(null);
  }, [currentQuestion?.id, existingResponse?.updatedAt?.toMillis()]);

  if (activeQuestions.length === 0) {
    return (
      <section className="mx-auto max-w-2xl px-4 sm:px-6 py-16 text-center animate-rise">
        <div className="rounded-2xl border border-white/12 bg-[#140d0e] p-10">
          <h1 className="font-heading text-4xl text-white mb-6">Questions</h1>
          <p className="text-sm text-[#b0a3a3] tabular-nums mb-6">0 / 0</p>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('setup')}
              className="min-h-[44px] px-6 rounded-lg bg-[#c81d25] hover:bg-[#e02831] text-white text-sm transition-colors"
            >
              Setup
            </button>
          )}
        </div>
      </section>
    );
  }

  const toggleOption = (option: string) => {
    if (!currentQuestion) return;
    setSavedFlag(false);
    if (currentQuestion.kind === 'single') {
      setSelectedOptions([option]);
    } else {
      setSelectedOptions((prev) =>
        prev.includes(option) ? prev.filter((item) => item !== option) : [...prev, option],
      );
    }
  };

  const handleSave = async () => {
    if (!currentQuestion || !activeMemberId) return;
    setSaving(true);
    setError(null);
    setSavedFlag(false);
    try {
      await onSaveResponse({
        questionId: currentQuestion.id,
        memberId: activeMemberId,
        ownerUid,
        textValue,
        selectedOptions,
        selectedMemberId,
        existingCreatedAt: Boolean(existingResponse),
      });
      setSavedFlag(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save.');
    } finally {
      setSaving(false);
    }
  };

  const answeredCount = activeMemberId
    ? activeQuestions.filter((q) =>
        isResponseAnswered(
          q,
          responses.find((r) => r.questionId === q.id && r.memberId === activeMemberId),
        ),
      ).length
    : 0;

  return (
    <section className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 animate-rise">
      <div className="mb-8 flex items-end justify-between gap-4 border-b border-white/12 pb-5">
        <h1 className="font-heading text-[clamp(2.25rem,5vw,3.5rem)] leading-tight text-white">
          Questions
        </h1>
        <div className="text-sm text-[#b0a3a3] tabular-nums whitespace-nowrap">
          {safeIndex + 1} / {activeQuestions.length}
          <span aria-hidden="true" className="mx-2">·</span>
          {answeredCount} Saved
        </div>
      </div>

      <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden mb-8">
        <div
          className="h-full bg-[#c81d25] transition-transform duration-300 origin-left"
          style={{
            transform: `scaleX(${activeQuestions.length ? (safeIndex + 1) / activeQuestions.length : 0})`,
          }}
        />
      </div>

      <article className="rounded-2xl border border-white/12 bg-[#140d0e] p-6 sm:p-10 mb-6">
        <h2 className="font-heading text-2xl sm:text-4xl leading-snug text-white mb-8">
          {currentQuestion.prompt}
        </h2>

        {currentQuestion.kind === 'text' && (
          <div>
            <textarea
              value={textValue}
              maxLength={SCHEMA_LIMITS.TEXT_ANSWER_MAX}
              onChange={(e) => {
                setTextValue(e.target.value);
                setSavedFlag(false);
              }}
              rows={4}
              aria-label={currentQuestion.prompt}
              className="w-full rounded-xl border border-white/15 bg-[#090606] px-4 py-3 text-base text-white focus:border-[#c81d25] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c81d25] resize-y"
            />
            <div className="mt-2 text-right text-xs text-[#b0a3a3] tabular-nums">
              {textValue.length} / {SCHEMA_LIMITS.TEXT_ANSWER_MAX}
            </div>
          </div>
        )}

        {(currentQuestion.kind === 'single' || currentQuestion.kind === 'multi') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQuestion.options.map((option) => {
              const selected = selectedOptions.includes(option);
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => toggleOption(option)}
                  className={`min-h-[48px] px-4 py-3 rounded-xl border text-left text-base flex items-center justify-between gap-3 transition-colors ${
                    selected
                      ? 'border-[#c81d25] bg-[#c81d25]/20 text-white'
                      : 'border-white/15 bg-[#090606] text-[#dfd8d8] hover:border-white/35'
                  }`}
                >
                  <span>{option}</span>
                  {selected && <Check className="w-4 h-4 shrink-0 text-white" />}
                </button>
              );
            })}
          </div>
        )}

        {currentQuestion.kind === 'member' && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {FAMILY_MEMBERS.map((member) => {
              const selected = selectedMemberId === member.id;
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => {
                    setSelectedMemberId(member.id);
                    setSavedFlag(false);
                  }}
                  className={`p-3 rounded-xl border flex flex-col items-center gap-2 transition-colors ${
                    selected
                      ? 'border-[#c81d25] bg-[#c81d25]/20'
                      : 'border-white/15 bg-[#090606] hover:border-white/35'
                  }`}
                >
                  <MemberPortrait
                    name={member.name}
                    photoPath={member.photoPath}
                    size="sm"
                    highlighted={selected}
                  />
                  <span className="text-sm text-white">{member.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-5 px-4 py-3 rounded-xl border border-[#c81d25]/60 bg-[#c81d25]/15 text-sm text-white"
          >
            {error}
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              className="min-h-[44px] px-4 rounded-lg border border-white/15 text-sm text-white disabled:opacity-40 hover:border-white/35 transition-colors inline-flex items-center gap-1.5"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>
            <button
              type="button"
              disabled={safeIndex >= activeQuestions.length - 1}
              onClick={() =>
                setCurrentIndex((prev) => Math.min(activeQuestions.length - 1, prev + 1))
              }
              className="min-h-[44px] px-4 rounded-lg border border-white/15 text-sm text-white disabled:opacity-40 hover:border-white/35 transition-colors inline-flex items-center gap-1.5"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={saving || !activeMemberId}
            onClick={handleSave}
            className="min-h-[44px] px-7 rounded-lg bg-[#c81d25] hover:bg-[#e02831] disabled:opacity-50 text-white text-sm transition-colors inline-flex items-center gap-2"
          >
            {savedFlag ? (
              <>
                <Check className="w-4 h-4" />
                Saved
              </>
            ) : saving ? (
              'Saving...'
            ) : (
              'Save'
            )}
          </button>
        </div>
      </article>

      {/* Quick question index */}
      <div className="flex flex-wrap gap-2">
        {activeQuestions.map((q, index) => {
          const answered = activeMemberId
            ? isResponseAnswered(
                q,
                responses.find((r) => r.questionId === q.id && r.memberId === activeMemberId),
              )
            : false;
          const isCurrent = index === safeIndex;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => setCurrentIndex(index)}
              className={`min-w-[40px] min-h-[40px] px-3 rounded-lg text-sm tabular-nums transition-colors ${
                isCurrent
                  ? 'bg-[#c81d25] text-white'
                  : answered
                    ? 'bg-white/15 text-white hover:bg-white/25'
                    : 'border border-white/15 text-[#b0a3a3] hover:text-white hover:border-white/35'
              }`}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
    </section>
  );
}
