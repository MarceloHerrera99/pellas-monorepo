"use node";

import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

const MAX_ROWS = 2000;
const PREVIEW_ROWS = 50;
const DEFAULT_OPENAI_MODEL = "gpt-5.4-mini";
const EXPECTED_COLUMNS = ["fecha", "cliente", "marca", "cantidad", "total"];

const queryKey = v.union(
  v.literal("salesByDate"),
  v.literal("salesByClient"),
  v.literal("inventory"),
);

const parametersValidator = v.object({
  fechaInicio: v.optional(v.string()),
  fechaFin: v.optional(v.string()),
  idCliente: v.optional(v.string()),
  producto: v.optional(v.string()),
});

type QueryKey = "salesByDate" | "salesByClient" | "inventory";
type QueryParameters = {
  fechaInicio?: string;
  fechaFin?: string;
  idCliente?: string;
  producto?: string;
};
type TableCell = string | number | boolean | null;
type TableRow = Record<string, TableCell>;
type AskResult = {
  conversationId: Id<"conversations">;
  assistantMessageId: Id<"messages">;
  answer: string;
  table: {
    columns: string[];
    rows: TableRow[];
    rowCount: number;
    limited: boolean;
    queryLabel: string;
  };
};

type QueryDefinition = {
  label: string;
  envName: string;
  description: string;
  required: Array<keyof QueryParameters>;
};

const predefinedQueries: Record<QueryKey, QueryDefinition> = {
  salesByDate: {
    label: "Ventas por fecha",
    envName: "SQL_QUERY_SALES_BY_DATE",
    description: "Consulta ventas dentro de un rango de fechas.",
    required: ["fechaInicio", "fechaFin"],
  },
  salesByClient: {
    label: "Ventas por cliente",
    envName: "SQL_QUERY_SALES_BY_CLIENT",
    description: "Consulta ventas asociadas a un cliente.",
    required: ["idCliente"],
  },
  inventory: {
    label: "Inventario",
    envName: "SQL_QUERY_INVENTORY",
    description: "Consulta existencias o disponibilidad por producto.",
    required: ["producto"],
  },
};

export const ask = action({
  args: {
    conversationId: v.optional(v.id("conversations")),
    question: v.string(),
    queryKey,
    parameters: parametersValidator,
  },
  handler: async (ctx, args): Promise<AskResult> => {
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      throw new Error("Debes iniciar sesión para consultar el RAG.");
    }

    const definition = predefinedQueries[args.queryKey];
    validateParameters(definition, args.parameters);

    const sqlResult = await runSqlServerQuery(definition, args.parameters);
    const answer = await generateAnswer({
      question: args.question,
      definition,
      parameters: args.parameters,
      rows: sqlResult.rows,
      limited: sqlResult.limited,
    });

    const title = buildTitle(args.question, definition.label);
    const savedTurn: {
      conversationId: Id<"conversations">;
      assistantMessageId: Id<"messages">;
    } = await ctx.runMutation(internal.conversations.saveTurn, {
      userTokenIdentifier: identity.tokenIdentifier,
      conversationId: args.conversationId,
      title,
      question: args.question,
      answer,
      queryKey: args.queryKey,
      rowCount: sqlResult.rows.length,
      limited: sqlResult.limited,
      columns: EXPECTED_COLUMNS,
      previewRows: sqlResult.rows.slice(0, PREVIEW_ROWS),
    });

    return {
      ...savedTurn,
      answer,
      table: {
        columns: EXPECTED_COLUMNS,
        rows: sqlResult.rows,
        rowCount: sqlResult.rows.length,
        limited: sqlResult.limited,
        queryLabel: definition.label,
      },
    };
  },
});

function validateParameters(
  definition: QueryDefinition,
  parameters: QueryParameters,
) {
  const missing = definition.required.filter((key) => !parameters[key]?.trim());

  if (missing.length > 0) {
    throw new Error(
      `Faltan parámetros para ${definition.label}: ${missing.join(", ")}.`,
    );
  }
}

async function runSqlServerQuery(
  definition: QueryDefinition,
  parameters: QueryParameters,
) {
  const { default: sql } = await import("mssql");
  const rawQuery = process.env[definition.envName];

  if (!rawQuery) {
    throw new Error(
      `Configura ${definition.envName} con una consulta SELECT predefinida.`,
    );
  }

  const query = wrapReadOnlyQuery(rawQuery);
  const pool = await sql.connect(buildSqlConfig());
  const request = pool.request();

  request.input("limit", sql.Int, MAX_ROWS);
  request.input("fechaInicio", sql.NVarChar, parameters.fechaInicio ?? null);
  request.input("fechaFin", sql.NVarChar, parameters.fechaFin ?? null);
  request.input("idCliente", sql.NVarChar, parameters.idCliente ?? null);
  request.input("producto", sql.NVarChar, parameters.producto ?? null);

  const result = await request.query(query);
  const rows = normalizeRows(result.recordset).slice(0, MAX_ROWS);

  return {
    rows,
    limited: result.recordset.length >= MAX_ROWS,
  };
}

function buildSqlConfig() {
  const connectionString = process.env.SQL_SERVER_CONNECTION_STRING;

  if (connectionString) {
    return connectionString;
  }

  const server = process.env.SQL_SERVER_HOST;
  const database = process.env.SQL_SERVER_DATABASE;
  const user = process.env.SQL_SERVER_USER;
  const password = process.env.SQL_SERVER_PASSWORD;

  if (!server || !database || !user || !password) {
    throw new Error(
      "Configura SQL_SERVER_CONNECTION_STRING o SQL_SERVER_HOST, SQL_SERVER_DATABASE, SQL_SERVER_USER y SQL_SERVER_PASSWORD.",
    );
  }

  return {
    server,
    database,
    user,
    password,
    port: Number(process.env.SQL_SERVER_PORT ?? 1433),
    options: {
      encrypt: process.env.SQL_SERVER_ENCRYPT !== "false",
      trustServerCertificate:
        process.env.SQL_SERVER_TRUST_CERTIFICATE === "true",
    },
    pool: {
      max: 5,
      min: 0,
      idleTimeoutMillis: 30000,
    },
  };
}

function wrapReadOnlyQuery(rawQuery: string) {
  const query = rawQuery.trim().replace(/;+$/, "");
  const lowerQuery = query.toLowerCase();

  if (!lowerQuery.startsWith("select")) {
    throw new Error("Las consultas predefinidas deben iniciar con SELECT.");
  }

  if (
    /\b(insert|update|delete|drop|alter|truncate|merge|exec|execute|create)\b/i.test(
      query,
    )
  ) {
    throw new Error("Solo se permiten consultas de lectura.");
  }

  return `SELECT TOP (@limit) fecha, cliente, marca, cantidad, total FROM (${query}) AS predefined_result`;
}

function normalizeRows(recordset: Array<Record<string, unknown>>): TableRow[] {
  return recordset.map((row) => {
    const normalized: TableRow = {};

    for (const column of EXPECTED_COLUMNS) {
      normalized[column] = normalizeCell(row[column]);
    }

    return normalized;
  });
}

function normalizeCell(value: unknown): TableCell {
  if (value === null || value === undefined) {
    return null;
  }

  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }

  if (typeof value === "bigint") {
    return value.toString();
  }

  return JSON.stringify(value);
}

async function generateAnswer({
  question,
  definition,
  parameters,
  rows,
  limited,
}: {
  question: string;
  definition: QueryDefinition;
  parameters: QueryParameters;
  rows: TableRow[];
  limited: boolean;
}) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("Configura OPENAI_API_KEY para generar respuestas con OpenAI.");
  }

  const model = process.env.OPENAI_MODEL ?? DEFAULT_OPENAI_MODEL;
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      input: [
        {
          role: "system",
          content:
            "Eres un asistente analítico para un dashboard empresarial. Responde en español, usa solo los datos provistos por SQL Server, no inventes datos y menciona cuando el resultado fue limitado. La tabla se renderiza aparte en la interfaz, así que entrega un resumen breve y accionable.",
        },
        {
          role: "user",
          content: JSON.stringify({
            pregunta: question,
            consulta: definition.label,
            descripcion: definition.description,
            parametros: parameters,
            columnas: EXPECTED_COLUMNS,
            totalFilas: rows.length,
            resultadoLimitado: limited,
            filas: rows,
          }),
        },
      ],
      text: {
        verbosity: "low",
      },
    }),
  });

  const body = (await response.json()) as OpenAIResponse;

  if (!response.ok) {
    throw new Error(body.error?.message ?? "OpenAI no pudo generar la respuesta.");
  }

  return extractOpenAIText(body);
}

type OpenAIResponse = {
  output_text?: string;
  output?: Array<{
    content?: Array<{
      type?: string;
      text?: string;
    }>;
  }>;
  error?: {
    message?: string;
  };
};

function extractOpenAIText(body: OpenAIResponse) {
  if (body.output_text) {
    return body.output_text;
  }

  const text = body.output
    ?.flatMap((item) => item.content ?? [])
    .map((content) => content.text)
    .filter(Boolean)
    .join("\n");

  if (text) {
    return text;
  }

  return "La consulta se ejecutó correctamente, pero OpenAI no devolvió texto.";
}

function buildTitle(question: string, fallback: string) {
  const clean = question.trim().replace(/\s+/g, " ");

  if (!clean) {
    return fallback;
  }

  return clean.length > 48 ? `${clean.slice(0, 45)}...` : clean;
}
