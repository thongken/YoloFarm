# Prototype Handoff Checklist (Instructions-Only)

This checklist is for the engineer integrating the existing frontend prototype with backend APIs.

## 1. Frontend Modules to Replace Mock Data
- `src/app/pages/Login.tsx`
- `src/app/pages/Overview.tsx`
- `src/app/pages/DeviceControl.tsx`
- `src/app/pages/Schedule.tsx`
- `src/app/pages/Statistics.tsx`
- `src/app/pages/Alerts.tsx`
- `src/app/pages/DeviceManagement.tsx`
- `src/app/pages/UserManagement.tsx`

Keep mock for now:
- `src/app/pages/AIDisease.tsx`
- `src/app/pages/DiagnosisHistory.tsx`

## 2. Required Frontend Service Functions
Create an API layer with signatures equivalent to:

```ts
login(payload: { username: string; password: string }): Promise<LoginResponse>
logout(): Promise<void>
getMe(): Promise<UserProfile>

getDashboardSummary(farmId: number): Promise<DashboardSummary>

sendDeviceCommand(deviceId: number, payload: DeviceCommandRequest): Promise<CommandCreated>
getDeviceState(deviceId: number): Promise<DeviceState>
listDevices(farmId: number): Promise<Device[]>
createDevice(payload: DeviceCreate): Promise<Device>
updateDevice(id: number, payload: DeviceUpdate): Promise<Device>
deleteDevice(id: number): Promise<void>

listSchedules(farmId: number): Promise<Schedule[]>
createSchedule(payload: ScheduleCreate): Promise<Schedule>
updateSchedule(id: number, payload: ScheduleUpdate): Promise<Schedule>
deleteSchedule(id: number): Promise<void>
getSoilThreshold(plotId: number): Promise<SoilRule>
upsertSoilThreshold(payload: SoilRuleUpsert): Promise<SoilRule>

getMetrics(params: MetricsQuery): Promise<MetricsResponse>

listAlertRules(farmId: number): Promise<AlertRule[]>
createAlertRule(payload: AlertRuleCreate): Promise<AlertRule>
updateAlertRule(id: number, payload: AlertRuleUpdate): Promise<AlertRule>
listAlerts(params: AlertQuery): Promise<AlertEvent[]>
ackAlert(id: number): Promise<AlertAck>

listUsers(params: UserListQuery): Promise<UserListResponse>
createUser(payload: UserCreate): Promise<User>
updateUser(id: number, payload: UserUpdate): Promise<User>
deleteUser(id: number): Promise<void>
```

## 3. Route Acceptance Checklist

## `/`
- Calls `GET /dashboard/summary` on load.
- Polls every 10 seconds.
- Sensor and connectivity cards come from API only.

## `/device-control`
- Pump/LED/Servo actions call `POST /devices/{id}/commands`.
- Status reconciled by `GET /devices/{id}/state`.

## `/schedule`
- List/create/update/delete schedules using `/automation/schedules`.
- Form submits interval model (`start_time`, `end_time`, `weekdays[]`, `desired_state`, `enabled`).

## `/statistics`
- Charts and summary cards populated from `/metrics/readings`.
- Supports range and bucket filters.

## `/alerts`
- Rule editor backed by `/alerts/rules`.
- History panel backed by `/alerts`.
- Acknowledge action calls `/alerts/{id}/ack`.

## `/device-management`
- Device list comes from `/devices`.
- Add/edit/delete call device CRUD APIs.

## `/user-management`
- Uses `/users` CRUD.
- Route accessible only for `admin`.

## 4. Auth/Session Rules
- Login request uses `username`, not email.
- Store `access_token` and backend `user` payload in local storage.
- Global API client injects bearer token.
- On any `401`, clear session and navigate to `/login`.

## 5. Environment and CORS
- Frontend env: `VITE_API_BASE_URL`.
- Backend must allow frontend origin in CORS (dev and production).
- Do not use prototype Supabase service for Core MVP runtime calls.

## 6. Non-Goals in This Pass
- No AI endpoint integration.
- No websocket/SSE; polling only.
- No UI redesign requirement.
