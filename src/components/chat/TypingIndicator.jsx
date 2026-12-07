import { ASSISTANT_NAME } from "@/lib/constants.js";
import { BotAvatar } from "@/components/ui/Avatar.jsx";

const DOT_DELAYS_MS = [0, 200, 400];

export default function TypingIndicator() {
  return (
    <div className="flex items-center gap-3">
      <BotAvatar size={28} />
      <span role="status" aria-label={`${ASSISTANT_NAME} đang trả lời`} className="inline-flex gap-1.5">
        {DOT_DELAYS_MS.map((d) => (
          <i
            key={d}
            className="size-1.5 animate-blink rounded-full bg-chat-typing-dot motion-reduce:animate-none"
            style={{ animationDelay: `${d}ms` }}
          />
        ))}
      </span>
    </div>
  );
}
