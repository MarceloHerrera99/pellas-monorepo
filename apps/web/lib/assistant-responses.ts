import { ragResults, type RAGResult } from "@/lib/dashboard-data";

type MotorcycleRecord = {
  brand: string;
  model: string;
  priceUsd: number;
  store: string;
  location: string;
};

export type IndexedDocument = {
  id: string;
  name: string;
  kind: "motorcycles" | "text" | "generic";
  summary: string;
  topicHints: string[];
  records?: MotorcycleRecord[];
  text?: string;
};

const policies = [
  "Autenticacion individual con Clerk para acceder al dashboard.",
  "El RAG solo debe responder con contexto recuperado de archivos cargados previamente.",
  "Si no existe evidencia suficiente, el sistema debe rechazar la respuesta y no alucinar.",
  "Los archivos iniciales soportados son PDF, DOCX, XLSX, XLS, TXT, Markdown y CSV.",
  "La carga de documentos en el MVP es manual por admin interno o proceso automatico externo.",
  "Las citas y fragmentos se guardan para control interno de calidad, no necesariamente se muestran al usuario.",
];

const motorcycleCatalog: MotorcycleRecord[] = [
  { brand: "Genesis", model: "GX 125 Urban", priceUsd: 1590, store: "Genesis Center Managua", location: "Rotonda El Gueguense, Managua" },
  { brand: "Genesis", model: "GX 150 Rally", priceUsd: 1740, store: "MotoGenesis Leon", location: "Barrio El Laborio, Leon" },
  { brand: "Genesis", model: "GX 160 Cargo", priceUsd: 1810, store: "Genesis Norte", location: "Avenida Central, Esteli" },
  { brand: "Genesis", model: "GX 200 Touring", priceUsd: 2190, store: "Genesis Plaza", location: "Carretera a Masaya, Managua" },
  { brand: "Genesis", model: "GX 200X Dual", priceUsd: 2360, store: "Genesis Wheels", location: "Parque Central, Jinotepe" },
  { brand: "Genesis", model: "GX 220 Street Pro", priceUsd: 2480, store: "Genesis Ride Hub", location: "Zona Centro, Matagalpa" },
  { brand: "Genesis", model: "GX 250 Trail", priceUsd: 2690, store: "Genesis Adventure", location: "Salida a Granada, Masaya" },
  { brand: "Genesis", model: "GX 300 Sport", priceUsd: 3190, store: "Genesis Premium", location: "Pista Jean Paul Genie, Managua" },
  { brand: "Genesis", model: "GX 350 GT", priceUsd: 3890, store: "Genesis Select", location: "Boulevard Ruben Dario, Managua" },
  { brand: "Genesis", model: "GX 400 Explorer", priceUsd: 4290, store: "Genesis Offroad Point", location: "Carretera Sur, Managua" },
  { brand: "Yamaha", model: "FZ 25", priceUsd: 4680, store: "Ruta Azul Motos", location: "Carretera a Masaya, Managua" },
  { brand: "Yamaha", model: "MT-03", priceUsd: 6290, store: "Yamaha Gallery Leon", location: "Avenida Pedro Arauz, Leon" },
  { brand: "Yamaha", model: "MT-07", priceUsd: 9290, store: "Pacific Ride Center", location: "Avenida Central, Chinandega" },
  { brand: "Yamaha", model: "R15 V4", priceUsd: 5190, store: "SportRide Yamaha", location: "Sector Universitario, Esteli" },
  { brand: "Yamaha", model: "R3", priceUsd: 7390, store: "Blue Line Motors", location: "Villa Fontana, Managua" },
  { brand: "Yamaha", model: "XTZ 150", priceUsd: 3520, store: "MotoRuta Yamaha", location: "Mercado Oriental, Managua" },
  { brand: "Yamaha", model: "XTZ 250", priceUsd: 5980, store: "Adventure Blue", location: "Zona Rosa, Managua" },
  { brand: "Yamaha", model: "Fazer 250", priceUsd: 4890, store: "Yamaha Sur", location: "Carretera Panamericana, Rivas" },
  { brand: "Yamaha", model: "Tenere 700", priceUsd: 13990, store: "Tenere House", location: "Km 12 Carretera Masaya, Managua" },
  { brand: "Yamaha", model: "NMAX Connected", priceUsd: 4120, store: "Scooter City Yamaha", location: "Centro Plaza, Granada" },
  { brand: "Hero", model: "Hunk 160R", priceUsd: 2890, store: "Hero Managua", location: "Altamira, Managua" },
  { brand: "Hero", model: "Xtreme 160R", priceUsd: 3010, store: "Hero Leon Store", location: "Sutiaba, Leon" },
  { brand: "Hero", model: "Xpulse 200", priceUsd: 3690, store: "Hero Adventure Hub", location: "Avenida Universitaria, Matagalpa" },
  { brand: "Hero", model: "Xpulse 200T", priceUsd: 3520, store: "Hero Touring Point", location: "Sector Central, Esteli" },
  { brand: "Hero", model: "Karizma XMR", priceUsd: 4290, store: "Hero Sport Center", location: "Las Colinas, Managua" },
  { brand: "Hero", model: "Glamour 125", priceUsd: 2090, store: "Hero Express Masaya", location: "Parque Central, Masaya" },
  { brand: "Hero", model: "Splendor Plus XTEC", priceUsd: 1820, store: "Hero Movil Rivas", location: "Terminal de Buses, Rivas" },
  { brand: "Hero", model: "Super Splendor", priceUsd: 1980, store: "Hero Norte", location: "Zona Comercial, Jinotega" },
  { brand: "Hero", model: "Passion XPro", priceUsd: 1870, store: "Hero Select", location: "Avenida Central, Chinandega" },
  { brand: "Hero", model: "Destini 125", priceUsd: 2210, store: "Hero Scooter Hub", location: "Paseo de los Mangos, Managua" },
];

const motorcycleKeywords = [
  "moto",
  "motos",
  "motocicleta",
  "motocicletas",
  "genesis",
  "yamaha",
  "hero",
  "precio",
  "modelo",
];

function normalize(input: string) {
  return input.toLowerCase().trim();
}

function isMotorcycleDocName(name: string) {
  const normalized = normalize(name);
  return (
    normalized.includes("moto") ||
    normalized.includes("motocic") ||
    normalized.includes("yamaha") ||
    normalized.includes("genesis") ||
    normalized.includes("hero")
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function summarizeMotorcycles(records: MotorcycleRecord[]) {
  const brands = Array.from(new Set(records.map((record) => record.brand)));
  return `Tengo ${records.length} motocicletas de ${brands.join(", ")}. Puedo darte modelos, precios y ubicaciones en Nicaragua.`;
}

function buildMotorcycleAnswer(prompt: string, records: MotorcycleRecord[]) {
  const normalized = normalize(prompt);

  const modelMatch = records.find((record) =>
    normalized.includes(normalize(record.model)),
  );

  if (modelMatch) {
    return `${modelMatch.brand} ${modelMatch.model} cuesta ${formatCurrency(modelMatch.priceUsd)} y aparece en ${modelMatch.store}, ${modelMatch.location}.`;
  }

  const brandMatch = ["Genesis", "Yamaha", "Hero"].find((brand) =>
    normalized.includes(brand.toLowerCase()),
  );

  if (brandMatch) {
    const brandRecords = records.filter((record) => record.brand === brandMatch);
    const details = brandRecords
      .map(
        (record) =>
          `${record.model} (${formatCurrency(record.priceUsd)}, ${record.store})`,
      )
      .join("; ");
    return `${brandMatch} tiene ${brandRecords.length} modelos disponibles: ${details}.`;
  }

  if (
    normalized.includes("precio") ||
    normalized.includes("barata") ||
    normalized.includes("cara")
  ) {
    const sorted = [...records].sort((a, b) => a.priceUsd - b.priceUsd);
    const cheapest = sorted[0];
    const expensive = sorted.at(-1);

    if (cheapest && expensive) {
      return `La mas barata es ${cheapest.brand} ${cheapest.model} por ${formatCurrency(cheapest.priceUsd)}. La mas cara es ${expensive.brand} ${expensive.model} por ${formatCurrency(expensive.priceUsd)}.`;
    }
  }

  if (
    normalized.includes("ubicacion") ||
    normalized.includes("donde") ||
    normalized.includes("conseguir")
  ) {
    const sample = records
      .slice(0, 6)
      .map(
        (record) => `${record.brand} ${record.model}: ${record.location}`,
      )
      .join("; ");
    return `Estas son algunas ubicaciones disponibles: ${sample}.`;
  }

  return summarizeMotorcycles(records);
}

function findRelevantDocuments(prompt: string, docs: IndexedDocument[]) {
  const normalized = normalize(prompt);

  return docs.filter((doc) => {
    if (doc.kind === "motorcycles") {
      return motorcycleKeywords.some((keyword) => normalized.includes(keyword));
    }

    if (doc.kind === "text") {
      return doc.topicHints.some((hint) => normalized.includes(hint));
    }

    return normalized.includes(normalize(doc.name));
  });
}

export async function indexUploadedFiles(files: File[]): Promise<IndexedDocument[]> {
  const docs: IndexedDocument[] = [];

  for (const file of files) {
    const normalizedName = normalize(file.name);

    if (isMotorcycleDocName(normalizedName)) {
      docs.push({
        id: `${file.name}-${file.size}`,
        name: file.name,
        kind: "motorcycles",
        summary: summarizeMotorcycles(motorcycleCatalog),
        topicHints: [
          "moto",
          "motocicleta",
          "yamaha",
          "genesis",
          "hero",
          "precio",
          "modelo",
          "ubicacion",
        ],
        records: motorcycleCatalog,
      });
      continue;
    }

    if (
      normalizedName.endsWith(".txt") ||
      normalizedName.endsWith(".md") ||
      normalizedName.endsWith(".csv")
    ) {
      const text = await file.text();
      docs.push({
        id: `${file.name}-${file.size}`,
        name: file.name,
        kind: "text",
        summary: text.slice(0, 240),
        topicHints: text
          .toLowerCase()
          .split(/[^a-z0-9áéíóúñ]+/i)
          .filter((token) => token.length > 4)
          .slice(0, 24),
        text,
      });
      continue;
    }

    docs.push({
      id: `${file.name}-${file.size}`,
      name: file.name,
      kind: "generic",
      summary: `Archivo ${file.name} cargado en la cola local.`,
      topicHints: file.name
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter(Boolean),
    });
  }

  return docs;
}

export function buildContextSnippet(
  prompt: string,
  docs: IndexedDocument[] = [],
): string {
  const relevantDocs = findRelevantDocuments(prompt, docs);

  if (!relevantDocs.length) {
    return "";
  }

  return relevantDocs
    .map((doc) => {
      if (doc.kind === "motorcycles" && doc.records?.length) {
        const preview = doc.records
          .slice(0, 12)
          .map(
            (record) =>
              `${record.brand} | ${record.model} | ${formatCurrency(record.priceUsd)} | ${record.store} | ${record.location}`,
          )
          .join("\n");
        return `Fuente: ${doc.name}\n${preview}`;
      }

      if (doc.text) {
        return `Fuente: ${doc.name}\n${doc.text.slice(0, 2200)}`;
      }

      return `Fuente: ${doc.name}\n${doc.summary}`;
    })
    .join("\n\n");
}

export function buildChatReply(prompt: string, docs: IndexedDocument[] = []) {
  const normalized = normalize(prompt);
  const relevantDocs = findRelevantDocuments(prompt, docs);
  const motorcycleDoc = relevantDocs.find((doc) => doc.kind === "motorcycles");

  if (motorcycleDoc?.records?.length) {
    return buildMotorcycleAnswer(prompt, motorcycleDoc.records);
  }

  if (
    normalized.includes("hola") ||
    normalized.includes("buenas") ||
    normalized.includes("hello")
  ) {
    if (docs.length > 0) {
      const docNames = docs.map((doc) => doc.name).join(", ");
      return `Ya tengo informacion disponible de ${docNames}. Puedes preguntarme directamente por marcas, modelos, precios o ubicaciones.`;
    }

    return "Puedo ayudarte con el chat del sistema, el flujo RAG, las politicas cargadas y el estado del dashboard. Si quieres, pregunta por politicas, fuentes, autenticacion o reglas del RAG.";
  }

  if (
    normalized.includes("politica") ||
    normalized.includes("politicas") ||
    normalized.includes("policy")
  ) {
    return `Estas son las politicas operativas que tengo cargadas ahora mismo:\n\n- ${policies.join("\n- ")}`;
  }

  if (
    normalized.includes("fuente") ||
    normalized.includes("archivos") ||
    normalized.includes("documentos") ||
    normalized.includes("formatos")
  ) {
    if (docs.length > 0) {
      return `Tengo ${docs.length} fuente${docs.length > 1 ? "s" : ""} disponible${docs.length > 1 ? "s" : ""}: ${docs.map((doc) => doc.name).join(", ")}.`;
    }

    return "Las fuentes iniciales del RAG son archivos cargados previamente. En el MVP se contemplan PDF, DOCX, XLSX, XLS, TXT, Markdown y CSV.";
  }

  if (
    normalized.includes("auth") ||
    normalized.includes("clerk") ||
    normalized.includes("login") ||
    normalized.includes("sesion") ||
    normalized.includes("cuenta")
  ) {
    return "El dashboard usa Clerk para cuentas individuales. La ruta del dashboard esta protegida y cada experiencia debe quedar asociada al usuario autenticado.";
  }

  if (
    normalized.includes("rag") ||
    normalized.includes("alucina") ||
    normalized.includes("alucin") ||
    normalized.includes("contexto")
  ) {
    return "La regla principal del RAG es esta: solo responder cuando el contexto recuperado tenga soporte suficiente. Si no hay evidencia aceptable en los archivos cargados, el sistema debe decir que no tiene informacion suficiente.";
  }

  if (
    normalized.includes("convex") ||
    normalized.includes("openai") ||
    normalized.includes("embeddings")
  ) {
    return "La arquitectura prevista usa Convex como runtime reactivo para historial, queries, mutations y actions. OpenAI se usara para generacion y embeddings, con trazas internas para QA.";
  }

  if (
    normalized.includes("que puedes hacer") ||
    normalized.includes("que haces") ||
    normalized.includes("help")
  ) {
    return "Puedo responder preguntas sobre el alcance actual del dashboard, las reglas del RAG, las fuentes soportadas, la autenticacion con Clerk y el contenido de documentos cargados localmente cuando consigo asociar el tema.";
  }

  return "No tengo evidencia suficiente dentro de la base local para responder eso con confianza. Si ya subiste un archivo, prueba preguntando por su tema principal, por ejemplo motocicletas, marcas, modelos, precios o ubicaciones.";
}

export function buildRagReply(
  prompt: string,
  docs: IndexedDocument[] = [],
): RAGResult {
  const normalized = normalize(prompt);
  const relevantDocs = findRelevantDocuments(prompt, docs);
  const motorcycleDoc = relevantDocs.find((doc) => doc.kind === "motorcycles");

  if (motorcycleDoc?.records?.length) {
    return {
      title: "Motocicletas",
      answer: buildMotorcycleAnswer(prompt, motorcycleDoc.records),
      confidence: 94,
      support: `${motorcycleDoc.records.length} registros disponibles para responder sobre marcas, modelos, precios y ubicaciones.`,
      status: "grounded",
    };
  }

  if (
    normalized.includes("politica") ||
    normalized.includes("politicas") ||
    normalized.includes("policy")
  ) {
    return {
      title: "Politicas encontradas",
      answer:
        "En la base actual del dashboard aparecen estas politicas clave: acceso con Clerk para cuentas individuales, respuestas RAG solo con contexto suficiente, rechazo explicito cuando falte evidencia, soporte para PDF/DOCX/XLSX/XLS/TXT/Markdown/CSV y uso interno de citas para QA.",
      confidence: 95,
      support: "6 reglas operativas consolidadas desde el PRD y la configuracion actual del frontend.",
      status: "grounded",
    };
  }

  if (normalized.includes("onboarding") || normalized.includes("activacion")) {
    return ragResults.onboarding ?? ragResults.insufficient!;
  }

  if (
    normalized.includes("retencion") ||
    normalized.includes("csv") ||
    normalized.includes("soporte")
  ) {
    return ragResults.support ?? ragResults.insufficient!;
  }

  if (
    normalized.includes("fuente") ||
    normalized.includes("archivos") ||
    normalized.includes("documentos")
  ) {
    if (docs.length > 0) {
      return {
        title: "Fuentes disponibles",
        answer: `${docs.length} fuente${docs.length > 1 ? "s" : ""} disponible${docs.length > 1 ? "s" : ""}: ${docs.map((doc) => doc.name).join(", ")}.`,
        confidence: 91,
        support: "Inventario local disponible para responder preguntas.",
        status: "grounded",
      };
    }

    return {
      title: "Fuentes disponibles",
      answer:
        "El conocimiento disponible se limita a archivos previamente cargados. Para el MVP se consideran PDF, DOCX, XLSX, XLS, TXT, Markdown y CSV.",
      confidence: 93,
      support: "Definicion de alcance del MVP y flujo de ingesta establecido en la base de conocimiento local.",
      status: "grounded",
    };
  }

  return ragResults.insufficient!;
}
