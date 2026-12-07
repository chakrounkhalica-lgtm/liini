import { FormEvent, useEffect, useRef, useState } from "react";
import { ArrowUp, RotateCcw } from "lucide-react";
import {
  LanguageCode,
  VoiceOption,
  useNiniLive,
} from "./hooks/useNiniLive";
import { VoicePresence } from "./components/VoicePresence";
import { ProfileSection } from "./components/ProfileSection";

const LANGUAGES: {
  code: LanguageCode;
  label: string;
  greeting: string;
  samplePrompt: string;
}[] = [
  {
    code: "auto",
    label: "Auto",
    greeting: "Hello, I am Nini.",
    samplePrompt: "Tell me about Won's marketing background",
  },
  {
    code: "en",
    label: "English",
    greeting: "Hello, I am Nini.",
    samplePrompt: "Help me prepare a crisp 30-second pitch for Won",
  },
  {
    code: "es",
    label: "Español",
    greeting: "Hola, soy Nini.",
    samplePrompt: "Cuéntame sobre la experiencia de Won en marketing",
  },
  {
    code: "pt",
    label: "Português",
    greeting: "Olá, eu sou a Nini.",
    samplePrompt: "Fale sobre os projetos e estudos da Won",
  },
  {
    code: "ko",
    label: "한국어",
    greeting: "안녕하세요, 니니예요.",
    samplePrompt: "한국어로 오늘 일정이나 마케팅 아이디어를 정리해 줘",
  },
];

const DEFAULT_VOICES: VoiceOption[] = [
  { id: "Kore", displayName: "Kore", description: "Warm, balanced & poised" },
  { id: "Aoede", displayName: "Aoede", description: "Clear, expressive & articulate" },
  { id: "Leda", displayName: "Leda", description: "Soft, calm & serene" },
  { id: "Zephyr", displayName: "Zephyr", description: "Bright, light & conversational" },
];

export default function App() {
  const [selectedLang, setSelectedLang] = useState<LanguageCode>("auto");
  const [selectedVoice, setSelectedVoice] = useState<string>("Kore");
  const [voices, setVoices] = useState<VoiceOption[]>(DEFAULT_VOICES);
  const [textInput, setTextInput] = useState("");
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  const {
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
  } = useNiniLive({
    language: selectedLang,
    voiceName: selectedVoice,
  });

  useEffect(() => {
    let active = true;
    fetch("/api/voices")
      .then((res) => res.json())
      .then((data: { voices?: VoiceOption[] }) => {
        if (active && Array.isArray(data.voices) && data.voices.length > 0) {
          setVoices(data.voices.slice(0, 6));
        }
      })
      .catch(() => {
        // Keep curated default female voices
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (transcript.length > 0) {
      transcriptEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [transcript]);

  const activeLangMeta =
    LANGUAGES.find((item) => item.code === selectedLang) ?? LANGUAGES[0];

  const handleToggleConnect = () => {
    if (status === "connected" || status === "connecting") {
      disconnect();
    } else {
      void connect();
    }
  };

  const handleVoiceChange = (voiceId: string) => {
    setSelectedVoice(voiceId);
    if (status === "connected") {
      disconnect();
    }
  };

  const handleTextSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    const message = textInput;
    setTextInput("");
    await sendTextMessage(message);
  };

  const handlePromptClick = async (prompt: string, code: LanguageCode) => {
    setSelectedLang(code);
    await sendTextMessage(prompt);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1C1917]">
      {/* Minimal 3-Zone Top Bar */}
      <header className="w-full border-b border-[#E3DCD0]">
        <div className="max-w-5xl mx-auto px-6 sm:px-10 py-5 flex items-center justify-between gap-8">
          <a
            href="#voice"
            className="font-serif text-2xl font-medium tracking-tight text-[#1C1917] whitespace-nowrap shrink-0"
          >
            Nini
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm text-[#665F57]"
          >
            <a
              href="#voice"
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              Voice
            </a>
            <a
              href="#languages"
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              Languages
            </a>
            <a
              href="#transcript"
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              Transcript
            </a>
            <a
              href="#profile"
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              Profile
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleToggleConnect}
              disabled={status === "connecting"}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-[#1C1917] text-[#FAF7F2] hover:bg-[#332E2A] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917]"
            >
              {status === "connected"
                ? "End Session"
                : status === "connecting"
                ? "Connecting…"
                : "Start Voice"}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero / Primary Voice Stage */}
        <section
          id="voice"
          className="max-w-3xl mx-auto px-6 sm:px-10 pt-14 pb-16 sm:pt-20 sm:pb-20 flex flex-col items-center text-center"
        >
          <p className="text-xs uppercase tracking-[0.2em] text-[#7A7267] mb-4">
            Won’s Voice Assistant
          </p>

          <h1 className="font-serif text-4xl sm:text-6xl font-normal tracking-tight text-[#1C1917] text-balance leading-[1.08]">
            {status === "connected"
              ? isNiniSpeaking
                ? "Nini is speaking."
                : isMuted
                ? "Session paused."
                : "Listening quietly."
              : activeLangMeta.greeting}
          </h1>

          <p className="mt-4 text-sm sm:text-base text-[#665F57] max-w-xl leading-relaxed">
            Fluent female voice assistant conversing naturally in English ·
            Español · Português · 한국어.
          </p>

          <div className="mt-12 mb-10">
            <VoicePresence
              status={status}
              isMuted={isMuted}
              isNiniSpeaking={isNiniSpeaking}
              inputLevel={audioLevels.input}
              outputLevel={audioLevels.output}
              onToggleConnect={handleToggleConnect}
              onToggleMute={toggleMute}
            />
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="w-full max-w-lg mb-8 px-4 py-3 text-xs text-[#7C2D12] bg-[#F5EBE4] border border-[#E2C8B8] rounded-lg text-left"
            >
              {errorMessage}
            </div>
          )}

          {/* Language & Female Voice Selectors */}
          <div
            id="languages"
            className="w-full max-w-2xl pt-8 border-t border-[#E3DCD0] flex flex-col gap-5 items-center"
          >
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <span className="text-xs uppercase tracking-[0.16em] text-[#7A7267] whitespace-nowrap">
                Language
              </span>
              <div
                role="group"
                aria-label="Preferred language"
                className="inline-flex flex-wrap justify-center items-center gap-1 p-1 bg-[#F3EEE5] border border-[#E3DCD0] rounded-lg"
              >
                {LANGUAGES.map((lang) => {
                  const isActive = selectedLang === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => setSelectedLang(lang.code)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917] ${
                        isActive
                          ? "bg-[#FAF7F2] text-[#1C1917] shadow-xs"
                          : "text-[#665F57] hover:text-[#1C1917]"
                      }`}
                    >
                      {lang.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
              <span className="text-xs uppercase tracking-[0.16em] text-[#7A7267] whitespace-nowrap">
                Voice
              </span>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {voices.map((voice) => {
                  const isActive = selectedVoice === voice.id;
                  return (
                    <button
                      key={voice.id}
                      type="button"
                      onClick={() => handleVoiceChange(voice.id)}
                      title={voice.description}
                      className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917] ${
                        isActive
                          ? "text-[#1C1917] font-medium underline underline-offset-4 decoration-[#1C1917]"
                          : "text-[#665F57] hover:text-[#1C1917]"
                      }`}
                    >
                      {voice.displayName}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Conversation Transcript & Text Prompt Bar */}
        <section
          id="transcript"
          className="max-w-3xl mx-auto px-6 sm:px-10 py-14 border-t border-[#E3DCD0]"
        >
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#1C1917]">
                Dialogue
              </h2>
              <p className="text-xs text-[#665F57] mt-1">
                Speak naturally or type below in any of the four languages
              </p>
            </div>

            {transcript.length > 0 && (
              <button
                type="button"
                onClick={clearTranscript}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#665F57] hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Clear</span>
              </button>
            )}
          </div>

          {/* Minimal text composer */}
          <form onSubmit={handleTextSubmit} className="mb-8">
            <div className="flex items-center gap-2 p-1.5 bg-[#F3EEE5] border border-[#E3DCD0] rounded-xl focus-within:border-[#1C1917] transition-colors">
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Ask Nini something in English, Español, Português, or 한국어…"
                className="flex-1 bg-transparent px-3 py-2 text-sm text-[#1C1917] placeholder:text-[#7A7267] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!textInput.trim()}
                aria-label="Send message to Nini"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#1C1917] text-[#FAF7F2] hover:bg-[#332E2A] disabled:opacity-35 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917]"
              >
                <ArrowUp className="w-4 h-4" strokeWidth={1.6} />
              </button>
            </div>
          </form>

          {transcript.length === 0 ? (
            <div className="space-y-4">
              <p className="text-xs uppercase tracking-[0.16em] text-[#7A7267]">
                Suggested Starters
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {LANGUAGES.filter((l) => l.code !== "auto").map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => handlePromptClick(lang.samplePrompt, lang.code)}
                    className="text-left p-4 border border-[#E3DCD0] rounded-xl hover:bg-[#F3EEE5] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917]"
                  >
                    <span className="block text-xs text-[#7A7267] mb-1">
                      {lang.label}
                    </span>
                    <span className="block text-sm text-[#1C1917] leading-snug">
                      {lang.samplePrompt}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[#E3DCD0] border-t border-b border-[#E3DCD0]">
              {transcript.map((entry) => (
                <div key={entry.id} className="py-5">
                  <div className="flex items-baseline justify-between gap-4 mb-1.5">
                    <span
                      className={`text-xs uppercase tracking-[0.16em] ${
                        entry.speaker === "nini"
                          ? "text-[#1C1917] font-medium"
                          : "text-[#7A7267]"
                      }`}
                    >
                      {entry.speaker === "nini" ? "Nini" : "You"}
                    </span>
                    <span className="text-xs text-[#7A7267] tabular-nums">
                      {entry.timestamp}
                    </span>
                  </div>
                  <p
                    className={`leading-relaxed ${
                      entry.speaker === "nini"
                        ? "font-serif text-xl sm:text-2xl text-[#1C1917]"
                        : "text-sm sm:text-base text-[#3F3A34]"
                    }`}
                  >
                    {entry.text}
                  </p>
                </div>
              ))}
              <div ref={transcriptEndRef} />
            </div>
          )}
        </section>

        {/* Won's Profile & CV Reference */}
        <ProfileSection />
      </main>

      <footer className="border-t border-[#E3DCD0] py-8 px-6 sm:px-10">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#7A7267]">
          <span>Nini · Won’s Personal Voice Assistant</span>
          <span>English · Español · Português · 한국어</span>
        </div>
      </footer>
    </div>
  );
}
