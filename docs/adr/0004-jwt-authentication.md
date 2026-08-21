# ADR-0004: JWT Authentication with Role-Based Access Control

**Status:** Accepted  
**Date:** July 2026  
**Deciders:** Messier31 Technologies Engineering Team  

---

## Context

The HydraWatch system has two distinct authentication principals:
1. **Human users** (researchers, admins, auditors) accessing the dashboard and API
2. **IoT devices** (ESP32/RPi) sending telemetry readings

We need a stateless, scalable authentication mechanism that supports multiple user roles.

## Decision

- **Human users:** JWT Bearer tokens (access + refresh token pair)
- **IoT devices:** Per-device API keys sent in the `X-Device-API-Key` header, stored as SHA-256 hashes

## JWT Configuration

| Property | Value |
|---|---|
| Algorithm | HS256 |
| Access token lifetime | 24 hours |
| Refresh token lifetime | 30 days |
| Secret key source | `JWT_SECRET_KEY` env variable |

## RBAC Roles

| Role | Permissions |
|---|---|
| `researcher` | Read all data, generate reports, resolve alerts |
| `developer` | All researcher permissions + register devices |
| `admin` | All developer permissions + manage users, register water bodies |
| `auditor` | Read-only access to all data and audit logs |

## Device API Key Design

- On registration, a UUID-based API key is generated and returned **once** (never stored in plaintext).
- The SHA-256 hash of the key is stored in `devices.api_key_hash`.
- On telemetry ingestion, the provided key is hashed and compared against the stored hash.

## Consequences

- `python-jose` handles JWT encoding/decoding.
- `passlib[bcrypt]` handles password hashing for user accounts.
- `hashlib.sha256` handles device API key hashing.
- All protected endpoints use `Depends(get_current_user)` from `app/core/security.py`.
- Role-restricted endpoints additionally use `Depends(require_role("admin"))`.
