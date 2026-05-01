"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";

const model = "gpt-4.1-mini";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export const answer = action({
  args: {
    question: v.string(),
    messages: v.array(
      v.object({
        role: v.union(v.literal("user"), v.literal("assistant")),
        content: v.string(),
      }),
    ),
    context: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is not configured in Convex.");
    }

    const systemPrompt = [
      "Eres Bot Asesor, un asistente claro, directo y util.",
      "Responde en espanol salvo que el usuario pida otro idioma.",
      "Si existe contexto relevante, usalo como fuente principal.",
      "Si la pregunta es general y el contexto no la cubre, puedes responder con conocimiento general.",
      "Si la pregunta pide un dato especifico del contenido cargado y el contexto no lo soporta, dilo con claridad y no inventes.",
      "No expliques que estas consultando documentos, ni menciones indexacion, embeddings o contexto salvo que el usuario lo pida.",
      "Cuando la respuesta sea sobre productos o motos, responde de forma natural y concreta.",
    ].join(" ");

    const contextBlock = args.context?.trim()
      ? `Contexto preferente:\n${args.context.trim()}`
      : "No se adjunto contexto adicional.";

    const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
      { role: "system", content: systemPrompt },
      { role: "system", content: contextBlock },
      ...args.messages.slice(-8).map((message: ChatMessage) => ({
        role: message.role,
        content: message.content,
      })),
      { role: "user", content: args.question },
    ];

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        messages,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI request failed: ${response.status} ${errorText}`);
    }

    const data = (await response.json()) as {
      choices?: Array<{
        message?: {
          content?: string;
        };
      }>;
    };

    const content = data.choices?.[0]?.message?.content?.trim();

    if (!content) {
      throw new Error("OpenAI returned an empty response.");
    }

    return { content };
  },
});
