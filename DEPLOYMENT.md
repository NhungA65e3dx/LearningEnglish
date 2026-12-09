# Hướng dẫn Deploy Production (Aiven MySQL + Render + Vercel)

Kiến trúc triển khai trên Cloud:
- **Database**: MySQL 8.0 trên **Aiven** (`defaultdb`)
- **Backend (.NET 8 Web API)**: **Render** (Docker Web Service)
- **Frontend (Angular 19)**: **Vercel** (`https://learing-english.vercel.app`)

---

## 1. Database — MySQL trên Aiven
1. Tạo service MySQL 8 trên Aiven và lấy thông tin kết nối: `Host`, `Port`, `User` (`avnadmin`), `Password`, `Database` (`defaultdb`).
2. Chuỗi kết nối chuẩn cho .NET (`Pomelo.EntityFrameworkCore.MySql`):
   ```text
   Server=<host>.aivencloud.com;Port=<port>;Database=defaultdb;User=avnadmin;Password=<password>;SslMode=Required;
   ```
3. Khi Backend khởi động lần đầu, `Program.cs` sẽ tự chạy EF Core Migration và `DbSeeder` để tạo đủ 10 bảng và nạp toàn bộ dữ liệu TOEIC & Grade 11.

---

## 2. Backend (.NET 8) — Deploy trên Render (Docker)

Tại màn hình **New Web Service** trên Render, điền chính xác các trường sau:

| Trường trên Render | Giá trị cần điền | Ghi chú |
|---|---|---|
| **Name** | `learning-english-api` | Domain tạo ra sẽ là `https://learning-english-api.onrender.com` |
| **Language** | `Docker` | Dùng `backend/Dockerfile` |
| **Branch** | `feat/scale-angular-dotnet-mysql` *(hoặc `main` sau khi đã merge)* | **Quan trọng:** chọn đúng nhánh đang chứa thư mục `backend/` |
| **Region** | `Singapore (Southeast Asia)` | Gần Việt Nam, độ trễ thấp |
| **Root Directory** | `backend` | Bắt buộc điền `backend` để Docker build context đúng thư mục chứa `.sln` và 3 project `.NET` |
| **Dockerfile Path** | `./Dockerfile` *(hoặc để trống — mặc định là `./Dockerfile` trong `backend/`)* | Trỏ tới `backend/Dockerfile` |
| **Health Check Path** *(mục Advanced)* | `/health` | Endpoint kiểm tra tình trạng API |

### Biến môi trường (Environment Variables) trên Render
Vào mục **Environment Variables** và thêm:

| Key | Value |
|---|---|
| `ASPNETCORE_ENVIRONMENT` | `Production` |
| `ConnectionStrings__DefaultConnection` | `Server=<host>.aivencloud.com;Port=<port>;Database=defaultdb;User=avnadmin;Password=<password>;SslMode=Required;` |
| `ENABLE_SWAGGER` *(tuỳ chọn)* | `true` *(bật nếu muốn mở `/swagger` để test trên Production; đặt `false` hoặc xoá khi muốn tắt)* |

> **Lưu ý:** Không bao giờ commit mật khẩu Aiven vào `appsettings.json` hoặc `appsettings.Production.json`. Chỉ nhập qua **Environment Variables** của Render.

### Kiểm tra sau khi deploy Render xong
- Health check: `https://learning-english-api-winh.onrender.com/health` → trả về `{"status":"ok"}`
- Swagger UI: `https://learning-english-api-winh.onrender.com/swagger`
- API dữ liệu: `https://learning-english-api-winh.onrender.com/api/Grade11/units` → trả về 10 Unit từ Aiven.

---

## 3. Frontend (Angular 19) — Deploy trên Vercel

1. Nếu URL Render sinh ra khác `https://learning-english-api.onrender.com`, cập nhật lại `apiUrl` trong `frontend/src/environments/environment.prod.ts` rồi push lên Git.
2. Trên Vercel → **Add New Project** → Import repository và cấu hình:

| Trường trên Vercel | Giá trị cần điền |
|---|---|
| **Framework Preset** | `Angular` (hoặc `Other`) |
| **Root Directory** | `frontend` |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist/learning-english-web/browser` |
| **Install Command** | `npm install` |

3. File `frontend/vercel.json` đã được cấu hình SPA rewrite (`/(.*) -> /index.html`) để reload trang con không bị lỗi 404.
4. Backend đã cấu hình sẵn CORS cho `https://learing-english.vercel.app` và `http://localhost:4200`. Nếu bạn đổi domain Vercel, chỉ cần thêm biến môi trường trên Render:
   - `Cors__AllowedOrigins__0` = `https://<your-domain>.vercel.app`
   - `Cors__AllowedOrigins__1` = `http://localhost:4200`
