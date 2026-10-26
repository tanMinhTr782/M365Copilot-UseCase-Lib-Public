# Việc cần làm

Chi tiết từng task: xem `tasks/plan.md`.

## Giai đoạn 1: Nền tảng
- [x] T1: Khung dự án (Astro, TypeScript, Vitest, Playwright, git) (M)
- [x] T2: Đọc metadata và hiện danh sách trên `/` (M). Đã làm luôn: đủ luật trong schema, gom lỗi kèm đường dẫn, bỏ qua file `_`
- [x] T3: Test đủ mọi nhánh kiểm tra, ẩn `hidden`, sắp xếp, thông báo lỗi gọn (bỏ stack trace) (M)
- [ ] Checkpoint A: mọi lệnh check/test/build/e2e pass, người dùng xem lại

## Giai đoạn 2: Hands-on Lab
- [x] T4: Gộp Hands-on Lab thành một file, giữ nguyên chức năng, thêm metadata (M). `marked` ghim 15.0.12 (bản CDN đang phục vụ); thêm handler chặn link `href="#"` đổi hash
- [x] T5: Breadcrumb và phông Be Vietnam Pro cho lab (S). Kèm: hết cuộn ngang ở 375px, sửa các lỗi axe có sẵn từ site cũ (`--text-tertiary` → #647080 theo lựa chọn của người dùng, nhãn cho `<nav>`, gạch chân link trong đoạn văn, chữ file demo chưa có link)
- [ ] Checkpoint B: Success Criteria 1 và 6, người dùng xem lại

## Giai đoạn 3: Trang thư viện
- [x] T6: Giao diện thư viện theo thiết kế (L)
- [x] T7: Tìm kiếm không dấu, số lượng kết quả, trạng thái rỗng (M)
- [x] T8: Lọc theo ứng dụng (S). Sau đó đã bỏ theo yêu cầu: quá nhiều ô, tìm theo tên app thay thế
- [ ] Checkpoint C: Success Criteria 1-9, thử `demo-test.html`, người dùng xem lại

## Giai đoạn 4: Deploy
- [x] T9: Deploy (S). Đã thử Azure SWA (`zealous-smoke-0f2956800`) rồi hủy (2026-10-13). Hosting là Cloudflare Workers, deploy tự động bằng Workers Builds (merge vào `main` là lên site, mỗi nhánh có link xem trước); `.github/workflows/ci.yml` chỉ chạy test + build + e2e
- [x] Repo GitHub `tanMinhTr782/M365Copilot-UseCase-Lib-Public` (private); đã deploy thử lên Cloudflare Workers (`m365copilot-usecase-lib`), 40/40 e2e pass trên URL thật (`BASE_URL=... npx playwright test`)
- [x] Nội dung hai lab chuyển sẵn từ Markdown sang HTML lúc gộp file: bỏ `marked` trên CDN, đọc được khi tắt JavaScript. HTML từng phần khớp 19/19 với bản render bằng `marked` trên trình duyệt trước đó
- [x] T10: Mở PR (#2, đã merge vào `main`)
- [x] URL kịch bản bỏ đuôi `.html` (link cũ tự chuyển hướng); link ngắn `/copilot-overview`, `/copilot-basic` trong `cloudflare/worker.js`, kiểm tra bằng `wrangler dev`
- [x] Xem trước link khi chia sẻ (thẻ `og:*` + `public/og-image.jpg`) cho trang chủ và hai lab; `public/_headers`: cache 1 năm cho `/_astro/*`, `nosniff`, `Referrer-Policy`. Kiểm tra bằng `wrangler dev`
- [x] Trang 404 (`src/pages/404.astro`, `not_found_handling: "404-page"`): mã 404, nút về thư viện, danh sách kịch bản, `noindex`. Kiểm tra bằng `wrangler dev`: link ngắn và chuyển hướng `.html` vẫn chạy
- [ ] Checkpoint D: đạt cả 10 Success Criteria

