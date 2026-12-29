# Supabase 설정

프로젝트는 `school-board` (`ap-northeast-2`, Seoul)를 사용합니다. [Supabase Dashboard](https://supabase.com/dashboard/project/syrjstplunaxnxywtfbc)에서 관리할 수 있습니다. Storage 버킷과 게시글/첨부 메타데이터 테이블은 이미 생성했습니다.

## Auth 이메일 리디렉션

Supabase Dashboard → **Authentication → URL Configuration**에서 다음을 추가하세요.

- Site URL: `http://localhost:8000`
- Redirect URLs: `http://localhost:8000/**`
- GitHub Pages Site URL: `https://ungjaehan5-dshigh.github.io/daeshinsight/`
- Redirect URLs에 `https://ungjaehan5-dshigh.github.io/daeshinsight/**`도 추가

`login.html`은 `@dshs.kr` 메일에 OTP/매직 링크를 보냅니다. 브라우저와 RLS 양쪽에서 이 도메인을 확인합니다. Supabase 클라이언트는 공개용 Publishable Key만 사용합니다.

### 메일 발신 서버 (필수)

이 새 프로젝트에는 아직 Custom SMTP가 설정되어 있지 않습니다. Supabase 기본 메일 발신기는 프로젝트 팀에 등록된 이메일만 대상으로 하고, 현재 한도는 프로젝트당 시간당 2통입니다. 따라서 일반 학생의 `@dshs.kr` 주소에는 로그인 메일이 오지 않을 수 있습니다.

Supabase Dashboard → **Authentication → SMTP Settings**에서 학교가 제공하는 SMTP 또는 Resend 같은 발신 서비스의 Host, Port, Username, Password, 발신 주소와 이름을 설정하세요. `dshs.kr`에서 보내려면 해당 발신 서비스에서 도메인 인증(DKIM/SPF)이 필요할 수 있습니다. SMTP 비밀번호나 API 키는 채팅·저장소에 넣지 말고 Dashboard의 비밀 설정란에 직접 입력하세요.

## 첨부파일 보안 및 저장

- 비공개 버킷: `school-board-attachments`
- 파일당 최대 크기: 20 MiB
- 허용 형식: PDF, PNG/JPEG/WebP, Word, PowerPoint, Excel
- 6 MiB 이하 파일은 표준 업로드, 그보다 큰 파일은 재시도 가능한 TUS 업로드를 사용
- 게시글은 `pending_review` 상태로 저장됩니다.
- 승인 전에는 작성자만 글과 첨부를 읽고 내려받을 수 있습니다.
- 승인 후에는 로그인된 `@dshs.kr` 사용자만 읽고 내려받을 수 있습니다.
- 클라이언트에는 공개용 Publishable Key만 사용합니다. Service Role 키는 브라우저에 넣지 않습니다.

## 로컬 실행

프로젝트 폴더에서 `python -m http.server 8000`을 실행하고 `http://localhost:8000`을 여세요. 이메일 로그인은 위의 Supabase Redirect URL 설정이 필요합니다.

현재 관리자 승인 화면은 아직 없으므로, 승인 테스트는 Supabase Dashboard의 `public.board_posts.status`를 `approved`로 바꿔 확인할 수 있습니다. 학생 세션에서는 상태를 승인으로 바꿀 수 없도록 RLS 정책이 막습니다.
