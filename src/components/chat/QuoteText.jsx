// Nội dung trích dẫn khi hỏi tiếp (trong ô soạn tin và trong tin đã gửi), tối đa 2 dòng.
// quote: { text, label? }. Bôi đen: hiện nguyên văn đoạn chọn. Cả câu trả lời: hiện nhãn ngắn (label).
// Tin cũ có thể lưu quote là chuỗi.
export default function QuoteText({ quote }) {
  const whole = Boolean(quote.label);
  return (
    <span className="line-clamp-2 [overflow-wrap:anywhere]">
      <span className="sr-only">{whole ? "Hỏi tiếp về câu trả lời: " : "Hỏi tiếp về đoạn: "}</span>
      {quote.label ?? quote.text ?? quote}
    </span>
  );
}
