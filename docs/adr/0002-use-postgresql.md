# ADR-0002: Use PostgreSQL as the Primary Database

**Status:** Accepted  
**Date:** July 2026  
**Deciders:** Messier31 Technologies Engineering Team  

---

## Context

The system requires a database that can store:
- Structured relational data (users, devices, water bodies, alerts)
- High-frequency time-series telemetry (sensor readings at ≤1Hz per device)
- JSON metadata fields (audit log payloads)
- Future GIS geometry data (water body polygons)

## Decision

We will use **PostgreSQL 16** as the primary production database.

## Rationale

- **Reliability:** ACID-compliant, battle-tested in production at scale.
- **JSON/JSONB:** Native JSONB columns for `audit_logs.metadata` without a separate document store.
- **TimescaleDB Upgrade Path:** The `sensor_readings` table is a natural hypertable candidate. TimescaleDB is a PostgreSQL extension, so migration is non-breaking.
- **PostGIS Upgrade Path:** Water body polygon geometry can be added later with the PostGIS extension.
- **SQLite for Development/Edge:** SQLite is used for local unit tests and the Raspberry Pi edge buffer — it is structurally compatible with SQLAlchemy ORM models.

## MVP vs. Future

| Feature | MVP | Future |
|---|---|---|
| Engine | PostgreSQL 16 | PostgreSQL 16 |
| Time-series optimization | None (standard table) | TimescaleDB hypertable + continuous aggregates |
| Compression | None | TimescaleDB native compression |
| Retention | Manual | TimescaleDB retention policies |
| GIS | float lat/lng columns | PostGIS geometry columns |

## Consequences

- Alembic will manage all schema migrations.
- SQLAlchemy 2.0 async (`asyncpg`) will be the ORM driver.
- No raw SQL strings in application code — ORM only.
- Local tests will use SQLite via `aiosqlite`.
