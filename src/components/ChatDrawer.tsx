import React, { useState, useEffect, useRef } from 'react';
import { X, Send, Smile, MessageSquare, Check } from 'lucide-react';
import { ChatMessage, Language } from '../types';
import { translations } from '../utils/translations';

interface ChatDrawerProps {
  isOpen: boolean;
  messages: ChatMessage[];
  currentSocketId: string;
  language: Language;
  onClose: () => void;
  onSendMessage: (text: string) => void;
}

const CHAT_QUICK_EMOJIS = ['👋', '❤️', '😂', '🔥', '👍', '🙏', '😍', '✨'];

export const ChatDrawer: React.FC<ChatDrawerProps> = ({
  isOpen,
  messages,
  currentSocketId,
  language,
  onClose,
  onSendMessage,
}) => {
  const t = translations[language];
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim());
    setInputText('');
  };

  const handleQuickEmoji = (emoji: string) => {
    setInputText((prev) => prev + emoji);
  };

  return (
    <div
      id="chat-drawer-container"
      className="fixed inset-y-0 right-0 z-40 w-full max-w-sm sm:max-w-md bg-slate-950/95 backdrop-blur-2xl border-l border-white/10 shadow-2xl flex flex-col text-white animate-in slide-in-from-right duration-300"
    >
      {/* Drawer Header */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10 bg-slate-900/50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white leading-tight">{t.chat}</h3>
            <p className="text-[10px] text-slate-400">In-call instant messaging</p>
          </div>
        </div>
        <button
          id="btn-close-chat-drawer"
          onClick={onClose}
          className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 px-4">
            <MessageSquare className="w-10 h-10 mb-2 opacity-30 text-emerald-400" />
            <p className="text-sm font-medium">কোনো মেসেজ নেই (No messages yet)</p>
            <p className="text-xs text-slate-400 mt-1">
              কথোপকথনের সময় এখানে চ্যাট করতে পারেন।
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.senderSocketId === currentSocketId;
            const timeStr = new Date(msg.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1.5 mb-1 px-1">
                  <span className="text-[11px] font-semibold text-slate-400">
                    {isMe ? t.you : msg.senderName}
                  </span>
                  <span className="text-[9px] text-slate-400">{timeStr}</span>
                </div>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed break-words shadow-md ${
                    isMe
                      ? 'bg-emerald-600 text-white rounded-tr-xs'
                      : 'bg-slate-800 text-slate-100 rounded-tl-xs border border-white/10'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Emojis Bar */}
      <div className="px-3 py-1.5 bg-slate-900/60 border-t border-white/5 flex items-center gap-1.5 overflow-x-auto">
        {CHAT_QUICK_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            onClick={() => handleQuickEmoji(emoji)}
            className="text-base p-1 hover:scale-125 transition-transform"
          >
            {emoji}
          </button>
        ))}
      </div>

      {/* Message Input Form */}
      <form onSubmit={handleSubmit} className="p-3 bg-slate-900/80 border-t border-white/10">
        <div className="flex items-center gap-2">
          <input
            id="input-chat-message"
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={t.typeMessage}
            className="flex-1 bg-slate-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
          />
          <button
            id="btn-send-chat-message"
            type="submit"
            disabled={!inputText.trim()}
            className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:hover:bg-emerald-600 text-white transition-all active:scale-95 cursor-pointer shadow-md shadow-emerald-600/20"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
