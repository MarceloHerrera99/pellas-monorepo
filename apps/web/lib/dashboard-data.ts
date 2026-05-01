import type { LucideIcon } from "lucide-react";
import {
  BadgeCheck,
  BookOpenText,
  Bot,
  DatabaseZap,
  FileJson,
  FileSpreadsheet,
  FileText,
  MessageSquareText,
  Radar,
  ShieldAlert,
} from "lucide-react";

export type DashboardMetric = {
  label: string;
  value: string;
  detail: string;
  tone: "primary" | "lime" | "amber";
};

export type ConversationPreview = {
  id: string;
  title: string;
  lastMessage: string;
  status: "active" | "synced" | "review";
  updatedAt: string;
};

export type Message = {
  id: string;
  role: "user" | "assistant";
  title: string;
  content: string;
  time: string;
};

export type KnowledgeSource = {
  id: string;
  name: string;
  format: string;
  chunks: number;
  status: "indexed" | "refreshing" | "queued";
  updatedAt: string;
  icon: LucideIcon;
};

export type RAGResult = {
  title: string;
  answer: string;
  confidence: number;
  support: string;
  status: "grounded" | "insufficient";
};

export const dashboardMetrics: DashboardMetric[] = [
  {
    label: "Cobertura indexada",
    value: "142 archivos",
    detail: "PDF, DOCX, TXT, Markdown y CSV listos para consulta.",
    tone: "primary",
  },
  {
    label: "Consultas seguras",
    value: "98.4%",
    detail: "Respuestas con contexto suficiente o rechazo explicito.",
    tone: "lime",
  },
  {
    label: "Latencia objetivo",
    value: "< 4.2 s",
    detail: "Pensado para Convex actions + OpenAI en flujo conversacional.",
    tone: "amber",
  },
];

export const conversationPreviews: ConversationPreview[] = [
  {
    id: "playbook-rollout",
    title: "Rollout de onboarding",
    lastMessage: "Necesito una vista rapida de hitos y riesgos de despliegue.",
    status: "active",
    updatedAt: "Hace 2 min",
  },
  {
    id: "support-reduction",
    title: "Deflexion de soporte",
    lastMessage: "Resume que preguntas ya resuelve el conocimiento cargado.",
    status: "synced",
    updatedAt: "Hace 14 min",
  },
  {
    id: "migration-audit",
    title: "Auditoria de migracion",
    lastMessage: "Marca donde faltan datos para responder sin alucinar.",
    status: "review",
    updatedAt: "Hace 41 min",
  },
];

export const initialMessages: Message[] = [
  {
    id: "m1",
    role: "assistant",
    title: "Bot Asesor",
    content:
      "Contexto activo: base documental interna preparada para cuentas individuales. Cuando falte evidencia suficiente, la respuesta debe detenerse y declararlo con claridad.",
    time: "09:41",
  },
  {
    id: "m2",
    role: "user",
    title: "Tu",
    content:
      "Quiero ver el estado del pipeline y un ejemplo de como responderia el chat cuando si existe contexto.",
    time: "09:42",
  },
  {
    id: "m3",
    role: "assistant",
    title: "Bot Asesor",
    content:
      "El frontend ya esta preparado para separar chat libre y consulta RAG. El siguiente paso real es conectar una action de Convex que recupere chunks, llame a OpenAI y persista trazas internas para QA.",
    time: "09:42",
  },
];

export const knowledgeSources: KnowledgeSource[] = [
  {
    id: "src-policies",
    name: "politicas-operativas-2026.pdf",
    format: "PDF",
    chunks: 184,
    status: "indexed",
    updatedAt: "Hace 11 min",
    icon: FileText,
  },
  {
    id: "src-playbook",
    name: "playbook-onboarding.docx",
    format: "DOCX",
    chunks: 63,
    status: "indexed",
    updatedAt: "Hace 26 min",
    icon: BookOpenText,
  },
  {
    id: "src-faq",
    name: "faq-producto.md",
    format: "MD",
    chunks: 28,
    status: "refreshing",
    updatedAt: "Sincronizando",
    icon: FileJson,
  },
  {
    id: "src-metrics",
    name: "metricas-retencion.csv",
    format: "CSV",
    chunks: 17,
    status: "queued",
    updatedAt: "En cola",
    icon: FileSpreadsheet,
  },
];

export const ragPresets = [
  "Que dice la politica de onboarding sobre tiempos de activacion?",
  "Que metricas de retencion tenemos en el CSV de soporte?",
  "Existe una definicion oficial del flujo de escalamiento?",
];

export const ragResults: Record<string, RAGResult> = {
  onboarding: {
    title: "Respuesta con contexto suficiente",
    answer:
      "La politica de onboarding define una activacion en dos etapas: validacion inicial en menos de 24 horas y habilitacion operacional antes de las 72 horas, con excepciones solo si faltan documentos o aprobaciones.",
    confidence: 92,
    support: "3 fragmentos recuperados y trazados internamente para QA.",
    status: "grounded",
  },
  support: {
    title: "Respuesta con evidencia parcial",
    answer:
      "El archivo de metricas sugiere que la categoria con mayor friccion es activacion tardia. La interfaz deberia responder con cautela y pedir mas contexto si el usuario intenta inferir causas no documentadas.",
    confidence: 76,
    support: "2 filas y 1 nota metodologica usadas como soporte interno.",
    status: "grounded",
  },
  insufficient: {
    title: "Sin informacion suficiente",
    answer:
      "No encontre evidencia suficiente en los archivos cargados para responder eso sin arriesgar una alucinacion. Reformula la pregunta o agrega documentacion mas especifica al indice.",
    confidence: 18,
    support: "No se recuperaron fragmentos con relevancia aceptable.",
    status: "insufficient",
  },
};

export const systemSignals = [
  {
    label: "Auth",
    value: "Clerk",
    description: "Sesiones individuales y entrada protegida por ruta.",
    icon: BadgeCheck,
  },
  {
    label: "Runtime",
    value: "Convex",
    description: "Queries, historial y trazas listas para integracion.",
    icon: DatabaseZap,
  },
  {
    label: "Modelos",
    value: "OpenAI",
    description: "Chat + embeddings con guardrails anti alucinacion.",
    icon: Bot,
  },
  {
    label: "Control",
    value: "RAG QA",
    description: "Citas internas, score y rechazo cuando falte contexto.",
    icon: ShieldAlert,
  },
];

export const workspaceNav = [
  { label: "Bot Asesor", value: "chat", icon: MessageSquareText },
  { label: "RAG Console", value: "rag", icon: Radar },
];
