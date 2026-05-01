"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { UserButton, useUser } from "@clerk/nextjs";
import { useAction } from "convex/react";
import {
  ArrowUpRight,
  Bot,
  DatabaseZap,
  Files,
  Gauge,
  FileUp,
  LockKeyhole,
  PanelLeft,
  Send,
  ShieldCheck,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Dropzone, DropzoneContent, DropzoneEmptyState } from "@/components/ui/dropzone";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  buildContextSnippet,
  buildChatReply,
  buildRagReply,
  indexUploadedFiles,
  type IndexedDocument,
} from "@/lib/assistant-responses";
import { api } from "../../../../packages/backend/convex/_generated/api.js";
import { cn } from "@/lib/utils";
import {
  conversationPreviews,
  dashboardMetrics,
  initialMessages,
  knowledgeSources,
  ragPresets,
  ragResults,
  systemSignals,
  workspaceNav,
  type KnowledgeSource,
  type Message,
  type RAGResult,
} from "@/lib/dashboard-data";

const defaultRagPrompt =
  ragPresets[0] ?? "Que dice la politica de onboarding sobre tiempos de activacion?";
const lowContextPrompt =
  ragPresets[2] ?? "Existe una definicion oficial del flujo de escalamiento?";

const acceptedDocumentTypes = {
  "application/pdf": [".pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
    ".docx",
  ],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
    ".xlsx",
  ],
  "application/vnd.ms-excel": [".xls"],
  "text/plain": [".txt"],
  "text/markdown": [".md"],
  "text/csv": [".csv"],
};

function buildKnowledgeSource(file: File, index: number): KnowledgeSource {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "txt";

  const iconMap = {
    pdf: knowledgeSources[0]?.icon,
    docx: knowledgeSources[1]?.icon,
    md: knowledgeSources[2]?.icon,
    txt: knowledgeSources[0]?.icon,
    csv: knowledgeSources[3]?.icon,
    xlsx: knowledgeSources[3]?.icon,
    xls: knowledgeSources[3]?.icon,
  };

  const format = extension.toUpperCase();
  const chunks = Math.max(4, Math.round(file.size / 18000));

  return {
    id: `upload-${Date.now()}-${index}`,
    name: file.name,
    format,
    chunks,
    status: "queued",
    updatedAt: "En cola",
    icon: iconMap[extension as keyof typeof iconMap] ?? knowledgeSources[0]!.icon,
  };
}

export function DashboardShell() {
  const { user } = useUser();
  const askBotAsesor = useAction(api.chat.answer);
  const [activeView, setActiveView] = useState<"chat" | "rag">("chat");
  const [messages, setMessages] = useState(initialMessages);
  const [messageInput, setMessageInput] = useState("");
  const [ragInput, setRagInput] = useState(defaultRagPrompt);
  const [ragAnswer, setRagAnswer] = useState<RAGResult>(
    ragResults.onboarding ?? ragResults.insufficient!,
  );
  const [sourceItems, setSourceItems] = useState(knowledgeSources);
  const [indexedDocuments, setIndexedDocuments] = useState<IndexedDocument[]>([]);
  const [uploadFiles, setUploadFiles] = useState<File[] | undefined>(undefined);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isChatPending, setIsChatPending] = useState(false);
  const [isRagPending, setIsRagPending] = useState(false);

  const displayName = user?.firstName ?? user?.username ?? "Operator";
  const initials = useMemo(() => {
    return displayName
      .split(" ")
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("");
  }, [displayName]);

  async function handleChatSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const prompt = messageInput.trim();
    if (!prompt) {
      return;
    }

    const nextMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      title: "Tu",
      content: prompt,
      time: "Ahora",
    };

    setMessages((current) => [...current, nextMessage]);
    setMessageInput("");
    setIsChatPending(true);

    try {
      const reply = await askBotAsesor({
        question: prompt,
        messages: messages
          .slice(-6)
          .map((message) => ({
            role: message.role,
            content: message.content,
          })),
        context: buildContextSnippet(prompt, indexedDocuments) || undefined,
      });

      setMessages((current) => [
        ...current,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          title: "Bot Asesor",
          content: reply.content,
          time: "Ahora",
        },
      ]);
      toast.success("Bot Asesor respondio usando OpenAI.");
    } catch {
      const fallback = buildChatReply(prompt, indexedDocuments);
      setMessages((current) => [
        ...current,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          title: "Bot Asesor",
          content: fallback,
          time: "Ahora",
        },
      ]);
      toast.warning("No se pudo usar OpenAI. Se mostro una respuesta local de respaldo.");
    } finally {
      setIsChatPending(false);
    }
  }

  function handleRagSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = ragInput.trim();
    if (!query) {
      return;
    }

    setIsRagPending(true);

    window.setTimeout(() => {
      const result = buildRagReply(query, indexedDocuments);
      setRagAnswer(result);
      setIsRagPending(false);

      if (result.status === "insufficient") {
        toast.warning("Sin contexto suficiente: la UI rechazo responder con baja evidencia.");
        return;
      }

      toast.success("Vista RAG actualizada con respuesta grounded.");
    }, 650);
  }

  async function handleQueueDocuments() {
    if (!uploadFiles?.length) {
      toast.warning("Selecciona al menos un archivo para agregarlo a la cola.");
      return;
    }

    const queuedSources = uploadFiles.map(buildKnowledgeSource);
    const docs = await indexUploadedFiles(uploadFiles);

    setSourceItems((current) => [...queuedSources, ...current]);
    setIndexedDocuments((current) => {
      const next = [...current];
      for (const doc of docs) {
        if (!next.some((currentDoc) => currentDoc.id === doc.id)) {
          next.push(doc);
        }
      }
      return next;
    });
    setIsUploadOpen(false);
    setUploadFiles(undefined);
    toast.success(
      `${queuedSources.length} documento${queuedSources.length > 1 ? "s" : ""} agregado${queuedSources.length > 1 ? "s" : ""} a la cola local.`,
    );

    window.setTimeout(() => {
      setSourceItems((current) =>
        current.map((source) =>
          queuedSources.some((queued) => queued.id === source.id)
            ? { ...source, status: "indexed", updatedAt: "Indexado hace instantes" }
            : source,
        ),
      );
    }, 1800);
  }

  return (
    <main className="cyber-grid relative min-h-svh overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(18,247,214,0.18),transparent_24%),radial-gradient(circle_at_80%_20%,rgba(255,181,64,0.12),transparent_16%),radial-gradient(circle_at_10%_90%,rgba(162,255,77,0.12),transparent_22%)]" />

      <div className="relative mx-auto grid min-h-svh w-full max-w-[1680px] gap-6 px-4 py-4 lg:grid-cols-[280px_minmax(0,1fr)] xl:px-6">
        <aside className="panel-surface flex flex-col gap-6 rounded-[2rem] p-5">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-2xl border border-primary/35 bg-primary/15 text-primary shadow-[0_0_30px_rgba(18,247,214,0.16)]">
                <Sparkles className="size-5" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.32em] text-primary/80">
                  Cyber cockpit
                </p>
                <h1 className="text-lg font-semibold text-white">
                  Pellas RAG Dashboard
                </h1>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="flex items-center gap-3">
                <Avatar className="border border-primary/30 bg-primary/10">
                  <AvatarFallback className="bg-transparent font-semibold text-primary">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {displayName}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    Cuenta individual autenticada con Clerk
                  </p>
                </div>
                <UserButton />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            {workspaceNav.map(({ label, value, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setActiveView(value as "chat" | "rag")}
                aria-pressed={activeView === value}
                className={cn(
                  "flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition",
                  activeView === value
                    ? "border-primary/30 bg-primary/10 text-white"
                    : "border-white/8 bg-white/4 text-muted-foreground hover:border-white/15 hover:text-foreground",
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon className="size-4" />
                  <span className="text-sm font-medium">{label}</span>
                </span>
                <ArrowUpRight className="size-4" />
              </button>
            ))}
          </div>

          <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Gauge className="size-4 text-primary" />
              System signals
            </div>
            {systemSignals.map(({ label, value, description, icon: Icon }) => (
              <div key={label} className="rounded-xl border border-white/8 bg-black/20 p-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-muted-foreground">
                    <Icon className="size-3.5 text-primary" />
                    {label}
                  </span>
                  <Badge
                    variant="secondary"
                    className="border-white/10 bg-white/8 text-xs text-white"
                  >
                    {value}
                  </Badge>
                </div>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {description}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-lime-400/20 bg-lime-400/8 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-lime-200">
              <ShieldCheck className="size-4" />
              Guardrail principal
            </div>
            <p className="mt-2 text-sm leading-6 text-lime-100/80">
              Si la recuperacion no encuentra contexto con score aceptable, la
              app debe rechazar la respuesta y declararlo explicitamente.
            </p>
          </div>
        </aside>

        <section className="space-y-6">
          <header className="panel-surface rounded-[2rem] p-5">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-primary/80">
                  <LockKeyhole className="size-3.5" />
                  Secure RAG workspace
                </div>
                <div className="space-y-2">
                  <h2 className="text-3xl font-semibold text-white lg:text-4xl">
                    Chat, retrieval y trazabilidad en una sola cabina.
                  </h2>
                  <p className="max-w-3xl text-sm leading-7 text-muted-foreground sm:text-base">
                    Entra por `Copilot` para chatear con el sistema y por `RAG
                    Console` para hacer preguntas sobre los archivos indexados.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Badge className="border-primary/25 bg-primary/10 px-3 py-1 text-primary">
                  OpenAI + embeddings
                </Badge>
                <Badge className="border-lime-400/25 bg-lime-400/10 px-3 py-1 text-lime-200">
                  Internal citations only
                </Badge>
                <Button asChild variant="outline" className="border-white/10 bg-white/5">
                  <Link href="/">
                    <PanelLeft className="size-4" />
                    Home
                  </Link>
                </Button>
              </div>
            </div>
          </header>

          <section className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_380px]">
            <div className="panel-surface rounded-[2rem] p-5">
              <Tabs
                value={activeView}
                onValueChange={(value) => setActiveView(value as "chat" | "rag")}
                className="gap-4"
              >
                <div className="flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {activeView === "chat"
                        ? "Chat con el sistema"
                        : "Consulta RAG"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {activeView === "chat"
                        ? "Escribe tu mensaje abajo y presiona enviar."
                        : "Pregunta sobre los documentos cargados y revisa la respuesta."}
                    </p>
                  </div>
                  <TabsList className="bg-white/6">
                    <TabsTrigger value="chat">
                      <Bot className="size-4" />
                      Chat
                    </TabsTrigger>
                    <TabsTrigger value="rag">
                      <DatabaseZap className="size-4" />
                      RAG
                    </TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="chat" className="space-y-4">
                  <div className="grid gap-3 md:grid-cols-3">
                    {conversationPreviews.map((thread) => (
                      <button
                        key={thread.id}
                        type="button"
                        className={cn(
                          "rounded-2xl border p-4 text-left transition",
                          thread.status === "active"
                            ? "border-primary/30 bg-primary/10"
                            : "border-white/10 bg-white/5 hover:border-white/15",
                        )}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-white">
                            {thread.title}
                          </p>
                          <Badge
                            variant="secondary"
                            className="border-white/10 bg-black/25 text-[11px] uppercase tracking-[0.2em]"
                          >
                            {thread.status}
                          </Badge>
                        </div>
                        <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">
                          {thread.lastMessage}
                        </p>
                        <p className="mt-3 text-xs text-primary/80">
                          {thread.updatedAt}
                        </p>
                      </button>
                    ))}
                  </div>

                  <div className="overflow-hidden rounded-[1.7rem] border border-white/10 bg-black/15">
                    <ScrollArea className="h-[420px]">
                      <div className="space-y-4 p-4">
                        {messages.map((message) => (
                          <div
                            key={message.id}
                            className={cn(
                              "max-w-[90%] rounded-3xl border px-4 py-3",
                              message.role === "assistant"
                                ? "border-primary/20 bg-primary/8"
                                : "ml-auto border-white/12 bg-white/6",
                            )}
                          >
                            <div className="flex items-center justify-between gap-4">
                              <p className="text-sm font-semibold text-white">
                                {message.title}
                              </p>
                              <span className="text-xs text-muted-foreground">
                                {message.time}
                              </span>
                            </div>
                            <p className="mt-2 text-sm leading-7 text-muted-foreground">
                              {message.content}
                            </p>
                          </div>
                        ))}

                        {isChatPending ? (
                          <div className="max-w-[90%] rounded-3xl border border-primary/15 bg-primary/8 px-4 py-3">
                            <p className="text-sm font-semibold text-white">
                              Bot Asesor
                            </p>
                            <p className="mt-2 text-sm leading-7 text-muted-foreground">
                              Preparando respuesta...
                            </p>
                          </div>
                        ) : null}
                      </div>
                    </ScrollArea>

                    <Separator className="bg-white/10" />

                    <form className="space-y-3 p-4" onSubmit={handleChatSubmit}>
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-white">
                          Escribe aqui para chatear
                        </p>
                        <Badge className="border-primary/20 bg-primary/10 text-primary">
                          Bot Asesor activo
                        </Badge>
                      </div>
                      <Textarea
                        value={messageInput}
                        onChange={(event) => setMessageInput(event.target.value)}
                        placeholder="Escribe una pregunta o instruccion para el sistema..."
                        className="min-h-28 border-white/10 bg-white/5 text-sm text-white placeholder:text-muted-foreground"
                      />
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs leading-6 text-muted-foreground">
                          Este chat usa OpenAI y prioriza el contexto de los
                          archivos cargados cuando es relevante.
                        </p>
                        <Button type="submit" className="sm:min-w-40">
                          <Send className="size-4" />
                          Enviar mensaje
                        </Button>
                      </div>
                    </form>
                  </div>
                </TabsContent>

                <TabsContent value="rag" className="space-y-4">
                  <form
                    onSubmit={handleRagSubmit}
                    className="rounded-[1.7rem] border border-white/10 bg-black/15 p-4"
                  >
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
                      <Textarea
                        value={ragInput}
                        onChange={(event) => setRagInput(event.target.value)}
                        placeholder="Haz una pregunta basada en los archivos indexados..."
                        className="min-h-28 flex-1 border-white/10 bg-white/5 text-sm text-white placeholder:text-muted-foreground"
                      />
                      <div className="flex w-full flex-col gap-3 lg:w-52">
                        <Button type="submit" className="w-full">
                          <WandSparkles className="size-4" />
                          Consultar RAG
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full border-white/10 bg-white/5"
                          onClick={() => setRagInput(lowContextPrompt)}
                        >
                          <Files className="size-4" />
                          Probar falta de contexto
                        </Button>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {ragPresets.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-muted-foreground transition hover:border-primary/25 hover:text-white"
                          onClick={() => setRagInput(preset)}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </form>

                  <div className="rounded-[1.7rem] border border-white/10 bg-black/15 p-5">
                    <div className="flex flex-col gap-4 border-b border-white/10 pb-4 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-sm uppercase tracking-[0.24em] text-muted-foreground">
                          Resultado RAG
                        </p>
                        <h3 className="mt-2 text-xl font-semibold text-white">
                          {ragAnswer.title}
                        </h3>
                      </div>
                      <Badge
                        className={cn(
                          "px-3 py-1 text-xs uppercase tracking-[0.24em]",
                          ragAnswer.status === "grounded"
                            ? "border-primary/25 bg-primary/10 text-primary"
                            : "border-amber-300/25 bg-amber-300/10 text-amber-200",
                        )}
                      >
                        {ragAnswer.status === "grounded"
                          ? "Grounded"
                          : "Insufficient context"}
                      </Badge>
                    </div>

                    <p className="mt-4 text-sm leading-7 text-muted-foreground">
                      {ragAnswer.answer}
                    </p>

                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                        <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">
                          Confianza interna
                        </p>
                        <p className="mt-2 text-3xl font-semibold text-white">
                          {ragAnswer.confidence}%
                        </p>
                        <Progress
                          value={ragAnswer.confidence}
                          className="mt-4 h-2 bg-white/10"
                        />
                      </div>
                      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                        <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">
                          Trazas internas
                        </p>
                        <p className="mt-2 text-sm leading-7 text-muted-foreground">
                          {ragAnswer.support}
                        </p>
                      </div>
                    </div>

                    {isRagPending ? (
                      <p className="mt-4 text-sm text-primary">
                        Recuperando contexto y validando soporte interno...
                      </p>
                    ) : null}
                  </div>
                </TabsContent>
              </Tabs>
            </div>

            <aside className="space-y-6">
              <div className="panel-surface rounded-[2rem] p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      Knowledge sources
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Archivos pre cargados para el MVP.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className="border-white/10 bg-white/6 text-white">
                      Manual ingest
                    </Badge>
                    <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
                      <DialogTrigger asChild>
                        <Button className="h-9 px-3">
                          <FileUp className="size-4" />
                          Agregar
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="border-white/10 bg-[#08111f] text-white sm:max-w-xl">
                        <DialogHeader>
                          <DialogTitle>Agregar documentos</DialogTitle>
                          <DialogDescription className="text-muted-foreground">
                            Carga manualmente archivos para simular la cola de
                            indexacion del dashboard.
                          </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4">
                          <Dropzone
                            accept={acceptedDocumentTypes}
                            maxFiles={8}
                            multiple
                            src={uploadFiles}
                            onDrop={(acceptedFiles) => setUploadFiles(acceptedFiles)}
                            className="border-white/10 bg-white/5 text-white hover:bg-white/8"
                          >
                            <DropzoneEmptyState>
                              <Empty className="min-h-44 rounded-2xl border-white/10 bg-transparent p-6">
                                <EmptyHeader>
                                  <EmptyMedia variant="icon">
                                    <FileUp className="size-5" />
                                  </EmptyMedia>
                                  <EmptyTitle>Arrastra o selecciona archivos</EmptyTitle>
                                  <EmptyDescription>
                                    Soporta PDF, DOCX, XLSX, XLS, TXT, Markdown y CSV.
                                  </EmptyDescription>
                                </EmptyHeader>
                                <EmptyContent className="text-muted-foreground">
                                  Se agregaran a la cola local del dashboard.
                                </EmptyContent>
                              </Empty>
                            </DropzoneEmptyState>
                            <DropzoneContent className="w-full text-white" />
                          </Dropzone>

                          {uploadFiles?.length ? (
                            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                              <p className="text-sm font-semibold text-white">
                                Archivos listos para cola
                              </p>
                              <div className="mt-3 space-y-2">
                                {uploadFiles.map((file) => (
                                  <div
                                    key={`${file.name}-${file.size}`}
                                    className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-black/20 px-3 py-2 text-sm"
                                  >
                                    <span className="truncate text-muted-foreground">
                                      {file.name}
                                    </span>
                                    <Badge className="border-white/10 bg-white/8 text-white">
                                      {(file.size / 1024).toFixed(1)} KB
                                    </Badge>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : null}
                        </div>

                        <DialogFooter>
                          <Button
                            type="button"
                            variant="outline"
                            className="border-white/10 bg-white/5"
                            onClick={() => {
                              setIsUploadOpen(false);
                              setUploadFiles(undefined);
                            }}
                          >
                            Cancelar
                          </Button>
                          <Button type="button" onClick={handleQueueDocuments}>
                            <FileUp className="size-4" />
                            Agregar a la cola
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  {sourceItems.map((source) => {
                    const Icon = source.icon;
                    return (
                      <div
                        key={source.id}
                        className="rounded-2xl border border-white/10 bg-white/5 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <div className="flex size-10 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
                              <Icon className="size-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-white">
                                {source.name}
                              </p>
                              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                                {source.format} • {source.chunks} chunks
                              </p>
                            </div>
                          </div>
                          <Badge
                            className={cn(
                              "px-2 py-1 text-[10px] uppercase tracking-[0.2em]",
                              source.status === "indexed" &&
                                "border-primary/20 bg-primary/10 text-primary",
                              source.status === "refreshing" &&
                                "border-amber-300/20 bg-amber-300/10 text-amber-200",
                              source.status === "queued" &&
                                "border-white/10 bg-white/10 text-muted-foreground",
                            )}
                          >
                            {source.status}
                          </Badge>
                        </div>
                        <p className="mt-3 text-xs text-muted-foreground">
                          {source.updatedAt}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="panel-surface rounded-[2rem] p-5">
                <p className="text-sm font-semibold text-white">Implementation notes</p>
                <div className="mt-4 space-y-3 text-sm leading-7 text-muted-foreground">
                  <p>
                    `Clerk` ya protege la ruta del dashboard y mantiene cuentas
                    individuales.
                  </p>
                  <p>
                    `Convex` queda montado como provider opcional usando
                    `NEXT_PUBLIC_CONVEX_URL`.
                  </p>
                  <p>
                    La interfaz separa chat general y RAG, y modela el rechazo
                    de respuestas cuando falta evidencia.
                  </p>
                </div>
              </div>
            </aside>
          </section>

          <section className="grid gap-4 xl:grid-cols-3">
            {dashboardMetrics.map((metric) => (
              <div key={metric.label} className="panel-surface rounded-[1.6rem] p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm uppercase tracking-[0.24em] text-muted-foreground">
                    {metric.label}
                  </p>
                  <div
                    className={cn(
                      "size-2.5 rounded-full",
                      metric.tone === "primary" && "bg-primary shadow-[0_0_14px_rgba(18,247,214,0.75)]",
                      metric.tone === "lime" && "bg-lime-300 shadow-[0_0_14px_rgba(162,255,77,0.75)]",
                      metric.tone === "amber" && "bg-amber-300 shadow-[0_0_14px_rgba(255,181,64,0.75)]",
                    )}
                  />
                </div>
                <p className="mt-4 text-3xl font-semibold text-white">{metric.value}</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {metric.detail}
                </p>
              </div>
            ))}
          </section>
        </section>
      </div>
    </main>
  );
}
