// Tệp/ảnh đính kèm: { id, name, size, type, url?, file }. url có khi là ảnh (xem trước).

let nextFileId = 0;

export const toAttachment = (file) => ({
  id: `f${++nextFileId}`,
  name: file.name || "Ảnh chụp",
  size: file.size,
  type: file.type,
  // Ảnh: xem trước ngay trong ô soạn tin (object URL). Khi nối API, tải file lên rồi dùng URL máy chủ trả về.
  url: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
  file,
});

const sizeFormat = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });

export const formatSize = (bytes) =>
  bytes < 1024
    ? `${bytes} B`
    : bytes < 1024 ** 2
      ? `${sizeFormat.format(bytes / 1024)} KB`
      : `${sizeFormat.format(bytes / 1024 ** 2)} MB`;

export const kindOf = (f) =>
  f.name.includes(".") ? f.name.split(".").pop().toUpperCase() : f.type.startsWith("image/") ? "Ảnh" : "Tệp";

// Chỉ gửi tệp, không có chữ: lấy tên tệp làm chủ đề / xem trước
export const summarizeAttachments = (files) =>
  files?.length === 1 ? files[0].name : `${files?.length ?? 0} tệp đính kèm`;
