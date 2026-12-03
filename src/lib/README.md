# Shared utilities

Add small, shared utilities here as features need them. Future browser storage must be accessed only on the client, handle unavailable storage and invalid data, and use versioned OBJEX keys. No storage implementation is needed in Phase 1.

Future Hi3D code belongs in a server-only module and must be called through an App Router route handler. Do not import credentials into client components.
