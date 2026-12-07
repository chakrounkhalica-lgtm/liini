import { useCallback, useEffect, useRef, useState } from "react";
import { base64Pcm16ToFloat32, float32ToPcm16Base64 } from "../utils/audioPcm";

export type LanguageCode = "auto" | "en" | "es" | "pt" | "ko";
export type ConnectionStatus = "idle" | "connecting" | "connected" | "error";

export interface TranscriptEntry {
  id: string;
  speaker: "user" | "nini";
  text: string;
  timestamp: string;
  isFinal: boolean;
}

export interface VoiceOption {
  id: string;
  displayName: string;
  description: string;
}

interface UseNiniLiveOptions {
  language: LanguageCode;
  voiceName: string;
}

function formatTimeNow(): string {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function useNiniLive({ language, voiceName }: UseNiniLiveOptions) {
  const [status, setStatus] = useState<ConnectionStatus>("idle");
  const [isMuted, setIsMuted] = useState(false);
  const [isNiniSpeaking, setIsNiniSpeaking] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [audioLevels, setAudioLevels] = useState<{ input: number; output: number }>({
    input: 0,
    output: 0,
  });

  const wsRef = useRef<WebSocket | null>(null);
  const isMutedRef = useRef(false);
  const statusRef = useRef<ConnectionStatus>("idle");

  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const inputAnalyserRef = useRef<AnalyserNode | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const pendingTextRef = useRef<string | null>(null);

  const stopAllPlayback = useCallback(() => {
    for (const source of activeSourcesRef.current) {
      try {
        source.stop();
        source.disconnect();
      } catch {
        // Already stopped
      }
    }
    activeSourcesRef.current.clear();
    if (outputAudioCtxRef.current) {
      nextStartTimeRef.current = outputAudioCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
    setIsNiniSpeaking(false);
  }, []);

  const cleanupAudio = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    stopAllPlayback();

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }

    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }

    if (inputAudioCtxRef.current) {
      void inputAudioCtxRef.current.close().catch(() => {});
      inputAudioCtxRef.current = null;
    }

    if (outputAudioCtxRef.current) {
      void outputAudioCtxRef.current.close().catch(() => {});
      outputAudioCtxRef.current = null;
    }

    inputAnalyserRef.current = null;
    outputAnalyserRef.current = null;
    setAudioLevels({ input: 0, output: 0 });
  }, [stopAllPlayback]);

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      const ws = wsRef.current;
      wsRef.current = null;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
    }
    cleanupAudio();
    statusRef.current = "idle";
    setStatus("idle");
    setIsMuted(false);
    isMutedRef.current = false;
  }, [cleanupAudio]);

  const playPcmChunk = useCallback((base64Audio: string) => {
    const ctx = outputAudioCtxRef.current;
    if (!ctx) return;

    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    const samples = base64Pcm16ToFloat32(base64Audio);
    if (samples.length === 0) return;

    const audioBuffer = ctx.createBuffer(1, samples.length, 24000);
    audioBuffer.copyToChannel(new Float32Array(samples), 0);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;

    if (outputAnalyserRef.current) {
      source.connect(outputAnalyserRef.current);
      outputAnalyserRef.current.connect(ctx.destination);
    } else {
      source.connect(ctx.destination);
    }

    const startTime = Math.max(ctx.currentTime + 0.015, nextStartTimeRef.current);
    nextStartTimeRef.current = startTime + audioBuffer.duration;

    activeSourcesRef.current.add(source);
    setIsNiniSpeaking(true);

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0) {
        setIsNiniSpeaking(false);
      }
    };

    source.start(startTime);
  }, []);

  const appendTranscriptChunk = useCallback(
    (speaker: "user" | "nini", textChunk: string) => {
      if (!textChunk) return;
      setTranscript((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.speaker === speaker && !last.isFinal) {
          const updated = [...prev];
          updated[updated.length - 1] = {
            ...last,
            text: last.text + textChunk,
          };
          return updated;
        }
        return [
          ...prev,
          {
            id: `${speaker}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            speaker,
            text: textChunk,
            timestamp: formatTimeNow(),
            isFinal: false,
          },
        ];
      });
    },
    []
  );

  const finalizeActiveTurns = useCallback(() => {
    setTranscript((prev) =>
      prev.map((item) => (item.isFinal ? item : { ...item, isFinal: true }))
    );
  }, []);

  const startMeterLoop = useCallback(() => {
    const readLevel = (analyser: AnalyserNode | null): number => {
      if (!analyser) return 0;
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      return Math.min(1, rms * 3.8);
    };

    const tick = () => {
      const input = isMutedRef.current ? 0 : readLevel(inputAnalyserRef.current);
      const output = readLevel(outputAnalyserRef.current);
      setAudioLevels({ input, output });
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const connect = useCallback(async () => {
    if (statusRef.current === "connecting" || statusRef.current === "connected") {
      return;
    }

    setErrorMessage(null);
    statusRef.current = "connecting";
    setStatus("connecting");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputAudioCtxRef.current = inputCtx;
      outputAudioCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const inputAnalyser = inputCtx.createAnalyser();
      inputAnalyser.fftSize = 256;
      inputAnalyserRef.current = inputAnalyser;

      const outputAnalyser = outputCtx.createAnalyser();
      outputAnalyser.fftSize = 256;
      outputAnalyserRef.current = outputAnalyser;

      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      const silentGain = inputCtx.createGain();
      silentGain.gain.value = 0;

      source.connect(inputAnalyser);
      inputAnalyser.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(inputCtx.destination);

      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/live?lang=${encodeURIComponent(
        language
      )}&voice=${encodeURIComponent(voiceName)}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      processor.onaudioprocess = (event) => {
        if (
          isMutedRef.current ||
          !wsRef.current ||
          wsRef.current.readyState !== WebSocket.OPEN
        ) {
          return;
        }
        const channelData = event.inputBuffer.getChannelData(0);
        const base64 = float32ToPcm16Base64(channelData, inputCtx.sampleRate);
        wsRef.current.send(JSON.stringify({ type: "audio", data: base64 }));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string) as {
            type: string;
            data?: string;
            text?: string;
            message?: string;
          };

          if (msg.type === "ready") {
            statusRef.current = "connected";
            setStatus("connected");
            if (pendingTextRef.current) {
              const queuedText = pendingTextRef.current;
              pendingTextRef.current = null;
              ws.send(JSON.stringify({ type: "text", text: queuedText }));
            }
          } else if (msg.type === "audio" && msg.data) {
            playPcmChunk(msg.data);
          } else if (msg.type === "inputTranscript" && msg.text) {
            appendTranscriptChunk("user", msg.text);
          } else if (msg.type === "outputTranscript" && msg.text) {
            appendTranscriptChunk("nini", msg.text);
          } else if (msg.type === "interrupted") {
            stopAllPlayback();
            finalizeActiveTurns();
          } else if (msg.type === "turnComplete") {
            finalizeActiveTurns();
          } else if (msg.type === "error") {
            setErrorMessage(msg.message || "Voice connection encountered an error.");
            statusRef.current = "error";
            setStatus("error");
            cleanupAudio();
          } else if (msg.type === "closed") {
            if (statusRef.current !== "error") {
              statusRef.current = "idle";
              setStatus("idle");
            }
            cleanupAudio();
          }
        } catch (err) {
          console.error("Error parsing Live WS message:", err);
        }
      };

      ws.onerror = () => {
        setErrorMessage("Unable to establish real-time audio connection.");
        statusRef.current = "error";
        setStatus("error");
        cleanupAudio();
      };

      ws.onclose = () => {
        if (wsRef.current === ws) {
          wsRef.current = null;
        }
        if (statusRef.current !== "error") {
          statusRef.current = "idle";
          setStatus("idle");
        }
        cleanupAudio();
      };

      startMeterLoop();
    } catch (err) {
      const msg =
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Microphone access was denied. Please allow microphone permissions to talk with Nini."
          : err instanceof Error
          ? err.message
          : "Failed to start voice session.";
      setErrorMessage(msg);
      statusRef.current = "error";
      setStatus("error");
      cleanupAudio();
    }
  }, [
    appendTranscriptChunk,
    cleanupAudio,
    finalizeActiveTurns,
    language,
    playPcmChunk,
    startMeterLoop,
    stopAllPlayback,
    voiceName,
  ]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;
      return next;
    });
  }, []);

  const sendTextMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;

      setTranscript((prev) => [
        ...prev.map((item) => (item.isFinal ? item : { ...item, isFinal: true })),
        {
          id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          speaker: "user",
          text,
          timestamp: formatTimeNow(),
          isFinal: true,
        },
      ]);

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "text", text }));
      } else {
        pendingTextRef.current = text;
        await connect();
      }
    },
    [connect]
  );

  // Push mid-session language preference updates without dropping the call
  useEffect(() => {
    if (
      status === "connected" &&
      wsRef.current &&
      wsRef.current.readyState === WebSocket.OPEN
    ) {
      wsRef.current.send(JSON.stringify({ type: "context", lang: language }));
    }
  }, [language, status]);

  const clearTranscript = useCallback(() => {
    setTranscript([]);
  }, []);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    status,
    isMuted,
    isNiniSpeaking,
    errorMessage,
    transcript,
    audioLevels,
    connect,
    disconnect,
    toggleMute,
    sendTextMessage,
    clearTranscript,
  };
}
