# Security Specification — Christmas at the okpakos

## 1. Data Invariants
1. Exactly five family member slots exist: `mummy`, `daddy`, `ovie`, `efe`, `fejiro`.
2. Each Firebase Auth user's email (PII) lives exclusively inside `userProfiles/{uid}` and is readable only by its owner or verified admin (`okpakoovie5561@gmail.com`).
3. A family member slot (`familyMembers/{memberId}`) can only be claimed atomically alongside `userProfiles/{uid}` setting matching `memberId`. Once claimed by a UID, another non-admin user cannot overwrite or hijack it.
4. A questionnaire response (`responses/{questionId}_{memberId}`) must reference an existing `questions/{questionId}` document, match the deterministic document ID, match `request.auth.uid`, and match the caller's linked `memberId`.
5. A vote (`votes/{categoryId}_{voterMemberId}`) must reference an existing open `votingCategories/{categoryId}` document, match the deterministic document ID, match `request.auth.uid`, and match the caller's linked `memberId`.
6. Only verified admin (`okpakoovie5561@gmail.com` with `email_verified == true`) may create, update, or delete questions, voting categories, or live Wrapped session controls, or reset a member slot binding.
7. All timestamps (`createdAt`, `updatedAt`) are verified server-side against `request.time`; `createdAt`, `createdBy`, `ownerUid`, `voterUid`, `memberId`, and `questionId`/`categoryId` remain immutable on update.
8. Non-verified users or arbitrary signed-in accounts without a family member binding cannot read or write questions, responses, categories, votes, presence, or session state.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unverified Admin Spoof**: Token email `okpakoovie5561@gmail.com` with `email_verified: false` creating a question.
2. **Slot Hijacking**: User B updating `familyMembers/mummy` when `ownerUid` belongs to User A.
3. **Orphaned Claim**: User A creating `familyMembers/efe` without atomically linking `userProfiles/{uid}.memberId = 'efe'`.
4. **Shadow Field Injection**: Creating `responses/q1_ovie` with extra field `isAdmin: true`.
5. **PII Leak Attempt**: User B reading `userProfiles/{userAUid}` containing User A's email.
6. **Impersonated Response**: User A (`memberId: 'ovie'`) writing `responses/q1_daddy` with `memberId: 'daddy'`.
7. **Orphaned Response**: Creating `responses/nonexistent_ovie` where `questions/nonexistent` does not exist.
8. **Closed Category Vote**: Creating or updating a vote when `votingCategories/{categoryId}.isOpen == false`.
9. **Vote Stuffing / Non-Deterministic ID**: Creating `votes/custom_random_id` instead of `{categoryId}_{voterMemberId}`.
10. **Forged Timestamp**: Writing `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()`.
11. **Oversized String / Resource Poisoning**: Writing a `prompt` of length 5000 or an ID with invalid characters/length > 128.
12. **Outsider Scraping**: Verified non-family Google account running `list` on `responses`, `votes`, or `questions`.
