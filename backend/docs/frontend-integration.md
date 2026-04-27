# Frontend Integration Contract (Backend Repo Authoritative)

This document maps the current frontend prototype routes to backend contracts in `docs/api-contracts.md`.

## 1. Route-to-Endpoint Mapping

| Frontend Route | Page | Backend Endpoints |
|---|---|---|
| `/login` | Login | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| `/` | Overview | `GET /dashboard/summary` |
| `/device-control` | DeviceControl | `POST /devices/{device_id}/commands`, `GET /devices/{device_id}/state` |
| `/schedule` | Schedule | `GET/POST/PATCH/DELETE /automation/schedules`, `GET/POST/PATCH /automation/soil-threshold` |
| `/statistics` | Statistics | `GET /metrics/readings` |
| `/alerts` | Alerts | `GET/POST/PATCH /alerts/rules`, `GET /alerts`, `POST /alerts/{id}/ack` |
| `/device-management` | DeviceManagement | `GET/POST/PATCH/DELETE /devices` |
| `/user-management` | UserManagement | `GET/POST/PATCH/DELETE /users` |
| `/ai-disease` | AIDisease | mock only (Phase 2 reserved) |
| `/diagnosis-history` | DiagnosisHistory | mock only (Phase 2 reserved) |

## 2. Field Mapping (Prototype -> Backend)

## Login
| Prototype Field | Backend Field |
|---|---|
| `loginEmail` (UI label) | `username` |
| `loginPassword` | `password` |
| local `user.role` | `user.role` from `/auth/login` response |

## Device Control
| Prototype Field | Backend Field |
|---|---|
| `deviceStatus.pump` | `device="pump", action="on|off"` |
| `deviceStatus.led` | `device="led", action="on|off"` |
| `deviceStatus.servo` | `device="servo", action="set_angle", value=<0..180>` |

## Schedule
| Prototype Field | Backend Field |
|---|---|
| `time` | `start_time` + `end_time` |
| `days` | `weekdays[]` |
| `action` | `desired_state` |
| `enabled` | `enabled` |
| `device` | mapped `device_id` |

## Alerts
| Prototype Field | Backend Field |
|---|---|
| `sensor` | `sensor_type` |
| `minValue` | `min_value` |
| `maxValue` | `max_value` |
| `enabled` | `enabled` |
| history `severity` | backend `severity` |

## Users
| Prototype Field | Backend Field |
|---|---|
| `name` | `name` |
| `email` | `email` |
| `role` | `role` enum |
| `status` | `status` (`active|inactive`) |
| `lastLogin` | `last_login_at` |

## 3. Role/Route Visibility Matrix

| Route | farmer | manager | admin |
|---|---:|---:|---:|
| `/` | yes | yes | yes |
| `/device-control` | yes | yes | no |
| `/schedule` | no | yes | yes |
| `/statistics` | no | yes | yes |
| `/alerts` | yes | yes | yes |
| `/device-management` | no | yes | yes |
| `/user-management` | no | no | yes |
| `/ai-disease` | yes (mock) | yes (mock) | yes (mock) |
| `/diagnosis-history` | yes (mock) | yes (mock) | yes (mock) |

## 4. Polling Strategy (Phase 1)
- Default interval: `10s`.
- `/dashboard/summary`: poll every 10s.
- `/devices/{id}/state`: poll every 2s for up to 10s after command submit, then return to 10s background cadence.
- `/alerts`: poll every 10s for active alerts.
- `/metrics/readings`: on-demand fetch only when time range/filter changes.

## 5. Mock-to-Real Replacement Checklist by Page

## Login
- Replace local mock auth with `/auth/login`.
- Persist `access_token` + `user` in local storage.
- On app bootstrap, call `/auth/me`; if 401 then force `/login`.

## Overview
- Replace random sensor generators with `/dashboard/summary`.
- Derive status badges from backend threshold logic only.

## DeviceControl
- Replace direct state mutation with command POST + state polling.
- Keep optimistic UI optional, but always reconcile with `/devices/{id}/state`.

## Schedule
- Replace in-memory schedule array with schedule CRUD endpoints.
- Convert single-time prototype form to start/end interval contract.

## Statistics
- Replace static arrays with `GET /metrics/readings`.
- Render chart directly from `series` response; cards from `summary`.

## Alerts
- Replace in-memory config/history with alerts rule + history endpoints.
- Implement ack action using `POST /alerts/{id}/ack`.

## DeviceManagement
- Replace local devices array with `/devices` CRUD.
- Use backend values for connectivity/status and last-seen.

## UserManagement
- Replace local users array with `/users` CRUD.
- Enforce admin-only page guard based on `/auth/me` role.

## 6. AI Status in This Phase
- No AI backend integration now.
- Keep `AIDisease` and `DiagnosisHistory` pages in mock mode.
- Reserved Phase 2 APIs:
  - `POST /ai/diagnosis`
  - `GET /ai/diagnosis-history`
  - `POST /ai/diagnosis/{id}/feedback`

## 7. Source of Truth
- Contract authority: `backend/docs/api-contracts.md`.
- Any frontend type/interface diverging from this contract must be adapted in the frontend service layer, not by changing backend semantics without approval.
