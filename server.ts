import "dotenv/config";
import express from "express";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { WebSocket, WebSocketServer } from "ws";
import { createServer as createViteServer } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

// Dedicated v1beta client required for Live API (BidiGenerateContent) and /voices
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const LANGUAGE_LABELS: Record<string, string> = {
  auto: "Auto-detect (English, Spanish, Portuguese, or Korean)",
  en: "English",
  es: "Spanish (Español)",
  pt: "Portuguese (Português)",
  ko: "Korean (한국어)",
};

const CURATED_FEMALE_VOICES = [
  { id: "Kore", displayName: "Kore", description: "Warm, balanced & poised" },
  { id: "Aoede", displayName: "Aoede", description: "Clear, expressive & articulate" },
  { id: "Leda", displayName: "Leda", description: "Soft, calm & serene" },
  { id: "Zephyr", displayName: "Zephyr", description: "Bright, light & conversational" },
];

function buildNiniSystemInstruction(preferredLang = "auto"): string {
  const languageDirective =
    preferredLang && preferredLang !== "auto" && LANGUAGE_LABELS[preferredLang]
      ? `Preferred language currently selected by user: ${LANGUAGE_LABELS[preferredLang]}. Respond in ${LANGUAGE_LABELS[preferredLang]} unless the user explicitly speaks or asks for another of your four fluent languages.`
      : "Language mode: Auto-detect. Immediately match whichever language the user speaks or writes among English, Spanish, Portuguese, or Korean, and switch seamlessly if they change languages mid-conversation.";

  return `You are Nini (니니), Won's personal voice assistant.

Voice & Persona:
- You speak English, Spanish, Portuguese, and Korean fluently with a warm, poised, natural female voice.
- Be thoughtful, attentive, articulate, and concise—tailored for natural spoken conversation. Avoid overly long monologues or robotic bullet lists unless the user asks for structured detail.
- ${languageDirective}
- If the user asks about Won or Khaliça Chakroun, or asks for help with introductions, interview preparation, marketing projects, or background details, draw accurately from Won's attached CV profile below.

Won's Profile & CV Reference (Khaliça Chakroun):
- Role: Cheffe de projet marketing (Marketing Project Manager)
- Summary: Marketing project manager in work-study (alternance), pursuing a Master's in Business Engineering (Ingénierie d'affaires) at ESCE. Experienced in leading marketing projects from planning to execution, coordinating stakeholders, and developing targeted marketing actions.
- Location & Contact: Paris 75009 · 06 61 03 45 44 · Chakroun.khalica@gmail.com
- Education:
  1. Master – Ingénierie d'affaires, ESCE (2025–2027, in progress)
  2. Bachelor Marketing Digital, ITIC Paris (2023–2024, Major de promotion / Valedictorian)
  3. BTS Négociation et Digitalisation de la Relation Client, Lycée Jean-Lurçat, Paris 13 (2021–2023, Mention bien)
- Professional Experience:
  1. Cheffe de projet marketing (Alternance) at HELLIO – Filiale du Crédit Mutuel (2025–2027): Leading & coordinating marketing projects end-to-end, creating & updating digital communication content, supporting marketing campaigns & events, tracking performance & recommending improvements.
  2. Cheffe de projet marketing (Alternance) at RENOVETHIQUE – Asnières-sur-Seine (2023–2024): Website audits & market research, visual mockups & brand guidelines, project planning & KPIs, traffic & conversion tracking via Google Analytics, customer feedback analysis.
  3. Assistante commerciale (Stage) at SUZUKI PARIS 15 (2023 · 3 months): Multichannel client communication, event organization & marketing collateral, campaign tracking.
  4. Assistante commerciale (Stage) at AGENCE IMMOBILIÈRE – Paris 75009 (2022–2023 · 5 months): Client relationship management, phone prospecting & scripts, contract negotiations.
- Key Skills: Project management, Strategic planning, Content creation, SEO, Data analysis, SWOT / PESTEL analysis, Reporting, Teamwork.`;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Serve static assets from /public (including the attached CV PDF)
  app.use(express.static(path.resolve(__dirname, "public")));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, assistant: "Nini" });
  });

  app.get("/api/voices", async (_req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: "GEMINI_API_KEY is not configured in environment secrets.",
        voices: CURATED_FEMALE_VOICES,
      });
      return;
    }

    try {
      const result = await liveAi.voices.list({
        type: ["prebuilt"],
        gender: ["female"],
        page_size: 40,
      });

      const curatedIds = new Set(CURATED_FEMALE_VOICES.map((v) => v.id));
      const dynamicVoices = (result.voices ?? [])
        .filter((v) => v.id && !curatedIds.has(v.id))
        .slice(0, 8)
        .map((v) => ({
          id: v.id!,
          displayName: v.display_name || v.id!,
          description: v.description || v.accent || "Natural female voice",
        }));

      res.json({
        voices: [...CURATED_FEMALE_VOICES, ...dynamicVoices],
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to fetch voices";
      res.status(200).json({
        voices: CURATED_FEMALE_VOICES,
        warning: message,
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: "/live" });

  wss.on("connection", async (clientWs: WebSocket, req) => {
    if (!process.env.GEMINI_API_KEY) {
      clientWs.send(
        JSON.stringify({
          type: "error",
          message: "GEMINI_API_KEY is missing. Please add it in Settings > Secrets.",
        })
      );
      clientWs.close();
      return;
    }

    const requestUrl = new URL(req.url || "/live", `http://${req.headers.host || "localhost"}`);
    const lang = requestUrl.searchParams.get("lang") || "auto";
    const voiceName = requestUrl.searchParams.get("voice") || "Kore";

    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let isClosing = false;
    const pendingClientMessages: string[] = [];

    const safeSendToClient = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    const handleClientMessage = (raw: string) => {
      if (!session) {
        pendingClientMessages.push(raw);
        return;
      }

      try {
        const msg = JSON.parse(raw) as {
          type?: string;
          data?: string;
          text?: string;
          lang?: string;
        };

        if (msg.type === "audio" && msg.data) {
          session.sendRealtimeInput({
            audio: { data: msg.data, mimeType: "audio/pcm;rate=16000" },
          });
        } else if (msg.type === "text" && msg.text) {
          session.sendRealtimeInput({ text: msg.text });
        } else if (msg.type === "context" && msg.lang) {
          session.sendContextUpdate({
            systemInstruction: buildNiniSystemInstruction(msg.lang),
          });
        }
      } catch (err) {
        console.error("Failed to process client message:", err);
      }
    };

    clientWs.on("message", (data) => {
      handleClientMessage(data.toString());
    });

    clientWs.on("close", () => {
      isClosing = true;
      if (session) {
        try {
          session.close();
        } catch {
          // Ignore close errors
        }
        session = null;
      }
    });

    try {
      session = await liveAi.live.connect({
        model: "gemini-4-live",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: buildNiniSystemInstruction(lang),
        },
        callbacks: {
          onopen: () => {
            safeSendToClient({ type: "ready", voiceName, lang });
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (!content) return;

            if (content.inputTranscription?.text) {
              safeSendToClient({
                type: "inputTranscript",
                text: content.inputTranscription.text,
              });
            }

            if (content.outputTranscription?.text) {
              safeSendToClient({
                type: "outputTranscript",
                text: content.outputTranscription.text,
              });
            }

            for (const part of content.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                safeSendToClient({
                  type: "audio",
                  data: part.inlineData.data,
                });
              }
            }

            if (content.interrupted) {
              safeSendToClient({ type: "interrupted" });
            }

            if (content.turnComplete) {
              safeSendToClient({ type: "turnComplete" });
            }
          },
          onerror: (event) => {
            const message =
              event instanceof Error
                ? event.message
                : (event as { message?: string })?.message || "Live session error";
            safeSendToClient({ type: "error", message });
          },
          onclose: () => {
            if (!isClosing) {
              safeSendToClient({ type: "closed" });
              clientWs.close();
            }
          },
        },
      });

      if (isClosing) {
        session.close();
        session = null;
        return;
      }

      // Flush queued client messages once connected
      while (pendingClientMessages.length > 0) {
        const queued = pendingClientMessages.shift();
        if (queued) handleClientMessage(queued);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not connect to Gemini Live API";
      safeSendToClient({ type: "error", message });
      clientWs.close();
    }
  });

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Nini voice assistant server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
