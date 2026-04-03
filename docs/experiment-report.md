# 리조트 예약 통합 관리 시스템 - 실험 보고서

## 실험 개요

| 항목 | 내용 |
|------|------|
| 실험자 | 김재선 (FE1팀) |
| 기간 | 2026.04.02 (1일) |
| 목표 | AI 코딩 에이전트와 협업하여 기획~풀스택 개발 전 과정을 1인이 수행할 수 있는지 검증 |
| 도구 | Claude Code (Opus), gstack (설계/리뷰 스킬), Cursor |
| 환경 | 온프레미스 (Docker Compose) |

---

## 1. MVP 구성

### 시스템 아키텍처

```
[Browser] ── nginx(80) ──┬── /api/* ── Express(3000) ── PostgreSQL(5432)
                          ├── /uploads/* ── Static Files
                          └── /* ── React SPA
```

### 기술 스택

| 레이어 | 기술 |
|--------|------|
| Frontend | React 19 + TypeScript + Vite + Tailwind CSS v4 |
| Backend | Node.js + Express 5 + TypeScript |
| Database | PostgreSQL 16 |
| ORM | Prisma 7 |
| 인증 | JWT + bcrypt |
| 메일 | Nodemailer (SMTP) |
| 스케줄러 | node-cron |
| 배포 | Docker Compose (nginx + Express + PostgreSQL) |

### 주요 기능

| 기능 | 설명 | 대상 |
|------|------|------|
| 로그인 | 사내 이메일 + 비밀번호 (JWT 24h) | 전체 |
| 배정 현황 | 월별 리조트 카드 (사진, 명소, 가격) | 직원 |
| 예약 신청 | 1지망/2지망 선택, 중복 방지 | 직원 |
| 내 예약 | 신청/당첨/미당첨 상태 확인, 취소 | 직원 |
| 리조트 관리 | CRUD + 이미지 드래그앤드롭 업로드 | 관리자 |
| 객실 배정 | 월별 배정 등록/수정 | 관리자 |
| 추첨 엔진 | 미사용자 우선, 지망순위, 동순위 랜덤 | 관리자 |
| 당첨 알림 | 확정 시 당첨자에게 메일 자동 발송 | 자동 |
| 공지 발송 | HTML 메일 미리보기 + 발송 | 관리자 |
| 이용 확인 | 실제 숙박 여부 토글 | 관리자 |
| 정산 관리 | 1박 10만원 자동 계산, 확정/재무팀 전송 | 관리자 |
| 대기 시스템 | 추첨 미당첨자 자동 대기순번 부여 | 자동 |
| 위약금 경고 | 체크인 8일 전 미확정 건 알림 (매일 09:00) | 자동 |

---

## 2. 인증 구조

```
[클라이언트]                    [서버]
    │                             │
    ├── POST /api/auth/login ────>│ 이메일 조회 → bcrypt 비교
    │<── { token, employee } ─────│ JWT 생성 (24h 만료)
    │                             │
    ├── GET /api/auth/me ────────>│ Authorization: Bearer <token>
    │   (이후 모든 요청)           │ → JWT 검증 → DB에서 사용자 조회
    │<── { employee } ────────────│ → req.employee에 설정
    │                             │
    ├── 관리자 API ──────────────>│ auth 미들웨어 → adminGuard 미들웨어
    │                             │ → isAdmin 체크
```

- 비밀번호: bcrypt (cost 12)
- 토큰: JWT (HS256, 24시간 만료)
- 보안: 로그인 실패 시 이메일 존재 여부 미노출 ("이메일 또는 비밀번호가 올바르지 않습니다")
- 관리자 분리: auth + adminGuard 2중 미들웨어

---

## 3. 데이터베이스 설계

### ERD (8개 테이블)

```
employees (임직원)
├── id, email(UNIQUE), name, department, employeeNumber
├── isActive, isAdmin, passwordHash
└── 1:N → reservations, lotteryResults, usageHistory, waitlist, notifications

resorts (리조트)
├── id, name, description, imageUrl, location, attractions, attractionImage
└── 1:N → roomAllocations

room_allocations (월별 배정)
├── id, resortId(FK), checkInDate, checkOutDate, roomType, pricePerNight
├── status (AVAILABLE / RESERVED / CANCELLED / COMPLETED)
└── 1:N → reservations, lotteryResults, usageHistory, waitlist

reservations (예약 신청)
├── id, employeeId(FK), allocationId(FK), secondChoiceId(FK nullable)
└── status (PENDING / WON / LOST / CANCELLED)

lottery_results (추첨 결과)
├── id, allocationId(FK), winnerId(FK), priorityReason
└── decidedAt

usage_history (사용 이력)
├── id, employeeId(FK), allocationId(FK), actuallyUsed
└── subsidyAmount, settled, settledAt

waitlist (대기 순번)
├── id, allocationId(FK), employeeId(FK), priority
└── createdAt

notifications (알림 로그)
├── id, employeeId(FK), type, subject, body
└── isSent, sentAt
```

### 마이그레이션
- Prisma Migrate로 스키마 버전 관리
- Docker 시작 시 `prisma migrate deploy` 자동 실행

---

## 4. 배포 구조

### Docker Compose 구성

```yaml
services:
  db:        PostgreSQL 16 (포트 5432)
  backend:   Express + Prisma (포트 3000)
  frontend:  nginx + React SPA (포트 80)
```

### 실행 방법

```bash
# 시작
docker compose up -d

# 시드 데이터
docker compose exec backend npx tsx src/seed.ts

# 종료
docker compose down

# 접속
http://localhost        (본인)
http://10.30.141.25     (사내 네트워크)
```

### 특징
- 단일 명령어로 전체 환경 구성
- 마이그레이션 자동 실행
- 이미지 업로드 볼륨 영속화
- DB 데이터 볼륨 영속화
- nginx 리버스 프록시 (프론트/API/업로드 통합)

---

## 5. 메일 발송

### 구성

| 항목 | 값 |
|------|-----|
| 전송 방식 | Nodemailer + SMTP |
| SMTP 서버 | mail.ex-em.com:587 |
| 발신자 | SMTP 계정 |
| TLS | rejectUnauthorized: false |

### 발송 유형

| 유형 | 트리거 | 내용 |
|------|--------|------|
| 당첨 알림 | 관리자가 "확정 및 알림" 클릭 | 당첨 안내 |
| 위약금 경고 | 스케줄러 (매일 09:00) | 체크인 8일 전 미확정 건 |
| 공지 메일 | 관리자가 "공지 발송" 클릭 | 월별 배정 안내 (HTML 템플릿) |
| 정산 전송 | 관리자가 "재무팀 전송" 클릭 | 월별 정산 요약 |

### 알림 처리 흐름
```
이벤트 발생 → notifications 테이블 저장 → sendPendingNotifications() → SMTP 발송 → isSent=true 갱신
```

---

## 6. 평가 지표

### 6-1. 작업 시간 (Man-Hour)

| 단계 | 소요 시간 | 비고 |
|------|----------|------|
| 설계 (아키텍처, DB, API) | ~20분 | AI가 초안, 사람이 검증 |
| 백엔드 병렬 구현 (4 Agent) | ~3분 (실시간) | 4개 동시 실행, 가장 긴 건 140초 |
| 백엔드 통합 | ~4분 | 1 Agent가 전체 정합성 확보 |
| 코드 리뷰 + 버그 수정 | ~10분 | 13개 이슈 발견, critical 5개 수정 |
| DB 세팅 + 실행 테스트 | ~10분 | Docker PostgreSQL 활용 |
| 프론트 병렬 구현 (2 Agent) | ~2분 (실시간) | 직원용/관리자용 동시 |
| UI 리디자인 (Tailwind) | ~30분 | 3회 반복 개선 |
| 기능 추가 (이용확인, 공지, 업로드 등) | ~40분 | 요구사항 기반 반복 |
| 테스트 코드 | ~2분 | 18개 테스트 자동 생성 |
| Docker 배포 | ~15분 | Compose 구성 + 빌드 + 검증 |
| **총 합계** | **약 2시간 (점심 제외)** | **10:23~13:27, 점심 1시간 제외** |

### 6-2. 비즈니스 로직 및 테스트

| 항목 | 상태 | 설명 |
|------|------|------|
| 추첨 우선순위 | 검증 완료 | 미사용자 우선 → 지망순위 → 동순위 랜덤 |
| 정산 계산 | 검증 완료 | 박수 자동 계산, 1박 10만원 |
| 중복 신청 방지 | 검증 완료 | 동일 배정 중복 신청 시 409 에러 |
| 테스트 커버리지 | 18개 통과 | 추첨(8), 정산(4), 인증(6) |
| E2E 테스트 | 12개 통과 | 로그인~정산까지 전체 플로우 |

### 6-3. 보안 및 권한 관리

| 항목 | 구현 |
|------|------|
| 비밀번호 저장 | bcrypt (cost 12) |
| 인증 토큰 | JWT (24h 만료) |
| 권한 분리 | auth + adminGuard 2중 미들웨어 |
| 입력 검증 | 이메일 형식, 날짜 유효성, 가격 범위, enum 값 |
| 에러 메시지 | 이메일 존재 여부 미노출 |
| passwordHash | API 응답에서 제외 (select로 필터링) |
| .env | .gitignore에 포함, 시크릿 커밋 방지 |

### 6-4. 코드 퀄리티 (유지보수)

| 항목 | 상태 |
|------|------|
| TypeScript strict mode | 전체 적용 |
| 파일 크기 | 대부분 100줄 이하 (300 LOC 제한 준수) |
| 관심사 분리 | routes / services / middleware / utils 분리 |
| 타입 안전성 | Prisma 생성 타입 + 프론트 공유 타입 |
| 코드 리뷰 | AI 리뷰 13개 이슈 발견 → 수정 |
| 린트 | tsc --noEmit 전체 통과 |

### 6-5. 운영 효율성

| 항목 | 기존 (수동) | 시스템 도입 후 |
|------|------------|---------------|
| 예약 접수 | 메일로 접수 → 수동 정리 | 시스템에서 직접 신청 |
| 추첨 | 수동 우선순위 계산 | 버튼 1번으로 자동 추첨 |
| 당첨 안내 | 개별 메일 작성 | 자동 메일 발송 |
| 이용 확인 | 엑셀 수동 관리 | 토글 버튼 |
| 정산 | 수동 계산 + 메일 작성 | 자동 계산 + 재무팀 전송 |
| 위약금 관리 | 담당자 기억에 의존 | 스케줄러 자동 경고 |
| 공지 발송 | 매번 메일 직접 작성 | 미리보기 + 원클릭 발송 |

### 6-6. AI 협업 및 창의성

#### 실험 방법론: 하이브리드 워크플로우

두 가지 오픈소스의 **워크플로우 구조**를 참고하여 결합:

| 출처 | 참고한 것 | 실제 사용 |
|------|----------|----------|
| [gstack](https://github.com/garrytan/gstack) | 설계→리뷰→QA 순서의 **프로세스 구조** | 스킬 자체는 미사용, 워크플로우 패턴만 차용 |
| [ClawTeam](https://github.com/HKUDS/ClawTeam) | 여러 Agent를 **병렬 실행**하는 아이디어 | 도구 미설치, 병렬 실행 개념만 차용 |

> 두 도구 모두 직접 실행하지는 않았고, 워크플로우 설계의 참고 자료로만 활용했다.

#### 실제 적용 구조

```
1. 설계 (AI 1)           ← 요구사항 문서에서 아키텍처 추출
2. 병렬 구현 (Agent 4개)  ← 설계 문서 기반으로 Agent별 작업 분할
3. 통합 (AI 1)           ← 전체 정합성 확보
4. 리뷰 (AI 1)           ← 코드 리뷰
5. 최종 판단 (사람)       ← 방향성 결정, 기능 검증
```

#### 설계 문서 생성 과정

설계(architecture.md)는 gstack 스킬이 아니라 **요구사항 문서에서 직접 추출**:

```
입력: 운영관리팀 업무 정리.md + 실험가이드.md
  ↓
변환: 명사 → 테이블, 동사 → API, 규칙 → 서비스 로직
  ↓
출력: architecture.md (스택, DB 스키마, API 설계, 추첨 로직)
```

| 요구사항 원문 | 추출한 설계 |
|-------------|-----------|
| "1지망/2지망을 기재해 신청" | reservations (allocationId + secondChoiceId) |
| "사용 이력이 없는 신청자를 최우선" | 추첨 엔진 P1~P4 우선순위 |
| "1박당 10만원 숙박지원금" | SUBSIDY_PER_NIGHT = 100,000 |
| "위약금 기준 7일보다 하루 앞선 8일 전" | 스케줄러 체크인 8일 전 경고 |

이 설계 문서가 이후 모든 Agent 프롬프트의 원천이 되었다.

#### 병렬 구현 실적

```
T1 (DB 세팅) ──┬── T2 인증 (47초)     ──┐
               ├── T3 예약+추첨 (140초)  ──┤── 통합 (221초)
               ├── T5 알림 (58초)       ──┤
               └── T6 정산 (72초)       ──┘
```

4개 작업을 동시 실행 → 순차 대비 약 3배 속도 향상

#### AI가 하위 Agent에게 전달한 프롬프트 패턴

사람이 직접 프롬프트를 쓴 것이 아니라, 메인 AI(오케스트레이터)가 architecture.md를 기반으로 각 Agent에게 프롬프트를 자동 생성하여 전달했다.

1. **공유 컨텍스트 주입**: 모든 Agent에게 스택, import 경로, 모델 구조 등 동일 환경 정보 제공
   ```
   Stack: Express 5 + TypeScript + Prisma 7
   DB utility: import prisma from "../utils/db"
   Models: Employee, Resort, RoomAllocation...
   ```

2. **산출물 명시**: 만들 파일 목록과 각 파일의 역할을 구체적으로 지정
   ```
   Create these files:
   1. src/routes/reservation.ts - Express router
   2. src/services/lottery.ts - Smart lottery engine
   ```

3. **제약 조건**: 파일 크기, 코딩 규칙 사전 고지
   ```
   Rules: Keep each file under 100 lines, Validate inputs,
   Use transactions for lottery, TypeScript strict mode
   ```

4. **역할 지정** (리뷰 단계): 특정 관점으로 코드를 보도록 지시
   ```
   You are a senior code reviewer. Check for:
   Bugs, Security, Type safety, Business logic...
   ```

#### 사람이 한 것 vs AI가 한 것

| 역할 | 사람 | AI |
|------|------|-----|
| 요구사항 제공 | O | |
| 하이브리드 워크플로우 설계 | O | |
| 기술 스택 결정 | O (확인/승인) | O (제안) |
| 아키텍처 문서 생성 | | O (요구사항에서 추출) |
| Agent 프롬프트 작성 | | O (아키텍처 기반 자동 생성) |
| 코드 구현 | | O (병렬 Agent) |
| 기능 검증/피드백 | O (브라우저 테스트) | |
| UI 방향 결정 | O ("더 이쁘게", "상품처럼") | O (구현) |
| 버그 리포트 | O ("동작 안 하는데") | O (수정) |

#### 느낀 문제점

| 문제 | 원인 | 해법 |
|------|------|------|
| 병렬 Agent 간 코드 스타일 불일치 | 각 Agent가 독립적으로 작업 | 통합 단계에서 1개 Agent가 전체 정합성 확보 |
| 에러 처리 누락 | Agent가 happy path 위주로 생성 | 코드 리뷰 단계 필수 (13개 이슈 발견) |
| Prisma 7 호환성 | 최신 버전 변경사항 미반영 | 통합 Agent가 빌드 테스트로 발견/수정 |
| 프론트 API 경로 불일치 | 백엔드 error 필드 vs 프론트 message 필드 | 실제 브라우저 테스트에서 발견 |
| UI 퀄리티 | AI 기본 생성 UI가 밋밋 | 사람의 반복 피드백이 필수 |
| gstack 스킬 미활용 | 설치만 하고 실제 실행 안 함 | 워크플로우 패턴만 참고해도 충분 |

#### 핵심 인사이트

> "AI를 팀으로 만들지 말고, 내 능력의 증폭기로 써라"

- 도구(gstack, ClawTeam)를 그대로 쓰는 것보다 **핵심 아이디어만 차용**하는 게 더 실용적
- AI 여러 개를 자율적으로 협업시키는 것보다 **사람이 오케스트레이터 역할**을 하는 것이 효과적
- 설계 문서가 곧 프롬프트의 원천 -- **설계 없이 병렬 실행하면 통합 불가**
- UI 퀄리티는 AI 단독으로 안 나옴 -- **사람의 반복 피드백이 결정적**
- 코드 생성보다 **코드 리뷰 단계가 품질에 더 큰 영향**

---

## 7. 결론

### 실험 결과

| 질문 | 답 |
|------|-----|
| 1인 + AI로 풀스택 개발이 가능한가? | **가능** (약 2~3시간에 MVP 완성) |
| 결과물이 유지보수 가능한 수준인가? | **가능** (TypeScript strict, 테스트 18개, 관심사 분리) |
| 엔터프라이즈 환경에서 쓸 수 있는가? | **조건부 가능** (보안 강화, 에러 핸들링 보완 필요) |

### 추후 개선 사항

- [ ] 이미지 업로드를 URL 방식에서 완전한 파일 업로드로 전환
- [ ] 전사 공지 메일 발송 (현재 테스트: 본인에게만)
- [ ] 대기 순번 자동 승격 (취소 발생 시)
- [ ] 임직원 DB 그룹웨어 연동 (현재 수동 등록)
- [ ] HTTPS 적용
- [ ] 접근 로그 및 감사 추적
