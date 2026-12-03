# Shared utilities

Generation code lives in generation/. Server modules import server-only; only types/constants may be imported by client components. Paid POSTs require all access gates and a durable private Blob lock. Mock requests never use provider/storage services.

Browser sessionStorage holds only the active task capability. Do not persist uploaded images, operator access tokens or API credentials. Future shared utilities should remain small and feature-driven.
