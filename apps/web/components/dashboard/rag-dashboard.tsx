"use client";

import type { Id } from "@repo/backend/convex/_generated/dataModel";
import { api } from "@repo/backend/convex/_generated/api";
import { UserButton } from "@clerk/nextjs";
import { useAction, useConvexAuth, useQuery } from "convex/react";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Boxes,
  CalendarIcon,
  Download,
  MessageSquareText,
  Search,
  Send,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { FormEvent, useMemo, useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type QueryKey = "salesByDate" | "salesByClient" | "inventory";
type TableCell = string | number | boolean | null;
type ResultRow = Record<string, TableCell>;
type ResultTable = {
  columns: string[];
  rows: ResultRow[];
  rowCount: number;
  limited: boolean;
  queryLabel: string;
};
type ConversationSummary = {
  _id: Id<"conversations">;
  title: string;
  lastMessage: string;
  updatedAt: number;
};

const queryOptions: Array<{
  key: QueryKey;
  title: string;
  description: string;
  icon: typeof BarChart3;
  placeholder: string;
}> = [
  {
    key: "salesByDate",
    title: "Ventas por fecha",
    description: "Consulta ventas dentro de un rango específico.",
    icon: BarChart3,
    placeholder: "Resume las ventas del periodo seleccionado.",
  },
  {
    key: "salesByClient",
    title: "Ventas por cliente",
    description: "Revisa ventas asociadas a un ID de cliente.",
    icon: MessageSquareText,
    placeholder: "Mostrame las ventas de este cliente.",
  },
  {
    key: "inventory",
    title: "Inventario",
    description: "Consulta disponibilidad por producto.",
    icon: Boxes,
    placeholder: "¿Cuál es el inventario disponible de este producto?",
  },
];

const defaultQuestion =
  "Analiza los datos recuperados y dame un resumen ejecutivo.";

export function RagDashboard() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const conversations = useQuery(
    api.conversations.list,
    isAuthenticated ? {} : "skip",
  );
  const ask = useAction(api.rag.ask);
  const [activeConversationId, setActiveConversationId] =
    useState<Id<"conversations"> | null>(null);
  const [queryKey, setQueryKey] = useState<QueryKey>("salesByDate");
  const [question, setQuestion] = useState(defaultQuestion);
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [idCliente, setIdCliente] = useState("");
  const [producto, setProducto] = useState("");
  const [latestTable, setLatestTable] = useState<ResultTable | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const messages = useQuery(
    api.conversations.messages,
    isAuthenticated && activeConversationId
      ? { conversationId: activeConversationId }
      : "skip",
  );

  const selectedQuery = queryOptions.find((option) => option.key === queryKey);
  const conversationItems = (conversations ?? []) as ConversationSummary[];

  if (isLoading) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-background px-6">
        <div className="rounded-md border bg-background px-5 py-4 text-sm text-muted-foreground shadow-sm">
          Preparando sesión segura...
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-background px-6">
        <div className="max-w-sm rounded-md border bg-background px-5 py-4 text-center shadow-sm">
          <p className="text-sm font-medium">Sesión requerida</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Inicia sesión para usar el dashboard.
          </p>
        </div>
      </main>
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      try {
        const response = await ask({
          conversationId: activeConversationId ?? undefined,
          question: question.trim() || defaultQuestion,
          queryKey,
          parameters: {
            fechaInicio: fechaInicio || undefined,
            fechaFin: fechaFin || undefined,
            idCliente: idCliente || undefined,
            producto: producto || undefined,
          },
        });

        setActiveConversationId(response.conversationId);
        setLatestTable(response.table);
      } catch (caughtError) {
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "No se pudo procesar la consulta.",
        );
      }
    });
  }

  return (
    <main className="min-h-svh bg-[linear-gradient(180deg,hsl(var(--background))_0%,oklch(0.965_0.010_252)_100%)] text-foreground">
      <div className="flex min-h-svh">
        <aside className="hidden w-80 shrink-0 border-r bg-sidebar/85 lg:flex lg:flex-col">
          <div className="flex h-16 items-center gap-3 border-b px-5">
            <div className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Sparkles className="size-4" />
            </div>
            <div>
              <p className="text-sm font-semibold">Pellas Intelligence</p>
              <p className="text-xs text-muted-foreground">SQL Server RAG</p>
            </div>
          </div>

          <div className="space-y-3 px-4 py-4">
            <Badge variant="secondary" className="gap-1 rounded-md">
              <SlidersHorizontal className="size-3.5" />
              Consultas predefinidas
            </Badge>
            <div className="grid gap-2">
              {queryOptions.map((option) => {
                const Icon = option.icon;
                const isActive = option.key === queryKey;

                return (
                  <button
                    key={option.key}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-md border px-3 py-3 text-left transition-colors",
                      isActive
                        ? "border-primary/40 bg-primary/10 text-primary"
                        : "border-transparent bg-background/60 hover:border-border hover:bg-background",
                    )}
                    type="button"
                    onClick={() => setQueryKey(option.key)}
                  >
                    <Icon className="mt-0.5 size-4 shrink-0" />
                    <span className="space-y-1">
                      <span className="block text-sm font-medium">
                        {option.title}
                      </span>
                      <span className="block text-xs leading-5 text-muted-foreground">
                        {option.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <Separator />

          <div className="flex min-h-0 flex-1 flex-col px-4 py-4">
            <p className="mb-3 text-xs font-medium uppercase text-muted-foreground">
              Historial
            </p>
            <ScrollArea className="min-h-0 flex-1">
              <div className="space-y-2 pr-3">
                {conversationItems.map((conversation) => (
                  <button
                    key={conversation._id}
                    className={cn(
                      "w-full rounded-md px-3 py-2 text-left text-sm transition-colors",
                      activeConversationId === conversation._id
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-muted",
                    )}
                    type="button"
                    onClick={() => {
                      setActiveConversationId(conversation._id);
                      setLatestTable(null);
                    }}
                  >
                    <span className="line-clamp-1 font-medium">
                      {conversation.title}
                    </span>
                    <span
                      className={cn(
                        "line-clamp-1 text-xs",
                        activeConversationId === conversation._id
                          ? "text-primary-foreground/75"
                          : "text-muted-foreground",
                      )}
                    >
                      {conversation.lastMessage}
                    </span>
                  </button>
                ))}
                {conversations?.length === 0 ? (
                  <p className="rounded-md border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
                    Tus consultas aparecerán aquí.
                  </p>
                ) : null}
              </div>
            </ScrollArea>
          </div>
        </aside>

        <section className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-16 items-center justify-between border-b bg-background/85 px-4 backdrop-blur md:px-6">
            <div>
              <h1 className="text-base font-semibold md:text-lg">
                Dashboard de consultas
              </h1>
              <p className="hidden text-sm text-muted-foreground sm:block">
                Chat RAG con SQL Server en tiempo real y resultados exportables.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge className="hidden rounded-md bg-primary/10 text-primary hover:bg-primary/10 sm:inline-flex">
                ChatGPT Instant
              </Badge>
              <UserButton />
            </div>
          </header>

          <div className="grid min-h-0 flex-1 gap-4 p-4 md:grid-cols-[minmax(320px,420px)_1fr] md:p-6">
            <form
              className="flex min-h-[calc(100svh-8rem)] flex-col rounded-md border bg-background shadow-sm"
              onSubmit={handleSubmit}
            >
              <div className="space-y-5 border-b p-4">
                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <Search className="size-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold">
                      Nueva consulta RAG
                    </h2>
                    <p className="text-sm leading-6 text-muted-foreground">
                      Selecciona una consulta aprobada y envía una pregunta para
                      que OpenAI responda con contexto de SQL Server.
                    </p>
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="queryKey">Consulta</Label>
                  <Select
                    value={queryKey}
                    onValueChange={(value) => setQueryKey(value as QueryKey)}
                  >
                    <SelectTrigger id="queryKey">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {queryOptions.map((option) => (
                        <SelectItem key={option.key} value={option.key}>
                          {option.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <ParameterFields
                  fechaFin={fechaFin}
                  fechaInicio={fechaInicio}
                  idCliente={idCliente}
                  producto={producto}
                  queryKey={queryKey}
                  setFechaFin={setFechaFin}
                  setFechaInicio={setFechaInicio}
                  setIdCliente={setIdCliente}
                  setProducto={setProducto}
                />

                <div className="grid gap-2">
                  <Label htmlFor="question">Pregunta</Label>
                  <Textarea
                    id="question"
                    className="min-h-28 resize-none"
                    placeholder={selectedQuery?.placeholder}
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                  />
                </div>

                {error ? (
                  <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {error}
                  </p>
                ) : null}

                <Button className="w-full gap-2" disabled={isPending}>
                  <Send className="size-4" />
                  {isPending ? "Consultando..." : "Enviar consulta"}
                </Button>
              </div>

              <div className="min-h-0 flex-1 p-4">
                <ConversationPanel
                  isLoading={messages === undefined}
                  messages={messages ?? []}
                />
              </div>
            </form>

            <Tabs defaultValue="results" className="min-w-0">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-sm font-semibold">Resultado</h2>
                  <p className="text-sm text-muted-foreground">
                    Tabla ordenable, filtrable y exportable hasta 2000 filas.
                  </p>
                </div>
                <TabsList className="rounded-md">
                  <TabsTrigger value="results">Tabla</TabsTrigger>
                  <TabsTrigger value="context">Contexto</TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="results" className="mt-4">
                <ResultTableView table={latestTable} />
              </TabsContent>
              <TabsContent value="context" className="mt-4">
                <ContextSummary table={latestTable} />
              </TabsContent>
            </Tabs>
          </div>
        </section>
      </div>
    </main>
  );
}

function ParameterFields({
  queryKey,
  fechaInicio,
  fechaFin,
  idCliente,
  producto,
  setFechaInicio,
  setFechaFin,
  setIdCliente,
  setProducto,
}: {
  queryKey: QueryKey;
  fechaInicio: string;
  fechaFin: string;
  idCliente: string;
  producto: string;
  setFechaInicio: (value: string) => void;
  setFechaFin: (value: string) => void;
  setIdCliente: (value: string) => void;
  setProducto: (value: string) => void;
}) {
  if (queryKey === "salesByDate") {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        <DatePickerField
          id="fechaInicio"
          label="Fecha inicio"
          value={fechaInicio}
          onChange={setFechaInicio}
        />
        <DatePickerField
          id="fechaFin"
          label="Fecha fin"
          value={fechaFin}
          onChange={setFechaFin}
        />
      </div>
    );
  }

  if (queryKey === "salesByClient") {
    return (
      <div className="grid gap-2">
        <Label htmlFor="idCliente">ID cliente</Label>
        <Input
          id="idCliente"
          placeholder="Ej. 100245"
          value={idCliente}
          onChange={(event) => setIdCliente(event.target.value)}
        />
      </div>
    );
  }

  return (
    <div className="grid gap-2">
      <Label htmlFor="producto">Producto</Label>
      <Input
        id="producto"
        placeholder="Nombre, SKU o código de producto"
        value={producto}
        onChange={(event) => setProducto(event.target.value)}
      />
    </div>
  );
}

function DatePickerField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const selectedDate = parseDateValue(value);

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            id={id}
            className={cn(
              "justify-start gap-2 text-left font-normal",
              !value && "text-muted-foreground",
            )}
            type="button"
            variant="outline"
          >
            <CalendarIcon className="size-4" />
            {selectedDate ? formatDisplayDate(selectedDate) : "Seleccionar fecha"}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={(date) => onChange(date ? formatDateValue(date) : "")}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

function ConversationPanel({
  messages,
  isLoading,
}: {
  messages: Array<{
    _id: string;
    role: "user" | "assistant";
    content: string;
    rowCount?: number;
    limited?: boolean;
  }>;
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
        Cargando conversación...
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center rounded-md border border-dashed px-6 text-center">
        <MessageSquareText className="mb-3 size-8 text-primary" />
        <p className="text-sm font-medium">Aún no hay mensajes</p>
        <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">
          Envía una pregunta para consultar SQL Server y generar una respuesta
          con contexto RAG.
        </p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full pr-3">
      <div className="space-y-3">
        {messages.map((message) => (
          <div
            key={message._id}
            className={cn(
              "rounded-md border px-3 py-2 text-sm leading-6",
              message.role === "user"
                ? "ml-8 border-primary/30 bg-primary/10"
                : "mr-8 bg-muted/40",
            )}
          >
            <div className="mb-1 text-xs font-medium text-muted-foreground">
              {message.role === "user" ? "Usuario" : "Asistente"}
            </div>
            <p className="whitespace-pre-wrap">{message.content}</p>
            {message.role === "assistant" && message.rowCount !== undefined ? (
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge variant="outline" className="rounded-md">
                  {message.rowCount} filas
                </Badge>
                {message.limited ? (
                  <Badge variant="outline" className="rounded-md">
                    Límite aplicado
                  </Badge>
                ) : null}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}

function ResultTableView({ table }: { table: ResultTable | null }) {
  const [filter, setFilter] = useState("");
  const [sortColumn, setSortColumn] = useState<string>("fecha");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const rows = useMemo(() => {
    if (!table) {
      return [];
    }

    const normalizedFilter = filter.trim().toLowerCase();
    const filteredRows = normalizedFilter
      ? table.rows.filter((row) =>
          table.columns.some((column) =>
            String(row[column] ?? "").toLowerCase().includes(normalizedFilter),
          ),
        )
      : table.rows;

    return [...filteredRows].sort((a, b) => {
      const left = a[sortColumn] ?? null;
      const right = b[sortColumn] ?? null;
      const comparison = compareCells(left, right);

      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [filter, sortColumn, sortDirection, table]);

  if (!table) {
    return (
      <div className="flex min-h-[calc(100svh-13rem)] items-center justify-center rounded-md border border-dashed bg-background px-6 text-center">
        <div>
          <BarChart3 className="mx-auto mb-3 size-9 text-primary" />
          <p className="text-sm font-medium">Sin resultados todavía</p>
          <p className="mt-1 max-w-md text-sm leading-6 text-muted-foreground">
            Ejecuta una consulta para ver la tabla con columnas de fecha,
            cliente, marca, cantidad y total.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-md border bg-background shadow-sm">
      <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-semibold">{table.queryLabel}</p>
          <p className="text-sm text-muted-foreground">
            {rows.length} de {table.rowCount} filas visibles
            {table.limited ? " · resultado limitado a 2000 filas" : ""}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input
              className="pl-9 sm:w-64"
              placeholder="Filtrar tabla"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            />
          </div>
          <Button
            className="gap-2"
            type="button"
            variant="outline"
            onClick={() => exportCsv(table.columns, rows, table.queryLabel)}
          >
            <Download className="size-4" />
            CSV
          </Button>
        </div>
      </div>

      <ScrollArea className="h-[calc(100svh-18rem)]">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-background">
            <TableRow>
              {table.columns.map((column) => (
                <TableHead key={column}>
                  <button
                    className="inline-flex items-center gap-1 rounded-sm text-left font-medium hover:text-primary"
                    type="button"
                    onClick={() => {
                      if (sortColumn === column) {
                        setSortDirection((current) =>
                          current === "asc" ? "desc" : "asc",
                        );
                      } else {
                        setSortColumn(column);
                        setSortDirection("asc");
                      }
                    }}
                  >
                    {formatColumn(column)}
                    {sortColumn === column ? (
                      sortDirection === "asc" ? (
                        <ArrowUp className="size-3.5" />
                      ) : (
                        <ArrowDown className="size-3.5" />
                      )
                    ) : null}
                  </button>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, rowIndex) => (
              <TableRow key={rowIndex}>
                {table.columns.map((column) => (
                  <TableCell
                    key={column}
                    className={cn(
                      column === "cantidad" || column === "total"
                        ? "text-right tabular-nums"
                        : "",
                    )}
                  >
                    {formatCell(row[column] ?? null)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ScrollArea>
    </div>
  );
}

function ContextSummary({ table }: { table: ResultTable | null }) {
  return (
    <div className="rounded-md border bg-background p-4 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-3">
        <Metric label="Consulta" value={table?.queryLabel ?? "Pendiente"} />
        <Metric label="Filas recuperadas" value={String(table?.rowCount ?? 0)} />
        <Metric
          label="Límite"
          value={table?.limited ? "2000 aplicado" : "Sin límite"}
        />
      </div>
      <Separator className="my-4" />
      <p className="text-sm leading-6 text-muted-foreground">
        El chat usa los mismos resultados de la consulta RAG en tiempo real.
        OpenAI recibe las filas devueltas por SQL Server como contexto y la
        tabla se muestra por separado para filtrar, ordenar y exportar.
      </p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border bg-muted/30 px-3 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
    </div>
  );
}

function parseDateValue(value: string) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (!match) {
    return undefined;
  }

  const [, year, month, day] = match;
  return new Date(Number(year), Number(month) - 1, Number(day));
}

function formatDateValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDisplayDate(date: Date) {
  return new Intl.DateTimeFormat("es-NI", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function compareCells(left: TableCell, right: TableCell) {
  if (typeof left === "number" && typeof right === "number") {
    return left - right;
  }

  return String(left ?? "").localeCompare(String(right ?? ""), "es", {
    numeric: true,
    sensitivity: "base",
  });
}

function formatColumn(column: string) {
  return column.charAt(0).toUpperCase() + column.slice(1);
}

function formatCell(value: TableCell) {
  if (value === null) {
    return "-";
  }

  if (typeof value === "number") {
    return new Intl.NumberFormat("es-NI", {
      maximumFractionDigits: 2,
    }).format(value);
  }

  return String(value);
}

function exportCsv(columns: string[], rows: ResultRow[], label: string) {
  const csv = [
    columns.join(","),
    ...rows.map((row) =>
      columns.map((column) => csvEscape(row[column] ?? null)).join(","),
    ),
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${label.toLowerCase().replace(/\s+/g, "-")}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function csvEscape(value: TableCell) {
  const text = value === null ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}
