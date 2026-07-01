# SAFETY NOVA API — LINSOL 스마트 통합 안전 플랫폼

> **린솔(LINSOL)** 의 *Smart Integrated Safety Platform (SAFETY NOVA)* 를 위한
> 프로덕션 수준의 **NestJS + PostgreSQL** REST API 백엔드입니다.
>
> 음향 기반 IoT 안전 감지 하드웨어(**Acoustic F / Acoustic S / SkyShield**)에서
> 수집되는 실시간 텔레메트리를 수집·분석하여 위험을 감지하고, 경보를 발령하며,
> 위험성평가·감사 증빙 등 법적 의무 이행(중대재해처벌법 대응)을 지원합니다.

---

## 1. 이 프로젝트가 하는 일 (제품 매핑)

린솔 SAFETY NOVA 소개 자료의 3단계 솔루션 흐름을 그대로 백엔드로 구현했습니다.

| 소개 자료의 개념 | 구현된 백엔드 기능 |
|---|---|
| **Hazard Detection** (위험 감지) — 스마트 안전장비/IoT 센서 | `telemetry` 모듈 + `HazardRulesEngine` (실시간 위험 판정) |
| **Data Control** (데이터 제어) — 통합 대시보드/모니터링 | `alerts` 요약 API, `realtime` WebSocket 브로드캐스트 |
| **Proof of Obligation** (의무 이행 증빙) — 법적 기록 자동화 | `risk-assessments`(위험성평가/JSA), `audit`(감사 로그) |

**하드웨어 → 위험 유형 매핑**

| 디바이스 | 역할 | 감지하는 위험(HazardType) |
|---|---|---|
| **Acoustic F** | 주행 환경 감지 (지게차/차량 사각지대) | `COLLISION`, `PROXIMITY_INTRUSION` |
| **Acoustic S** | 정밀 음향 위치 송신기 | `LOCATION` 추적, `NOISE` |
| **SkyShield** | 고소 작업자 추락 감지 웨어러블 | `FALL` (즉시 CRITICAL) |
| 가스/PPE/온도 센서 | 환경·보호구 모니터링 | `GAS_EXPOSURE`, `PPE_VIOLATION`, `HEAT_STRESS` |

---

## 2. 전체 아키텍처

```
                    ┌─────────────────────────────────────────────┐
   IoT Devices      │                 SAFETY NOVA                  │
 (Acoustic F/S,     │                                             │
  SkyShield ...)    │   ┌──────────────┐        ┌──────────────┐  │
        │  HMAC     │   │   API (Nest) │  emit   │   RabbitMQ   │  │
        └──────────▶│   │  HTTP :3000  │────────▶│   (durable)  │  │
                    │   └──────┬───────┘         └──────┬───────┘  │
  Dashboards ◀──WS──│          │                        │ consume  │
  (Managers/        │          ▼                        ▼          │
   Workers)         │   ┌──────────────┐         ┌──────────────┐  │
                    │   │  PostgreSQL  │◀────────│ Worker (Nest │  │
                    │   │  (TypeORM)   │         │ microservice)│  │
                    │   └──────────────┘         └──────────────┘  │
                    │          ▲                                   │
                    │      Redis (cache / rate-limit store)        │
                    └─────────────────────────────────────────────┘
```

### 요청 흐름 (텔레메트리 → 경보)
1. 디바이스가 `POST /api/v1/telemetry/ingest` 로 배치 전송 (**HMAC-SHA256 서명** + 타임스탬프 재전송 방지).
2. API가 텔레메트리를 저장하고 디바이스 heartbeat 갱신.
3. `HazardRulesEngine` 이 **동기적으로** 각 리딩을 임계값 규칙에 대입 → 위험 시 `Alert` 생성.
4. 무거운 후처리(사이트 위험점수 재계산, 알림 발송)는 **RabbitMQ 로 비동기 위임** → HTTP 지연 최소화 & 트래픽 안정성 확보.
5. **Worker** 프로세스가 큐를 소비하여 사이트 위험도 재계산 + WebSocket 으로 대시보드에 실시간 브로드캐스트.

---

## 3. 기술 스택 & 설계 원칙

| 영역 | 선택 | 이유 |
|---|---|---|
| 프레임워크 | **NestJS 10** (모듈러 모놀리식) | 도메인 모듈 분리, DI, 확장 용이 |
| DB | **PostgreSQL** + TypeORM | 관계형 무결성, `jsonb` 유연성, 마이그레이션 |
| 비동기 처리 | **RabbitMQ** (durable queue, prefetch, manual ack) | 트래픽 스파이크 흡수, 수평 확장 |
| 워커 | 독립 **microservice** 프로세스 | HTTP 경로와 무거운 작업 분리 |
| 캐시/레이트리밋 | **Redis** | 분산 환경 대응 |
| 실시간 | **Socket.IO** 게이트웨이 | 대시보드 라이브 경보/위치 |
| 인증 | **JWT (access + refresh)**, Argon2id 해시 | 무상태 인증 + 서버측 세션 폐기(refresh 회전) |
| 인가 | **RBAC** (5개 역할) 가드 | 안전관리자/근로자/관리자 권한 분리 |
| 디바이스 인증 | **HMAC-SHA256** + 재전송 방지 | 고빈도 ingest 를 사용자 인증과 분리 |

### 보안 / 속도 / 안정성 체크리스트
- **보안**: Helmet, 전역 입력 검증(`whitelist`+`forbidNonWhitelisted`), Argon2id, refresh 토큰 해시 저장 및 회전, HMAC 디바이스 서명, 로그 민감정보 redact, 환경변수 fail-fast 검증(프로덕션에서 `synchronize` 강제 차단).
- **속도**: 응답 압축(gzip), 커넥션 풀 튜닝, 배치 ingest(최대 500건), 규칙엔진 O(1) 판정, 무거운 작업 비동기 위임.
- **안정성**: DB 재접속 재시도, RabbitMQ manual-ack + durable queue, 헬스체크(liveness/readiness), 전역 예외 필터(일관된 에러 포맷), 낙관적 잠금(version), soft-delete.
- **트래픽 안정성**: 전역 스로틀링 + 엔드포인트별 세분화 제한(login 10/분, register 5/분, ingest 1000/분), 큐 기반 back-pressure(prefetch).

---

## 4. 도메인 모듈 구조

```
src/
├── config/                 # 타입 세이프 설정 + 환경변수 검증
├── common/                 # enums, base entity, DTO, 인터셉터, 필터, 데코레이터, 가드
├── database/               # data-source, DatabaseModule, migrations, seeds
├── messaging/              # RabbitMQ 클라이언트(producer) 모듈
├── modules/
│   ├── auth/               # JWT 로그인/회원가입/refresh/logout, 가드, 전략
│   ├── users/              # 사용자 CRUD, 비밀번호 해시
│   ├── organizations/      # 멀티테넌트(고객사)
│   ├── sites/              # 현장 + 구역(zone, 제한구역)
│   ├── devices/            # IoT 디바이스 등록/상태/heartbeat
│   ├── telemetry/          # 텔레메트리 수집 + HazardRulesEngine + HMAC 가드
│   ├── alerts/             # 경보 생성/확인/해제/요약(대시보드)
│   ├── risk-assessments/   # 위험성평가(JSA) + 승인 워크플로우
│   ├── audit/              # 감사 로그(컴플라이언스 증빙)
│   ├── realtime/           # WebSocket 게이트웨이
│   └── health/             # liveness / readiness 프로브
├── worker/                 # RabbitMQ consumer(WorkerModule/Controller)
├── main.ts                 # HTTP API 부트스트랩
└── worker.ts               # Worker 프로세스 부트스트랩
```

---

## 5. 실행 방법

### Docker (권장)
```bash
cp .env.example .env      # 시크릿 값 수정 (JWT/HMAC 시크릿은 16자 이상)
docker compose up --build # api:3000 + worker + postgres + redis + rabbitmq
```
컨테이너 기동 후 (최초 1회) 마이그레이션 & 시드:
```bash
docker compose exec api npm run migration:run
docker compose exec api npm run seed
```

### 로컬 개발
```bash
npm install
# postgres/redis/rabbitmq 는 docker compose up postgres redis rabbitmq 로 띄우기
npm run migration:run
npm run seed
npm run start:dev    # HTTP API (watch)
npm run worker:dev   # Worker (watch, 별도 터미널)
```

- API 문서(Swagger): `http://localhost:3000/api/docs`
- RabbitMQ 관리 UI: `http://localhost:15672`

**시드 계정**: `admin@linsol.kr` / `ChangeMe!123` (PLATFORM_ADMIN)

---

## 6. 주요 API (prefix: `/api/v1`)

### 인증
| Method | Path | 설명 |
|---|---|---|
| POST | `/auth/register` | 회원가입 + 토큰 발급 |
| POST | `/auth/login` | 로그인 |
| POST | `/auth/refresh` | refresh 토큰 교환 |
| POST | `/auth/logout` | 세션(refresh) 폐기 |
| GET  | `/auth/me` | 내 프로필 |

### 텔레메트리 (디바이스)
```
POST /api/v1/telemetry/ingest
Headers: x-device-id, x-timestamp, x-signature (HMAC-SHA256 of `${timestamp}.${rawBody}`)
Body: { "readings": [ { "type":"FALL", "value":6, "recordedAt":"..." }, ... ] }
```

### 경보 / 대시보드
| Method | Path | 설명 |
|---|---|---|
| GET | `/alerts` | 경보 목록(필터·페이지네이션) |
| GET | `/alerts/summary?organizationId=...` | 심각도별 미해결 경보 집계 |
| PATCH | `/alerts/:id/acknowledge` | 경보 확인 |
| PATCH | `/alerts/:id/resolve` | 경보 해제 / 오탐 처리 |

### 리소스 CRUD
`/organizations`, `/sites`(+`/sites/:id/zones`), `/devices`, `/risk-assessments`,
`/users`

### 헬스체크
`GET /health/live`, `GET /health/ready`

---

## 7. 응답 포맷

성공:
```json
{ "success": true, "data": { ... }, "meta": { ...페이지네이션 }, "timestamp": "...", "path": "/api/v1/..." }
```
에러:
```json
{ "success": false, "statusCode": 400, "error": "BadRequest", "message": "...", "timestamp": "...", "path": "..." }
```

---

## 8. 테스트 & 빌드

```bash
npm run build     # 타입체크 + 컴파일
npm test          # 유닛 테스트 (HazardRulesEngine 규칙 검증 포함)
npm run test:cov  # 커버리지
```

---

## 9. 향후 확장 아이디어
- 실 알림 채널 연동(FCM push / SMS / e-mail / webhook) — 현재는 워커에서 로깅 + WebSocket.
- 텔레메트리 테이블 파티셔닝 또는 TimescaleDB 도입(대량 시계열).
- 위험성평가 PDF 자동 생성(감사 대응 증빙).
- ML 기반 이상 탐지 서비스로 `HazardRulesEngine` 보강(인터페이스 이미 분리되어 있음).
- 감사 로그 자동 기록 인터셉터.

---

*Built for LINSOL — "Hearing the Invisible, Protecting the Invaluable."*
