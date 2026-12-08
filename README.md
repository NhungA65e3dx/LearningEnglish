# Learning English — TOEIC Match & Tiếng Anh Lớp 11

Nền tảng học từ vựng TOEIC và Tiếng Anh Lớp 11 tương tác, được nâng cấp theo kiến trúc Fullstack hiện đại:
- **Frontend**: Angular 19 (Standalone Components, Signals, Responsive Design đa thiết bị)
- **Backend**: .NET 8 Web API (Clean Architecture: `Core` / `Infrastructure` / `Api`, Swagger/OpenAPI)
- **Database**: MySQL 8.0+ quản lý schema bằng **Entity Framework Core Migrations** & tự động seed dữ liệu chuẩn (120 từ TOEIC, 10 Units Lớp 11, 94 từ vựng Lớp 11, 23 câu ghép ngữ pháp, 18 câu trắc nghiệm).

---

## 1. Cấu trúc thư mục

```text
Learning English/
├── frontend/                              # Angular 19 SPA (http://localhost:4200)
│   ├── src/app/
│   │   ├── core/                          # Models, ApiService, AudioService, ProgressService
│   │   ├── shared/components/             # Header, ContextBanner, FlipCard, SummaryModal
│   │   └── features/
│   │       ├── toeic-play/                # GameControls, HudBar, ColumnMatchBoard, MemoryMatchBoard
│   │       ├── vocab-bank/                # VocabBankPage, VocabCard
│   │       └── grade11/                   # Flash3s, Typing, GrammarScramble, GrammarQuiz
│   └── src/assets/data/                   # Dữ liệu JSON fallback khi chạy FE độc lập
├── backend/                               # .NET 8 Solution (http://localhost:5000)
│   ├── LearningEnglish.sln
│   ├── LearningEnglish.Core/              # Entities, DTOs
│   ├── LearningEnglish.Infrastructure/    # AppDbContext, EF Migrations, DbSeeder, Seed/*.json
│   └── LearningEnglish.Api/               # Controllers, Program.cs, Properties/launchSettings.json
├── database/
│   └── migrations/
│       └── 001_initial_schema.sql         # DDL MySQL tham chiếu tương ứng EF Migration
├── README.md                              # Tài liệu giới thiệu & hướng dẫn chạy
└── AGENT.md                               # Quy ước code & hướng dẫn cho AI Agent / Dev
```

---

## 2. Yêu cầu môi trường (Prerequisites)

Trước khi chạy đầy đủ cả **BE + FE + MySQL**, hãy đảm bảo máy đã cài:

| Công cụ | Phiên bản | Kiểm tra nhanh | Cài đặt nhanh (macOS / Homebrew) |
|---|---|---|---|
| **Node.js & npm** | `>= 20.x` | `node -v && npm -v` | `brew install node` |
| **.NET SDK** | `8.0.x` | `dotnet --version` | `brew install --cask dotnet-sdk` (hoặc tải từ [dotnet.microsoft.com](https://dotnet.microsoft.com/download/dotnet/8.0)) |
| **EF Core CLI** | `8.x` | `dotnet ef --version` | `dotnet tool install --global dotnet-ef --version 8.*` |
| **MySQL Server** | `8.0+` | `mysql --version` | `brew install mysql && brew services start mysql` |

---

## 3. Hướng dẫn chạy đầy đủ cả Backend và Frontend

### Bước 1: Cấu hình kết nối MySQL & Chạy Migration

1. Đảm bảo MySQL Server đang chạy tại `localhost:3306`.
2. Mở file `backend/LearningEnglish.Api/appsettings.json` và thay `your_password` bằng mật khẩu MySQL của bạn:
   ```json
   "ConnectionStrings": {
     "DefaultConnection": "Server=localhost;Port=3306;Database=learning_english;User=root;Password=YOUR_PASSWORD;"
   }
   ```
3. Chạy EF Core Migration để tạo database `learning_english` và toàn bộ các bảng:
   ```bash
   cd backend
   export LEARNING_ENGLISH_MYSQL_CONN="Server=localhost;Port=3306;Database=learning_english;User=root;Password=YOUR_PASSWORD;"
   dotnet ef database update --project LearningEnglish.Infrastructure --startup-project LearningEnglish.Api
   ```
   > **Ghi chú:**
   > - Nếu muốn chạy bằng SQL thuần, bạn có thể import file `database/migrations/001_initial_schema.sql` vào MySQL.
   > - Khi chạy Backend ở bước 2, `Program.cs` cũng sẽ tự động kiểm tra migration (`MigrateAsync`) và nạp toàn bộ dữ liệu mẫu (`DbSeeder.SeedAsync`) vào MySQL nếu bảng đang trống.

---

### Bước 2: Chạy đồng thời cả BE và FE (Mở 2 Terminal song song)

#### Terminal 1 — Chạy Backend (.NET 8 Web API)

```bash
cd backend/LearningEnglish.Api
dotnet restore
dotnet run
```

Khi thành công, terminal sẽ hiển thị:
- API đang chạy tại: `http://localhost:5000`
- Mở trình duyệt kiểm tra Swagger UI: `http://localhost:5000/swagger`

#### Terminal 2 — Chạy Frontend (Angular 19)

```bash
cd frontend
npm install
npm start
```

Khi thành công, terminal sẽ hiển thị:
- Ứng dụng Angular đang chạy tại: `http://localhost:4200`
- Mở trình duyệt truy cập `http://localhost:4200`. Frontend sẽ tự động gọi API tới `http://localhost:5000/api` (cấu hình trong `frontend/src/environments/environment.ts`).

---

### Chạy nhanh chỉ Frontend (không cần bật .NET / MySQL)

Nếu bạn chỉ muốn xem trước giao diện hoặc chưa cài .NET SDK / MySQL, chỉ cần chạy:

```bash
cd frontend
npm install
npm start
```

`ApiService` được tích hợp sẵn cơ chế fallback: khi không kết nối được tới `http://localhost:5000/api`, ứng dụng sẽ tự động đọc dữ liệu từ `frontend/src/assets/data/*.json` và lưu tiến độ tạm vào `localStorage`.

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

---

## 6. Xử lý lỗi thường gặp (Troubleshooting)

- **Lỗi `dotnet: command not found` hoặc `dotnet ef: command not found`**:
  Cài .NET 8 SDK và thêm `~/.dotnet/tools` vào `PATH` (`export PATH="$PATH:$HOME/.dotnet/tools"`).
- **Lỗi kết nối MySQL (`Access denied` / `Unable to connect`)**:
  Kiểm tra MySQL đã khởi động chưa và mật khẩu trong `backend/LearningEnglish.Api/appsettings.json` có khớp với tài khoản MySQL local hay không.
- **Lỗi CORS khi gọi API từ Angular**:
  Kiểm tra mục `Cors:AllowedOrigins` trong `backend/LearningEnglish.Api/appsettings.json` có chứa `http://localhost:4200` hay không.
- **Lỗi port `5000` bị chiếm trên macOS (AirPlay Receiver)**:
  Nếu port `5000` đã bị macOS sử dụng, đổi `applicationUrl` trong `backend/LearningEnglish.Api/Properties/launchSettings.json` sang `http://localhost:5050` và cập nhật `apiUrl` trong `frontend/src/environments/environment.ts` thành `http://localhost:5050/api`.
