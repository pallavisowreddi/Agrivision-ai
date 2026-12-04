import { useState, useCallback, useRef, useEffect } from 'react';
import { Bot } from 'lucide-react';
import AIAssistantRobot, { RobotState } from '../components/ai-assistant/AIAssistantRobot';
import ChatInterface from '../components/ai-assistant/ChatInterface';
import FieldInsightsPanel from '../components/ai-assistant/FieldInsightsPanel';
import DemoModeBadge from '../components/common/DemoModeBadge';
import { assistantService } from '../services/assistantService';
import { fieldService } from '../services/fieldService';
import { AssistantMessage } from '../types';
import aiBg from '../assets/ai-assistant/ai-assistant-bg.png';

export default function AIAssistantPage() {
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'init-1',
      sender: 'assistant',
      text: 'Hello! I am your AgriVision Living AI Assistant. I can analyze drone field imagery, explain anomaly maps, provide leaf pathology insights, and calculate yield forecasts. How can I help you today?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [robotStatus, setRobotStatus] = useState<RobotState>('IDLE');
  const [speechText, setSpeechText] = useState('How can I help you today?');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [fieldContext, setFieldContext] = useState<{ id?: string; crop?: string }>({});

  const synthRef = useRef<SpeechSynthesis | null>(null);

  useEffect(() => {
    if ('speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis;
    }
    fieldService.getFields().then((fields) => {
      const field = fields[0];
      setFieldContext({ id: field?.id, crop: field?.crop });
    });
  }, []);

  // Speak response out loud using Web SpeechSynthesis API
  const speakAudio = useCallback((textToSpeak: string) => {
    if (!voiceEnabled || !synthRef.current) return;

    try {
      synthRef.current.cancel(); // Stop previous speech
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.lang = 'en-US';

      utterance.onend = () => {
        setRobotStatus('IDLE');
      };

      utterance.onerror = () => {
        setRobotStatus('IDLE');
      };

      synthRef.current.speak(utterance);
    } catch (e) {
      console.warn('SpeechSynthesis error:', e);
    }
  }, [voiceEnabled]);

  const handleSendMessage = useCallback(async (text: string) => {
    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setRobotStatus('THINKING');

    try {
      const response = await assistantService.sendMessage(text, fieldContext.id);

      // Contextual state selection
      const lowerReply = response.text.toLowerCase();
      let nextState: RobotState = 'SPEAKING';
      if (lowerReply.includes('good') || lowerReply.includes('optimal') || lowerReply.includes('thriving')) {
        nextState = 'HAPPY';
      } else if (lowerReply.includes('blight') || lowerReply.includes('rust') || lowerReply.includes('anomaly') || lowerReply.includes('weed')) {
        nextState = 'ALERT';
      }

      setRobotStatus(nextState);
      setSpeechText(response.text.slice(0, 80) + '...');
      setMessages((prev) => [...prev, response]);

      if (voiceEnabled) {
        speakAudio(response.text);
      } else {
        setTimeout(() => {
          setRobotStatus('IDLE');
        }, 2200);
      }
    } catch {
      setRobotStatus('IDLE');
    }
  }, [voiceEnabled, speakAudio]);

  const handleListeningStateChange = useCallback((isListening: boolean) => {
    if (isListening) {
      setRobotStatus('LISTENING');
    } else {
      setRobotStatus('IDLE');
    }
  }, []);

  return (
    <div
      className="min-h-screen relative overflow-hidden flex flex-col page-bg crop-wind-overlay"
      style={{
        backgroundImage: `linear-gradient(180deg, rgba(3,20,14,0.85) 0%, rgba(6,35,25,0.78) 100%), url(${aiBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full flex-1 flex flex-col z-10">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-white flex items-center gap-3">
              <Bot size={28} style={{ color: '#43e5a5' }} />
              Living AI Assistant &amp; Voice Robot
            </h1>
            <p className="text-white/50 mt-1 text-sm">Interactive Web Speech voice control &amp; agronomic advisor</p>
          </div>
          <DemoModeBadge />
        </div>

        {/* Page Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 items-stretch">
          {/* Left: Voice & Chat Interface */}
          <div className="lg:col-span-6 flex flex-col">
            <ChatInterface
              messages={messages}
              onSendMessage={handleSendMessage}
              onListeningStateChange={handleListeningStateChange}
              disabled={robotStatus === 'THINKING'}
              voiceEnabled={voiceEnabled}
              onToggleVoice={() => setVoiceEnabled(!voiceEnabled)}
            />
          </div>

          {/* Center/Right: Living Robot Layer */}
          <div className="lg:col-span-3 flex flex-col justify-center">
            <AIAssistantRobot status={robotStatus} speechText={speechText} />
          </div>

          {/* Right: Field Insights */}
          <div className="lg:col-span-3 flex flex-col">
            <FieldInsightsPanel
              crop={fieldContext.crop}
              onQuickAction={handleSendMessage}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
