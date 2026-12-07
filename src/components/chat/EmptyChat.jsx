import { CURRENT_USER } from "@/data/mock.js";
import { TemporaryChatIcon } from "@/icons/index.jsx";
import { BotAvatar } from "@/components/ui/Avatar.jsx";

// Màn chat mới (kiểu các app AI): chỉ lời chào ở giữa, ô soạn tin ở đáy
export default function EmptyChat({ temporary }) {
  return (
    <section aria-labelledby="empty-title" className="my-auto flex flex-col items-center gap-4 py-8 text-center">
      {temporary ? (
        <span
          aria-hidden="true"
          className="grid size-12 place-items-center rounded-full border border-dashed border-button-secondary-border text-chat-welcome-text [&_svg]:size-6"
        >
          <TemporaryChatIcon />
        </span>
      ) : (
        <BotAvatar size={48} />
      )}
      <div className="flex flex-col gap-1.5">
        <h2 id="empty-title" className="m-0 text-display-welcome-title text-balance text-chat-welcome-title">
          {temporary ? "Trò chuyện tạm thời" : `Chào ${CURRENT_USER.firstName}`}
        </h2>
        <p className="m-0 max-w-md text-body-lead text-pretty text-chat-welcome-text">
          {temporary
            ? "Cuộc trò chuyện này không lưu vào lịch sử và sẽ mất khi bạn rời đi."
            : "Hôm nay GeoAgent có thể giúp gì cho bạn?"}
        </p>
      </div>
    </section>
  );
}
