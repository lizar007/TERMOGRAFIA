# Security Specification for ARL ELETRICA

## Data Invariants
1. A report must have a valid client and technician.
2. Only Admins can modify settings and delete reports/clients/technicians.
3. Operators can create reports, clients, and technicians but can only edit/delete their own if we track authorship (though current app design is more collaborative). For now, we will allow Operators to manage most data but restrict destructive actions and settings to Admins.
4. Users can only be managed by Admins.

## The Dirty Dozen Payloads (Rejection Tests)
1. **Shadow Update (Admin Field)**: An operator trying to set `isAdmin: true` on their profile.
2. **Identity Spoofing**: Attempting to create a report with a `technicianId` that doesn't belong to the auth user.
3. **Invalid Data Type**: Sending a report date as a number instead of a string.
4. **Large Payload**: Sending a 2MB base64 image (exceeding standard limits if we were to enforce them, but here we just check for size constraints).
5. **Orphaned Report**: Creating a report for a non-existent client ID.
6. **Malicious ID**: Creating a document with ID `../../etc/passwd`.
7. **Cross-User Data Access**: A user reading settings without authorization (if settings were restricted).
8. **Setting Tampering**: An operator changing the company logo or API keys.
9. **Role Escalation**: Attempting to update `role` from OPERATOR to ADMIN.
10. **Duplicate Username**: Creating a user with a username that already exists (handled in app logic, but rules can block if we use username as ID).
11. **Report Modification After Closure**: (Unlikely in current app but good to consider).
12. **Insecure List Query**: Attempting to fetch all users as an operator.

## Test Runner (Example Logic)
We will verify:
- `get(/databases/$(database)/documents/settings/global)` is restricted to signed-in users.
- `write` to `/settings/global` is restricted to `isAdmin()`.
- `delete` on `/reports/{id}` is restricted to `isAdmin()`.
