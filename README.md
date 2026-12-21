# 사내 도서관 시스템

임직원이 소장 도서를 검색하고 대출 현황을 확인하며, 운영자가 도서와 대출·반납을 관리하는 사내 웹 앱입니다. 초기 구현은 Next.js App Router, TypeScript, PostgreSQL, Drizzle, Better Auth를 사용합니다.

## 첫 구현 범위

- 이메일·비밀번호 로그인과 임직원·운영자 권한
- 도서 검색, 그리드·리스트 보기, 분야·대출 가능 필터, 소장 위치와 대출 가능 수량
- 본인의 대출 이력
- 판본·소장본 등록, 대출·반납·분실 처리, 연체 목록
- 개발용 명령을 통한 계정 생성

## 로컬 개발 준비

Node.js 24, pnpm과 PostgreSQL 18을 사용합니다. 로컬 PostgreSQL은 제공된 Docker Compose 파일로 실행하거나 기존 개발용 인스턴스를 사용할 수 있습니다.

1. 프로젝트 루트에 `.env`를 만듭니다. Compose를 사용하면 `LOCAL_POSTGRES_PASSWORD`에 로컬 DB 비밀번호를 정하고, `DATABASE_URL`을 `postgresql://library:<URL 인코딩한 비밀번호>@127.0.0.1:5432/internal_library` 형식으로 지정합니다. 기존 PostgreSQL을 사용하면 그 서버의 연결 URL을 `DATABASE_URL`에 넣습니다.
2. `BETTER_AUTH_URL`을 `http://localhost:3000`으로 지정하고, `BETTER_AUTH_SECRET`에는 길이가 32자 이상인 임의 값을 사용합니다. `openssl rand -base64 32`로 로컬 값을 만들 수 있습니다.
3. 개발용 정책값 예시는 `LIBRARY_TIME_ZONE=Asia/Seoul`, `LOAN_PERIOD_DAYS=14`, `MAX_ACTIVE_LOANS=3`입니다. 반납 예정일은 대출일에서 지정한 일수를 더한 날이며, 그다음 날부터 연체로 표시합니다.

저장소의 마이그레이션을 `pnpm db:migrate`로 적용합니다. 스키마를 변경할 때는 `pnpm db:generate`로 SQL을 생성하고 확인한 후 적용합니다.

```sh
pnpm install --frozen-lockfile
docker compose up -d db
pnpm db:migrate
pnpm dev
```

Compose의 DB는 로컬 주소 `127.0.0.1:5432`의 `internal_library` 데이터베이스를 사용합니다. 개발 서버를 시작하면 `http://localhost:3000` 또는 `http://127.0.0.1:3000`에서 로그인할 수 있습니다. 로그인 이후 화면을 사용하려면 아래에서 개발용 계정을 생성합니다.

## 개발용 계정 만들기

`pnpm account:demo`는 로컬 개발 DB에 `admin@example.test` 운영자와 `user@example.test` 임직원 계정을 만듭니다. 이미 같은 이메일이 있다면 기존 계정을 사용합니다. macOS의 zsh에서는 비밀번호를 화면과 셸 기록에 표시하지 않는 방식으로 입력할 수 있습니다.

```zsh
read -rs 'LIBRARY_ACCOUNT_PASSWORD?예시 계정 비밀번호(12~128자): '
printf '\n'
LIBRARY_ACCOUNT_PASSWORD="$LIBRARY_ACCOUNT_PASSWORD" pnpm account:demo
unset LIBRARY_ACCOUNT_PASSWORD
```

이메일·이름·역할을 지정해 한 계정씩 생성하려면 같은 환경값을 `account:create`에 전달합니다.

```sh
pnpm account:create member@example.test "예시 임직원" member
pnpm account:create operator@example.test "예시 운영자" operator
```

운영자 계정으로 판본과 소장본을 등록한 뒤, 예시 임직원 이메일과 관리번호로 대출을 기록할 수 있습니다. 임직원 계정은 도서 검색과 본인 대출 확인에 사용합니다.

## 개발 DB 확인과 데모 도서

Docker Compose의 DB에 DBeaver를 연결하려면 PostgreSQL을 선택하고 아래 값을 입력합니다. **Test Connection**을 눌러 확인한 뒤 `Schemas → public → Tables`에서 테이블을 엽니다. `Properties`에서 컬럼과 제약을, `Data`에서 행을 확인합니다.

| 항목     | 값                                    |
| -------- | ------------------------------------- |
| Host     | `127.0.0.1`                           |
| Port     | `5432`                                |
| Database | `internal_library`                    |
| Username | `library`                             |
| Password | `.env`의 `LOCAL_POSTGRES_PASSWORD` 값 |

기존 개발 DB에도 `pnpm db:migrate`를 실행해 분야 테이블과 기본 분야를 추가합니다. 운영자는 새 도서 등록 또는 도서 상세의 분야 설정에서 대표 분야를 지정할 수 있습니다.

마이그레이션을 적용한 로컬 DB에는 [데모 도서 SQL](scripts/demo-catalog.sql)로 선경도서관 추천 목록에서 고른 도서 30종과 테스트 소장본 최대 33권을 넣을 수 있습니다. 다시 실행하면 `DEMO-SK-` 관리번호가 있는 기존 데모 도서 중 미분류인 도서에 분야를 채웁니다. [공개 도서 데이터 출처](https://www.data.go.kr/data/15148817/fileData.do)

DBeaver에서 연결된 `internal_library`의 SQL 편집기로 파일을 열어 실행하거나, 프로젝트 루트에서 아래 명령을 실행합니다. 결과에는 추가된 도서와 소장본 수, 분야가 채워진 기존 데모 도서 수가 표시됩니다.

```sh
docker compose exec -T db psql -X -v ON_ERROR_STOP=1 -U library -d internal_library < scripts/demo-catalog.sql
```

## 검증

```sh
pnpm test:unit
pnpm lint
pnpm typecheck
pnpm format:check
pnpm build
```

ISBN과 대출 날짜의 단위 테스트를 실행했습니다. 전체 앱 빌드와 PostgreSQL 통합 검증은 의존성을 설치하고 개발 DB를 준비한 뒤 진행할 항목입니다.
