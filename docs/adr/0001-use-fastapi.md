# ADR-0001: Use FastAPI as the Backend Web Framework

**Status:** Accepted  
**Date:** July 2026  
**Deciders:** Messier31 Technologies Engineering Team  

---

## Context

The HydraWatch backend needs a Python web framework capable of handling:
- High-frequency telemetry ingestion from IoT devices (target: 1–100 devices)
- Real-time data serving to the dashboard (WebSockets)
- Async I/O for database and device communication without blocking
- Auto-generated, interactive API documentation

## Decision

We will use **FastAPI** as the backend web framework.

## Rationale

| Criterion | FastAPI | Flask | Django REST |
|---|---|---|---|
| Async I/O (asyncio) | Native | Requires extensions | Limited |
| Auto OpenAPI docs | Built-in | Manual | drf-yasg |
| Pydantic validation | Native | Manual | Serializers |
| Performance | Very High | Medium | Medium |
| Type safety | Full | None | Partial |
| Learning curve | Low-Medium | Low | High |

FastAPI's native `async/await` support is essential for non-blocking telemetry ingestion, and its automatic OpenAPI 3.1 generation directly satisfies the requirement for an `openapi.yaml` contract.

## Consequences

- All route handlers will use `async def`.
- Dependencies will use FastAPI's `Depends()` injection system.
- Pydantic v2 is the required validation library.
- `uvicorn` with `gunicorn` workers will be the ASGI production server.
