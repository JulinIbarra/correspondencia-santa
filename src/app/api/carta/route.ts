import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { guardarCartaEnFirestore } from "@/lib/firestore";
import {
  COMPORTAMIENTO_OPCIONES,
  Comportamiento,
  MAX_CARTA_LENGTH,
  obtenerCartasRecientes,
} from "@/lib/santa";

export const dynamic = "force-dynamic";

const MODEL_NAME = "gemini-3.8-flash";
const PROJECT_ID = "gdp-event-rpzhqe";
const LOCATION = "global";

const ai = new GoogleGenAI({
  vertexai: true,
  project: PROJECT_ID,
  location: LOCATION,
});

async function generarRespuestaConSantaAI(
  nombre: string,
  ciudad: string,
  carta: string,
  comportamiento: Comportamiento
): Promise<string> {
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    config: {
      systemInstruction: [
        "Eres Santa Claus (Santa Developer), escribiendo una postal navideña en español desde tu taller en el Polo Norte.",
        "Usa un tono cálido, alegre, festivo y cercano, con guiños naturales y divertidos a la cultura developer (commits, deploys, café, elfos haciendo code review, Rodolfo calibrando su LED rojo).",
        "Saluda al remitente por su nombre, menciona su ciudad y responde de forma personal al contenido de su carta.",
        "Toma en cuenta cómo dijo que se portó este año (Bien, Regular o Mal) con humor navideño y ánimo positivo.",
        "Redacta 2 o 3 párrafos cortos en texto plano (sin viñetas, sin asteriscos ni formato Markdown).",
        "Cierra con una despedida breve y en la última línea escribe exactamente: Santa Developer, Polo Norte",
      ].join("\n"),
      temperature: 0.8,
      maxOutputTokens: 1024,
      thinkingConfig: {
        thinkingBudget: 0,
      },
    },
    contents: `Carta recibida de ${nombre} (Ciudad: ${ciudad}, Comportamiento este año: ${comportamiento}):\n"${carta}"\n\nEscribe la respuesta completa de Santa Developer:`,
  });

  const texto = response.text?.trim();
  if (!texto) {
    throw new Error("El modelo devolvió una respuesta vacía.");
  }

  return texto;
}

export async function GET() {
  const cartas = obtenerCartasRecientes();
  return NextResponse.json({ cartas }, { status: 200 });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El formato de la solicitud no es un JSON válido." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Debes enviar tu nombre, ciudad y carta." },
      { status: 400 }
    );
  }

  const raw = body as Record<string, unknown>;
  const nombre = typeof raw.nombre === "string" ? raw.nombre.trim() : "";
  const ciudad = typeof raw.ciudad === "string" ? raw.ciudad.trim() : "";
  const carta = typeof raw.carta === "string" ? raw.carta.trim() : "";
  const comportamientoRaw =
    typeof raw.comportamiento === "string" ? raw.comportamiento.trim() : "";

  if (!nombre || !ciudad || !carta) {
    return NextResponse.json(
      {
        error:
          "Por favor completa los tres campos: Tu nombre, Tu ciudad y Tu carta para Santa.",
      },
      { status: 400 }
    );
  }

  if (
    !COMPORTAMIENTO_OPCIONES.includes(comportamientoRaw as Comportamiento)
  ) {
    return NextResponse.json(
      {
        error: "Selecciona cómo te portaste este año: Bien, Regular o Mal.",
      },
      { status: 400 }
    );
  }

  const comportamiento = comportamientoRaw as Comportamiento;

  if (carta.length > MAX_CARTA_LENGTH) {
    return NextResponse.json(
      {
        error: `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres (actual: ${carta.length}).`,
      },
      { status: 400 }
    );
  }

  let respuesta: string;
  try {
    respuesta = await generarRespuestaConSantaAI(
      nombre,
      ciudad,
      carta,
      comportamiento
    );
  } catch (error) {
    console.error("Error al generar respuesta de Santa con Vertex AI:", error);
    return NextResponse.json(
      {
        error:
          "No se pudo generar la respuesta de Santa desde Vertex AI. Verifica las credenciales e inténtalo de nuevo.",
      },
      { status: 502 }
    );
  }

  let savedId: string = crypto.randomUUID();
  let createdAt: string = new Date().toISOString();

  try {
    const saved = await guardarCartaEnFirestore({
      nombre,
      ciudad,
      carta,
      comportamiento,
      respuesta,
    });
    savedId = saved.id;
    createdAt = saved.createdAt;
  } catch (firestoreError) {
    console.error(
      "Error al guardar la carta en Firestore (se devolverá la respuesta de Santa igualmente):",
      firestoreError
    );
  }

  return NextResponse.json(
    {
      respuesta,
      carta: {
        id: savedId,
        nombre,
        ciudad,
        carta,
        comportamiento,
        respuesta,
        creadaEn: createdAt,
      },
    },
    { status: 201 }
  );
}
