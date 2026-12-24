import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errors';
import {
  FAMILY_MEMBERS,
  FAMILY_MEMBER_IDS,
  OPINION_LIMITS,
  SCHEMA_LIMITS,
  WATCH_ROOM_LIMITS,
  type AppView,
  type FamilyMemberId,
  type FamilyMemberRecord,
  type LiveSessionRecord,
  type OpinionQuestionId,
  type OpinionRecord,
  type PresenceRecord,
  type QuestionKind,
  type QuestionRecord,
  type ResponseRecord,
  type UserProfileRecord,
  type VoteRecord,
  type VotingCategoryRecord,
  type WatchRoomPhase,
  type WatchRoomRecord,
  type WatchVoteRecord,
} from '../types/family';
import {
  APP_CHOICES,
  OPINION_QUESTIONS,
  clampGraphemes,
  makeOpinionDocId,
  normalizeRanking,
  sanitizeDigitsOnly,
} from '../logic/opinions';
import { makeWatchVoteDocId } from '../logic/watchTogether';

function sanitizeString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function sanitizeOptions(options: string[]): string[] {
  return options
    .map((item) => sanitizeString(item, SCHEMA_LIMITS.OPTION_ITEM_MAX))
    .filter((item) => item.length > 0)
    .slice(0, SCHEMA_LIMITS.OPTIONS_MAX);
}

export function createDeterministicId(prefix: string): string {
  const raw = `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, SCHEMA_LIMITS.ID_MAX);
}

export function mergeFamilyMembers(records: FamilyMemberRecord[]): FamilyMemberRecord[] {
  const map = new Map(records.map((item) => [item.id, item]));
  return FAMILY_MEMBERS.map((seed) => {
    const existing = map.get(seed.id);
    if (existing) return existing;
    return {
      ...seed,
      ownerUid: '',
      updatedAt: null,
    };
  });
}

// ------------------------------------------------------------------
// Profiles & Family Members
// ------------------------------------------------------------------
export async function ensureUserProfile(user: User): Promise<void> {
  const path = `userProfiles/${user.uid}`;
  const ref = doc(db, 'userProfiles', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email: sanitizeString(user.email ?? '', SCHEMA_LIMITS.EMAIL_MAX),
        displayName: sanitizeString(user.displayName ?? '', SCHEMA_LIMITS.DISPLAY_NAME_MAX),
        memberId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfileRecord | null) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const path = `userProfiles/${uid}`;
  return onSnapshot(
    doc(db, 'userProfiles', uid),
    (snap) => {
      onData(snap.exists() ? (snap.data() as UserProfileRecord) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export function subscribeFamilyMembers(
  onData: (members: FamilyMemberRecord[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const path = 'familyMembers';
  const q = query(
    collection(db, path),
    where('id', 'in', [...FAMILY_MEMBER_IDS]),
    limit(10),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const records = snapshot.docs.map((d) => d.data() as FamilyMemberRecord);
      onData(mergeFamilyMembers(records));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function claimFamilyMemberSlot(
  user: User,
  memberId: FamilyMemberId,
  currentMembers: FamilyMemberRecord[],
): Promise<void> {
  const seed = FAMILY_MEMBERS.find((m) => m.id === memberId);
  if (!seed) throw new Error('Invalid family member.');

  const currentSlot = currentMembers.find((m) => m.id === memberId);
  if (currentSlot && currentSlot.ownerUid !== '' && currentSlot.ownerUid !== user.uid) {
    throw new Error('This profile is already claimed.');
  }

  const batch = writeBatch(db);
  const memberRef = doc(db, 'familyMembers', memberId);
  const profileRef = doc(db, 'userProfiles', user.uid);

  const memberSnap = await getDoc(memberRef);
  if (memberSnap.exists()) {
    const data = memberSnap.data() as FamilyMemberRecord;
    if (data.ownerUid !== '' && data.ownerUid !== user.uid) {
      throw new Error('This profile is already claimed.');
    }
    batch.update(memberRef, {
      ownerUid: user.uid,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(memberRef, {
      id: seed.id,
      name: seed.name,
      photoPath: seed.photoPath,
      ownerUid: user.uid,
      sortOrder: seed.sortOrder,
      updatedAt: serverTimestamp(),
    });
  }

  const profileSnap = await getDoc(profileRef);
  if (profileSnap.exists()) {
    batch.update(profileRef, {
      displayName: sanitizeString(user.displayName ?? seed.name, SCHEMA_LIMITS.DISPLAY_NAME_MAX),
      memberId,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(profileRef, {
      uid: user.uid,
      email: sanitizeString(user.email ?? '', SCHEMA_LIMITS.EMAIL_MAX),
      displayName: sanitizeString(user.displayName ?? seed.name, SCHEMA_LIMITS.DISPLAY_NAME_MAX),
      memberId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `familyMembers/${memberId}`);
  }
}

export async function initializeFamilyMemberDocs(): Promise<void> {
  const batch = writeBatch(db);
  let hasWrites = false;
  for (const seed of FAMILY_MEMBERS) {
    const ref = doc(db, 'familyMembers', seed.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      batch.set(ref, {
        id: seed.id,
        name: seed.name,
        photoPath: seed.photoPath,
        ownerUid: '',
        sortOrder: seed.sortOrder,
        updatedAt: serverTimestamp(),
      });
      hasWrites = true;
    }
  }
  if (!hasWrites) return;
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'familyMembers');
  }
}

export async function releaseFamilyMemberSlot(
  memberId: FamilyMemberId,
  previousOwnerUid: string,
): Promise<void> {
  const batch = writeBatch(db);
  const memberRef = doc(db, 'familyMembers', memberId);
  batch.update(memberRef, {
    ownerUid: '',
    updatedAt: serverTimestamp(),
  });
  if (previousOwnerUid) {
    const profileRef = doc(db, 'userProfiles', previousOwnerUid);
    const profileSnap = await getDoc(profileRef);
    if (profileSnap.exists()) {
      batch.update(profileRef, {
        memberId: '',
        updatedAt: serverTimestamp(),
      });
    }
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `familyMembers/${memberId}`);
  }
}

// ------------------------------------------------------------------
// Questions
// ------------------------------------------------------------------
export function subscribeQuestions(
  onData: (questions: QuestionRecord[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const path = 'questions';
  const q = query(
    collection(db, path),
    where('isActive', 'in', [true, false]),
    limit(100),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => d.data() as QuestionRecord)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function createQuestion(params: {
  prompt: string;
  kind: QuestionKind;
  options: string[];
  sortOrder: number;
  createdBy: string;
}): Promise<string> {
  const id = createDeterministicId('q');
  const prompt = sanitizeString(params.prompt, SCHEMA_LIMITS.PROMPT_MAX);
  if (!prompt) throw new Error('Question text is required.');

  const options =
    params.kind === 'single' || params.kind === 'multi'
      ? sanitizeOptions(params.options)
      : [];

  const path = `questions/${id}`;
  try {
    await setDoc(doc(db, 'questions', id), {
      id,
      prompt,
      kind: params.kind,
      options,
      sortOrder: Math.max(0, Math.min(SCHEMA_LIMITS.SORT_ORDER_MAX_QUESTIONS, params.sortOrder)),
      isActive: true,
      createdBy: params.createdBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateQuestion(
  id: string,
  updates: Partial<Pick<QuestionRecord, 'prompt' | 'kind' | 'options' | 'sortOrder' | 'isActive'>>,
): Promise<void> {
  const path = `questions/${id}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.prompt !== undefined) {
    const clean = sanitizeString(updates.prompt, SCHEMA_LIMITS.PROMPT_MAX);
    if (!clean) throw new Error('Question text is required.');
    payload.prompt = clean;
  }
  if (updates.kind !== undefined) payload.kind = updates.kind;
  if (updates.options !== undefined) payload.options = sanitizeOptions(updates.options);
  if (updates.sortOrder !== undefined) {
    payload.sortOrder = Math.max(
      0,
      Math.min(SCHEMA_LIMITS.SORT_ORDER_MAX_QUESTIONS, updates.sortOrder),
    );
  }
  if (updates.isActive !== undefined) payload.isActive = updates.isActive;

  try {
    await updateDoc(doc(db, 'questions', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteQuestion(id: string): Promise<void> {
  const path = `questions/${id}`;
  try {
    await deleteDoc(doc(db, 'questions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ------------------------------------------------------------------
// Responses
// ------------------------------------------------------------------
export function subscribeResponses(
  onData: (responses: ResponseRecord[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const path = 'responses';
  const q = query(
    collection(db, path),
    where('memberId', 'in', [...FAMILY_MEMBER_IDS]),
    limit(500),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as ResponseRecord));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function saveResponse(params: {
  questionId: string;
  memberId: FamilyMemberId;
  ownerUid: string;
  textValue: string;
  selectedOptions: string[];
  selectedMemberId: FamilyMemberId | '';
  existingCreatedAt?: boolean;
}): Promise<void> {
  const id = `${params.questionId}_${params.memberId}`;
  const path = `responses/${id}`;
  const ref = doc(db, 'responses', id);

  const cleanText = sanitizeString(params.textValue, SCHEMA_LIMITS.TEXT_ANSWER_MAX);
  const cleanOptions = sanitizeOptions(params.selectedOptions);

  try {
    if (params.existingCreatedAt) {
      await updateDoc(ref, {
        textValue: cleanText,
        selectedOptions: cleanOptions,
        selectedMemberId: params.selectedMemberId,
        updatedAt: serverTimestamp(),
      });
    } else {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          textValue: cleanText,
          selectedOptions: cleanOptions,
          selectedMemberId: params.selectedMemberId,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          id,
          questionId: params.questionId,
          memberId: params.memberId,
          ownerUid: params.ownerUid,
          textValue: cleanText,
          selectedOptions: cleanOptions,
          selectedMemberId: params.selectedMemberId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ------------------------------------------------------------------
// Voting Categories & Votes
// ------------------------------------------------------------------
export function subscribeVotingCategories(
  onData: (categories: VotingCategoryRecord[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const path = 'votingCategories';
  const q = query(
    collection(db, path),
    where('isOpen', 'in', [true, false]),
    limit(100),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => d.data() as VotingCategoryRecord)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function createVotingCategory(params: {
  title: string;
  sortOrder: number;
  createdBy: string;
}): Promise<string> {
  const id = createDeterministicId('cat');
  const title = sanitizeString(params.title, SCHEMA_LIMITS.CATEGORY_TITLE_MAX);
  if (!title) throw new Error('Category title is required.');

  const path = `votingCategories/${id}`;
  try {
    await setDoc(doc(db, 'votingCategories', id), {
      id,
      title,
      sortOrder: Math.max(0, Math.min(SCHEMA_LIMITS.SORT_ORDER_MAX_CATEGORIES, params.sortOrder)),
      isOpen: true,
      isRevealed: false,
      createdBy: params.createdBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateVotingCategory(
  id: string,
  updates: Partial<Pick<VotingCategoryRecord, 'title' | 'sortOrder' | 'isOpen' | 'isRevealed'>>,
): Promise<void> {
  const path = `votingCategories/${id}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.title !== undefined) {
    const clean = sanitizeString(updates.title, SCHEMA_LIMITS.CATEGORY_TITLE_MAX);
    if (!clean) throw new Error('Category title is required.');
    payload.title = clean;
  }
  if (updates.sortOrder !== undefined) {
    payload.sortOrder = Math.max(
      0,
      Math.min(SCHEMA_LIMITS.SORT_ORDER_MAX_CATEGORIES, updates.sortOrder),
    );
  }
  if (updates.isOpen !== undefined) payload.isOpen = updates.isOpen;
  if (updates.isRevealed !== undefined) payload.isRevealed = updates.isRevealed;

  try {
    await updateDoc(doc(db, 'votingCategories', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteVotingCategory(id: string): Promise<void> {
  const path = `votingCategories/${id}`;
  try {
    await deleteDoc(doc(db, 'votingCategories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeVotes(
  onData: (votes: VoteRecord[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const path = 'votes';
  const q = query(
    collection(db, path),
    where('voterMemberId', 'in', [...FAMILY_MEMBER_IDS]),
    limit(500),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as VoteRecord));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function castVote(params: {
  categoryId: string;
  voterMemberId: FamilyMemberId;
  voterUid: string;
  nomineeMemberId: FamilyMemberId;
}): Promise<void> {
  const id = `${params.categoryId}_${params.voterMemberId}`;
  const path = `votes/${id}`;
  const ref = doc(db, 'votes', id);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        nomineeMemberId: params.nomineeMemberId,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id,
        categoryId: params.categoryId,
        voterMemberId: params.voterMemberId,
        voterUid: params.voterUid,
        nomineeMemberId: params.nomineeMemberId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ------------------------------------------------------------------
// Real-time Presence & Live Session
// ------------------------------------------------------------------
export function subscribePresence(
  onData: (presence: PresenceRecord[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const path = 'presence';
  const q = query(
    collection(db, path),
    where('memberId', 'in', [...FAMILY_MEMBER_IDS]),
    limit(10),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as PresenceRecord));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function updatePresence(params: {
  memberId: FamilyMemberId;
  ownerUid: string;
  view: AppView;
  isOnline: boolean;
}): Promise<void> {
  const path = `presence/${params.memberId}`;
  const ref = doc(db, 'presence', params.memberId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ownerUid: params.ownerUid,
        view: params.view,
        isOnline: params.isOnline,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        memberId: params.memberId,
        ownerUid: params.ownerUid,
        view: params.view,
        isOnline: params.isOnline,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-blocking presence update failure
  }
}

export function subscribeLiveSession(
  onData: (session: LiveSessionRecord | null) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const path = 'session/live';
  return onSnapshot(
    doc(db, 'session', 'live'),
    (snap) => {
      onData(snap.exists() ? (snap.data() as LiveSessionRecord) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function upsertLiveSession(params: {
  hostUid: string;
  wrappedUnlocked: boolean;
  currentSlideIndex: number;
  isSyncActive: boolean;
}): Promise<void> {
  const path = 'session/live';
  const ref = doc(db, 'session', 'live');
  const clampedIndex = Math.max(0, Math.min(SCHEMA_LIMITS.SLIDE_INDEX_MAX, params.currentSlideIndex));

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        wrappedUnlocked: params.wrappedUnlocked,
        currentSlideIndex: clampedIndex,
        isSyncActive: params.isSyncActive,
        hostUid: params.hostUid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: 'live',
        wrappedUnlocked: params.wrappedUnlocked,
        currentSlideIndex: clampedIndex,
        isSyncActive: params.isSyncActive,
        hostUid: params.hostUid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ------------------------------------------------------------------
// Opinions (Your opinion — 11 questions per target family member)
// ------------------------------------------------------------------
export function subscribeOpinions(
  onData: (opinions: OpinionRecord[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const path = 'opinions';
  const q = query(
    collection(db, path),
    where('respondentMemberId', 'in', [...FAMILY_MEMBER_IDS]),
    limit(500),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as OpinionRecord));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function saveOpinion(params: {
  respondentMemberId: FamilyMemberId;
  respondentUid: string;
  targetMemberId: FamilyMemberId;
  questionId: OpinionQuestionId;
  textValue: string;
  numberValue: string;
  appId: string;
  rankingOrder: (FamilyMemberId | '')[];
}): Promise<void> {
  if (params.respondentMemberId === params.targetMemberId) {
    throw new Error('Cannot submit opinion for self.');
  }
  const id = makeOpinionDocId(
    params.respondentMemberId,
    params.targetMemberId,
    params.questionId,
  );
  const path = `opinions/${id}`;
  const ref = doc(db, 'opinions', id);

  if (!OPINION_QUESTIONS.some((q) => q.id === params.questionId)) {
    throw new Error('Invalid question.');
  }
  const cleanText = clampGraphemes(params.textValue.trim(), OPINION_LIMITS.MAX_GRAPHEMES);
  const cleanNumber = sanitizeDigitsOnly(params.numberValue);
  const rawAppId = params.appId.trim().slice(0, OPINION_LIMITS.APP_ID_MAX);
  if (rawAppId && !APP_CHOICES.some((choice) => choice.id === rawAppId)) {
    throw new Error('Invalid app selection.');
  }
  const cleanAppId = rawAppId;
  const cleanRanking = normalizeRanking(params.rankingOrder);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        textValue: cleanText,
        numberValue: cleanNumber,
        appId: cleanAppId,
        rankingOrder: cleanRanking,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id,
        respondentMemberId: params.respondentMemberId,
        respondentUid: params.respondentUid,
        targetMemberId: params.targetMemberId,
        questionId: params.questionId,
        textValue: cleanText,
        numberValue: cleanNumber,
        appId: cleanAppId,
        rankingOrder: cleanRanking,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ------------------------------------------------------------------
// Real-time Multiplayer Watch Together Room & Round-Scoped Votes
// ------------------------------------------------------------------
const WATCH_ROOM_DOC_ID = WATCH_ROOM_LIMITS.ROOM_ID;

export function subscribeWatchRoom(
  onData: (room: WatchRoomRecord | null) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const path = `watchRoom/${WATCH_ROOM_DOC_ID}`;
  return onSnapshot(
    doc(db, 'watchRoom', WATCH_ROOM_DOC_ID),
    (snap) => {
      onData(snap.exists() ? (snap.data() as WatchRoomRecord) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export function subscribeWatchVotes(
  onData: (votes: WatchVoteRecord[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const path = 'watchVotes';
  const q = query(
    collection(db, path),
    where('voterMemberId', 'in', [...FAMILY_MEMBER_IDS]),
    limit(250),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as WatchVoteRecord));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function ensureWatchRoomInitialized(actorMemberId: FamilyMemberId): Promise<void> {
  const path = `watchRoom/${WATCH_ROOM_DOC_ID}`;
  const ref = doc(db, 'watchRoom', WATCH_ROOM_DOC_ID);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists()) return;
      tx.set(ref, {
        id: WATCH_ROOM_DOC_ID,
        phase: 'waiting' as WatchRoomPhase,
        round: 1,
        candidates: [...FAMILY_MEMBER_IDS],
        selectedMemberId: '',
        slideIndex: 0,
        slideOrder: [],
        revision: 1,
        lastActorMemberId: actorMemberId,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function unlockWatchVotingIfReady(actorMemberId: FamilyMemberId): Promise<void> {
  const path = `watchRoom/${WATCH_ROOM_DOC_ID}`;
  const ref = doc(db, 'watchRoom', WATCH_ROOM_DOC_ID);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        tx.set(ref, {
          id: WATCH_ROOM_DOC_ID,
          phase: 'voting' as WatchRoomPhase,
          round: 1,
          candidates: [...FAMILY_MEMBER_IDS],
          selectedMemberId: '',
          slideIndex: 0,
          slideOrder: [],
          revision: 1,
          lastActorMemberId: actorMemberId,
          updatedAt: serverTimestamp(),
        });
        return;
      }
      const room = snap.data() as WatchRoomRecord;
      if (room.phase !== 'waiting') return;
      tx.update(ref, {
        phase: 'voting' as WatchRoomPhase,
        candidates: [...FAMILY_MEMBER_IDS],
        selectedMemberId: '',
        slideIndex: 0,
        slideOrder: [],
        revision: room.revision + 1,
        lastActorMemberId: actorMemberId,
        updatedAt: serverTimestamp(),
      });
    });
  } catch {
    // Safe concurrent contention no-op
  }
}

export async function castWatchVote(params: {
  round: number;
  voterMemberId: FamilyMemberId;
  voterUid: string;
  candidateMemberId: FamilyMemberId;
}): Promise<void> {
  const id = makeWatchVoteDocId(params.round, params.voterMemberId);
  const path = `watchVotes/${id}`;
  const ref = doc(db, 'watchVotes', id);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        candidateMemberId: params.candidateMemberId,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id,
        round: params.round,
        voterMemberId: params.voterMemberId,
        voterUid: params.voterUid,
        candidateMemberId: params.candidateMemberId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resolveWatchVoteRound(params: {
  expectedRound: number;
  expectedRevision: number;
  actorMemberId: FamilyMemberId;
  outcome:
    | { kind: 'tie'; tiedCandidates: FamilyMemberId[] }
    | { kind: 'winner'; winnerMemberId: FamilyMemberId; isReady: boolean; slideOrder: string[] };
}): Promise<void> {
  const path = `watchRoom/${WATCH_ROOM_DOC_ID}`;
  const ref = doc(db, 'watchRoom', WATCH_ROOM_DOC_ID);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return;
      const room = snap.data() as WatchRoomRecord;
      if (
        room.phase !== 'voting' ||
        room.round !== params.expectedRound ||
        room.revision !== params.expectedRevision
      ) {
        return;
      }

      if (params.outcome.kind === 'tie') {
        const nextRound = Math.min(WATCH_ROOM_LIMITS.MAX_ROUND, room.round + 1);
        tx.update(ref, {
          phase: 'voting' as WatchRoomPhase,
          round: nextRound,
          candidates: params.outcome.tiedCandidates.slice(0, 5),
          selectedMemberId: '',
          slideIndex: 0,
          slideOrder: [],
          revision: room.revision + 1,
          lastActorMemberId: params.actorMemberId,
          updatedAt: serverTimestamp(),
        });
      } else if (params.outcome.isReady) {
        tx.update(ref, {
          phase: 'presenting' as WatchRoomPhase,
          selectedMemberId: params.outcome.winnerMemberId,
          slideIndex: 0,
          slideOrder: params.outcome.slideOrder.slice(0, WATCH_ROOM_LIMITS.MAX_SLIDE_ORDER),
          revision: room.revision + 1,
          lastActorMemberId: params.actorMemberId,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.update(ref, {
          phase: 'not_ready' as WatchRoomPhase,
          selectedMemberId: params.outcome.winnerMemberId,
          slideIndex: 0,
          slideOrder: [],
          revision: room.revision + 1,
          lastActorMemberId: params.actorMemberId,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch {
    // Another participant's transaction won the race cleanly
  }
}

/**
 * Optimistically-locked slide step preventing multiple simultaneous clicks
 * from advancing several slides at once.
 */
export async function advanceWatchRoomSlide(params: {
  expectedSlideIndex: number;
  expectedRevision: number;
  targetSlideIndex: number;
  maxIndex: number;
  actorMemberId: FamilyMemberId;
}): Promise<boolean> {
  const path = `watchRoom/${WATCH_ROOM_DOC_ID}`;
  const ref = doc(db, 'watchRoom', WATCH_ROOM_DOC_ID);
  const clamped = Math.max(
    0,
    Math.min(Math.min(WATCH_ROOM_LIMITS.MAX_SLIDE_INDEX, params.maxIndex), params.targetSlideIndex),
  );

  try {
    let applied = false;
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return;
      const room = snap.data() as WatchRoomRecord;
      if (
        room.phase !== 'presenting' ||
        room.revision !== params.expectedRevision ||
        room.slideIndex !== params.expectedSlideIndex
      ) {
        return;
      }
      if (clamped === room.slideIndex) return;
      tx.update(ref, {
        slideIndex: clamped,
        revision: room.revision + 1,
        lastActorMemberId: params.actorMemberId,
        updatedAt: serverTimestamp(),
      });
      applied = true;
    });
    return applied;
  } catch {
    return false;
  }
}

export async function restartWatchRoomSession(params: {
  actorMemberId: FamilyMemberId;
  nextPhase: 'waiting' | 'voting';
}): Promise<void> {
  const path = `watchRoom/${WATCH_ROOM_DOC_ID}`;
  const ref = doc(db, 'watchRoom', WATCH_ROOM_DOC_ID);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        tx.set(ref, {
          id: WATCH_ROOM_DOC_ID,
          phase: params.nextPhase,
          round: 1,
          candidates: [...FAMILY_MEMBER_IDS],
          selectedMemberId: '',
          slideIndex: 0,
          slideOrder: [],
          revision: 1,
          lastActorMemberId: params.actorMemberId,
          updatedAt: serverTimestamp(),
        });
        return;
      }
      const room = snap.data() as WatchRoomRecord;
      const nextRound = Math.min(WATCH_ROOM_LIMITS.MAX_ROUND, room.round + 1);
      tx.update(ref, {
        phase: params.nextPhase,
        round: nextRound,
        candidates: [...FAMILY_MEMBER_IDS],
        selectedMemberId: '',
        slideIndex: 0,
        slideOrder: [],
        revision: room.revision + 1,
        lastActorMemberId: params.actorMemberId,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

