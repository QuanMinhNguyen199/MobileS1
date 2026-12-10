# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Người dùng GeoAgent (tài khoản Matrix, dạng `@ten:matrix.geo.dev.local`) dùng trợ lý AI để hỏi việc
chuyên môn trong ngày làm việc, trên máy tính và trình duyệt điện thoại. Cùng tài khoản đó cũng dùng app native.
_(Suy ra từ mã, dữ liệu mẫu và ảnh app native; chưa phỏng vấn người dùng.)_

## Product Purpose

GeoAgent là trợ lý AI dạng chat: hội thoại theo phiên, mở liên kết web bên cạnh khung chat, trả lời theo tài liệu.
Thành công: hỏi và nhận câu trả lời dùng được ngay, quay lại phiên cũ không lạc.

## Operating Context

- Web là bạn đồng hành của app native trên cùng hạ tầng Matrix. Cấu trúc Cài đặt của web theo app native
  (Hồ sơ, Thông báo, Cài đặt nâng cao, Giới thiệu, Đăng xuất thiết bị này, Xóa tài khoản),
  thêm Giao diện và hai mục kiểu trợ lý AI: Cá nhân hóa (cách GeoAgent trả lời) và Dữ liệu & lịch sử hội thoại.
  _(Xác nhận 2026-12-10.)_ Bản web bỏ mục Mã hóa của app native _(người dùng quyết định 2026-12-10)_.

## Capabilities and Constraints

- Bản web hiện là demo: đăng nhập, trả lời AI và các mục Cài đặt (trừ Giao diện, Đăng xuất) là mô phỏng,
  lưu `localStorage`. Chưa có API.
- Giao diện tiếng Việt; chữ có dấu không được cắt.
- Có giao diện sáng/tối theo máy, chọn được trong Cài đặt.
- Chưa quyết định: luồng xóa tài khoản phía máy chủ.

## Brand Commitments

- Tên GeoAgent, logo trong `public/`, đỏ thương hiệu (sidebar), token ở `tokens/geoagent.tokens.json` khớp Figma.

## Evidence on Hand

- Ảnh màn Cài đặt app native (người dùng gửi 2026-12-10). Không có số liệu sử dụng, không có nghiên cứu người dùng.

## Product Principles

- Một tài khoản, một cách sắp xếp: đi từ app native sang web không phải học lại.
- Thao tác không hoàn tác được (đăng xuất, xóa) luôn tách riêng và hỏi lại.
- Không bịa trạng thái máy chủ. Cài đặt không có chữ chú thích phụ (ghi chú mô phỏng, ghi công thư viện, câu giải thích
  điều đã hiển nhiên): bản thử nghiệm chỉ nói ở hộp xác nhận khi hệ quả khác thật
  (xóa tài khoản) _(người dùng quyết định 2026-12-10)_.

## Accessibility & Inclusion

- Tương phản chữ ≥ 4.5:1, focus bàn phím nhìn thấy, tôn trọng prefers-reduced-motion, dùng được ở 375px.
