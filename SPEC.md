# Spec: Thư viện kịch bản Copilot (phiên bản end-user)

> Trạng thái: **Đã duyệt** (2026-10-12). Bản trước duyệt 2026-10-11; bản này đổi stack sang Astro + TypeScript. 2026-10-12: hosting chuyển thử sang Cloudflare Workers. 2026-10-13: thử Azure Static Web Apps rồi hủy, quay lại **Cloudflare Workers (static assets)**. 2026-10-26: deploy tự động bằng Cloudflare Workers Builds.
> Thư mục dự án: `D:\OdiaD\Hope\copilot-usecase-library` (dự án riêng, tách khỏi `copilot-lab`)
> Thiết kế tham chiếu: https://claude.ai/artifact/BH8xwKQZYBUStHFQVbhNPT (trang "End-user")

## Objective

Xây **thư viện kịch bản demo Copilot** cho người dùng cuối, dưới dạng dự án riêng. Site `copilot-lab` hiện có (một buổi Hands-on Lab duy nhất) được sao chép vào làm kịch bản đầu tiên. Repo `copilot-lab` gốc giữ nguyên.

- **Người dùng:** nhân viên dùng Microsoft 365 Copilot (end-user). Họ vào thư viện, tìm kịch bản theo việc cần làm hoặc theo ứng dụng, rồi mở kịch bản để làm theo từng bước.
- **Người soạn nội dung:** đội ngũ SoftwareOne. Họ thêm kịch bản mới bằng cách **push một file HTML** vào repo. Không có giao diện quản trị.
- **Hands-on Lab hiện tại** trở thành kịch bản đầu tiên trong thư viện.

### User stories

1. Là end-user, tôi mở trang chủ và thấy danh sách tất cả kịch bản đang có, mỗi kịch bản có tên, mô tả ngắn, thời lượng, số bài tập và ứng dụng liên quan.
2. Là end-user, tôi gõ "tom tat email" (không dấu) hoặc "tóm tắt email" và tìm được Hands-on Lab.
3. Là end-user, tôi gõ "outlook" vào ô tìm kiếm để chỉ xem kịch bản có dùng Outlook.
4. Là end-user, tôi bấm vào một kịch bản để mở nó, và từ trong kịch bản có thể quay về thư viện.
5. Là người soạn nội dung, tôi tạo `public/scenarios/<slug>.html` có vài thẻ `<meta>`, push lên `main`, và kịch bản tự xuất hiện trong thư viện sau khi deploy xong, không cần sửa file nào khác.

### Ngoài phạm vi

- Toàn bộ phần **Quản trị**: trang quản lý, form thêm/sửa kịch bản, ẩn/hiện qua giao diện, duyệt nội dung.
- Đăng nhập và phân quyền.
- Backend hoặc API (Azure Functions, database, SharePoint).
- Viết thêm kịch bản mới ngoài Hands-on Lab.
- Sửa nội dung chữ của các lab hiện có.
- Chuyển hướng link cũ của `copilot-lab` (`#lab-1`, `#module-0`, ...), vì thư viện chạy ở địa chỉ riêng.

## Giả định

1. **Mỗi kịch bản là đúng 1 file HTML độc lập** tại `public/scenarios/<slug>.html`. CSS, JS và nội dung nằm hết trong file đó. Nội dung lab viết bằng Markdown được chuyển sẵn sang HTML lúc gộp file (bằng `marked`), đặt trong các `<section id="md-<khóa module>">` của khối ẩn `#module-sources`. JavaScript chỉ chép phần đang mở vào vùng nội dung. Vì vậy trang không cần `fetch()` file khác, không tải script nào từ CDN, mở được trực tiếp từ ổ đĩa và vẫn đọc được khi tắt JavaScript (khối `#module-sources` hiện ra nhờ `<noscript>`). Astro chép nguyên file sang `dist/scenarios/<slug>.html`, không sửa gì. Ảnh trong lab nhúng base64 ngay trong file; nếu sau này cần ảnh lớn hoặc đặt trong `public/assets/img/` (phục vụ tại `/assets/img/`).
2. **Trang thư viện được dựng sẵn thành HTML tĩnh lúc build.** Astro đọc metadata của mọi kịch bản, kiểm tra hợp lệ, rồi sinh `/index.html` có sẵn danh sách. JavaScript trên trình duyệt chỉ thêm tìm kiếm.
3. **Kết quả build là site tĩnh trong `dist/`**, deploy lên **Cloudflare Workers (static assets)**, Worker `m365copilot-usecase-lib`, cấu hình ở `wrangler.jsonc`. URL kịch bản không có đuôi: `/scenarios/<slug>` (mặc định `html_handling: "auto-trailing-slash"` của Cloudflare; link cũ `/scenarios/<slug>.html` tự chuyển hướng 307 sang URL không đuôi). `cloudflare/worker.js` chỉ chạy khi không có file khớp, để chuyển link ngắn: `/copilot-overview` → Minh Khang workshop, `/copilot-basic` → Hands-on Lab (302, giữ `#phần`). Địa chỉ không tồn tại nhận trang `404.html` (dựng từ `src/pages/404.astro`) với mã 404, nhờ `not_found_handling: "404-page"`.
4. Giao diện theo bản thiết kế đã duyệt. Phông chữ chuyển sang **Be Vietnam Pro**, thay cho Inter, trên toàn bộ site (cả trang thư viện lẫn trang kịch bản).

## Tech Stack

- **Astro**, chế độ `output: 'static'`. Ghim phiên bản chính xác (không dùng `^`), khóa bằng `package-lock.json`.
- **TypeScript** chế độ strict (`astro/tsconfigs/strict`), kiểm tra bằng `astro check`.
- **Zod** (đi kèm Astro, import từ `astro/zod`) để khai báo và kiểm tra schema metadata.
- **Vitest** cho unit test; **Playwright** và **@axe-core/playwright** cho test trên trình duyệt thật và kiểm tra accessibility.
- Node.js 22 LTS trở lên (máy local đang có v24), khai báo trong `engines` của `package.json`.
- `marked` 15.0.12 chỉ dùng lúc gộp file để chuyển Markdown sang HTML; trang kịch bản không tải `marked` (site cũ tải bản mới nhất từ CDN, không ghim).
- Phông Be Vietnam Pro tải từ Google Fonts.
- Hosting: **Cloudflare Workers (static assets)**. Deploy tự động bằng **Cloudflare Workers Builds** (repo GitHub đã nối với Worker trên dashboard Cloudflare): push lên `main` thì Cloudflare chạy `npm ci`, `npm run build` rồi deploy lên site thật; push lên nhánh khác thì chạy `npx wrangler preview`, tạo link xem trước riêng cho nhánh (`https://<nhánh>-m365copilot-usecase-lib.tan-tranminh0708.workers.dev`). Lệnh này cần khối `"previews": {}` trong `wrangler.jsonc`. GitHub Actions chỉ chạy test và build, không deploy. Deploy tay (`npm run build && npx wrangler@4 deploy`) chỉ dùng khi cần gấp.
- **Danh sách dependency đã duyệt:** `astro`, `typescript`, `@astrojs/check`, `vitest`, `@playwright/test`, `@axe-core/playwright`, `@types/node` (duyệt thêm 2026-10-12, chỉ là định nghĩa kiểu). Thêm gói khác phải hỏi trước.
- **Chọn phiên bản:** bản mới nhất đã phát hành ít nhất 2 tuần, ghim chính xác. `typescript` dùng 6.x vì `@astrojs/check` chưa hỗ trợ 7.x. Cài bằng npm 11 trở lên (npm 10.x gặp lỗi `edgesOut` với cây dependency này). `.npmrc` của dự án ép registry dùng `https`.

## Cách hoạt động

```
push lên main
  └─ GitHub Actions (.github/workflows/ci.yml)
       ├─ npm ci
       ├─ npm test                  (Vitest)
       ├─ npm run build             (astro check && astro build)
       │    ├─ loader quét public/scenarios/*.html, bỏ qua file bắt đầu bằng "_"
       │    ├─ đọc <title>, <meta name="description">, <meta name="scenario:*">
       │    ├─ kiểm tra bằng schema Zod (lỗi → build fail, deploy bị chặn)
       │    ├─ dựng trang thư viện thành HTML tĩnh, bỏ các kịch bản hidden
       │    └─ chép nguyên public/scenarios/*.html sang dist/scenarios/
       └─ npm run test:e2e          (Playwright chạy trên bản build)

Pull request vào main: chạy các bước trên.

Song song, Cloudflare Workers Builds (không chờ GitHub Actions):
  ├─ push lên main      → npm ci → npm run build → deploy lên onelabdwp.info.vn
  └─ push lên nhánh khác → npm ci → npm run build → npx wrangler preview (link xem trước của nhánh)

Trình duyệt mở /
  └─ HTML đã có sẵn danh sách; JavaScript thêm tìm kiếm
       └─ bấm một kịch bản → /scenarios/<slug>
```

### Metadata của một kịch bản

Đặt trong `<head>` của `public/scenarios/<slug>.html`:

```html
<title>Microsoft 365 Copilot - Hands-on Lab</title>
<meta name="description" content="Khám phá và áp dụng Copilot vào công việc hằng ngày trên Outlook, Teams, Office và AI Agent.">
<meta name="scenario:apps" content="outlook, teams, word, powerpoint, excel, copilot-chat, agents">
<meta name="scenario:duration" content="160">
<meta name="scenario:exercises" content="19">
<meta name="scenario:keywords" content="tóm tắt email, dịch email, biên bản cuộc họp, speaker notes, biểu đồ, Researcher, Analyst, Agent Builder">
```

| Thẻ | Bắt buộc | Quy tắc |
|---|---|---|
| `<title>` | Có | Không rỗng |
| `description` | Có | Không rỗng, tối đa 160 ký tự |
| `scenario:apps` | Có | Danh sách cách nhau bằng dấu phẩy, mỗi giá trị thuộc: `outlook`, `teams`, `word`, `powerpoint`, `excel`, `copilot-chat`, `agents` |
| `scenario:duration` | Không | Số nguyên dương, đơn vị phút |
| `scenario:exercises` | Không | Số nguyên ≥ 0 |
| `scenario:keywords` | Không | Danh sách cách nhau bằng dấu phẩy, chỉ dùng cho tìm kiếm |
| `scenario:order` | Không | Số nguyên; số nhỏ hiện trước. Không có thì xếp sau, theo tên A-Z |
| `scenario:hidden` | Không | `true` thì không đưa vào thư viện (vẫn mở được bằng URL trực tiếp) |

Quy ước khác:
- `slug` (tên file, bỏ đuôi `.html`) phải khớp `^[a-z0-9]+(-[a-z0-9]+)*$`.
- File bắt đầu bằng `_` bị bỏ qua hoàn toàn, kể cả kiểm tra (dùng cho bản nháp hoặc mẫu, ví dụ `_template.html`). File này vẫn được chép vào `dist/` như mọi file trong `public/`.
- Kịch bản `hidden=true` vẫn bị kiểm tra hợp lệ, chỉ không hiện trong thư viện.
- Độ dài `description` đếm theo ký tự sau khi chuẩn hóa NFC, để chữ có dấu không bị tính thành 2 ký tự.
- Thông báo lỗi khi build phải nêu **đường dẫn file** và **field**, ví dụ `public/scenarios/x.html: thiếu scenario:apps`. Build kiểm tra hết mọi file rồi mới báo, không dừng ở lỗi đầu tiên.

### Kiểu dữ liệu sau khi đọc

```ts
type AppId = 'outlook' | 'teams' | 'word' | 'powerpoint' | 'excel' | 'copilot-chat' | 'agents';

interface Scenario {
    slug: string;               // 'm365-copilot-hands-on-lab'
    url: string;                // '/scenarios/m365-copilot-hands-on-lab.html'
    title: string;
    description: string;
    apps: AppId[];
    durationMinutes: number | null;
    exercises: number | null;
    keywords: string[];
    order: number | null;
    hidden: boolean;
}
```

## Màn hình end-user

### 1. Thư viện (`/`), theo artboard "Thư viện kịch bản"

- **Thanh trên cùng** gồm logo và tên site "Thư viện Copilot". Không có link "Hướng dẫn đóng góp", không có nút "Thêm kịch bản".
- **Tiêu đề và mô tả:** tiêu đề "Thư viện kịch bản Copilot", kèm dòng mô tả "Hướng dẫn từng bước để dùng Copilot trong công việc hằng ngày."
- **Ô tìm kiếm** (có `<label>`, có thể ẩn bằng visually-hidden):
  - Không phân biệt hoa thường, **không phân biệt dấu**: `đ` = `d`, "tom tat" khớp "tóm tắt".
  - Mỗi từ trong truy vấn đều phải xuất hiện ở tên, mô tả, từ khóa hoặc tên ứng dụng.
- **Không có bộ lọc ứng dụng.** Hàng chip theo app đã bỏ vì quá nhiều ô; tên ứng dụng nằm trong chuỗi tìm kiếm nên gõ tên app vẫn lọc được.
- **Số lượng kết quả**, ví dụ "1 kịch bản", có `aria-live="polite"`.
- **Danh sách dạng hàng:**
  - Mỗi hàng là một `<a>` dẫn tới `url`.
  - Hàng gồm tên, mô tả, và một dòng thông tin dạng "2 giờ 40 phút · 19 bài tập · Outlook, Teams, ...". Phần nào không có dữ liệu thì bỏ.
  - Chuỗi dùng để tìm kiếm của mỗi hàng được tính sẵn lúc build, gắn vào hàng bằng thuộc tính `data-search`.
- **Trạng thái rỗng:** "Không tìm thấy kịch bản phù hợp" kèm gợi ý.
- **Khi tắt JavaScript:** danh sách vẫn hiện đầy đủ, link vẫn mở được; ô tìm kiếm ẩn đi.

### 2. Kịch bản Hands-on Lab (`/scenarios/m365-copilot-hands-on-lab`)

- **Gộp thành một file:** lấy `index.html`, `css/style.css`, `js/app.js` và 9 file `labs/*/index.md` từ `../copilot-lab`, gộp vào `public/scenarios/m365-copilot-hands-on-lab.html`:
  - CSS vào `<style>`, JS vào `<script>`.
  - Mỗi file Markdown được chuyển sang HTML và đặt vào một `<section id="md-<khóa module>">`, ví dụ `id="md-lab-1"`, `id="md-module-0"`. Dùng khóa module trong `app.js` (không dùng tên thư mục, vì `module-0` đang trỏ tới `labs/module-1`); tiền tố `md-` để không trùng hash điều hướng `#lab-1`. Giữ nguyên nội dung chữ.
  - Sửa `app.js` để chép HTML từ các khối này thay cho `fetch()` rồi `marked.parse()`.
- **Giữ nguyên chức năng:** lịch trình, xem module, thẻ prompt có nút sao chép, phóng to ảnh, điều hướng bằng hash (`#lab-1`, ...).
- **Thêm breadcrumb** "Thư viện / Microsoft 365 Copilot - Hands-on Lab" và link về `/`.
- **Thêm metadata** như mẫu ở trên.
- **Đổi phông chữ** trong `<style>` của kịch bản sang Be Vietnam Pro.
- File này **không đi qua Astro** (nằm trong `public/`), nên không dùng được component hay TypeScript của trang thư viện. Đây là chủ ý, để file luôn đứng độc lập.
- **Nút "In / Lưu PDF"** (thêm 2026-12-25, có ở cả hai kịch bản) nằm ngay dưới tiêu đề của từng lab và từng phần:
  - Bấm nút thì trang tải đủ ảnh của phần đang mở (chờ tối đa 15 giây), rồi gọi `window.print()`. Người đọc chọn máy in hoặc "Lưu dưới dạng PDF". Tên file gợi ý là tên lab.
  - Style `@media print` chỉ giữ nội dung phần đang mở, khổ A4, đọc được cả khi tắt "Đồ họa nền".
  - Kịch bản mới muốn có nút này thì chép khối code và style in từ một kịch bản có sẵn, vì mỗi kịch bản là một file độc lập.
- Thiết kế lại trang tổng quan của lab theo artboard "Kịch bản" (khối chuẩn bị, lịch trình, use-case nhóm theo ứng dụng) là **giai đoạn 2**, không làm trong đợt này.

## Commands

```bash
npm ci                   # Cài đúng phiên bản trong package-lock.json
npm run dev              # = astro dev, chạy local tại http://localhost:4321
npm run check            # = astro check, kiểm tra kiểu TypeScript và file .astro
npm test                 # = vitest run
npm run build            # = astro check && astro build, kết quả trong dist/
npm run preview          # = astro preview, xem bản build
npm run test:e2e         # = playwright test (tự build và chạy preview)
```

Workflow `.github/workflows/ci.yml`:
- Push lên `main` và pull request vào `main`: `actions/setup-node` → `npm ci` → `npm test` → `npm run build` → cài trình duyệt Playwright → `npm run test:e2e`.
- Workflow không deploy và không cần secret nào. Deploy do Cloudflare Workers Builds lo (xem Tech Stack).

## Project Structure

```
copilot-usecase-library/
├── .github/workflows/ci.yml        → Test và build cho mỗi push/PR vào main
├── wrangler.jsonc                  → Cấu hình Cloudflare Worker (static assets từ dist/)
├── cloudflare/worker.js            → Link ngắn /copilot-overview, /copilot-basic
├── public/
│   ├── _headers                    → Header của Cloudflare: cache 1 năm cho /_astro/*, nosniff, Referrer-Policy
│   ├── og-image.jpg                → Ảnh xem trước khi chia sẻ link (1200×630), dùng chung cho mọi trang
│   └── scenarios/
│       └── m365-copilot-hands-on-lab.html → Kịch bản Hands-on Lab, một file duy nhất (metadata, CSS, JS, nội dung)
├── src/
│   ├── content.config.ts           → Khai báo collection "scenarios" (loader + schema)
│   ├── lib/
│   │   ├── scenario-meta.ts        → Hàm thuần: đọc <title> và <meta> từ HTML, decode entity
│   │   ├── scenario-schema.ts      → Schema Zod, danh sách app hợp lệ, kiểu Scenario
│   │   ├── scenario-loader.ts      → Loader: quét public/scenarios/*.html, bỏ "_", kiểm tra, gom lỗi theo file
│   │   └── catalog.ts              → Hàm thuần: normalize, matchesQuery, searchText, sortScenarios, formatDuration, appLabel
│   ├── components/                 → SiteHeader, SearchBox, ScenarioRow, EmptyState (.astro)
│   ├── layouts/BaseLayout.astro    → <head>, phông chữ, header, footer
│   ├── pages/index.astro           → Trang thư viện
│   ├── pages/404.astro             → Trang "Không tìm thấy trang": nút về thư viện, danh sách kịch bản, noindex
│   ├── scripts/library.ts          → Tìm kiếm trên trình duyệt
│   └── styles/
│       ├── tokens.css              → Biến màu, khoảng cách, bo góc (lấy theo bảng màu của copilot-lab)
│       └── library.css             → Style trang thư viện
├── tests/
│   ├── unit/                       → Vitest: scenario-meta, scenario-schema, scenario-loader, catalog
│   ├── e2e/                        → Playwright: thư viện, kịch bản, 375px, bàn phím, axe
│   └── fixtures/scenarios/         → HTML mẫu: hợp lệ, thiếu field, app sai, ẩn, file "_"
├── astro.config.mjs
├── tsconfig.json                   → Kế thừa astro/tsconfigs/strict
├── vitest.config.ts
├── playwright.config.ts
├── package.json, package-lock.json
└── SPEC.md
```

`src/lib/*.ts` không đụng tới DOM hay API của Astro (trừ `scenario-loader.ts`), nên test bằng Vitest trực tiếp được.

## Code Style

Viết theo phong cách code hiện có trong `copilot-lab/js/app.js`, cộng thêm TypeScript:
- 4 dấu cách thụt lề, chấm phẩy, nháy đơn, `camelCase` cho biến và hàm, `PascalCase` cho component và kiểu.
- TypeScript strict, không dùng `any`. Hàm export có kiểu tham số và kiểu trả về rõ ràng.
- Comment ngắn bằng tiếng Anh phía trên mỗi hàm.
- Chữ trên giao diện bằng tiếng Việt.

```ts
// Strip Vietnamese diacritics so "tom tat" matches "tóm tắt"
export function normalize(text: string): string {
    return text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase();
}

// Every query word must appear somewhere in the scenario's searchable text
export function matchesQuery(searchText: string, query: string): boolean {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    return words.every(word => searchText.includes(word));
}
```

Quy tắc:
- **Chống XSS:** dữ liệu metadata chỉ đưa vào trang qua biểu thức `{...}` của Astro (tự escape). Không dùng `set:html` hay `innerHTML` với dữ liệu metadata. Script trên trình duyệt dùng `textContent`.
- **Màu sắc:** dùng biến CSS trong `tokens.css`, lấy theo bảng màu hiện có (`--navy`, `--blue`, `--text`, ...). Không viết mã màu trực tiếp trong component hay script.
- **Accessibility:**
  - Dùng đúng thẻ: `<button>`, `<a href>`, `<label for>`.
  - Vùng bấm tối thiểu 44px, độ tương phản chữ ≥ 4.5:1.
  - Ở độ rộng 375px không có thanh cuộn ngang.
- **Dấu câu:** không dùng dấu gạch dài (em dash) trong nội dung, dùng " - ", theo quy ước của commit `9943f41`.
- **Commit:** không thêm dòng ghi công Claude vào commit hay PR.

## Testing Strategy

| Cấp độ | Công cụ | Nội dung |
|---|---|---|
| Unit | Vitest | `scenario-meta.ts`: đọc meta không phụ thuộc thứ tự thuộc tính hay kiểu nháy, decode entity HTML (`&amp;`, `&#39;`, ...), chỉ đọc trong `<head>` |
| Unit | Vitest | `scenario-schema.ts` và `scenario-loader.ts`: báo lỗi khi thiếu `title`/`description`/`apps`, app không hợp lệ, `description` > 160 ký tự, slug sai, số không hợp lệ; thông báo có đường dẫn file và field; gom lỗi nhiều file; bỏ qua `_draft.html`; `hidden=true` vẫn bị kiểm tra |
| Unit | Vitest | `catalog.ts`: `normalize`, `matchesQuery` (có dấu, không dấu, nhiều từ, chuỗi rỗng, `đ`), `sortScenarios` (theo `order` rồi theo tên), `formatDuration` (45 → "45 phút", 120 → "2 giờ", 160 → "2 giờ 40 phút") |
| Kiểu | `astro check` | 0 lỗi, 0 cảnh báo |
| Build | `npm run build` trên repo thật | Ra đúng 1 kịch bản (Hands-on Lab); `dist/scenarios/m365-copilot-hands-on-lab.html` giống hệt file nguồn; exit code khác 0 khi metadata hỏng |
| E2E | Playwright | Thư viện: tìm kiếm, trạng thái rỗng, không cuộn ngang ở 375px, vùng bấm ≥ 44px, tắt JS vẫn thấy danh sách. Kịch bản: 9 phần mở được, nút sao chép prompt, nút in của từng phần, breadcrumb về `/`. Không có lỗi console |
| Accessibility | @axe-core/playwright | Không có vi phạm mức `serious` hoặc `critical` trên `/` và trang kịch bản |
| Thủ công | Trình duyệt | So sánh trang lab cũ và mới cạnh nhau; đối chiếu trang thư viện với bản thiết kế |
| CI | GitHub Actions + Workers Builds | Build fail (`astro check`, schema metadata) thì Workers Builds không deploy. Unit test và E2E chỉ chạy trên GitHub Actions, **không chặn deploy**: phải chờ check "Test and Build" của PR pass rồi mới merge |

Test đặt trong `tests/`, fixture trong `tests/fixtures/`. Không đặt mục tiêu % coverage, nhưng mọi nhánh kiểm tra hợp lệ metadata phải có test.

## Boundaries

- **Luôn làm:**
  - Chạy `npm test`, `npm run build` và `npm run test:e2e` trước mỗi commit.
  - Đưa metadata vào trang qua cơ chế escape của Astro hoặc `textContent`.
  - Giữ nguyên chức năng hiện có của Hands-on Lab khi gộp thành một file.
  - Giữ giao diện tiếng Việt.
  - Commit trên nhánh riêng, không commit thẳng `main`.
- **Hỏi trước:**
  - Thêm dependency ngoài danh sách đã duyệt trong Tech Stack.
  - Sửa workflow deploy ngoài những gì mô tả ở mục Commands.
  - Đổi schema metadata hoặc danh sách app hợp lệ.
  - Đổi URL công khai.
  - Sửa nội dung chữ của các lab (phần nội dung nhúng trong kịch bản).
  - Thiết kế lại trang tổng quan của lab (giai đoạn 2).
  - Push, mở PR, deploy, hoặc tạo/sửa tài nguyên Cloudflare.
- **Không bao giờ:**
  - Sửa bất kỳ file nào trong repo `../copilot-lab` (chỉ đọc và sao chép).
  - Commit secret hay token (Cloudflare API token, ...).
  - Commit `dist/`, `node_modules/`, `.astro/`.
  - Dùng `set:html` hoặc `innerHTML` với dữ liệu metadata.
  - Làm bất kỳ phần quản trị nào (trang admin, form, auth, API).
  - Đưa dữ liệu khách hàng thật vào kịch bản.
  - Xóa hoặc bỏ qua test đang fail mà chưa được đồng ý.

## Success Criteria

1. `npm test` và `npm run build` pass. Trang `/` trong `dist/` liệt kê đúng 1 kịch bản `m365-copilot-hands-on-lab`, và `dist/scenarios/m365-copilot-hands-on-lab.html` giống hệt file nguồn.
2. Thêm file `public/scenarios/demo-test.html` có metadata hợp lệ rồi chạy `npm run build`: kịch bản thứ 2 xuất hiện ở `/` mà không cần sửa file nào khác.
3. Một kịch bản thiếu `scenario:apps` làm `npm run build` thoát với mã ≠ 0, và thông báo lỗi nêu rõ đường dẫn file cùng field bị thiếu.
4. Ở `/`:
   - Gõ "tom tat email" thì Hands-on Lab vẫn hiện.
   - Gõ "xyz" thì hiện trạng thái rỗng.
5. Ở `/`, tắt JavaScript: danh sách vẫn hiện đầy đủ và link mở được. Bật JavaScript: không có lỗi trong console.
6. Trong kịch bản Hands-on Lab:
   - Lịch trình, 9 phần, nút sao chép prompt và phóng to ảnh đều hoạt động như trước.
   - Breadcrumb đưa về `/`.
7. Ở độ rộng 375px, cả trang thư viện lẫn kịch bản không có thanh cuộn ngang. Mọi link và ô nhập có vùng bấm ≥ 44px.
8. Trang thư viện không còn nút "Thêm kịch bản" hay link "Hướng dẫn đóng góp".
9. `npm run check` không có lỗi; `npm run test:e2e` pass, và axe không báo vi phạm mức `serious` hoặc `critical`.
10. Mở PR vào `main`: workflow chạy test, build, E2E và pass, Workers Builds tạo được link xem trước. Sau khi merge, Workers Builds deploy xong và `npx playwright test` với `BASE_URL` trỏ tới site thật pass.

## Quyết định đã chốt

- **Repo và hosting:** repo GitHub `tanMinhTr782/M365Copilot-UseCase-Lib-Public` (private) và Cloudflare Workers ở địa chỉ riêng. Site `copilot-lab` vẫn chạy song song, nên không cần chuyển hướng link cũ `/#lab-1`. 
- **Khởi tạo git:** commit đầu tiên (khung dự án, `SPEC.md`, `tasks/`) lên `main`; mọi việc sau làm trên nhánh `feat/library-v1`.
- **Stack:** Astro + TypeScript, có dependency npm theo danh sách đã duyệt.
- **Trang tổng quan của Hands-on Lab:** giai đoạn 1 chỉ chuyển nguyên trạng và thêm breadcrumb. Thiết kế lại theo artboard "Kịch bản" để sang giai đoạn 2.
- **Tên site:** "Thư viện Copilot".
- **Phông chữ:** Be Vietnam Pro trên toàn bộ site, bao gồm cả trang lab.
- **`scenario:hidden`:** giữ, để tạm ẩn một kịch bản mà không cần xóa file.
- **Cấu trúc kịch bản:** mỗi kịch bản là một file HTML độc lập `public/scenarios/<slug>.html`. Hands-on Lab là một mục trong thư viện, gộp toàn bộ 9 phần vào một file.

## Open Questions

1. **Tên repo GitHub.** Cần trước khi push (task deploy). Không chặn các task viết code.
