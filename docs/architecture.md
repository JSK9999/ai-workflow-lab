# Resort Reservation System - Architecture

## Tech Stack

| Layer | Technology | Reason |
|-------|-----------|--------|
| Frontend | React + TypeScript + Vite | SPA, 캘린더 UI |
| Backend | Node.js + Express + TypeScript | REST API |
| Database | PostgreSQL | 온프레미스, 관계형 |
| ORM | Prisma | 타입 안전, 마이그레이션 |
| Auth | JWT + bcrypt | 사내 이메일 기반 자체 인증 |
| Mail | Nodemailer (SMTP) | 자체 메일 서버 연동 |
| Test | Vitest | 비즈니스 로직 검증 |
| Scheduler | node-cron | 위약금 알림, 정산 자동화 |

## System Architecture

```
[Browser] <---> [Express API Server] <---> [PostgreSQL]
                      |
                [Nodemailer] ---> [SMTP Server]
                      |
                [node-cron] (스케줄러)
```

## Database Schema

### employees (임직원)
| Column | Type | Note |
|--------|------|------|
| id | UUID | PK |
| email | VARCHAR | 사내 이메일, UNIQUE |
| name | VARCHAR | |
| department | VARCHAR | 부서 |
| employee_number | VARCHAR | 사번 |
| is_active | BOOLEAN | 재직 여부 |
| is_admin | BOOLEAN | 관리자 여부 |
| password_hash | VARCHAR | bcrypt |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### resorts (리조트)
| Column | Type | Note |
|--------|------|------|
| id | UUID | PK |
| name | VARCHAR | 롯데/대명 |
| description | TEXT | |
| image_url | VARCHAR | |
| cancellation_days | INT | 위약금 기준 일수 (기본 7) |

### room_allocations (월별 배정)
| Column | Type | Note |
|--------|------|------|
| id | UUID | PK |
| resort_id | UUID | FK |
| check_in_date | DATE | 체크인 |
| check_out_date | DATE | 체크아웃 |
| room_type | VARCHAR | 객실 유형 |
| price_per_night | INT | 1박 요금 |
| status | ENUM | available / reserved / cancelled / completed |
| created_at | TIMESTAMP | |

### reservations (예약 신청)
| Column | Type | Note |
|--------|------|------|
| id | UUID | PK |
| employee_id | UUID | FK |
| allocation_id | UUID | FK (1지망) |
| second_choice_id | UUID | FK nullable (2지망) |
| status | ENUM | pending / won / lost / cancelled |
| applied_at | TIMESTAMP | |

### lottery_results (추첨 결과)
| Column | Type | Note |
|--------|------|------|
| id | UUID | PK |
| allocation_id | UUID | FK |
| winner_id | UUID | FK (당첨자) |
| priority_reason | VARCHAR | 미사용자 우선 / 지망순위 |
| decided_at | TIMESTAMP | |

### usage_history (사용 이력)
| Column | Type | Note |
|--------|------|------|
| id | UUID | PK |
| employee_id | UUID | FK |
| allocation_id | UUID | FK |
| actually_used | BOOLEAN | 실제 사용 여부 |
| subsidy_amount | INT | 지원금 (1박 10만원) |
| settled | BOOLEAN | 정산 완료 여부 |
| settled_at | TIMESTAMP | |

### waitlist (대기 순번)
| Column | Type | Note |
|--------|------|------|
| id | UUID | PK |
| allocation_id | UUID | FK |
| employee_id | UUID | FK |
| priority | INT | 순번 |
| created_at | TIMESTAMP | |

### notifications (알림 로그)
| Column | Type | Note |
|--------|------|------|
| id | UUID | PK |
| employee_id | UUID | FK |
| type | ENUM | lottery_result / cancellation / waitlist / settlement |
| subject | VARCHAR | |
| body | TEXT | |
| sent_at | TIMESTAMP | |
| is_sent | BOOLEAN | |

## API Design

### Auth
- POST /api/auth/login - 로그인
- POST /api/auth/logout - 로그아웃
- GET /api/auth/me - 현재 사용자

### Reservations (직원용)
- GET /api/resorts - 리조트 목록
- GET /api/allocations?month=2026-05 - 월별 배정 현황 (캘린더)
- POST /api/reservations - 예약 신청 (1지망/2지망)
- DELETE /api/reservations/:id - 예약 취소
- GET /api/reservations/my - 내 예약 목록

### Admin (관리자용)
- POST /api/admin/allocations - 월별 객실 배정 등록
- PUT /api/admin/allocations/:id - 배정 수정
- POST /api/admin/lottery/run - 추첨 실행
- GET /api/admin/lottery/results - 추첨 결과 조회
- POST /api/admin/lottery/confirm - 당첨 확정 + 메일 발송
- GET /api/admin/settlements?month=2026-05 - 정산 목록
- POST /api/admin/settlements/confirm - 정산 확정 + 재무팀 메일
- GET /api/admin/employees - 임직원 관리
- POST /api/admin/employees - 임직원 등록
- PUT /api/admin/employees/:id - 임직원 수정

### Waitlist
- POST /api/waitlist/:allocationId - 대기 등록
- DELETE /api/waitlist/:id - 대기 취소

## Folder Structure

```
resort-reservation/
├── backend/
│   ├── src/
│   │   ├── routes/        # Express 라우터
│   │   ├── services/      # 비즈니스 로직
│   │   ├── middleware/     # auth, error handler
│   │   ├── utils/         # mail, scheduler
│   │   ├── prisma/        # schema, migrations
│   │   └── app.ts         # Express 앱
│   ├── tests/             # Vitest 테스트
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/    # UI 컴포넌트
│   │   ├── pages/         # 페이지
│   │   ├── hooks/         # 커스텀 훅
│   │   ├── api/           # API 호출
│   │   └── App.tsx
│   └── package.json
└── docs/
    ├── architecture.md
    └── requirements.md
```

## Smart Lottery Engine (추첨 로직)

```
1. 해당 배정(allocation)에 대한 모든 신청 조회
2. 각 신청자의 사용 이력 조회
3. 우선순위 산정:
   - Priority 1: 사용 이력 없음 + 1지망
   - Priority 2: 사용 이력 없음 + 2지망
   - Priority 3: 사용 이력 있음 + 1지망
   - Priority 4: 사용 이력 있음 + 2지망
4. 동일 우선순위 내에서는 랜덤 선정
5. 당첨자 확정 → 나머지는 대기 순번 부여
```

## Scheduled Jobs (자동화)

| Job | Schedule | Action |
|-----|----------|--------|
| 위약금 경고 | 매일 09:00 | 체크인 8일 전 미확정 건 알림 |
| 정산 생성 | 매월 1일 | 전월 사용 내역 정산 목록 자동 생성 |

## Task Breakdown (병렬 구현 단위)

| Task | 영역 | 의존성 |
|------|------|--------|
| T1: DB 스키마 + Prisma 설정 | Backend | 없음 |
| T2: 인증 (로그인/JWT) | Backend | T1 |
| T3: 예약 API + 추첨 엔진 | Backend | T1 |
| T4: 관리자 API | Backend | T1 |
| T5: 알림 시스템 (메일) | Backend | T1 |
| T6: 정산 자동화 | Backend | T1 |
| T7: 프론트 - 로그인/캘린더 | Frontend | T2, T3 |
| T8: 프론트 - 관리자 페이지 | Frontend | T4 |
| T9: 테스트 코드 | Both | T2~T6 |
