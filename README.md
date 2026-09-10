# 🏛️ Hệ Thống KPI Phường Tam Quan — Frontend

Ứng dụng quản lý KPI (Key Performance Indicators) dành cho cán bộ, công chức cấp phường Tam Quan.

## 🧱 Công nghệ sử dụng

- **React 18** + **TypeScript**
- **Vite** (build tool)
- **React Router DOM** (routing)
- **Vanilla CSS** (styling)

## 📦 Cài đặt & Chạy

**Yêu cầu:** Node.js >= 18

```bash
# Cài đặt dependencies
npm install

# Chạy development server
npm run dev
```

Mặc định chạy tại: `http://localhost:5173`

## 🔗 Backend API

Backend ASP.NET Core chạy tại: `https://localhost:7293`  
Vite proxy được cấu hình để chuyển tiếp `/api/*` → backend.

## 🗂️ Cấu trúc thư mục

```
src/
├── pages/
│   ├── LandingPage.tsx       # Trang chào (redirect theo role)
│   ├── LoginPage.tsx         # Đăng nhập Admin & Cán bộ
│   ├── AdminDashboard.tsx    # Dashboard quản trị
│   └── AdminDepartments.tsx  # Quản lý phòng ban & cán bộ
├── components/               # Shared components (Phase 3+)
├── api.ts                    # Tất cả API calls
├── types.ts                  # TypeScript interfaces
├── App.tsx                   # Router chính
└── main.tsx
```

## 🚀 Lộ trình phát triển

| Phase | Nội dung | Trạng thái |
|---|---|---|
| Phase 1 | Dọn dẹp, đổi tên | ✅ Hoàn thành |
| Phase 2 | Domain Entities + DB Migration | 🔲 Chờ |
| Phase 3 | API module cốt lõi KPI | 🔲 Chờ |
| Phase 4 | Upload minh chứng | 🔲 Chờ |
| Phase 5 | Lịch công tác thông minh | 🔲 Chờ |
| Phase 6 | Dashboard + Báo cáo + Xuất Excel/PDF | 🔲 Chờ |
| Phase 7 | Tích hợp Zalo OA | 🔲 Chờ |
