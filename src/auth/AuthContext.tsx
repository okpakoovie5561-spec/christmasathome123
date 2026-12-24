import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { auth, testConnection } from '../firebase/config';
import {
  claimFamilyMemberSlot,
  ensureUserProfile,
  subscribeFamilyMembers,
  subscribeUserProfile,
} from '../data/firestoreService';
import {
  formatAuthErrorMessage,
  getAuthEmailForMember,
  getMemberIdForAuthEmail,
} from './familyAuthMap';
import {
  ADMIN_EMAIL,
  FAMILY_MEMBERS,
  type FamilyMemberId,
  type FamilyMemberRecord,
  type UserProfileRecord,
} from '../types/family';

interface AuthContextValue {
  user: User | null;
  profile: UserProfileRecord | null;
  familyMembers: FamilyMemberRecord[];
  authReady: boolean;
  isSigningIn: boolean;
  isClaiming: boolean;
  isAdmin: boolean;
  hasFamilyAccess: boolean;
  activeMemberId: FamilyMemberId | '';
  authError: string | null;
  signInWithMemberPassword: (memberId: FamilyMemberId, password: string) => Promise<boolean>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [familyMembers, setFamilyMembers] = useState<FamilyMemberRecord[]>(() =>
    FAMILY_MEMBERS.map((member) => ({ ...member, ownerUid: '' })),
  );
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        setProfile(null);
        setFamilyMembers(FAMILY_MEMBERS.map((member) => ({ ...member, ownerUid: '' })));
        setProfileReady(true);
        setAuthReady(true);
        return;
      }

      setProfileReady(false);
      try {
        await ensureUserProfile(nextUser);
      } catch (err) {
        setAuthError(formatAuthErrorMessage(err));
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const uid = user?.uid ?? '';

  useEffect(() => {
    if (!authReady || !uid) return;

    const unsubProfile = subscribeUserProfile(
      uid,
      (nextProfile) => {
        setProfile(nextProfile);
        setProfileReady(true);
      },
      (err) => {
        setAuthError(formatAuthErrorMessage(err));
        setProfileReady(true);
      },
    );

    const unsubMembers = subscribeFamilyMembers(
      (members) => {
        setFamilyMembers(members);
      },
      (err) => {
        setAuthError(formatAuthErrorMessage(err));
      },
    );

    return () => {
      unsubProfile();
      unsubMembers();
    };
  }, [authReady, uid]);

  // Automatically bind the authenticated user's profile to their mapped family member slot
  useEffect(() => {
    if (!authReady || !profileReady || !user || !profile) return;
    if (profile.memberId !== '') return;

    const mappedId = getMemberIdForAuthEmail(user.email);
    if (!mappedId) return;

    setIsClaiming(true);
    claimFamilyMemberSlot(user, mappedId, familyMembers)
      .catch((err) => {
        setAuthError(formatAuthErrorMessage(err));
      })
      .finally(() => {
        setIsClaiming(false);
      });
  }, [authReady, profileReady, user, profile, familyMembers]);

  const signInWithMemberPassword = useCallback(
    async (memberId: FamilyMemberId, password: string): Promise<boolean> => {
      const cleanPassword = password;
      if (!cleanPassword) {
        setAuthError('Enter your password.');
        return false;
      }

      setAuthError(null);
      setIsSigningIn(true);
      try {
        const mappedEmail = getAuthEmailForMember(memberId);
        await signInWithEmailAndPassword(auth, mappedEmail, cleanPassword);
        return true;
      } catch (err) {
        console.error('Auth sign-in failed:', memberId, err);
        setAuthError(formatAuthErrorMessage(err));
        return false;
      } finally {
        setIsSigningIn(false);
      }
    },
    [],
  );

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    try {
      await firebaseSignOut(auth);
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err));
    }
  }, []);

  const mappedMemberFromEmail = getMemberIdForAuthEmail(user?.email);
  const activeMemberId: FamilyMemberId | '' = profile?.memberId || mappedMemberFromEmail || '';

  const isAdmin = Boolean(
    user &&
      user.email &&
      (user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase() ||
        mappedMemberFromEmail === 'ovie'),
  );

  const hasFamilyAccess = Boolean(user && (isAdmin || (profile?.memberId ?? '') !== ''));

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      familyMembers,
      authReady: authReady && profileReady,
      isSigningIn,
      isClaiming,
      isAdmin,
      hasFamilyAccess,
      activeMemberId,
      authError,
      signInWithMemberPassword,
      signOutUser,
      clearAuthError: () => setAuthError(null),
    }),
    [
      user,
      profile,
      familyMembers,
      authReady,
      profileReady,
      isSigningIn,
      isClaiming,
      isAdmin,
      hasFamilyAccess,
      activeMemberId,
      authError,
      signInWithMemberPassword,
      signOutUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
