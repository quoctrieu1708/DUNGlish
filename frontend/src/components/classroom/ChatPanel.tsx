import React, { useState, useRef, useEffect } from 'react';
import { Send, Smile, X, MessageSquare, Info } from 'lucide-react';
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

export const ChatPanel: React.FC<ChatPanelProps> = ({ messages, onSendMessage, onClose }) => {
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
    setInput(prev => prev + emoji);
    inputRef.current?.focus();
  };

  const handleSendQuickEmoji = (emoji: string) => {
    onSendMessage(emoji);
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

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border-l border-slate-800 w-80 sm:w-88 shrink-0 text-white shadow-2xl z-20">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-primary-600/20 text-primary-400 rounded-lg">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-semibold text-sm text-slate-100">Tin nhắn trong phòng</h3>
            <p className="text-[11px] text-slate-400">Hiển thị cho tất cả mọi người</p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            title="Đóng cửa sổ chat"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 scrollbar-thin scrollbar-thumb-slate-700">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
            <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center mb-3">
              <MessageSquare className="w-6 h-6 text-slate-400" />
            </div>
            <p className="text-sm font-medium text-slate-400 mb-1">Chưa có tin nhắn nào</p>
            <p className="text-xs text-slate-500">Gửi lời chào hoặc đặt câu hỏi với giáo viên và các bạn học viên!</p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isMe = msg.senderId === user?.id.toString();

            if (msg.isSystem) {
              return (
                <div key={msg.id || index} className="flex justify-center my-2">
                  <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-800/80 border border-slate-700/60 rounded-full text-[11px] text-slate-400">
                    <Info className="w-3 h-3 text-sky-400" />
                    <span>{msg.content}</span>
                  </div>
                </div>
              );
            }

            return (
              <div key={msg.id || index} className={`flex gap-2.5 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                {/* Avatar */}
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 ${
                  isMe ? 'bg-primary-600 text-white' : 'bg-slate-700 text-slate-200'
                }`}>
                  {getInitials(isMe ? user?.fullName : msg.senderName)}
                </div>

                {/* Message Bubble & Meta */}
                <div className={`flex flex-col max-w-[78%] ${isMe ? 'items-end' : 'items-start'}`}>
                  <div className="flex items-center gap-1.5 mb-1 px-1">
                    <span className="text-[11px] font-medium text-slate-400 truncate max-w-[120px]">
                      {isMe ? 'Bạn' : msg.senderName}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>

                  <div className={`px-3.5 py-2 rounded-2xl text-xs sm:text-sm leading-relaxed break-words shadow-sm ${
                    isMe
                      ? 'bg-primary-600 text-white rounded-tr-xs'
                      : 'bg-slate-800 text-slate-100 rounded-tl-xs border border-slate-700/60'
                  }`}>
                    {msg.content}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Reaction Bar */}
      <div className="px-3 pt-2 pb-1 border-t border-slate-800/80 bg-slate-900/50 flex items-center justify-between gap-1 overflow-x-auto">
        <span className="text-[10px] text-slate-500 font-medium shrink-0 ml-1">Thả cảm xúc:</span>
        <div className="flex items-center gap-1 shrink-0">
          {QUICK_EMOJIS.map(emoji => (
            <button
              key={emoji}
              onClick={() => handleSendQuickEmoji(emoji)}
              className="p-1 text-sm hover:scale-125 transition-transform rounded-md hover:bg-slate-800"
              title={`Gửi ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>

      {/* Input Area */}
      <div className="p-3 border-t border-slate-800 bg-slate-900">
        <form onSubmit={handleSend} className="flex items-center gap-2">
          <div className="relative flex-1">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Gửi tin nhắn trong phòng..."
              className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-3.5 pr-8 py-2 text-xs sm:text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
            />
            <button
              type="button"
              onClick={() => setShowEmojiBar(!showEmojiBar)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-400 transition-colors"
              title="Chèn biểu tượng cảm xúc"
            >
              <Smile className="w-4 h-4" />
            </button>
          </div>

          <button 
            type="submit" 
            disabled={!input.trim()}
            className="w-9 h-9 rounded-xl bg-primary-600 hover:bg-primary-500 disabled:bg-slate-800 text-white disabled:text-slate-500 flex items-center justify-center shrink-0 transition-colors shadow-sm disabled:cursor-not-allowed"
            title="Gửi tin nhắn"
          >
            <Send className="w-4 h-4 ml-0.5" />
          </button>
        </form>

        {showEmojiBar && (
          <div className="mt-2 p-2 bg-slate-800 border border-slate-700 rounded-xl grid grid-cols-8 gap-1 text-center animate-fade-in">
            {['😀', '😂', '😍', '👏', '🙌', '👍', '🔥', '🎉', '💡', '❤️', '🤔', '😎', '🙋', '💯', '🚀', '⭐'].map(em => (
              <button
                key={em}
                type="button"
                onClick={() => handleAddEmoji(em)}
                className="p-1 text-base hover:scale-125 transition-transform rounded hover:bg-slate-700"
              >
                {em}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
