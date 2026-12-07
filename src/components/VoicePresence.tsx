import { Mic, MicOff, Square } from "lucide-react";
import { ConnectionStatus } from "../hooks/useNiniLive";

interface VoicePresenceProps {
  status: ConnectionStatus;
  isMuted: boolean;
  isNiniSpeaking: boolean;
  inputLevel: number;
  outputLevel: number;
  onToggleConnect: () => void;
  onToggleMute: () => void;
}

export function VoicePresence({
  status,
  isMuted,
  isNiniSpeaking,
  inputLevel,
  outputLevel,
  onToggleConnect,
  onToggleMute,
}: VoicePresenceProps) {
  const isConnected = status === "connected";
  const isConnecting = status === "connecting";
  const activeAmplitude = isNiniSpeaking
    ? Math.max(0.18, outputLevel)
    : isConnected && !isMuted
    ? Math.max(0.05, inputLevel)
    : 0;

  const outerScale = 1 + activeAmplitude * 0.22;
  const middleScale = 1 + activeAmplitude * 0.13;

  return (
    <div className="flex flex-col items-center gap-7">
      <div className="relative flex items-center justify-center w-52 h-52 sm:w-60 sm:h-60">
        {/* Outer hairline harmonic ring */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-[#D8CFC0] transition-transform duration-150 ease-out will-change-transform"
          style={{
            transform: `scale(${outerScale.toFixed(3)})`,
            opacity: isConnected ? 0.55 + activeAmplitude * 0.4 : 0.45,
          }}
        />

        {/* Middle hairline ring */}
        <div
          aria-hidden="true"
          className="absolute inset-5 rounded-full border border-[#C6BBA9] transition-transform duration-150 ease-out will-change-transform"
          style={{
            transform: `scale(${middleScale.toFixed(3)})`,
            opacity: isConnected ? 0.65 + activeAmplitude * 0.35 : 0.5,
          }}
        />

        {/* Subtle geometric breath ring */}
        <svg
          aria-hidden="true"
          viewBox="0 0 200 200"
          className="absolute inset-8 w-[calc(100%-4rem)] h-[calc(100%-4rem)] pointer-events-none"
        >
          <circle
            cx="100"
            cy="100"
            r="96"
            fill="none"
            stroke="#1C1917"
            strokeWidth={isNiniSpeaking ? "1.1" : "0.6"}
            strokeDasharray={isConnecting ? "4 6" : "none"}
            opacity={isConnected || isConnecting ? 0.4 : 0.15}
          />
        </svg>

        {/* Central tactile voice button */}
        <button
          type="button"
          onClick={onToggleConnect}
          disabled={isConnecting}
          aria-label={
            isConnected
              ? "End conversation with Nini"
              : isConnecting
              ? "Connecting to Nini"
              : "Start voice conversation with Nini"
          }
          className={`relative z-10 flex flex-col items-center justify-center w-28 h-28 sm:w-32 sm:h-32 rounded-full border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAF7F2] ${
            isConnected
              ? "bg-[#1C1917] text-[#FAF7F2] border-[#1C1917] hover:bg-[#332E2A]"
              : isConnecting
              ? "bg-[#EFEAE0] text-[#665F57] border-[#D8CFC0] cursor-wait"
              : "bg-[#F4EFE6] text-[#1C1917] border-[#D3C9B8] hover:bg-[#1C1917] hover:text-[#FAF7F2] hover:border-[#1C1917]"
          }`}
        >
          {isConnected ? (
            <Square className="w-5 h-5 mb-1.5 fill-current" strokeWidth={1.5} />
          ) : (
            <Mic className="w-6 h-6 mb-1.5" strokeWidth={1.4} />
          )}
          <span className="text-xs font-medium tracking-wide whitespace-nowrap">
            {isConnected ? "End" : isConnecting ? "Connecting" : "Speak"}
          </span>
        </button>
      </div>

      {/* Secondary session controls */}
      <div className="flex items-center justify-center gap-4 min-h-[40px]">
        {isConnected ? (
          <>
            <button
              type="button"
              onClick={onToggleMute}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917] ${
                isMuted
                  ? "bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]"
                  : "bg-transparent text-[#1C1917] border-[#D8CFC0] hover:bg-[#F3EEE5]"
              }`}
            >
              {isMuted ? (
                <MicOff className="w-3.5 h-3.5" strokeWidth={1.6} />
              ) : (
                <Mic className="w-3.5 h-3.5" strokeWidth={1.6} />
              )}
              <span>{isMuted ? "Unmute Mic" : "Mute Mic"}</span>
            </button>

            <span className="text-xs text-[#665F57] whitespace-nowrap">
              {isNiniSpeaking
                ? "Nini is speaking"
                : isMuted
                ? "Microphone muted"
                : "Listening"}
            </span>
          </>
        ) : (
          <span className="text-xs text-[#665F57] tracking-wide">
            {isConnecting
              ? "Preparing live audio channel…"
              : "Press Speak to begin a real-time conversation"}
          </span>
        )}
      </div>
    </div>
  );
}
