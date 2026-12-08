# Learning English — TOEIC Match & Tiếng Anh Lớp 11

Nền tảng học từ vựng TOEIC và Tiếng Anh Lớp 11 tương tác, được nâng cấp theo kiến trúc Fullstack hiện đại:
- **Frontend**: Angular 19 (Standalone Components, Signals, Responsive Design đa thiết bị)
- **Backend**: .NET 8 Web API (Clean Architecture: `Core` / `Infrastructure` / `Api`, Swagger/OpenAPI)
- **Database**: MySQL 8.0+ quản lý schema bằng **Entity Framework Core Migrations** & tự động seed dữ liệu chuẩn (120 từ TOEIC, 10 Units Lớp 11, 94 từ vựng Lớp 11, 23 câu ghép ngữ pháp, 18 câu trắc nghiệm).

---

## 1. Cấu trúc thư mục

```text
Learning English/
├── frontend/                              # Angular 19 SPA
│   ├── src/app/
│   │   ├── core/                          # Models, ApiService, AudioService, ProgressService
│   │   ├── shared/components/             # Header, ContextBanner, FlipCard, SummaryModal
│   │   └── features/
│   │       ├── toeic-play/                # GameControls, HudBar, ColumnMatchBoard, MemoryMatchBoard
│   │       ├── vocab-bank/                # VocabBankPage, VocabCard
│   │       └── grade11/                   # Flash3s, Typing, GrammarScramble, GrammarQuiz
│   └── src/assets/data/                   # Dữ liệu JSON fallback khi chạy FE độc lập
├── backend/                               # .NET 8 Solution
│   ├── LearningEnglish.sln
│   ├── LearningEnglish.Core/              # Entities, DTOs
│   ├── LearningEnglish.Infrastructure/    # AppDbContext, EF Migrations, DbSeeder, Seed/*.json
│   └── LearningEnglish.Api/               # Controllers, Program.cs, appsettings.json
├── database/
│   └── migrations/
│       └── 001_initial_schema.sql         # DDL MySQL tham chiếu tương ứng EF Migration
├── README.md                              # Tài liệu giới thiệu & hướng dẫn chạy
└── AGENT.md                               # Quy ước code & hướng dẫn cho AI Agent / Dev
```

---

## 2. Yêu cầu môi trường (Prerequisites)

- **Node.js**: `>= 20.x` và `npm`
- **Angular CLI**: `npm install -g @angular/cli@19`
- **.NET SDK**: `8.0` (`dotnet --version`)
- **MySQL Server**: `8.0+` đang chạy ở `localhost:3306`

---

## 3. Hướng dẫn cài đặt & chạy dự án

### Bước 1: Cấu hình MySQL & Chạy Migration

1. Cập nhật chuỗi kết nối MySQL trong `backend/LearningEnglish.Api/appsettings.json`:
   ```json
   "ConnectionStrings": {
     "DefaultConnection": "Server=localhost;Port=3306;Database=learning_english;User=root;Password=YOUR_PASSWORD;"
   }
   ```
2. Áp dụng Migration để tạo database và các bảng trong MySQL:
   ```bash
   cd backend
   export LEARNING_ENGLISH_MYSQL_CONN="Server=localhost;Port=3306;Database=learning_english;User=root;Password=YOUR_PASSWORD;"
   dotnet ef database update --project LearningEnglish.Infrastructure --startup-project LearningEnglish.Api
   ```
   > **Ghi chú:** Khi chạy `LearningEnglish.Api` ở môi trường `Development`, `Program.cs` cũng tự động gọi `db.Database.MigrateAsync()` và `DbSeeder.SeedAsync(...)` để nạp toàn bộ dữ liệu TOEIC & Lớp 11 vào MySQL. Bạn cũng có thể tham khảo DDL thuần tại `database/migrations/001_initial_schema.sql`.

### Bước 2: Chạy Backend (.NET 8 Web API)

```bash
cd backend/LearningEnglish.Api
dotnet restore
dotnet run
```
- API mặc định lắng nghe tại `http://localhost:5000` (hoặc port cấu hình trong `Properties/launchSettings.json`).
- Swagger UI: `http://localhost:5000/swagger`

### Bước 3: Chạy Frontend (Angular 19)

```bash
cd frontend
npm install
npm start
```
- Ứng dụng chạy tại `http://localhost:4200`.
- Lưu ý: Nếu chưa bật Backend, `ApiService` có cơ chế fallback đọc từ `src/assets/data/*.json` và lưu tiến độ tạm vào `localStorage` để vẫn có thể xem trước giao diện.

---

## 4. API Endpoints chính

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/toeic/topics` | Lấy danh sách 6 chủ đề TOEIC |
| `GET` | `/api/toeic/words?topic=&level=&search=` | Lọc và tìm kiếm từ vựng TOEIC |
| `GET` | `/api/grade11/units` | Lấy danh sách 10 Units Lớp 11 & công thức ngữ pháp |
| `GET` | `/api/grade11/vocab?unit=&level=` | Lấy từ vựng Lớp 11 theo Unit / mức độ |
| `GET` | `/api/grade11/scramble?unit=&level=` | Lấy câu sắp xếp thẻ từ Lớp 11 |
| `GET` | `/api/grade11/quiz?unit=&level=` | Lấy câu trắc nghiệm ngữ pháp Lớp 11 |
| `GET` | `/api/progress` | Lấy điểm kỷ lục, từ đã thuộc, từ hay sai |
| `POST` | `/api/progress/round-result` | Lưu kết quả ván chơi TOEIC vào MySQL |
| `POST` | `/api/progress/grade11-score` | Cộng điểm luyện tập Lớp 11 |

---

## 5. Thiết kế Responsive đa thiết bị

Các component được tách độc lập và tối ưu layout theo 3 ngưỡng chính:
- **Desktop (`>= 961px`)**: Bố cục nhiều cột (3 cột cho Kho từ vựng, 4 cột cho Lật thẻ, 2 cột song song cho Ghép cột).
- **Tablet (`601px - 960px`)**: Header thu gọn hợp lý, lưới thẻ tự co về 2–3 cột.
- **Mobile (`<= 600px`)**: Toolbar & Controls tự xuống dòng, nút bấm full-width dễ chạm, lưới Lật thẻ 2 cột, trắc nghiệm 1 cột.
