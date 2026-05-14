# Security Specification - ThermoReport Firebase

## 1. Data Invariants
- A `Report` must always specify a `clientId` that exists in the `clients` collection.
- A `User` can only manage their own profile unless they are an `ADMIN`.
- `Settings` (global) can only be modified by an `ADMIN`.
- Every technician signature must be a base64 string.
- All IDs must follow a standard alphanumeric pattern with hyphens/underscores.

## 2. Invariant Relationships
- `Reports` belong to the system, but access can be restricted by role.
- `role` transitions: Only `ADMIN` can change a user's role.

## 3. The "Dirty Dozen" Payloads (Red Team Tests)

1. **Self-Promotion Attack**: Operator tries to update their own `role` to `ADMIN`.
2. **Shadow Field Injection**: Creating a client with an extra `isFake: true` field.
3. **Identity Spoofing**: Creating a report with `technician: "Real Admin"` while logged in as someone else.
4. **Denial of Wallet**: Sending a 1MB string as a `clientId` in a report document ID.
5. **Orphaned Report**: Creating a report with a `clientId` that does not exist.
6. **Cross-Tenant Leak**: Attempting to list users while unauthenticated.
7. **PII Scraping**: Attempting to `get` another user's email if stored in a PII field (though currently in User object).
8. **Setting Hijack**: Unauthenticated user trying to change the company logo in `settings/global`.
9. **Timestamp Fraud**: Creating a report with a `date` in the future (logical check) or bypass `request.time`.
10. **ID Poisoning**: Using `../../junk` as an ID for a new user.
11. **Resource Exhaustion**: Creating 10,000 clients in a loop (mitigated by rules but often requires rate limits - rules help by enforcing byte size).
12. **Immutable Violation**: Trying to change the `id` of a report after it was created.

## 4. Test Runner Plan
We will use a hardened `firestore.rules` and verify against these scenarios.
