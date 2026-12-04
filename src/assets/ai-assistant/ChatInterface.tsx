import { useState } from 'react';
import { Send, Bot, User } from 'lucide-react';
import { AssistantMessage } from '../../types';

interface ChatInterfaceProps {
  messages: AssistantMessage[];
  onSendMessage: (text: string) => void;
  disabled: boolean;
}

export default function ChatInterface({ messages, onSendMessage, disabled }: ChatInterfaceProps) {
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || disabled) return;
    onSendMessage(input.trim());
    setInput('');
  };

  return (
    <div className="glass-card flex flex-col h-[520px] overflow-hidden">
      {/* Messages Header */}
      <div className="px-5 py-4 flex items-center justify-between border-b border-emerald-500/20 bg-emerald-950/20">
        <div className="flex items-center gap-2">
          <Bot size={18} style={{ color: '#43e5a5' }} />
          <span className="font-bold text-sm text-white">Agricultural AI Conversation</span>
        </div>
        <span className="text-xs text-emerald-400/70 font-mono">v2.4-FASTAPI</span>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 p-5 overflow-y-auto space-y-4">
        {messages.map((m) => {
          const isUser = m.sender === 'user';
          return (
            <div
              key={m.id}
              className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
            >
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold"
                style={{
                  background: isUser ? 'rgba(67,229,165,0.2)' : 'rgba(16,185,129,0.3)',
                  border: isUser ? '1px solid rgba(67,229,165,0.4)' : '1px solid rgba(16,185,129,0.5)',
                  color: '#43e5a5',
                }}
              >
                {isUser ? <User size={14} /> : <Bot size={14} />}
              </div>
              <div
                className={`max-w-[80%] p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                  isUser
                    ? 'rounded-tr-none bg-emerald-500/20 text-emerald-100 border border-emerald-500/30'
                    : 'rounded-tl-none bg-slate-900/70 text-slate-100 border border-slate-700/50'
                }`}
              >
                <p className="whitespace-pre-line">{m.text}</p>
                <span className="text-[10px] opacity-40 block mt-1.5 text-right">{m.timestamp}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Form Input */}
      <form onSubmit={handleSubmit} className="p-3 border-t border-emerald-500/20 bg-emerald-950/30 flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask anything about your crop, field health, or yield..."
          className="flex-1 bg-emerald-900/40 border border-emerald-500/30 rounded-xl px-4 py-3 text-sm text-white placeholder-emerald-200/40 outline-none focus:border-emerald-400 transition-colors"
          disabled={disabled}
        />
        <button
          type="submit"
          disabled={disabled || !input.trim()}
          className="w-11 h-11 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 flex items-center justify-center hover:scale-105 active:scale-95 transition-all disabled:opacity-40 disabled:hover:scale-100"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}
