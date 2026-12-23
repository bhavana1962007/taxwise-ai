# Security Specification — Tax Saving Assistant (FY 2025–26)

## 1. Data Invariants
1. **UserProfile (`/users/{userId}`)**: A user profile can only be read, created, or updated by its authenticated owner (`userId == request.auth.uid`) with a verified email. `uid`, `email`, and `createdAt` are immutable after creation. No blanket list access is allowed.
2. **TaxScenario (`/taxScenarios/{scenarioId}`)**: Every saved tax scenario belongs strictly to `ownerId == request.auth.uid`. Queries (`list`) must enforce `resource.data.ownerId == request.auth.uid`. Only valid FY `2025-26` values, bounded strings, numeric non-negative totals, and server timestamps (`request.time`) are accepted.
3. **AiFeedback (`/aiFeedback/{feedbackId}`)**: Feedback documents belong strictly to `ownerId == request.auth.uid`, accept only `rating in ['helpful', 'not_relevant']`, and are immutable after creation (can be deleted by owner).

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Identity Spoofing on Profile Create**: Create `/users/alice` with `uid: "bob"` → `PERMISSION_DENIED`.
2. **Shadow Field Injection on Profile**: Create `/users/alice` with extra field `isAdmin: true` → `PERMISSION_DENIED`.
3. **Unverified Email Write**: Write to `/taxScenarios/s1` with `email_verified: false` → `PERMISSION_DENIED`.
4. **Cross-User Profile Read (PII Leak)**: User `bob` calls `get` on `/users/alice` → `PERMISSION_DENIED`.
5. **Blanket Scenario List**: User `bob` queries `taxScenarios` without `where('ownerId', '==', 'bob')` → `PERMISSION_DENIED`.
6. **Cross-Owner Scenario Create**: User `bob` creates scenario with `ownerId: "alice"` → `PERMISSION_DENIED`.
7. **Forged Client Timestamp**: Create scenario with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` → `PERMISSION_DENIED`.
8. **ID Poisoning**: Create scenario with a 200-char or special-char document ID (`../admin`) → `PERMISSION_DENIED`.
9. **Value Poisoning on Title**: Create scenario with `title: 12345` or >120-char string → `PERMISSION_DENIED`.
10. **Negative Tax Liability**: Create scenario with `oldTax: -50000` → `PERMISSION_DENIED`.
11. **Invalid Feedback Rating**: Create `/aiFeedback/f1` with `rating: "hacked"` → `PERMISSION_DENIED`.
12. **Tampering with Immutable Feedback**: Update `/aiFeedback/f1` after creation → `PERMISSION_DENIED`.
