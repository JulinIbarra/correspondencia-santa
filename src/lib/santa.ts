export const MAX_CARTA_LENGTH = 500;
const MAX_STORED_CARTAS = 50;

export const COMPORTAMIENTO_OPCIONES = ["Bien", "Regular", "Mal"] as const;
export type Comportamiento = (typeof COMPORTAMIENTO_OPCIONES)[number];

export interface CartaInput {
  nombre: string;
  ciudad: string;
  carta: string;
  comportamiento?: Comportamiento;
}

export interface CartaRecord extends CartaInput {
  id: string;
  respuesta: string;
  creadaEn: string;
}

type PlantillaSanta = (input: CartaInput) => string;

const PLANTILLAS_SANTA: PlantillaSanta[] = [
  ({ nombre, ciudad }) =>
    `Querido/a ${nombre}:

¡Jo, jo, jo! Acabo de recibir tu carta desde ${ciudad} en el buzón del Polo Norte (con status 200 OK). La leí junto a la chimenea mientras los elfos hacían el último code review de los juguetes antes del deploy de Nochebuena.

Revisé tu historial de commits de este año y todos pasaron las pruebas de amabilidad y esfuerzo sin un solo warning. Rodolfo ya está calibrando el LED rojo de su nariz en ambiente de staging para iluminar la ruta hacia ${ciudad}.

Que tus días compilen a la primera y estén llenos de alegría.
Con todo mi cariño navideño,
Santa Claus, Polo Norte`,

  ({ nombre, ciudad }) =>
    `Estimado/a ${nombre}:

¡Qué alegría recibir tu request desde ${ciudad}! Muchas gracias por tomarte el tiempo de enviarme una carta tan especial.

En cuanto llegó al servidor del taller, los elfos la fijaron en nuestro tablero principal entre tazas de chocolate caliente y terminales abiertas. Ya tenemos los regalos empaquetados en contenedores bien optimizados y el firmware del trineo corriendo sin bugs rumbo a ${ciudad}.

¡Felices fiestas, cero errores en producción y un abrazo enorme desde la nieve!
Santa Claus, Polo Norte`,

  ({ nombre, ciudad }) =>
    `Hola, ${nombre}:

¡Jo, jo, jo! Gracias por tu cálida carta desde ${ciudad}. Leer tus palabras me recargó la batería más que un café recién hecho en medio del sprint navideño.

Los elfos están a toda máquina con el pipeline de CI/CD en verde y rojo, mientras yo optimizo el algoritmo de rutas del trineo para pasar por ${ciudad} con cero latencia en Nochebuena. Rodolfo y el resto del equipo te mandan un saludo especial.

Nunca dejes de crear, aprender y creer en la magia de la Navidad.
Con afecto,
Santa Claus, Polo Norte`,

  ({ nombre, ciudad }) =>
    `Querido/a ${nombre} de ${ciudad}:

Muchísimas gracias por hacer llegar tu carta hasta nuestro clúster del Polo Norte. Cada palabra que escribiste quedó guardada en el registro más especial de mi escritorio.

Los elfos me ayudaron a firmar y sellar esta postal antes de hacer el push final a producción. Le contaré a Rodolfo que en ${ciudad} hay alguien con un gran corazón esperando la Navidad (y ojalá con buen Wi-Fi para seguir programando sueños).

Te deseo una temporada llena de paz, luz y deploys felices.
Tu amigo dev,
Santa Claus, Polo Norte`,
];

/**
 * Genera una respuesta cálida y festiva de Santa Claus a partir de plantillas.
 * Para integrar un modelo de IA en el futuro, basta con convertir esta función
 * en asíncrona y reemplazar la selección de plantilla por la llamada al modelo.
 */
export function generarRespuesta({ nombre, ciudad, carta }: CartaInput): string {
  const semilla = `${nombre}:${ciudad}:${carta.length}`;
  let hash = 0;
  for (let i = 0; i < semilla.length; i += 1) {
    hash = (hash * 31 + semilla.charCodeAt(i)) >>> 0;
  }
  const plantilla = PLANTILLAS_SANTA[hash % PLANTILLAS_SANTA.length];
  return plantilla({ nombre, ciudad, carta });
}

const globalForSanta = globalThis as typeof globalThis & {
  __cartasSantaStore?: CartaRecord[];
};

function getStore(): CartaRecord[] {
  if (!globalForSanta.__cartasSantaStore) {
    globalForSanta.__cartasSantaStore = [];
  }
  return globalForSanta.__cartasSantaStore;
}

/**
 * Guarda una nueva carta y su respuesta en la lista en memoria del servidor.
 */
export function guardarCarta(input: CartaInput, respuesta: string): CartaRecord {
  const store = getStore();
  const record: CartaRecord = {
    id: crypto.randomUUID(),
    nombre: input.nombre,
    ciudad: input.ciudad,
    carta: input.carta,
    respuesta,
    creadaEn: new Date().toISOString(),
  };

  store.unshift(record);
  if (store.length > MAX_STORED_CARTAS) {
    store.length = MAX_STORED_CARTAS;
  }

  return record;
}

/**
 * Devuelve las cartas más recientes almacenadas en memoria.
 */
export function obtenerCartasRecientes(): CartaRecord[] {
  return [...getStore()];
}
