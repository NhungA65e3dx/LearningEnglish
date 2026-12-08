# AGENT.md — Quy ước phát triển & Hướng dẫn kỹ thuật

Tài liệu này quy định kiến trúc, tiêu chuẩn code và quy trình làm việc cho cả lập trình viên và AI Coding Agents khi phát triển dự án **Learning English (Angular + .NET 8 + MySQL)**.

---

## 1. Kiến trúc tổng thể

- **Frontend (`frontend/`)**: Angular 19, sử dụng **Standalone Components** (`standalone: true`), **Angular Signals** cho reactive state, và `@if` / `@for` control flow mới.
- **Backend (`backend/`)**: .NET 8 Web API theo mô hình phân lớp:
  - `LearningEnglish.Core`: Chỉ chứa Entities, DTOs (`record`), Interfaces. Không phụ thuộc EF Core hay ASP.NET.
  - `LearningEnglish.Infrastructure`: Chứa `AppDbContext`, Fluent API mapping, EF Core Migrations (`Pomelo.EntityFrameworkCore.MySql`) và `DbSeeder`.
  - `LearningEnglish.Api`: Chứa Controllers mỏng (thin controllers), DI container, CORS, Swagger.
- **Database (`database/` & `Migrations/`)**: MySQL 8.0+ với charset `utf8mb4` để lưu chuẩn tiếng Việt và emoji.

---

## 2. Quy ước Frontend (Angular)

1. **Component độc lập & đơn trách nhiệm (Single Responsibility)**:
   - Mỗi UI block (Header, Banner, FlipCard, Modal, GameBoard, VocabCard, Quiz...) phải là một standalone component riêng biệt.
   - Component con nhận dữ liệu qua `@Input()` và phát sự kiện qua `@Output()`. Tránh gọi API trực tiếp bên trong presentational components (`shared/components/*`).
2. **State Management**:
   - Dùng `signal()` và `computed()` trong component/service thay vì `BehaviorSubject` cho local UI state.
   - Dùng `ProgressService` để đồng bộ điểm số, danh sách từ `mastered` / `weak` với Backend.
3. **Responsive Design**:
   - Bắt buộc kiểm tra hiển thị ở 3 kích thước: Desktop (`1280px`), Tablet (`768px`), Mobile (`375px`).
   - Sử dụng CSS Grid / Flexbox với `flex-wrap: wrap` và media queries (`@media (max-width: 767px)`, `@media (max-width: 600px)`).
   - Không dùng kích thước pixel cố định (`width: 600px`) gây tràn ngang trên mobile.
4. **Đặt tên**:
   - File: `kebab-case.component.ts`, `kebab-case.service.ts`, `kebab-case.models.ts`.
   - Selector: tiền tố `app-` (ví dụ: `app-flip-card`, `app-hud-bar`).

---

## 3. Quy ước Backend (.NET 8)

1. **Async & CancellationToken**:
   - Mọi endpoint Controller truy vấn DB phải là `async Task<ActionResult<...>>` và truyền `CancellationToken ct` xuống EF Core (`ToListAsync(ct)`, `FirstOrDefaultAsync(ct)`).
   - Truy vấn chỉ đọc (read-only) bắt buộc dùng `.AsNoTracking()`.
2. **DTOs & Validation**:
   - Không trả Entity trực tiếp ra ngoài API; luôn map sang `record` DTO trong `LearningEnglish.Core.DTOs`.
3. **CORS & Bảo mật**:
   - Chỉ cho phép origins được cấu hình trong `appsettings.json` (`Cors:AllowedOrigins`).
   - Không commit mật khẩu MySQL thật lên Git; dùng `appsettings.Development.json` (gitignored) hoặc biến môi trường `LEARNING_ENGLISH_MYSQL_CONN`.

---

## 4. Quy ước Database & MySQL Migrations

1. **Naming Convention**:
   - Tên bảng và tên cột trong MySQL dùng `snake_case` (ví dụ: `toeic_words`, `topic_key`, `is_mastered`).
   - Charset mặc định: `utf8mb4` / `utf8mb4_unicode_ci`.
2. **Quy trình thay đổi Schema**:
   - **Không bao giờ** sửa tay file migration đã được apply lên DB chung.
   - Khi thay đổi Entity hoặc `AppDbContext`, tạo migration mới:
     ```bash
     cd backend
     dotnet ef migrations add <TenMigration> --project LearningEnglish.Infrastructure --startup-project LearningEnglish.Api
     dotnet ef database update --project LearningEnglish.Infrastructure --startup-project LearningEnglish.Api
     ```
   - Cập nhật đồng bộ tài liệu/script tham chiếu trong `database/migrations/` nếu cần.

---

## 5. Quy trình Git & Kiểm thử

1. **Branching**:
   - Không commit trực tiếp vào `main`. Tạo nhánh mới theo dạng `feat/<mo-ta>`, `fix/<mo-ta>`, `docs/<mo-ta>`.
2. **Commit Message**:
   - Dùng Conventional Commits: `feat: ...`, `fix: ...`, `refactor: ...`, `docs: ...`.
3. **Checklist trước khi hoàn thành task**:
   - [ ] `dotnet build` không lỗi (khi có .NET SDK).
   - [ ] `ng build` / `npm run build` không lỗi TypeScript strict.
   - [ ] Kiểm tra responsive trên Mobile (`375px`), Tablet (`768px`) và Desktop (`1280px`).
   - [ ] Cập nhật `README.md` nếu thêm endpoint hoặc biến môi trường mới.
