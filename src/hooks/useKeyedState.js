import { useState } from "react";

// State riêng cho từng khóa (vd. từng phiên chat): đổi khóa rồi quay lại vẫn thấy giá trị cũ.
// Trả về [giá trị của khóa hiện tại, đặt giá trị (nhận cả hàm cập nhật), xóa giá trị của khóa hiện tại].
export default function useKeyedState(key, fallback) {
  const [byKey, setByKey] = useState({});
  const value = byKey[key] ?? fallback;
  const set = (next) =>
    setByKey((all) => ({ ...all, [key]: typeof next === "function" ? next(all[key] ?? fallback) : next }));
  const clear = () => setByKey(({ [key]: _removed, ...rest }) => rest);
  return [value, set, clear];
}
