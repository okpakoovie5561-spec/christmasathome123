import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthProvider, useAuth } from './auth/AuthContext';
import {
  createQuestion,
  createVotingCategory,
  deleteQuestion,
  deleteVotingCategory,
  initializeFamilyMemberDocs,
  releaseFamilyMemberSlot,
  saveOpinion,
  subscribeLiveSession,
  subscribeOpinions,
  subscribePresence,
  subscribeQuestions,
  subscribeResponses,
  subscribeVotes,
  subscribeVotingCategories,
  subscribeWatchRoom,
  subscribeWatchVotes,
  updatePresence,
  updateQuestion,
  updateVotingCategory,
  upsertLiveSession,
} from './data/firestoreService';
import {
  APP_TITLE,
  type AppView,
  type LiveSessionRecord,
  type OpinionRecord,
  type PresenceRecord,
  type QuestionRecord,
  type ResponseRecord,
  type VoteRecord,
  type VotingCategoryRecord,
  type WatchRoomRecord,
  type WatchVoteRecord,
} from './types/family';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Snowfall } from './components/Snowfall';
import { OpeningScreen } from './components/OpeningScreen';
import { LandingPage } from './components/LandingPage';
import { TopNav } from './components/TopNav';
import { FamilyView } from './components/FamilyView';
import { OpinionHubView } from './components/OpinionHubView';
import { PersonalWrappedView } from './components/PersonalWrappedView';
import { WatchTogetherView } from './components/WatchTogetherView';
import { AdminSetupView } from './components/AdminSetupView';
import { ChristmasLightsBorder, FloatingOrnaments } from './components/ChristmasDecorations';

function toPresenceView(view: AppView): AppView {
  if (view === 'landing') return 'family';
  if (view === 'opinion') return 'questionnaire';
  return view;
}

function FamilyAppShell() {
  const {
    user,
    familyMembers,
    authReady,
    isSigningIn,
    isClaiming,
    isAdmin,
    hasFamilyAccess,
    activeMemberId,
    authError,
    signInWithMemberPassword,
    signOutUser,
    clearAuthError,
  } = useAuth();

  const [activeView, setActiveView] = useState<AppView>('landing');
  const [displayedView, setDisplayedView] = useState<AppView>('landing');
  const [transitionPhase, setTransitionPhase] = useState<'enter' | 'exit'>('enter');
  const transitionTimerRef = useRef<number | null>(null);

  const [questions, setQuestions] = useState<QuestionRecord[]>([]);
  const [responses, setResponses] = useState<ResponseRecord[]>([]);
  const [opinions, setOpinions] = useState<OpinionRecord[]>([]);
  const [categories, setCategories] = useState<VotingCategoryRecord[]>([]);
  const [votes, setVotes] = useState<VoteRecord[]>([]);
  const [presence, setPresence] = useState<PresenceRecord[]>([]);
  const [liveSession, setLiveSession] = useState<LiveSessionRecord | null>(null);
  const [watchRoom, setWatchRoom] = useState<WatchRoomRecord | null>(null);
  const [watchVotes, setWatchVotes] = useState<WatchVoteRecord[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);

  const uid = user?.uid ?? '';
  const isAuthenticated = Boolean(user);

  // Smooth exit/entrance transition between views
  const navigateTo = useCallback(
    (nextView: AppView) => {
      if (nextView === activeView) return;
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      setActiveView(nextView);

      if (transitionTimerRef.current) {
        window.clearTimeout(transitionTimerRef.current);
      }

      if (reduced) {
        setDisplayedView(nextView);
        setTransitionPhase('enter');
        return;
      }

      setTransitionPhase('exit');
      transitionTimerRef.current = window.setTimeout(() => {
        setDisplayedView(nextView);
        setTransitionPhase('enter');
        window.scrollTo({ top: 0, behavior: 'auto' });
      }, 220);
    },
    [activeView],
  );

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  // Subscribe to family Firestore collections strictly after auth + family access
  useEffect(() => {
    if (!authReady || !hasFamilyAccess || !uid) {
      setQuestions([]);
      setResponses([]);
      setOpinions([]);
      setCategories([]);
      setVotes([]);
      setPresence([]);
      setLiveSession(null);
      setWatchRoom(null);
      setWatchVotes([]);
      return;
    }

    const handleErr = (err: Error) => {
      setDataError(err.message);
    };

    const unsubQuestions = subscribeQuestions(setQuestions, handleErr);
    const unsubResponses = subscribeResponses(setResponses, handleErr);
    const unsubOpinions = subscribeOpinions(setOpinions, handleErr);
    const unsubCategories = subscribeVotingCategories(setCategories, handleErr);
    const unsubVotes = subscribeVotes(setVotes, handleErr);
    const unsubPresence = subscribePresence(setPresence, handleErr);
    const unsubSession = subscribeLiveSession(setLiveSession, handleErr);
    const unsubWatchRoom = subscribeWatchRoom(setWatchRoom, handleErr);
    const unsubWatchVotes = subscribeWatchVotes(setWatchVotes, handleErr);

    return () => {
      unsubQuestions();
      unsubResponses();
      unsubOpinions();
      unsubCategories();
      unsubVotes();
      unsubPresence();
      unsubSession();
      unsubWatchRoom();
      unsubWatchVotes();
    };
  }, [authReady, hasFamilyAccess, uid]);

  // Real-time presence sync (mapped to rule-valid enum values)
  useEffect(() => {
    if (!authReady || !hasFamilyAccess || !uid || !activeMemberId) return;

    const presenceView = toPresenceView(displayedView);
    void updatePresence({
      memberId: activeMemberId,
      ownerUid: uid,
      view: presenceView,
      isOnline: true,
    });

    const handleVisibility = () => {
      void updatePresence({
        memberId: activeMemberId,
        ownerUid: uid,
        view: presenceView,
        isOnline: document.visibilityState === 'visible',
      });
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [authReady, hasFamilyAccess, uid, activeMemberId, displayedView]);

  const handleUpdateSession = useCallback(
    async (params: {
      wrappedUnlocked: boolean;
      currentSlideIndex: number;
      isSyncActive: boolean;
    }) => {
      if (!uid || !isAdmin) return;
      await upsertLiveSession({
        hostUid: uid,
        ...params,
      });
    },
    [uid, isAdmin],
  );

  const handleSignOut = useCallback(async () => {
    if (uid && activeMemberId) {
      await updatePresence({
        memberId: activeMemberId,
        ownerUid: uid,
        view: toPresenceView(displayedView),
        isOnline: false,
      });
    }
    setActiveView('landing');
    setDisplayedView('landing');
    await signOutUser();
  }, [uid, activeMemberId, displayedView, signOutUser]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white px-6">
        <h1 className="font-heading text-4xl sm:text-5xl text-white tracking-wide drop-shadow-[0_8px_32px_rgba(232,44,59,0.5)]">
          {APP_TITLE}
        </h1>
      </div>
    );
  }

  // Show inline name + password login inside the Christmas website
  if (!isAuthenticated || (!activeMemberId && !(isAdmin && activeView === 'setup'))) {
    return (
      <>
        <Snowfall />
        <OpeningScreen
          members={familyMembers}
          isSigningIn={isSigningIn}
          isClaiming={isClaiming}
          error={authError}
          onLogin={signInWithMemberPassword}
          onClearError={clearAuthError}
        />
      </>
    );
  }

  const effectiveView: AppView =
    displayedView === 'setup' && !isAdmin ? 'landing' : displayedView;
  const pageAnimClass = transitionPhase === 'exit' ? 'animate-page-exit' : 'animate-page-enter';

  return (
    <div className="relative min-h-screen text-white overflow-x-hidden">
      <div aria-hidden="true" className="christmas-grain pointer-events-none fixed inset-0 z-0" />
      <Snowfall />

      {effectiveView !== 'landing' &&
        effectiveView !== 'wrapped' &&
        effectiveView !== 'watch' && (
          <>
            <FloatingOrnaments />
            <ChristmasLightsBorder />
            <TopNav
            activeView={effectiveView}
            onNavigate={navigateTo}
            isAdmin={isAdmin}
            onSignOut={handleSignOut}
          />
        </>
      )}

      <main className={`relative z-10 ${pageAnimClass}`}>
        {dataError && (
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-6">
            <div
              role="alert"
              className="px-5 py-3.5 rounded-2xl border border-[#ff6b78]/65 bg-gradient-to-r from-[#5e0d17]/85 to-[#2b060b]/90 text-sm text-white break-words shadow-[0_0_24px_rgba(232,44,59,0.28)]"
            >
              {dataError}
            </div>
          </div>
        )}

        {effectiveView === 'landing' && (
          <LandingPage
            activeMemberId={activeMemberId}
            isAdmin={isAdmin}
            onNavigate={navigateTo}
            onSignOut={handleSignOut}
          />
        )}

        {effectiveView === 'family' && (
          <FamilyView
            members={familyMembers}
            activeMemberId={activeMemberId}
            questions={questions}
            responses={responses}
            categories={categories}
            presence={presence}
            wrappedUnlocked={Boolean(liveSession?.wrappedUnlocked) || isAdmin}
            onNavigate={navigateTo}
          />
        )}

        {(effectiveView === 'opinion' ||
          effectiveView === 'questionnaire' ||
          effectiveView === 'voting') && (
          <OpinionHubView
            opinions={opinions}
            activeMemberId={activeMemberId}
            ownerUid={uid}
            onSaveOpinion={saveOpinion}
          />
        )}

        {effectiveView === 'wrapped' && activeMemberId && (
          <PersonalWrappedView
            opinions={opinions}
            targetMemberId={activeMemberId}
            onBackHome={() => navigateTo('landing')}
          />
        )}

        {effectiveView === 'watch' && activeMemberId && (
          <WatchTogetherView
            activeMemberId={activeMemberId}
            ownerUid={uid}
            opinions={opinions}
            presence={presence}
            room={watchRoom}
            watchVotes={watchVotes}
            onBackHome={() => navigateTo('landing')}
          />
        )}

        {effectiveView === 'setup' && isAdmin && (
          <AdminSetupView
            adminUid={uid}
            members={familyMembers}
            questions={questions}
            categories={categories}
            liveSession={liveSession}
            onInitMembers={initializeFamilyMemberDocs}
            onReleaseMember={releaseFamilyMemberSlot}
            onCreateQuestion={createQuestion}
            onToggleQuestion={(id, isActive) => updateQuestion(id, { isActive })}
            onDeleteQuestion={deleteQuestion}
            onCreateCategory={createVotingCategory}
            onUpdateCategory={updateVotingCategory}
            onDeleteCategory={deleteVotingCategory}
            onUpdateSession={handleUpdateSession}
          />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <FamilyAppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
