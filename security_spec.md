# Security Specification & Invariants — Movie Clip Hub

## 1. Data Invariants
1. **Admin Authority**: Only the bootstrapped owner (`chandankumar994206429@gmail.com` with `email_verified == true`) or users listed in `/admins/{uid}` may create, edit, or delete clips, categories, or homepage settings.
2. **PII Isolation**: User email addresses and role flags reside strictly under `/users/{userId}/private/info` and are readable only by the owning user or an admin. Public `/users/{userId}` holds only `username` and `avatarUrl`.
3. **Favorite Integrity**: Users can only read, create, and delete favorites where `userId == request.auth.uid` and the target clip exists in `/clips/{clipId}`.
4. **Clip Immutability & Server Timestamps**: `createdAt` and `createdBy` on clips cannot be altered after creation; all `createdAt`/`updatedAt` fields must equal `request.time`.
5. **Published Visibility**: Non-admin callers can only read clips with `status == 'published'`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Self-Admin Escalation**: Creating `/admins/{uid}` as a standard authenticated user.
2. **Role Poisoning in Private Profile**: Creating `/users/{uid}/private/info` with `role: "admin"` as a non-admin user.
3. **Shadow Field Injection on Clip**: Admin or user attempting to write `isVerified: true` on `/clips/{clipId}`.
4. **Unauthorized Clip Creation**: Standard signed-in user attempting to create a document in `/clips/{clipId}`.
5. **Draft Clip Scraping**: Unauthenticated or non-admin user querying `/clips` without `status == 'published'` or reading a `draft` clip.
6. **PII Blanket Read**: Signed-in User B attempting `get` on `/users/{userA}/private/info` or `list` on `/users/{userA}/private`.
7. **Cross-User Favorite Spoofing**: User A creating `/favorites/userB_clip1` with `userId: userB`.
8. **Orphaned Favorite Creation**: User creating a favorite pointing to a non-existent `clipId`.
9. **ID Poisoning**: Creating a document with a 500-character ID or invalid characters (`../evil`).
10. **Timestamp Spoofing**: Creating a favorite or clip with backdated client `createdAt`.
11. **View Inflation Tampering**: User updating `views` on a clip by `+1000` or mutating `title` alongside `views`.
12. **Unverified Email Write**: Authenticated user with `email_verified: false` attempting to create a favorite or update profile.
