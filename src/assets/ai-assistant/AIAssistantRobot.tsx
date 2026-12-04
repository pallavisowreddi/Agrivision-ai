import { useEffect } from 'react';
import roboImg from '../../assets/ai-assistant/robo.png';

interface AIAssistantRobotProps {
  status: 'IDLE' | 'THINKING' | 'SPEAKING';
  speechText: string;
}

export default function AIAssistantRobot({ status, speechText }: AIAssistantRobotProps) {
  return (
    <div className="relative w-full h-[450px] flex items-center justify-center">
      {/* Robot Wrapper */}
      <div
        className={`relative transition-all duration-500 ${
          status === 'SPEAKING' ? 'scale-[1.02]' : 'scale-100'
        }`}
        style={{
          width: 'min(300px, 80%)',
          animation: status === 'SPEAKING' ? 'robotBreathing 1.5s ease-in-out infinite' : 'robotBreathing 4.5s ease-in-out infinite',
        }}
      >
        {/* Robot Aura Glow */}
        <div
          className="absolute inset-[15%] rounded-full pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse, rgba(67,229,165,0.25), transparent 70%)',
            animation: status === 'THINKING' ? 'robotAura 1.2s ease-in-out infinite' : 'robotAura 2.8s ease-in-out infinite',
          }}
        />

        {/* Robot Ground Shadow */}
        <div
          className="absolute -bottom-6 left-[15%] right-[15%] h-5 rounded-full pointer-events-none"
          style={{
            background: 'rgba(0,0,0,0.45)',
            filter: 'blur(8px)',
            animation: 'shadowPulse 3.8s ease-in-out infinite',
          }}
        />

        {/* Robot Image */}
        <div
          style={{
            animation: 'robotFloat 3.8s ease-in-out infinite',
            filter: status === 'SPEAKING' ? 'drop-shadow(0 0 25px rgba(67,229,165,0.5))' : 'drop-shadow(0 15px 25px rgba(0,0,0,0.35))',
          }}
        >
          <img src={roboImg} alt="AgriVision AI Assistant Robot" className="w-full h-auto block" />
        </div>

        {/* Floating Speech Bubble beside/above Robot */}
        <div
          className="absolute -top-12 -right-8 sm:-right-16 z-20 max-w-[240px] p-4 rounded-2xl text-xs font-semibold leading-relaxed shadow-2xl"
          style={{
            background: 'linear-gradient(135deg, rgba(24,116,91,0.85), rgba(5,55,48,0.78))',
            backdropFilter: 'blur(14px)',
            border: '1px solid rgba(90,255,205,0.65)',
            color: '#f5fff9',
            animation: 'speechFloat 3.2s ease-in-out infinite',
          }}
        >
          {status === 'THINKING' ? (
            <div className="flex items-center gap-1.5 py-1">
              <span className="text-white/70">Analyzing field data</span>
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#43e5a5] animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#43e5a5] animate-bounce [animation-delay:0.15s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#43e5a5] animate-bounce [animation-delay:0.3s]" />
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
