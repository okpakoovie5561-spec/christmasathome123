import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import {
  FAMILY_MEMBERS,
  OPINION_LIMITS,
  type FamilyMemberId,
  type OpinionQuestionId,
  type OpinionRecord,
} from '../types/family';
import {
  APP_CHOICES,
  OPINION_QUESTIONS,
  clampGraphemes,
  clearOpinionDraft,
  countGraphemes,
  createEmptyRanking,
  isOpinionAnswered,
  loadOpinionDraft,
  normalizeRanking,
  sanitizeDigitsOnly,
  saveOpinionDraft,
  type OpinionDraft,
} from '../logic/opinions';
import { AppLogoMark } from './AppLogoIcons';
import { MemberPortrait } from './MemberPortrait';
import { RankingControl } from './RankingControl';
import { StorybookButton } from './StorybookButton';

interface OpinionHubViewProps {
  opinions: OpinionRecord[];
  activeMemberId: FamilyMemberId | '';
  ownerUid: string;
  onSaveOpinion: (params: {
    respondentMemberId: FamilyMemberId;
    respondentUid: string;
    targetMemberId: FamilyMemberId;
    questionId: OpinionQuestionId;
    textValue: string;
    numberValue: string;
    appId: string;
    rankingOrder: (FamilyMemberId | '')[];
  }) => Promise<void>;
}

export function OpinionHubView({
  opinions,
  activeMemberId,
  ownerUid,
  onSaveOpinion,
}: OpinionHubViewProps) {
  const [targetMemberId, setTargetMemberId] = useState<FamilyMemberId | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);

  const [textValue, setTextValue] = useState('');
  const [numberValue, setNumberValue] = useState('');
  const [appId, setAppId] = useState('');
  const [rankingOrder, setRankingOrder] = useState<(FamilyMemberId | '')[]>(createEmptyRanking);

  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Exclude the currently authenticated family member
  const targetMembers = useMemo(
    () => FAMILY_MEMBERS.filter((m) => m.id !== activeMemberId),
    [activeMemberId],
  );

  const currentQuestion = OPINION_QUESTIONS[currentIdx];

  const getSavedRecord = (targetId: FamilyMemberId, qId: OpinionQuestionId) =>
    opinions.find(
      (item) =>
        item.respondentMemberId === activeMemberId &&
        item.targetMemberId === targetId &&
        item.questionId === qId,
    );

  const getEffectiveDraft = (
    targetId: FamilyMemberId,
    qId: OpinionQuestionId,
  ): OpinionDraft | undefined => {
    if (!activeMemberId) return undefined;
    const localDraft = loadOpinionDraft(activeMemberId, targetId, qId);
    if (localDraft) return localDraft;
    const saved = getSavedRecord(targetId, qId);
    if (!saved) return undefined;
    return {
      textValue: saved.textValue,
      numberValue: saved.numberValue,
      appId: saved.appId,
      rankingOrder: normalizeRanking(saved.rankingOrder),
    };
  };

  const lastSelectionKeyRef = useRef<string>('');

  useEffect(() => {
    if (!activeMemberId || !targetMemberId) return;
    const selectionKey = `${activeMemberId}_${targetMemberId}_${currentQuestion.id}`;
    const changedSelection = lastSelectionKeyRef.current !== selectionKey;
    lastSelectionKeyRef.current = selectionKey;

    const localDraft = loadOpinionDraft(activeMemberId, targetMemberId, currentQuestion.id);
    if (localDraft) {
      if (changedSelection) {
        setTextValue(localDraft.textValue);
        setNumberValue(localDraft.numberValue);
        setAppId(localDraft.appId);
        setRankingOrder(localDraft.rankingOrder);
      }
    } else {
      const saved = getSavedRecord(targetMemberId, currentQuestion.id);
      setTextValue(saved?.textValue ?? '');
      setNumberValue(saved?.numberValue ?? '');
      setAppId(saved?.appId ?? '');
      setRankingOrder(normalizeRanking(saved?.rankingOrder));
    }

    if (changedSelection) {
      setSavedFlash(false);
      setError(null);
    }
  }, [activeMemberId, targetMemberId, currentQuestion.id, opinions]);

  const persistLocalDraft = (next: OpinionDraft) => {
    if (!activeMemberId || !targetMemberId) return;
    saveOpinionDraft(activeMemberId, targetMemberId, currentQuestion.id, next);
  };

  const handleTextChange = (raw: string) => {
    const clamped = clampGraphemes(raw, OPINION_LIMITS.MAX_GRAPHEMES);
    setTextValue(clamped);
    setSavedFlash(false);
    persistLocalDraft({ textValue: clamped, numberValue, appId, rankingOrder });
  };

  const handleNumberChange = (raw: string) => {
    const clean = sanitizeDigitsOnly(raw);
    setNumberValue(clean);
    setSavedFlash(false);
    persistLocalDraft({ textValue, numberValue: clean, appId, rankingOrder });
  };

  const handleAppSelect = (nextAppId: string) => {
    setAppId(nextAppId);
    setSavedFlash(false);
    persistLocalDraft({ textValue, numberValue, appId: nextAppId, rankingOrder });
  };

  const handleRankingChange = (nextRanking: (FamilyMemberId | '')[]) => {
    const safe = normalizeRanking(nextRanking);
    setRankingOrder(safe);
    setSavedFlash(false);
    persistLocalDraft({ textValue, numberValue, appId, rankingOrder: safe });
  };

  const isCurrentAnswerValid = isOpinionAnswered(currentQuestion, {
    textValue,
    numberValue,
    appId,
    rankingOrder,
  });

  const handleSave = async () => {
    if (!activeMemberId || !targetMemberId || !isCurrentAnswerValid) return;
    setSaving(true);
    setError(null);
    setSavedFlash(false);
    try {
      await onSaveOpinion({
        respondentMemberId: activeMemberId,
        respondentUid: ownerUid,
        targetMemberId,
        questionId: currentQuestion.id,
        textValue,
        numberValue,
        appId,
        rankingOrder,
      });
      clearOpinionDraft(activeMemberId, targetMemberId, currentQuestion.id);
      setSavedFlash(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save.');
    } finally {
      setSaving(false);
    }
  };

  // Step 1: Select one of the other four family members
  if (!targetMemberId) {
    return (
      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-10 pb-20 sm:py-16 animate-page-enter">
        <div className="surface-storybook rounded-[2.2rem] p-6 sm:p-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {targetMembers.map((member, index) => {
              const answeredCount = OPINION_QUESTIONS.filter((q) =>
                isOpinionAnswered(q, getEffectiveDraft(member.id, q.id)),
              ).length;
              const isAllDone = answeredCount === OPINION_QUESTIONS.length;
              const progressRatio = answeredCount / OPINION_QUESTIONS.length;

              return (
                <button
                  key={member.id}
                  type="button"
                  style={{ animationDelay: `${index * 55}ms` }}
                  onClick={() => {
                    setTargetMemberId(member.id);
                    setCurrentIdx(0);
                  }}
                  className="btn-sb-card animate-rise rounded-[1.8rem] p-6 flex flex-col items-center gap-4 group"
                >
                  <MemberPortrait
                    name={member.name}
                    photoPath={member.photoPath}
                    size="xl"
                    highlighted={isAllDone}
                    className="group-hover:scale-[1.04]"
                  />
                  <span className="font-body text-3xl text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)]">
                    {member.name}
                  </span>

                  <div className="w-full space-y-1.5 mt-auto">
                    <div className="w-full h-2 rounded-full bg-black/55 border border-white/10 overflow-hidden shadow-inner">
                      <div
                        className="h-full bg-gradient-to-r from-[#c41624] to-[#ff4d5c] transition-transform duration-300 origin-left"
                        style={{ transform: `scaleX(${progressRatio})` }}
                      />
                    </div>
                    <div className="text-xs text-[#c0aeb0] tabular-nums">
                      {answeredCount}/{OPINION_QUESTIONS.length}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  const targetMember = FAMILY_MEMBERS.find((m) => m.id === targetMemberId)!;
  const graphemeCount = countGraphemes(textValue);

  const completedTotal = OPINION_QUESTIONS.filter((q) =>
    q.id === currentQuestion.id
      ? isOpinionAnswered(q, { textValue, numberValue, appId, rankingOrder })
      : isOpinionAnswered(q, getEffectiveDraft(targetMemberId, q.id)),
  ).length;

  return (
    <section className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 pt-8 pb-20 sm:py-14 animate-page-enter">
      {/* Header row with sculpted Back jewel & active target medallion */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <button
          type="button"
          aria-label="Back"
          onClick={() => setTargetMemberId(null)}
          className="btn-sb-icon w-11 h-11 shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 min-w-0">
          <MemberPortrait
            name={targetMember.name}
            photoPath={targetMember.photoPath}
            size="sm"
            highlighted
          />
          <span className="font-body text-2xl sm:text-3xl text-white truncate drop-shadow-[0_4px_12px_rgba(232,44,59,0.4)]">
            {targetMember.name}
          </span>
        </div>

        <span className="text-sm text-[#c0aeb0] tabular-nums shrink-0">
          {completedTotal}/{OPINION_QUESTIONS.length}
        </span>
      </div>

      {/* Duolingo-style glossy progress track */}
      <div className="w-full h-3 rounded-full bg-black/60 border border-white/15 p-[2px] mb-5 shadow-inner overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#9e0f1c] via-[#e82c3b] to-[#ff727d] shadow-[0_0_16px_rgba(232,44,59,0.75)] transition-transform duration-300 origin-left"
          style={{ transform: `scaleX(${Math.max(0.06, completedTotal / OPINION_QUESTIONS.length)})` }}
        />
      </div>

      {/* 11 tactile 3D numbered game buttons */}
      <div
        role="tablist"
        aria-label="11"
        className="grid grid-cols-6 sm:grid-cols-11 gap-2 mb-7"
      >
        {OPINION_QUESTIONS.map((q, idx) => {
          const isCurrent = idx === currentIdx;
          const isDone =
            q.id === currentQuestion.id
              ? isOpinionAnswered(q, { textValue, numberValue, appId, rankingOrder })
              : isOpinionAnswered(q, getEffectiveDraft(targetMemberId, q.id));

          return (
            <button
              key={q.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              onClick={() => setCurrentIdx(idx)}
              className={`btn-sb min-h-[44px] rounded-2xl font-body text-lg tabular-nums ${
                isCurrent
                  ? 'btn-sb-selected'
                  : isDone
                    ? 'btn-sb-complete'
                    : 'btn-sb-secondary'
              }`}
            >
              <span className="relative z-10">{q.number}</span>
            </button>
          );
        })}
      </div>

      {/* Central Duolingo-style luxury storybook question stage */}
      <article
        key={currentQuestion.id}
        className="animate-wrapped-slide surface-storybook rounded-[2.2rem] p-6 sm:p-10"
      >
        <div className="text-center mb-8">
          <h1 className="font-heading text-[clamp(2.1rem,5.2vw,3.3rem)] leading-tight text-white mb-4 drop-shadow-[0_6px_22px_rgba(232,44,59,0.42)]">
            {currentQuestion.title}
          </h1>
          <p className="text-lg sm:text-xl leading-relaxed text-[#efe7e7] max-w-xl mx-auto">
            {currentQuestion.prompt}
          </p>
        </div>

        {/* Interactive answer area */}
        <div className="mb-8">
          {currentQuestion.type === 'text' && (
            <div>
              <textarea
                value={textValue}
                rows={3}
                aria-label={currentQuestion.title}
                placeholder={currentQuestion.prompt}
                onChange={(e) => handleTextChange(e.target.value)}
                className="input-storybook w-full rounded-[1.5rem] px-5 py-4 text-base sm:text-lg text-white placeholder:text-white/32 resize-none"
              />
              <div
                className={`mt-2 text-right text-xs tabular-nums ${
                  graphemeCount >= OPINION_LIMITS.MAX_GRAPHEMES
                    ? 'text-[#ff4d5c]'
                    : 'text-[#c0aeb0]'
                }`}
              >
                {graphemeCount}/{OPINION_LIMITS.MAX_GRAPHEMES}
              </div>
            </div>
          )}

          {currentQuestion.type === 'app' && (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3.5">
              {APP_CHOICES.map((app) => {
                const selected = appId === app.id;
                return (
                  <button
                    key={app.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleAppSelect(app.id)}
                    className={`btn-sb rounded-[1.45rem] p-3.5 flex flex-col items-center gap-2.5 ${
                      selected ? 'btn-sb-selected' : 'btn-sb-secondary'
                    }`}
                  >
                    <div
                      className="relative z-10 w-12 h-12 rounded-2xl flex items-center justify-center shadow-[0_6px_16px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.35)]"
                      style={{ background: app.bg }}
                    >
                      <AppLogoMark appId={app.id} />
                    </div>
                    <span className="relative z-10 text-xs sm:text-sm text-white truncate max-w-full">
                      {app.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {currentQuestion.type === 'ranking' && (
            <RankingControl ranking={rankingOrder} onChange={handleRankingChange} />
          )}

          {currentQuestion.type === 'text_and_number' && (
            <div className="space-y-4">
              <div>
                <textarea
                  value={textValue}
                  rows={2}
                  aria-label={currentQuestion.title}
                  placeholder={currentQuestion.prompt}
                  onChange={(e) => handleTextChange(e.target.value)}
                  className="input-storybook w-full rounded-[1.5rem] px-5 py-4 text-base sm:text-lg text-white placeholder:text-white/32 resize-none"
                />
                <div
                  className={`mt-1.5 text-right text-xs tabular-nums ${
                    graphemeCount >= OPINION_LIMITS.MAX_GRAPHEMES
                      ? 'text-[#ff4d5c]'
                      : 'text-[#c0aeb0]'
                  }`}
                >
                  {graphemeCount}/{OPINION_LIMITS.MAX_GRAPHEMES}
                </div>
              </div>

              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={numberValue}
                aria-label="0"
                placeholder="0"
                onChange={(e) => handleNumberChange(e.target.value)}
                className="input-storybook w-full min-h-[58px] rounded-[1.5rem] px-5 py-3 text-xl tabular-nums text-white placeholder:text-white/32"
              />
            </div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 px-4 py-3 rounded-2xl border border-[#e82c3b]/70 bg-[#c41624]/25 text-sm text-white text-center"
          >
            {error}
          </div>
        )}

        {/* Tactile 3D Save button */}
        <StorybookButton
          type="button"
          variant={!isCurrentAnswerValid ? 'disabled' : savedFlash ? 'selected' : 'primary'}
          fullWidth
          idleGlow={isCurrentAnswerValid && !savedFlash}
          shimmer={isCurrentAnswerValid && !savedFlash && !saving}
          disabled={saving || !isCurrentAnswerValid}
          onClick={handleSave}
          className="min-h-[60px] rounded-[1.45rem] text-lg sm:text-xl"
        >
          {savedFlash && (
            <span className="btn-sb-icon-well w-8 h-8 shrink-0">
              <Check className="w-4 h-4 animate-select-pop" />
            </span>
          )}
          <span>Save</span>
        </StorybookButton>
      </article>
    </section>
  );
}
