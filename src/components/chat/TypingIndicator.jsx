import { ASSISTANT_NAME } from "@/lib/constants.js";
import { BotAvatar } from "@/components/ui/Avatar.jsx";

const DOTS = [0, 1, 2];

// Hoạt ảnh lấy từ token motion/animation/typing: class animate-typing, chấm sau lệch một nhịp --animate-typing-stagger
export default function TypingIndicator() {
  return (
    <div className="flex items-center gap-3">
      <BotAvatar size={28} />
      <span role="status" aria-label={`${ASSISTANT_NAME} đang trả lời`} className="inline-flex gap-1.5">
        {DOTS.map((i) => (
          <i
            key={i}
            className="size-1.5 animate-typing rounded-full bg-chat-typing-dot motion-reduce:animate-none"
            style={{ animationDelay: `calc(var(--animate-typing-stagger) * ${i})` }}
          />
        ))}
      </span>
    </div>
  );
}
