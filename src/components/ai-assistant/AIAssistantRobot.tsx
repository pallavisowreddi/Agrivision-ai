import { useMemo } from 'react';
import roboImg from '../../assets/ai-assistant/robo.png';
import { Mic, Bot, Sparkles, AlertTriangle, Volume2 } from 'lucide-react';

export type RobotState = 'IDLE' | 'LISTENING' | 'THINKING' | 'SPEAKING' | 'HAPPY' | 'ALERT';

interface AIAssistantRobotProps {
  status: RobotState;
  speechText: string;
}

export default function AIAssistantRobot({ status, speechText }: AIAssistantRobotProps) {

  // State-specific visual tokens
  const stateTheme = useMemo(() => {
    switch (status) {
      case 'LISTENING':
        return {
          aura: 'radial-gradient(ellipse, rgba(56, 189, 248, 0.45), transparent 70%)',
          shadow: 'rgba(56, 189, 248, 0.4)',
          badgeBg: 'rgba(56, 189, 248, 0.18)',
          badgeBorder: 'rgba(56, 189, 248, 0.45)',
          badgeText: '#38bdf8',
          label: 'LISTENING...',
          icon: Mic,
        };
      case 'THINKING':
        return {
          aura: 'radial-gradient(ellipse, rgba(167, 139, 250, 0.45), transparent 70%)',
          shadow: 'rgba(167, 139, 250, 0.4)',
          badgeBg: 'rgba(167, 139, 250, 0.18)',
          badgeBorder: 'rgba(167, 139, 250, 0.45)',
          badgeText: '#a78bfa',
          label: 'THINKING...',
          icon: Bot,
        };
      case 'SPEAKING':
        return {
          aura: 'radial-gradient(ellipse, rgba(67, 229, 165, 0.55), transparent 70%)',
          shadow: 'rgba(67, 229, 165, 0.5)',
          badgeBg: 'rgba(67, 229, 165, 0.18)',
          badgeBorder: 'rgba(67, 229, 165, 0.5)',
          badgeText: '#43e5a5',
          label: 'SPEAKING...',
          icon: Volume2,
        };
      case 'HAPPY':
        return {
          aura: 'radial-gradient(ellipse, rgba(132, 204, 22, 0.55), transparent 70%)',
          shadow: 'rgba(132, 204, 22, 0.4)',
          badgeBg: 'rgba(132, 204, 22, 0.18)',
          badgeBorder: 'rgba(132, 204, 22, 0.5)',
          badgeText: '#a3e635',
          label: 'EXCELLENT',
          icon: Sparkles,
        };
      case 'ALERT':
        return {
          aura: 'radial-gradient(ellipse, rgba(239, 68, 68, 0.55), transparent 70%)',
          shadow: 'rgba(239, 68, 68, 0.4)',
          badgeBg: 'rgba(239, 68, 68, 0.18)',
          badgeBorder: 'rgba(239, 68, 68, 0.5)',
          badgeText: '#fca5a5',
          label: 'ANOMALY ALERT',
          icon: AlertTriangle,
        };
      case 'IDLE':
      default:
        return {
          aura: 'radial-gradient(ellipse, rgba(67, 229, 165, 0.25), transparent 70%)',
          shadow: 'rgba(0, 0, 0, 0.35)',
          badgeBg: 'rgba(67, 229, 165, 0.12)',
          badgeBorder: 'rgba(67, 229, 165, 0.3)',
          badgeText: '#43e5a5',
          label: 'AI ONLINE',
          icon: Bot,
        };
    }
  }, [status]);

  const IconComp = stateTheme.icon;

  return (
    <div className="relative w-full min-h-[460px] flex flex-col items-center justify-center p-4">

      {/* Top Status Pill */}
      <div
        className="mb-16 px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 transition-all duration-300 z-20"
        style={{
          background: stateTheme.badgeBg,
          border: `1px solid ${stateTheme.badgeBorder}`,
          color: stateTheme.badgeText,
          boxShadow: `0 0 15px ${stateTheme.shadow}`,
        }}
      >
        <span
          className="w-2 h-2 rounded-full animate-pulse"
          style={{ background: stateTheme.badgeText }}
        />
        <IconComp size={13} />
        {stateTheme.label}
      </div>

      {/* Robot Wrapper */}
      <div
        className={`relative transition-transform duration-500 ${
          status === 'SPEAKING' ? 'scale-[1.025]' : status === 'HAPPY' ? 'scale-[1.04]' : 'scale-100'
        }`}
        style={{
          width: 'min(310px, 85%)',
          animation: status === 'SPEAKING'
            ? 'robotBreathing 1.5s ease-in-out infinite'
            : status === 'LISTENING'
            ? 'robotFloat 2.5s ease-in-out infinite'
            : 'robotBreathing 4.5s ease-in-out infinite',
        }}
      >
        {/* Dynamic Robot Aura Glow */}
        <div
          className="absolute inset-[10%] rounded-full pointer-events-none transition-all duration-500"
          style={{
            background: stateTheme.aura,
            animation: status === 'THINKING' ? 'robotAura 1.0s ease-in-out infinite' : 'robotAura 2.8s ease-in-out infinite',
          }}
        />

        {/* Dynamic Ground Shadow */}
        <div
          className="absolute -bottom-6 left-[15%] right-[15%] h-5 rounded-full pointer-events-none transition-all duration-500"
          style={{
            background: 'rgba(0,0,0,0.45)',
            filter: 'blur(8px)',
            animation: 'shadowPulse 3.8s ease-in-out infinite',
            boxShadow: `0 0 20px ${stateTheme.shadow}`,
          }}
        />

        {/* Robot Cutout Image */}
        <div
          style={{
            animation: 'robotFloat 3.8s ease-in-out infinite',
            filter: `drop-shadow(0 15px 25px ${stateTheme.shadow})`,
          }}
        >
          <img
            src={roboImg}
            alt="AgriVision AI Assistant Robot"
            className="w-full h-auto block select-none pointer-events-none"
          />
        </div>

        {/* Speech Bubble */}
        <div
          className="absolute -top-14 -right-4 sm:-right-14 z-30 max-w-[240px] p-4 rounded-2xl text-xs font-semibold leading-relaxed shadow-2xl transition-all duration-300"
          style={{
            background: 'linear-gradient(135deg, rgba(14, 75, 58, 0.88), rgba(5, 45, 38, 0.82))',
            backdropFilter: 'blur(16px)',
            border: `1px solid ${stateTheme.badgeBorder}`,
            color: '#f5fff9',
            animation: 'speechFloat 3.2s ease-in-out infinite',
            boxShadow: `0 10px 30px rgba(0,0,0,0.4), inset 0 0 15px ${stateTheme.badgeText}22`,
          }}
        >
          {status === 'LISTENING' ? (
            <div className="flex items-center gap-2 py-1 text-sky-300">
              <Mic size={14} className="animate-pulse" />
              <span>I am listening to your voice...</span>
            </div>
          ) : status === 'THINKING' ? (
            <div className="flex items-center gap-1.5 py-1">
              <span className="text-purple-300">Processing agronomic query</span>
              <div className="flex gap-1 ml-1">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce [animation-delay:0.15s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce [animation-delay:0.3s]" />
              </div>
            </div>
          ) : (
            <div>{speechText}</div>
          )}
        </div>
      </div>
    </div>
  );
}
