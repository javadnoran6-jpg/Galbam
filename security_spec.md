# Security Specification — Javad & Paria

## 1. Data Invariants
1. **Identity Integrity**: Every document created by a player (`users_public`, `users_private`, `groups`, `messages`, `friendships`, `memories`, `gifts`, `wallet_transactions`, `reports`, `game_matches`) must bind its author/owner/sender/requester field strictly to `request.auth.uid`.
2. **PII Isolation**: Emails and private user preferences live solely in `/users_private/{userId}`, readable and writable only by `isOwner(userId)` or `isAdmin()`. Public player profiles in `/users_public/{userId}` never store emails or phone numbers.
3. **Admin Privilege Protection**: Only verified `p94179198@gmail.com` (`email_verified == true`) or documents in `/admins/{uid}` satisfy `isAdmin()`. Users cannot self-assign admin roles, ban status, or arbitrary currencies.
4. **Terminal State Locking**: Once a `gifts` document reaches `status == 'claimed'`, or a `friendships` document reaches `status == 'accepted'` or `'declined'` (except delete/unfriend), or a `reports` document reaches `'resolved'` / `'dismissed'`, non-admin users cannot re-open or alter its outcome.
5. **Temporal Integrity & Immutability**: `createdAt` and `updatedAt` are validated against `request.time`. Ownership/immutable IDs (`uid`, `ownerId`, `senderId`, `authorId`, `createdAt`) cannot be modified on update.
6. **Direct Message & Friendship Privacy**: `list` and `get` on `/friendships`, `/gifts`, `/wallet_transactions`, and `/messages` (when `roomType == 'dm'`) evaluate `resource.data` against `request.auth.uid` so unauthorized scraping is impossible.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Write**: `setDoc(doc(db, 'users_public', 'u1'), {...})` without auth.
2. **Identity Spoofing on Profile Create**: Creating `/users_public/victimUid` while authenticated as `attackerUid`.
3. **Self-Assigned Admin**: Creating `/admins/attackerUid` as a normal player.
4. **PII Scraping**: Reading `/users_private/victimUid` as `attackerUid`.
5. **Shadow Ghost Field Injection**: Creating `/users_public/attackerUid` with extra field `isSuperAdmin: true`.
6. **Spoofed Email Unverified**: Auth token with `email == 'p94179198@gmail.com'` and `email_verified == false` attempting admin write.
7. **Infinite Currency Minting**: Updating own `/users_public/attackerUid` with `diamonds: 9999999`.
8. **Gift Hijacking**: Receiver updating `diamondValue` or sender modifying `status` to `'claimed'` on `/gifts/{giftId}`.
9. **DM Scraping**: Querying `/messages` where `roomType == 'dm'` belonging to other users.
10. **Store Price Tampering**: Normal player updating `/store_items/{itemId}` to `priceDiamonds: 0`.
11. **Report Dismissal by Offender**: Normal player updating `/reports/{reportId}` status to `'dismissed'`.
12. **Path ID Poisoning**: Creating `/groups/../../etc/passwd` or 500-char junk document ID.
