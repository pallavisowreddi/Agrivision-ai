import { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, Mic, MicOff, Volume2, VolumeX, AlertCircle } from 'lucide-react';
import { AssistantMessage } from '../../types';

interface ChatInterfaceProps {
  messages: AssistantMessage[];
  onSendMessage: (text: string) => void;
  onListeningStateChange: (isListening: boolean) => void;
  disabled: boolean;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
}

export default function ChatInterface({
  messages,
  onSendMessage,
  onListeningStateChange,
  disabled,
  voiceEnabled,
  onToggleVoice,
}: ChatInterfaceProps) {
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const recognitionRef = useRef<any>(null);

  // Initialize Web Speech API SpeechRecognition
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
        onListeningStateChange(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setInput(transcript);
          onSendMessage(transcript);
          setInput('');
        }
      };

      recognition.onerror = (err: any) => {
        console.warn('Speech recognition error:', err);
        setIsListening(false);
        onListeningStateChange(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        onListeningStateChange(false);
      };

      recognitionRef.current = recognition;
    } else {
      setSpeechSupported(false);
    }
  }, [onSendMessage, onListeningStateChange]);

  const toggleMic = () => {
    if (!recognitionRef.current) return;

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.warn('Mic start failed:', e);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || disabled) return;
    onSendMessage(input.trim());
    setInput('');
  };

  return (
    <div className="glass-card flex flex-col h-[520px] overflow-hidden">
      {/* Header Bar */}
      <div className="px-5 py-3.5 flex items-center justify-between border-b border-emerald-500/20 bg-emerald-950/30">
        <div className="flex items-center gap-2">
          <Bot size={18} style={{ color: '#43e5a5' }} />
          <span className="font-bold text-sm text-white">AI Voice &amp; Chat Interface</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Audio Output Toggle */}
          <button
            onClick={onToggleVoice}
            className="p-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all"
            style={{
              background: voiceEnabled ? 'rgba(67,229,165,0.15)' : 'rgba(255,255,255,0.06)',
              border: voiceEnabled ? '1px solid rgba(67,229,165,0.35)' : '1px solid rgba(255,255,255,0.1)',
              color: voiceEnabled ? '#43e5a5' : 'rgba(255,255,255,0.5)',
            }}
            title={voiceEnabled ? 'Voice Output ON' : 'Voice Output OFF'}
          >
            {voiceEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            <span className="hidden sm:inline">{voiceEnabled ? 'Voice On' : 'Muted'}</span>
          </button>
        </div>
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
                className={`max-w-[82%] p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                  isUser
                    ? 'rounded-tr-none bg-emerald-500/20 text-emerald-100 border border-emerald-500/30'
                    : 'rounded-tl-none bg-slate-900/75 text-slate-100 border border-slate-700/50'
                }`}
              >
                <p className="whitespace-pre-line">{m.text}</p>
                <span className="text-[10px] opacity-40 block mt-1.5 text-right">{m.timestamp}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Listening Indicator Bar */}
      {isListening && (
        <div className="px-5 py-2 bg-sky-950/60 border-t border-sky-500/30 flex items-center justify-between text-xs text-sky-300">
          <div className="flex items-center gap-2">
            <Mic size={14} className="animate-pulse text-sky-400" />
            <span>Listening to voice input... speak clearly into your mic</span>
          </div>
          <div className="flex gap-1">
            <span className="w-1.5 h-3 bg-sky-400 rounded-full animate-pulse" />
            <span className="w-1.5 h-4 bg-sky-400 rounded-full animate-pulse [animation-delay:0.15s]" />
            <span className="w-1.5 h-2 bg-sky-400 rounded-full animate-pulse [animation-delay:0.3s]" />
          </div>
        </div>
      )}

      {/* Chat Form */}
      <form onSubmit={handleSubmit} className="p-3 border-t border-emerald-500/20 bg-emerald-950/30 flex items-center gap-2">
        {/* Microphone Button */}
        <button
          type="button"
          onClick={toggleMic}
          disabled={!speechSupported || disabled}
          className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
            isListening
              ? 'bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/40 animate-pulse'
              : 'bg-emerald-900/50 border border-emerald-500/30 text-emerald-300 hover:border-emerald-400'
          } disabled:opacity-40`}
          title={speechSupported ? (isListening ? 'Stop Listening' : 'Voice Microphone Input') : 'Voice input unavailable'}
        >
          {isListening ? <MicOff size={18} /> : <Mic size={18} />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={isListening ? 'Listening...' : 'Ask anything about field health, disease, or yield...'}
          className="flex-1 bg-emerald-900/40 border border-emerald-500/30 rounded-xl px-4 py-3 text-sm text-white placeholder-emerald-200/40 outline-none focus:border-emerald-400 transition-colors"
          disabled={disabled || isListening}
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
