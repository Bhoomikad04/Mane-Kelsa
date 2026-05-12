# Security Specification for Mane-Kelsa

## Data Invariants
1. A worker profile must be tied to a valid Firebase Auth UID.
2. Only the owner of a worker profile can update its availability or rate.
3. Phone numbers must be valid (basic string length check).
4. Daily rates must be non-negative.
5. 'Likes' can be incremented by anyone, but security rules should prevent mass-spamming (though hard with simple increment).

## The Dirty Dozen Payloads (Rejection Targets)
1. Someone else trying to update worker context.
2. Negative daily rate.
3. Setting availability to non-boolean.
4. Setting large strings in ID or area fields.
5. Modification of 'userId' field after creation.
6. Modification of 'createdAt' field.
7. Attempting to set own 'likes' to a million.
8. Creating a worker profile without a UID match.
9. Deleting someone else's profile.
10. Listing workers without being signed in (if requirement is strict).
11. Injecting scripts into the 'area' string.
12. Updating 'updatedAt' with a client-controlled past timestamp.
