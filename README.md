# 크리스마스 카드 트리

트리 아래 선물상자에 사진 1장과 편지를 담아 링크로 보내는 웹앱입니다.

- 화면: `public/index.html` (프레임워크 없이 HTML, CSS, Canvas)
- 저장: `src/worker.js` (Cloudflare Workers + KV)
- 카드와 사진은 30일 뒤 자동 삭제됩니다.
- 첫 화면의 예시 편지는 지워지지 않습니다.

## 실행과 배포
    npm install
    npm run dev
    npm run deploy

삭제 요청 연락처는 `public/index.html`의 `const CONTACT=''`에 적습니다.
