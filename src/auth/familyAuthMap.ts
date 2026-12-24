import { FAMILY_MEMBER_IDS, type FamilyMemberId } from '../types/family';

function resolveFamilyEmail(envVal: string | undefined, fallback: string): string {
  const cleaned = (envVal ?? '').trim().toLowerCase();
  // Ensure we only accept complete dotted-domain emails; fall back if unset or stale "@family"
  if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
    return fallback;
  }
  return cleaned;
}

/**
 * Internal mapping from family member name to pre-created Firebase Auth email account.
 * Emails are never displayed to or requested from users in the UI.
 * No passwords are stored or hardcoded anywhere in the codebase.
 */
export const FAMILY_AUTH_EMAILS: Record<FamilyMemberId, string> = {
  mummy: resolveFamilyEmail(import.meta.env.VITE_EMAIL_MUMMY, 'mummy@family.house'),
  daddy: resolveFamilyEmail(import.meta.env.VITE_EMAIL_DADDY, 'daddy@family.house'),
  ovie: resolveFamilyEmail(import.meta.env.VITE_EMAIL_OVIE, 'ovie@family.house'),
  efe: resolveFamilyEmail(import.meta.env.VITE_EMAIL_EFE, 'efe@family.house'),
  fejiro: resolveFamilyEmail(import.meta.env.VITE_EMAIL_FEJIRO, 'fejiro@family.house'),
};

export function getAuthEmailForMember(memberId: FamilyMemberId): string {
  return FAMILY_AUTH_EMAILS[memberId];
}

export function getMemberIdForAuthEmail(email: string | null | undefined): FamilyMemberId | '' {
  if (!email) return '';
  const normalized = email.trim().toLowerCase();
  for (const id of FAMILY_MEMBER_IDS) {
    if (FAMILY_AUTH_EMAILS[id] === normalized) {
      return id;
    }
  }
  return '';
}

export function formatAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return 'Incorrect password.';
    case 'auth/user-not-found':
      return 'Account not found.';
    case 'auth/user-disabled':
      return 'Account disabled.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Try again later.';
    case 'auth/network-request-failed':
      return 'Network error. Check your connection.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled.';
    case 'auth/invalid-email':
      return 'Authentication configuration error.';
    default:
      if (error instanceof Error && error.message.trim().length > 0) {
        return error.message;
      }
      return 'Unable to sign in.';
  }
}
