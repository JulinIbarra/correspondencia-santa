import { FieldValue, Firestore, Timestamp } from "@google-cloud/firestore";
import { COMPORTAMIENTO_OPCIONES, Comportamiento } from "@/lib/santa";

const PROJECT_ID = "gdp-event-rpzhqe";
const COLLECTION_NAME = "cartas";
const RECENT_LIMIT = 20;

export interface CartaFirestoreInput {
  nombre: string;
  ciudad: string;
  carta: string;
  comportamiento: Comportamiento;
  respuesta: string;
}

export interface CartaRecienteItem {
  id: string;
  nombre: string;
  ciudad: string;
  comportamiento?: Comportamiento;
  respuesta: string;
  createdAt: string;
}

const globalForFirestore = globalThis as typeof globalThis & {
  __santaFirestore?: Firestore;
};

function getFirestoreClient(): Firestore {
  if (!globalForFirestore.__santaFirestore) {
    globalForFirestore.__santaFirestore = new Firestore({
      projectId: PROJECT_ID,
    });
  }
  return globalForFirestore.__santaFirestore;
}

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "string") {
    return value;
  }
  return new Date().toISOString();
}

/**
 * Guarda una carta y su respuesta en la colección "cartas" de Firestore
 * usando Application Default Credentials (ADC) y timestamp del servidor.
 */
export async function guardarCartaEnFirestore(
  input: CartaFirestoreInput
): Promise<{ id: string; createdAt: string }> {
  const db = getFirestoreClient();
  const docRef = await db.collection(COLLECTION_NAME).add({
    nombre: input.nombre,
    ciudad: input.ciudad,
    carta: input.carta,
    comportamiento: input.comportamiento,
    respuesta: input.respuesta,
    createdAt: FieldValue.serverTimestamp(),
  });

  return {
    id: docRef.id,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Obtiene las 20 cartas más recientes ordenadas por createdAt descendente,
 * proyectando únicamente id, nombre, ciudad, respuesta y createdAt.
 */
export async function obtenerCartasRecientesFirestore(): Promise<
  CartaRecienteItem[]
> {
  const db = getFirestoreClient();
  const snapshot = await db
    .collection(COLLECTION_NAME)
    .select("nombre", "ciudad", "comportamiento", "respuesta", "createdAt")
    .orderBy("createdAt", "desc")
    .limit(RECENT_LIMIT)
    .get();

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    const comportamiento = COMPORTAMIENTO_OPCIONES.includes(
      data.comportamiento as Comportamiento
    )
      ? (data.comportamiento as Comportamiento)
      : undefined;

    return {
      id: doc.id,
      nombre: typeof data.nombre === "string" ? data.nombre : "",
      ciudad: typeof data.ciudad === "string" ? data.ciudad : "",
      ...(comportamiento ? { comportamiento } : {}),
      respuesta: typeof data.respuesta === "string" ? data.respuesta : "",
      createdAt: toIsoString(data.createdAt),
    };
  });
}
