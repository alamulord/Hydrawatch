# ADR-0005: Hardware Communication JSON Schema v1.0

**Status:** Accepted  
**Date:** July 2026  
**Deciders:** Messier31 Technologies Engineering Team  

---

## Context

The ESP32 sensor board must transmit structured data over UART to the Orange Pi supervisor. A well-defined, versioned schema prevents communication failures when firmware is updated independently of the backend.

## Decision

All telemetry payloads will conform to **JSON Schema v1.0** as defined in `docs/json_schema_v1.json`.

## Schema Definition

```json
{
  "$schema": "http://json-schema.org/draft-07/schema",
  "$id": "https://hydrawatch.org/schemas/telemetry/v1.0",
  "title": "HydraWatch Telemetry Payload v1.0",
  "type": "object",
  "required": [
    "protocol_version",
    "device_serial",
    "timestamp",
    "latitude",
    "longitude",
    "temperature_c",
    "ph",
    "turbidity_ntu",
    "dissolved_oxygen_mg_l",
    "tds_ppm"
  ],
  "properties": {
    "protocol_version": { "type": "string", "const": "v1.0" },
    "device_serial":    { "type": "string" },
    "timestamp":        { "type": "string", "format": "date-time" },
    "latitude":         { "type": "number", "minimum": -90, "maximum": 90 },
    "longitude":        { "type": "number", "minimum": -180, "maximum": 180 },
    "altitude_m":       { "type": ["number", "null"] },
    "temperature_c":    { "type": "number", "minimum": -40, "maximum": 85 },
    "ph":               { "type": "number", "minimum": 0, "maximum": 14 },
    "turbidity_ntu":    { "type": "number", "minimum": 0 },
    "dissolved_oxygen_mg_l": { "type": "number", "minimum": 0 },
    "tds_ppm":          { "type": "number", "minimum": 0 },
    "battery_level_pct": { "type": ["integer", "null"], "minimum": 0, "maximum": 100 }
  },
  "additionalProperties": false
}
```

## Versioning Strategy

- `protocol_version` is a **required field** in every packet.
- The Orange Pi supervisor rejects any packet with an unknown `protocol_version`.
- Schema versions are documented in `docs/json_schema_v<N>.json`.
- Breaking changes (adding required fields, changing types) require a major version bump and coordinated firmware + backend release.
- Additive changes (new optional fields) are non-breaking and increment a minor version.

## Communication Path

```
ESP32 → UART (115200 baud) → Orange Pi → USB Serial → Raspberry Pi → HTTPS → Cloud
```

The Orange Pi supervisor validates the payload against this schema using `jsonschema` (Python) before forwarding. Invalid packets are logged and dropped.

## Consequences

- `docs/json_schema_v1.json` is the binding contract between firmware and backend.
- Firmware developers must update the schema document before adding new sensor fields.
- The `POST /api/v1/telemetry` endpoint validates incoming payloads against the same schema.
