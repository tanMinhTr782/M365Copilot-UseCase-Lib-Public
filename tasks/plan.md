# Kế hoạch triển khai: Thư viện kịch bản Copilot

> Dựa trên `SPEC.md` (sửa đổi 2026-10-12: Astro + TypeScript, Azure Static Web Apps). Trạng thái: **chờ duyệt kế hoạch**.

## Tổng quan

Xây site tĩnh bằng Astro + TypeScript. Trang thư viện (`/`) được dựng sẵn lúc build từ metadata của các file `public/scenarios/<slug>.html`, có tìm kiếm không dấu và lọc theo ứng dụng ở phía trình duyệt. Metadata được kiểm tra bằng schema Zod; sai thì build fail. Hands-on Lab từ `../copilot-lab` được gộp thành một file làm kịch bản đầu tiên. GitHub Actions chạy test, build, E2E rồi deploy `dist/` lên một tài nguyên Azure Static Web Apps mới.

## Hiện trạng đã kiểm tra (`../copilot-lab`, chỉ đọc)

- `index.html` 138 dòng, `css/style.css` 1015 dòng, `js/app.js` 388 dòng, 9 file Markdown (khoảng 1.230 dòng, 76 KB). Không có file ảnh.
- `app.js` tải Markdown bằng `fetch(module.file)` trong `loadModule()`, sau đó `marked.parse()`.
- Khóa module lệch với tên thư mục: `module-0` → `labs/module-1`, `module-1` → `labs/module-2`, `module-2` → `labs/module-3`.
- `marked` tải từ CDN **không ghim phiên bản**.
- Bảng màu nằm trong `:root` của `style.css` (`--navy`, `--blue`, `--text`, `--text-secondary`, ...), dùng lại cho `tokens.css`. Lưu ý `--text-tertiary: #8a94a2` trên nền trắng có độ tương phản dưới 4.5:1.
- Markdown không chứa `</script` và không có dòng thụt từ 4 dấu cách, nên nhúng vào `<script type="text/markdown">` an toàn.
- Workflow SWA cũ: `Azure/static-web-apps-deploy@v1`, có job đóng PR. Dùng làm mẫu.
- Thư mục dự án mới chưa phải repo git. Node v24.16.0.

## Quyết định kiến trúc

- **Ba lớp đọc metadata, tách để dễ test:**
  - `scenario-meta.ts`: hàm thuần `readMeta(html)` lấy `<title>` và các `<meta>` trong `<head>` bằng regex, decode entity. Không dùng parser HTML để không thêm dependency.
  - `scenario-schema.ts`: schema Zod chuyển chuỗi meta thành `Scenario` (tách danh sách, đổi sang số, kiểm tra luật).
  - `scenario-loader.ts`: loader của Astro Content Layer. Quét thư mục, bỏ file `_`, gọi hai lớp trên, **gom lỗi của mọi file** rồi ném một lỗi duy nhất có dạng `public/scenarios/x.html: thiếu scenario:apps`. Phần gom lỗi viết thành hàm thuần `loadScenarios(dir)` để Vitest test được mà không cần chạy Astro.
- **Tìm kiếm tính sẵn lúc build:** mỗi hàng có `data-search` (chuỗi đã `normalize`, gồm tên, mô tả, từ khóa, tên app) và `data-apps`. Script trình duyệt chỉ cần `normalize` truy vấn rồi bật/tắt thuộc tính `hidden` trên hàng.
- **Không còn `index.json`:** trang thư viện có sẵn danh sách trong HTML, nên không cần file JSON hay trạng thái "không tải được".
- **Hỗ trợ khi tắt JS:** ô tìm kiếm và bộ lọc render với `hidden`, script bỏ `hidden` khi chạy.
- **Gộp Hands-on Lab bằng script dùng một lần** đặt trong scratchpad, không commit. Sau khi gộp, file HTML là nguồn duy nhất.
- **CI build một lần:** workflow tự `npm ci`, test, build, E2E, rồi đưa `dist/` cho SWA với `skip_app_build: true`.
- **Phiên bản:** ghim chính xác mọi dependency (`npm install --save-exact`). Chọn bản Astro ổn định mới nhất lúc cài, kiểm tra yêu cầu Node của bản đó. `marked` trong file lab ghim đúng bản CDN đang trả về, để giữ nguyên cách render.

## Đồ thị phụ thuộc

```
T1 Khung dự án (Astro, TS, Vitest, Playwright, git)
 ├── T2 Đọc metadata → danh sách trên "/" (trường hợp hợp lệ)
 │     ├── T3 Kiểm tra hợp lệ, gom lỗi, bỏ "_", hidden, sắp xếp
 │     ├── T4 Gộp Hands-on Lab thành 1 file + metadata
 │     │     └── T5 Breadcrumb + phông Be Vietnam Pro cho lab
 │     └── T6 Giao diện thư viện theo thiết kế
 │           ├── T7 Tìm kiếm + số lượng + trạng thái rỗng
 │           └── T8 Lọc theo ứng dụng
 └── T9 Workflow SWA
        └── T10 PR và kiểm tra bản preview   (cần T1-T9)
```

Có thể làm song song sau T2: nhánh T3, nhánh T4-T5, nhánh T6. T7 và T8 song song sau T6.

## Danh sách task

### Giai đoạn 1: Nền tảng

#### Task 1: Khung dự án

**Mô tả:** Khởi tạo git và Astro + TypeScript strict, cài các dependency đã duyệt (ghim chính xác). Cấu hình Vitest và Playwright (Playwright tự build và chạy `astro preview`). `.gitignore` gồm `dist/`, `node_modules/`, `.astro/`, kết quả test. Trang `/` tạm chỉ có tiêu đề. Commit đầu tiên lên `main` (khung dự án, `SPEC.md`, `tasks/`), rồi tạo nhánh `feat/library-v1`.

**Tiêu chí chấp nhận:**
- [ ] `npm run check`, `npm test`, `npm run build`, `npm run test:e2e` đều chạy và pass (mỗi loại test có một test khởi động).
- [ ] `package.json` không có `^` hay `~`, có `engines.node`; `package-lock.json` được commit.
- [ ] `git log` cho thấy commit đầu trên `main`, đang làm trên `feat/library-v1`.

**Kiểm chứng:**
- [ ] Chạy bốn lệnh trên, tất cả thoát mã 0.

**Phụ thuộc:** Không

**File dự kiến:** `package.json`, `package-lock.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `.gitignore`, `src/pages/index.astro`, `tests/unit/smoke.test.ts`, `tests/e2e/smoke.spec.ts`

**Quy mô:** M (nhiều file nhưng chủ yếu là cấu hình)

#### Task 2: Đọc metadata và hiện danh sách trên `/`

**Mô tả:** Lát dọc đầu tiên: tác giả thêm `public/scenarios/<slug>.html` thì kịch bản hiện trên `/`. Viết `scenario-meta.ts`, `scenario-schema.ts` (chỉ luật cơ bản), `scenario-loader.ts`, `content.config.ts`. `index.astro` liệt kê các kịch bản dạng hàng `<a>` đơn giản (chưa làm giao diện).

**Tiêu chí chấp nhận:**
- [ ] `readMeta` đọc đúng bất kể thứ tự thuộc tính, kiểu nháy; decode entity; chỉ đọc trong `<head>`.
- [ ] Fixture hợp lệ cho ra `Scenario` đúng kiểu trong spec (`url` = `/scenarios/<slug>.html`, field tùy chọn không có thì `null` hoặc `[]`).
- [ ] Thêm một file hợp lệ vào `public/scenarios/` thì sau `npm run build` nó có trên `/` của `dist/`.

**Kiểm chứng:**
- [ ] `npm test` pass (test `readMeta`, schema với fixture hợp lệ).
- [ ] `npm run build` và mở `dist/index.html` thấy hàng tương ứng.

**Phụ thuộc:** T1

**File dự kiến:** `src/lib/scenario-meta.ts`, `src/lib/scenario-schema.ts`, `src/lib/scenario-loader.ts`, `src/content.config.ts`, `src/pages/index.astro`, `tests/unit/scenario-meta.test.ts`, `tests/fixtures/scenarios/valid.html`

**Quy mô:** M

#### Task 3: Kiểm tra hợp lệ, gom lỗi, bản nháp, ẩn, sắp xếp

**Mô tả:** Đủ các luật trong bảng metadata. Gom lỗi của mọi file, báo kèm đường dẫn và field, build fail. Bỏ qua file `_`. `hidden=true` vẫn kiểm tra nhưng không hiện. Sắp xếp theo `order` rồi theo tên (so sánh tiếng Việt).

**Tiêu chí chấp nhận:**
- [ ] Báo lỗi khi: thiếu hoặc rỗng `title`/`description`/`scenario:apps`; app sai; `description` > 160 ký tự (đếm sau NFC); slug sai; số không hợp lệ. Mỗi lỗi có đường dẫn file và field; nhiều file lỗi thì báo đủ trong một lần.
- [ ] `_draft.html` bị bỏ qua kể cả khi hỏng; `hidden=true` không hiện trên `/` nhưng vẫn bị kiểm tra.
- [ ] Thứ tự đúng với tổ hợp có `order`, không `order`, trùng `order`.

**Kiểm chứng:**
- [ ] Mỗi nhánh kiểm tra có test Vitest.
- [ ] Thủ công (Success Criteria 3): chép fixture thiếu `scenario:apps` vào `public/scenarios/`, `npm run build` thoát mã ≠ 0 với thông báo đúng; xóa file đó.

**Phụ thuộc:** T2

**File dự kiến:** `src/lib/scenario-schema.ts`, `src/lib/scenario-loader.ts`, `src/lib/catalog.ts` (`sortScenarios`), `tests/unit/scenario-loader.test.ts`, các fixture lỗi trong `tests/fixtures/scenarios/`

**Quy mô:** M

### Checkpoint A: Nền tảng
- [ ] `npm run check`, `npm test`, `npm run build`, `npm run test:e2e` pass.
- [ ] Người dùng xem lại trước khi qua giai đoạn 2.

### Giai đoạn 2: Hands-on Lab

#### Task 4: Gộp Hands-on Lab thành một file, giữ nguyên chức năng

**Mô tả:** Script một lần (trong scratchpad) đọc `../copilot-lab` và ghi `public/scenarios/m365-copilot-hands-on-lab.html`: CSS vào `<style>`, mỗi Markdown vào `<script type="text/markdown" id="md-<khóa module>">`, `app.js` vào `<script>`. Sửa `loadModule()` để đọc khối nhúng thay cho `fetch()`. Ghim phiên bản `marked`. Thêm metadata như mẫu trong spec.

**Tiêu chí chấp nhận:**
- [ ] File không tham chiếu `css/`, `js/`, `labs/` và không gọi `fetch()`; nội dung 9 khối Markdown giống hệt file nguồn (so bằng script).
- [ ] Lịch trình, 9 phần, thanh điều hướng bên, thẻ prompt và nút sao chép, khối tip/note, khối tải file, `#lab-1`: tất cả hoạt động như site cũ, kể cả khi mở trực tiếp từ ổ đĩa.
- [ ] `npm run build` ra đúng 1 kịch bản; `dist/scenarios/m365-copilot-hands-on-lab.html` giống hệt file nguồn (Success Criteria 1).

**Kiểm chứng:**
- [ ] Script so sánh Markdown báo khớp 9/9.
- [ ] E2E: mở từng phần trong 9 phần, nội dung hiện, nút sao chép có, không lỗi console.
- [ ] Thủ công: mở site cũ và mới cạnh nhau, đi qua 9 phần.

**Phụ thuộc:** T2

**File dự kiến:** `public/scenarios/m365-copilot-hands-on-lab.html`, `tests/e2e/hands-on-lab.spec.ts`

**Quy mô:** M (rủi ro cao nhất, làm sớm)

#### Task 5: Breadcrumb và phông Be Vietnam Pro cho lab

**Mô tả:** Thêm breadcrumb "Thư viện / Microsoft 365 Copilot - Hands-on Lab" với link về `/`. Đổi `--font` sang Be Vietnam Pro và đổi link Google Fonts.

**Tiêu chí chấp nhận:**
- [ ] Breadcrumb hiện ở cả màn hình lịch trình và màn hình module; link "Thư viện" về `/`, vùng bấm ≥ 44px.
- [ ] Không còn tải Inter; chữ hiển thị bằng Be Vietnam Pro.
- [ ] Ở 375px không có thanh cuộn ngang.

**Kiểm chứng:**
- [ ] E2E: breadcrumb về `/`; không cuộn ngang ở 375px; axe trên trang lab.
- [ ] Thủ công ở 1440px và 375px.

**Phụ thuộc:** T4

**File dự kiến:** `public/scenarios/m365-copilot-hands-on-lab.html`, `tests/e2e/hands-on-lab.spec.ts`

**Quy mô:** S

### Checkpoint B: Hands-on Lab
- [ ] Tất cả lệnh test và build pass.
- [ ] Success Criteria 1 và 6 đạt.
- [ ] Nếu axe báo lỗi tương phản có sẵn từ CSS cũ của lab: **hỏi người dùng** trước khi sửa.
- [ ] Người dùng xem lại trang lab.

### Giai đoạn 3: Trang thư viện

#### Task 6: Giao diện thư viện theo thiết kế

**Mô tả:** Đọc artifact thiết kế (artboard "Thư viện kịch bản") trước. Làm `BaseLayout.astro`, `SiteHeader.astro` ("Thư viện Copilot"), `ScenarioRow.astro`, `tokens.css`, `library.css`. Thêm `formatDuration`, `appLabel`, `APP_ORDER` vào `catalog.ts`. Phông Be Vietnam Pro.

**Tiêu chí chấp nhận:**
- [ ] Mỗi hàng là `<a href="url">` có tên, mô tả và dòng "2 giờ 40 phút · 19 bài tập · Outlook, Teams, ...", phần thiếu dữ liệu thì bỏ.
- [ ] Không có nút "Thêm kịch bản" hay link "Hướng dẫn đóng góp" (Success Criteria 8); không có `set:html` với metadata.
- [ ] Ở 375px không cuộn ngang, link có vùng bấm ≥ 44px; tắt JS vẫn thấy đầy đủ danh sách.

**Kiểm chứng:**
- [ ] Vitest: `formatDuration` (45, 120, 160), `appLabel`.
- [ ] E2E: nội dung hàng, 375px, tắt JS, axe trên `/`.
- [ ] Thủ công: đối chiếu với bản thiết kế.

**Phụ thuộc:** T2 (dữ liệu thật từ T4 để kiểm tra trực quan)

**File dự kiến:** `src/layouts/BaseLayout.astro`, `src/components/SiteHeader.astro`, `src/components/ScenarioRow.astro`, `src/styles/tokens.css`, `src/styles/library.css`, `src/lib/catalog.ts`, `src/pages/index.astro`, `tests/unit/catalog.test.ts`, `tests/e2e/library.spec.ts`

**Quy mô:** L (nếu quá một phiên làm việc thì tách layout/header ra khỏi hàng kịch bản)

#### Task 7: Tìm kiếm không dấu, số lượng kết quả, trạng thái rỗng

**Mô tả:** Thêm `normalize`, `matchesQuery`, hàm tạo `data-search` vào `catalog.ts`. Component `SearchBox.astro` (có `<label>`), `EmptyState.astro`, và `src/scripts/library.ts` để lọc hàng khi gõ. Số lượng kết quả có `aria-live="polite"`.

**Tiêu chí chấp nhận:**
- [ ] "tom tat email" và "tóm tắt email" đều tìm ra Hands-on Lab; "xyz" hiện "Không tìm thấy kịch bản phù hợp" kèm gợi ý.
- [ ] Mỗi từ trong truy vấn phải có trong tên, mô tả, từ khóa hoặc tên app; `đ` khớp `d`.
- [ ] Số lượng kết quả cập nhật khi gõ.

**Kiểm chứng:**
- [ ] Vitest: `normalize`, `matchesQuery` (có dấu, không dấu, nhiều từ, chuỗi rỗng, `đ`).
- [ ] E2E: Success Criteria 4 (phần tìm kiếm), không lỗi console.

**Phụ thuộc:** T6

**File dự kiến:** `src/lib/catalog.ts`, `src/components/SearchBox.astro`, `src/components/EmptyState.astro`, `src/scripts/library.ts`, `src/pages/index.astro`, `tests/unit/catalog.test.ts`, `tests/e2e/library.spec.ts`

**Quy mô:** M

#### Task 8: Lọc theo ứng dụng

**Mô tả:** Component `AppFilter.astro`: chip "Tất cả" và một chip cho mỗi app có trong danh sách, theo `APP_ORDER`. Mỗi chip là `<button aria-pressed>`, chọn một chip tại một thời điểm, kết hợp với tìm kiếm.

**Tiêu chí chấp nhận:**
- [ ] Chỉ có chip cho app thực sự xuất hiện, đúng thứ tự.
- [ ] Bấm "Outlook" chỉ còn kịch bản có Outlook; "Tất cả" hiện lại tất cả; lọc và tìm kiếm cùng áp dụng.
- [ ] Dùng được bằng bàn phím (Tab, Enter, Space), vùng bấm ≥ 44px.

**Kiểm chứng:**
- [ ] Vitest: `filterByApp`, `availableApps`.
- [ ] E2E: Success Criteria 4 (phần lọc), bàn phím.

**Phụ thuộc:** T6 (dùng chung `library.ts` với T7, nên nếu làm song song cần thống nhất trước cách quản lý trạng thái)

**File dự kiến:** `src/lib/catalog.ts`, `src/components/AppFilter.astro`, `src/scripts/library.ts`, `src/styles/library.css`, `tests/unit/catalog.test.ts`, `tests/e2e/library.spec.ts`

**Quy mô:** S

### Checkpoint C: Trang thư viện
- [ ] Tất cả lệnh test và build pass; axe không có vi phạm `serious`/`critical`.
- [ ] Success Criteria 1-9 đạt.
- [ ] Success Criteria 2: thêm tạm `public/scenarios/demo-test.html`, build lại, kịch bản thứ hai hiện ở `/`; sau đó xóa file.
- [ ] Người dùng xem lại trước khi deploy.

### Giai đoạn 4: Deploy

#### Task 9: Workflow Static Web Apps

**Mô tả:** Viết `.github/workflows/azure-static-web-apps.yml` dựa trên workflow của `copilot-lab`: thêm `actions/setup-node`, `npm ci`, `npm test`, `npm run build`, cài Playwright, `npm run test:e2e`; deploy với `app_location: "dist"`, `skip_app_build: true`; giữ job đóng PR. Token lấy từ secret `AZURE_STATIC_WEB_APPS_API_TOKEN`.

Việc của người dùng: tạo repo GitHub, tạo SWA (gói Free, nguồn deploy **"Other"**), thêm token vào GitHub Secrets.

**Tiêu chí chấp nhận:**
- [ ] Bước nào fail thì không tới bước deploy.
- [ ] Không có secret hay token nào trong repo.
- [ ] Có hướng dẫn ngắn cho các bước tạo SWA và secret.

**Kiểm chứng:**
- [ ] Đọc lại workflow theo từng nhánh: push `main`, mở PR, đóng PR.

**Phụ thuộc:** T1

**File dự kiến:** `.github/workflows/azure-static-web-apps.yml`

**Quy mô:** S

#### Task 10: Mở PR và kiểm tra bản preview

**Mô tả:** Push nhánh, mở PR vào `main`, kiểm tra workflow và bản preview. **Hỏi trước khi push hoặc mở PR.**

**Tiêu chí chấp nhận:**
- [ ] Workflow chạy hết test, build, E2E và deploy bản preview.
- [ ] Trên URL preview, `/` và `/scenarios/m365-copilot-hands-on-lab.html` truy cập được (Success Criteria 10).

**Kiểm chứng:**
- [ ] Xem log GitHub Actions và mở URL preview.

**Phụ thuộc:** T1-T9; tên repo GitHub

**Quy mô:** XS

### Checkpoint D: Hoàn thành
- [ ] Đạt cả 10 Success Criteria trong spec.
- [ ] Sẵn sàng để người dùng review và merge.

## Rủi ro và cách giảm

| Rủi ro | Mức | Cách giảm |
|---|---|---|
| Thông báo lỗi mặc định của Astro/Zod không nêu đường dẫn file | Trung bình | Loader tự kiểm tra bằng `safeParse`, gom lỗi và ném lỗi có đường dẫn; test riêng hàm `loadScenarios` |
| Trong `npm run dev`, thêm hoặc sửa file kịch bản không tự cập nhật danh sách | Thấp | Dùng `watcher` của loader để tải lại; nếu không được thì ghi chú cần khởi động lại dev server |
| Bản `marked` được ghim render khác bản "mới nhất" đang dùng | Trung bình | Ghim đúng bản CDN đang trả về; so sánh 9 phần cạnh nhau ở T4 |
| Gộp file làm hỏng nội dung lab | Trung bình | Không thụt khối Markdown; script so sánh với file nguồn; làm T4 sớm |
| axe báo lỗi tương phản có sẵn trong CSS cũ của lab (ví dụ `--text-tertiary`) | Trung bình | Báo người dùng ở Checkpoint B, hỏi trước khi sửa |
| Tác giả sau này viết `</script>` trong Markdown làm vỡ trang | Thấp | Ghi chú ngay trong file HTML; có thể thêm cảnh báo ở loader sau |
| Tạo SWA với nguồn GitHub làm Azure tự commit thêm một workflow trùng | Trung bình | Tạo SWA với nguồn deploy "Other" |
| Playwright làm CI chậm (tải trình duyệt) | Thấp | Chỉ cài Chromium; dùng cache của `actions/setup-node` cho npm |
| Bản Astro mới yêu cầu Node cao hơn máy hoặc CI | Thấp | Kiểm tra yêu cầu Node khi cài; đặt cùng phiên bản trong `engines` và `setup-node` |

## Câu hỏi mở

1. **Tên repo GitHub.** Chỉ cần trước T10, không chặn các task viết code.
