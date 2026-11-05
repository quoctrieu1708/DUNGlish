import React, { useState, useRef, useEffect } from 'react';
import { Smile, Info } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: string;
  isSystem?: boolean;
}

interface ChatPanelProps {
  messages: ChatMessage[];
  onSendMessage: (content: string) => void;
  onClose?: () => void;
}

const QUICK_EMOJIS = ['👍', '❤️', '👏', '🙋‍♂️', '💡', '😂', '🔥', '✨'];

export const ChatPanel: React.FC<ChatPanelProps> = ({ messages, onSendMessage }) => {
  const [input, setInput] = useState('');
  const [showEmojiBar, setShowEmojiBar] = useState(false);
  const { user } = useAuthStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (input.trim()) {
      onSendMessage(input.trim());
      setInput('');
      setShowEmojiBar(false);
    }
  };

  const handleAddEmoji = (emoji: string) => {
    setInput((prev) => prev + emoji);
    inputRef.current?.focus();
  };

  const formatTime = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full text-[#2B1F4B]">
      {/* Messages Feed (Figma 10:301) */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1 scrollbar-custom">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[#6A5E8E]">
            <p className="text-sm font-semibold text-[#2B1F4B] mb-1">Chưa có tin nhắn nào</p>
            <p className="text-xs text-[#6A5E8E]">
              Gửi lời chào hoặc đặt câu hỏi cho giảng viên và lớp học!
            </p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isMe = msg.senderId === user?.id.toString();

            if (msg.isSystem) {
              return (
                <div key={msg.id || index} className="flex justify-center my-2">
                  <div className="flex items-center gap-1.5 px-3 py-1 bg-[rgba(139,92,246,0.14)] rounded-full text-[11px] text-[#5F34C7] font-medium">
                    <Info className="w-3 h-3" />
                    <span>{msg.content}</span>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={msg.id || index}
                className={`border border-[rgba(255,255,255,0.85)] rounded-[16px] px-3.5 py-3 flex flex-col gap-1.5 ${
                  isMe
                    ? 'bg-[rgba(139,92,246,0.14)]'
                    : 'bg-[rgba(255,255,255,0.58)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[14px] leading-[20px] font-semibold truncate ${
                      isMe ? 'text-[#5F34C7]' : 'text-[#2B1F4B]'
                    }`}
                  >
                    {isMe ? `${user?.fullName || 'Bạn'}` : msg.senderName}
                  </span>
                  <span className="text-[12px] leading-[18px] text-[#9A90B8] shrink-0">
                    {formatTime(msg.timestamp)}
                  </span>
                </div>
                <p className="text-[14px] leading-[22px] text-[#2B1F4B] break-words">
                  {msg.content}
                </p>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Emoji Row */}
      <div className="pt-2 pb-1 flex items-center justify-between gap-1 overflow-x-auto scrollbar-hide">
        {QUICK_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onSendMessage(emoji)}
            className="p-1 text-sm hover:scale-125 transition-transform rounded-lg hover:bg-[rgba(139,92,246,0.12)]"
            title={`Gửi ${emoji}`}
          >
            {emoji}
          </button>
        ))}
      </div>

      {/* Composer (Figma 10:322) */}
      <form onSubmit={handleSend} className="pt-1 flex items-center gap-2 w-full">
        <div className="relative flex-1 min-w-0">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nhập tin nhắn…"
            className="w-full bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[#D8C6FF] rounded-[12px] pl-3.5 pr-8 py-2.5 text-[14px] text-[#2B1F4B] placeholder-[#9A90B8] focus:outline-none focus:border-[#8B5CF6]"
          />
          <button
            type="button"
            onClick={() => setShowEmojiBar(!showEmojiBar)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6A5E8E] hover:text-[#7544E6]"
            title="Chèn biểu tượng cảm xúc"
          >
            <Smile className="w-4 h-4" />
          </button>
        </div>

        <button
          type="submit"
          disabled={!input.trim()}
          className="bg-[#8B5CF6] hover:bg-[#7544E6] disabled:opacity-50 text-white font-semibold text-[14px] px-5 py-2.5 rounded-[12px] shadow-[0px_8px_12px_rgba(139,92,246,0.42)] transition-all shrink-0"
        >
          Gửi
        </button>
      </form>

      {showEmojiBar && (
        <div className="mt-2 p-2 bg-white/90 border border-[#D8C6FF] rounded-[14px] grid grid-cols-8 gap-1 text-center">
          {[
            '😀',
            '😂',
            '😍',
            '👏',
            '🙌',
            '👍',
            '🔥',
            '🎉',
            '💡',
            '❤️',
            '🤔',
            '😎',
            '🙋',
            '💯',
            '🚀',
            '⭐',
          ].map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => handleAddEmoji(em)}
              className="p-1 text-base hover:scale-125 transition-transform rounded hover:bg-[rgba(139,92,246,0.12)]"
            >
              {em}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
