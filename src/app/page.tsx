"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  COMPORTAMIENTO_OPCIONES,
  Comportamiento,
  MAX_CARTA_LENGTH,
} from "@/lib/santa";

type TabKey = "postal" | "recientes";

interface CartaReciente {
  id: string;
  nombre: string;
  ciudad: string;
  comportamiento?: Comportamiento;
  respuesta: string;
  createdAt: string;
}

interface PostalActual extends CartaReciente {
  carta?: string;
}

const SUGERENCIAS_RAPIDAS = [
  "Deseo que mis deploys de fin de año pasen en verde, sin bugs en producción y con mucha paz.",
  "Deseo un laboratorio de IA completito para poder experimentar con modelos de IA.",
  "Este año hice muchos commits con cariño; me encantaría recibir un buen teclado mecánico.",
  "Quiero agradecer por todo lo aprendido este año y dejar café recién hecho y galletas para ti y Rodolfo.",
  "¿Cómo va el sprint con los elfos en el taller? Aquí ya pusimos las luces RGB en el árbol.",
];

function formatearFecha(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-ES", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

const FIRMA_SANTA = "Santa Claus, Polo Norte";

function separarFirma(respuesta: string): { cuerpo: string; firma: string } {
  const lineas = respuesta.trimEnd().split("\n");
  const ultima = lineas[lineas.length - 1]?.trim() ?? "";

  if (ultima === FIRMA_SANTA || ultima === "Santa Claus") {
    return {
      cuerpo: lineas.slice(0, -1).join("\n").trimEnd(),
      firma: FIRMA_SANTA,
    };
  }

  return {
    cuerpo: respuesta,
    firma: FIRMA_SANTA,
  };
}

export default function HomePage() {
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [comportamiento, setComportamiento] = useState<Comportamiento>("Bien");
  const [carta, setCarta] = useState("");

  const [tabActiva, setTabActiva] = useState<TabKey>("postal");
  const [cartaActual, setCartaActual] = useState<PostalActual | null>(null);
  const [cartasRecientes, setCartasRecientes] = useState<CartaReciente[]>([]);

  const [enviando, setEnviando] = useState(false);
  const [cargandoRecientes, setCargandoRecientes] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cargarCartasRecientes = useCallback(async () => {
    try {
      const res = await fetch("/api/cartas", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { cartas?: CartaReciente[] };
      if (Array.isArray(data.cartas)) {
        setCartasRecientes(data.cartas);
      }
    } catch {
      // Silencioso en carga inicial de cartas recientes
    } finally {
      setCargandoRecientes(false);
    }
  }, []);

  useEffect(() => {
    void cargarCartasRecientes();
  }, [cargarCartasRecientes]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    const nombreTrim = nombre.trim();
    const ciudadTrim = ciudad.trim();
    const cartaTrim = carta.trim();

    if (!nombreTrim || !ciudadTrim || !cartaTrim) {
      setErrorMsg(
        "Por favor completa los tres campos: Tu nombre, Tu ciudad y Tu carta para Santa."
      );
      return;
    }

    if (cartaTrim.length > MAX_CARTA_LENGTH) {
      setErrorMsg(
        `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres.`
      );
      return;
    }

    setEnviando(true);
    setTabActiva("postal");

    try {
      const res = await fetch("/api/carta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: nombreTrim,
          ciudad: ciudadTrim,
          comportamiento,
          carta: cartaTrim,
        }),
      });

      const data = (await res.json()) as {
        carta?: {
          id?: string;
          nombre?: string;
          ciudad?: string;
          comportamiento?: Comportamiento;
          carta?: string;
          respuesta?: string;
          creadaEn?: string;
        };
        respuesta?: string;
        error?: string;
      };

      const respuestaTexto = data.respuesta ?? data.carta?.respuesta;
      if (!res.ok || !respuestaTexto) {
        setErrorMsg(
          data.error ?? "No se pudo entregar tu carta. Inténtalo nuevamente."
        );
        return;
      }

      const registro: PostalActual = {
        id: data.carta?.id ?? crypto.randomUUID(),
        nombre: data.carta?.nombre ?? nombreTrim,
        ciudad: data.carta?.ciudad ?? ciudadTrim,
        comportamiento: data.carta?.comportamiento ?? comportamiento,
        carta: data.carta?.carta ?? cartaTrim,
        respuesta: respuestaTexto,
        createdAt: data.carta?.creadaEn ?? new Date().toISOString(),
      };

      setCartaActual(registro);
      setCarta("");
      await cargarCartasRecientes();
    } catch {
      setErrorMsg(
        "Hubo un problema de conexión con el Polo Norte. Inténtalo de nuevo."
      );
    } finally {
      setEnviando(false);
    }
  }

  function aplicarSugerencia(texto: string) {
    setErrorMsg(null);
    setCarta(texto.slice(0, MAX_CARTA_LENGTH));
  }

  function abrirPostalDeLista(item: CartaReciente) {
    setCartaActual(item);
    setTabActiva("postal");
  }

  const caracteresRestantes = MAX_CARTA_LENGTH - carta.length;

  return (
    <div className="dev-grid-bg min-h-screen bg-[#0b1117] text-slate-100">
      {/* Barra superior estilo consola dev + IA */}
      <header className="border-b border-slate-800/90 bg-[#0d151e]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="font-mono text-xs font-medium tracking-wider text-emerald-400">
              ~/polo-norte/santa-developer <span className="text-slate-500">·</span>{" "}
              <span className="text-red-400">main</span>
            </p>
            <h1 className="mt-1 font-serif text-2xl font-bold tracking-tight text-white sm:text-3xl">
              La Correspondencia de Santa Developer
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs text-emerald-300">
              <span
                className="h-2 w-2 animate-pulse rounded-full bg-emerald-400"
                aria-hidden="true"
              />
              Vertex AI · gemini-3.8-flash
            </div>
            <div className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-1.5 font-mono text-xs text-slate-300">
              <span className="text-red-400">POST</span> /api/carta
            </div>
          </div>
        </div>
      </header>

      {/* Contenido principal en dos paneles */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Panel izquierdo: Compositor de Prompt / Carta */}
          <section
            aria-labelledby="titulo-formulario"
            className="lg:col-span-5"
          >
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#111923] shadow-xl shadow-black/30">
              {/* Barra de ventana tipo IDE */}
              <div className="flex items-center justify-between border-b border-slate-800 bg-[#0d141c] px-4 py-2.5">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                </div>
                <span className="font-mono text-xs text-slate-400">
                  carta-al-polo-norte.json
                </span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-emerald-400">
                  UTF-8
                </span>
              </div>

              <div className="p-5 sm:p-6">
                <div className="mb-5 border-b border-slate-800 pb-4">
                  <h2
                    id="titulo-formulario"
                    className="font-serif text-xl font-bold text-white sm:text-2xl"
                  >
                    Escribe tu carta al taller
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Envía tu payload navideño y la IA de Santa Developer
                    compilará una postal personalizada.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="nombre"
                      className="mb-1.5 flex items-center justify-between text-sm font-medium text-slate-200"
                    >
                      <span>Tu nombre</span>
                      <span className="font-mono text-[11px] text-slate-500">
                        nombre: string
                      </span>
                    </label>
                    <input
                      id="nombre"
                      name="nombre"
                      type="text"
                      required
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      placeholder="Ej. Sofía Ramírez"
                      disabled={enviando}
                      className="w-full rounded-xl border border-slate-700 bg-[#0b1117] px-3.5 py-2.5 text-base text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-60"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="ciudad"
                      className="mb-1.5 flex items-center justify-between text-sm font-medium text-slate-200"
                    >
                      <span>Tu ciudad</span>
                      <span className="font-mono text-[11px] text-slate-500">
                        ciudad: string
                      </span>
                    </label>
                    <input
                      id="ciudad"
                      name="ciudad"
                      type="text"
                      required
                      value={ciudad}
                      onChange={(e) => setCiudad(e.target.value)}
                      placeholder="Ej. Guadalajara"
                      disabled={enviando}
                      className="w-full rounded-xl border border-slate-700 bg-[#0b1117] px-3.5 py-2.5 text-base text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-60"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <span
                        id="label-comportamiento"
                        className="text-sm font-medium text-slate-200"
                      >
                        ¿Cómo te portaste este año?
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        me_porte
                      </span>
                    </div>
                    <div
                      role="radiogroup"
                      aria-labelledby="label-comportamiento"
                      className="grid grid-cols-3 gap-2"
                    >
                      {COMPORTAMIENTO_OPCIONES.map((opcion) => {
                        const activo = comportamiento === opcion;
                        const activeStyle =
                          opcion === "Bien"
                            ? "border-emerald-500 bg-emerald-500/20 text-emerald-200"
                            : opcion === "Regular"
                              ? "border-amber-400 bg-amber-500/20 text-amber-200"
                              : "border-red-500 bg-red-500/20 text-red-200";
                        return (
                          <button
                            key={opcion}
                            type="button"
                            role="radio"
                            aria-checked={activo}
                            disabled={enviando}
                            onClick={() => setComportamiento(opcion)}
                            className={`rounded-xl border px-3 py-2 font-mono text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-emerald-500/30 disabled:opacity-60 ${
                              activo
                                ? activeStyle
                                : "border-slate-700 bg-[#0b1117] text-slate-400 hover:border-slate-600 hover:text-slate-200"
                            }`}
                          >
                            {opcion}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="carta"
                        className="block text-sm font-medium text-slate-200"
                      >
                        Tu carta para Santa Developer
                      </label>
                      <span
                        className={`font-mono text-xs font-medium ${
                          caracteresRestantes < 50
                            ? "text-red-400"
                            : "text-slate-400"
                        }`}
                      >
                        {carta.length}/{MAX_CARTA_LENGTH}
                      </span>
                    </div>
                    <textarea
                      id="carta"
                      name="carta"
                      rows={5}
                      required
                      maxLength={MAX_CARTA_LENGTH}
                      value={carta}
                      onChange={(e) => setCarta(e.target.value)}
                      placeholder="Querido Santa Developer, este año quiero..."
                      disabled={enviando}
                      className="w-full resize-y rounded-xl border border-slate-700 bg-[#0b1117] px-3.5 py-2.5 text-base leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-60"
                    />
                  </div>

                  {/* Chips de sugerencias rápidas */}
                  <div>
                    <p className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Prompts rápidos
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {SUGERENCIAS_RAPIDAS.map((sugerencia, idx) => (
                        <button
                          key={idx}
                          type="button"
                          disabled={enviando}
                          onClick={() => aplicarSugerencia(sugerencia)}
                          className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-left text-xs font-medium text-emerald-200 transition hover:border-emerald-400/50 hover:bg-emerald-500/20 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 disabled:opacity-50"
                        >
                          {sugerencia.length > 46
                            ? `${sugerencia.slice(0, 46)}…`
                            : sugerencia}
                        </button>
                      ))}
                    </div>
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-500/40 bg-red-950/60 px-3.5 py-2.5 text-sm font-medium text-red-200"
                    >
                      {errorMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={enviando}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#b91c1c] to-[#991b1b] px-5 py-3 text-base font-semibold text-white shadow-lg shadow-red-950/40 transition hover:from-[#dc2626] hover:to-[#b91c1c] focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-[#111923] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {enviando ? (
                      <>
                        <span
                          className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
                          aria-hidden="true"
                        />
                        Los elfos están compilando tu carta...
                      </>
                    ) : (
                      <>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-5 w-5"
                          aria-hidden="true"
                        >
                          <path d="m22 2-7 20-4-9-9-4Z" />
                          <path d="M22 2 11 13" />
                        </svg>
                        Enviar carta al Polo Norte
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          </section>

          {/* Panel derecho: Buzón postal + Consola IA */}
          <section
            aria-labelledby="titulo-buzon"
            className="lg:col-span-7"
          >
            <div className="flex h-full flex-col rounded-2xl border border-slate-800 bg-[#111923] p-5 shadow-xl shadow-black/30 sm:p-7">
              <div className="mb-5 flex flex-col gap-3 border-b border-slate-800 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2
                    id="titulo-buzon"
                    className="font-serif text-xl font-bold text-white sm:text-2xl"
                  >
                    Buzón Postal del Taller
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-400">
                    Salida generada por IA en el clúster de Santa Developer.
                  </p>
                </div>

                {/* Pestañas */}
                <div
                  role="tablist"
                  aria-label="Vistas del buzón"
                  className="inline-flex rounded-xl border border-slate-800 bg-[#0b1117] p-1"
                >
                  <button
                    role="tab"
                    type="button"
                    aria-selected={tabActiva === "postal"}
                    onClick={() => setTabActiva("postal")}
                    className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-emerald-500/30 ${
                      tabActiva === "postal"
                        ? "bg-slate-800 text-white shadow-sm"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    Postal de Santa
                  </button>
                  <button
                    role="tab"
                    type="button"
                    aria-selected={tabActiva === "recientes"}
                    onClick={() => setTabActiva("recientes")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-emerald-500/30 ${
                      tabActiva === "recientes"
                        ? "bg-slate-800 text-white shadow-sm"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    Cartas recientes
                    {cartasRecientes.length > 0 && (
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300">
                        {cartasRecientes.length}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Contenido de la pestaña activa */}
              <div className="flex-1">
                {enviando ? (
                  <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-slate-800 bg-[#0b1117] p-8 text-center">
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 shadow-lg">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-7 w-7 animate-pulse"
                        aria-hidden="true"
                      >
                        <path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1M18.4 5.6l-2.1 2.1m-8.6 8.6-2.1 2.1" />
                      </svg>
                    </div>
                    <p className="font-mono text-sm font-semibold text-emerald-300">
                      &gt; Invocando gemini-3.8-flash en Vertex AI...
                    </p>
                    <p className="mt-2 max-w-sm text-sm text-slate-400">
                      Los elfos están haciendo code review y sellando tu postal
                      desde el Polo Norte.
                    </p>
                  </div>
                ) : tabActiva === "postal" ? (
                  cartaActual ? (
                    (() => {
                      const { cuerpo, firma } = separarFirma(
                        cartaActual.respuesta
                      );
                      return (
                        <article className="postcard-stamp-shell">
                          <div className="postcard-stamp">
                            <div className="airmail-border rounded-lg p-1.5">
                              <div className="relative rounded-md border border-amber-900/15 bg-[#fffaf0] p-5 sm:p-7">
                                {/* Cabecera de la postal */}
                                <div className="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-amber-900/25 pb-4">
                                  <div>
                                    <div className="inline-flex items-center gap-2 rounded-full border border-red-900/30 bg-red-50 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-red-900">
                                      Postal Oficial · Polo Norte Dev
                                    </div>
                                    <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-stone-500">
                                      Destinatario
                                    </p>
                                    <p className="mt-0.5 font-handwriting text-2xl font-semibold leading-tight text-stone-900">
                                      {cartaActual.nombre}{" "}
                                      <span className="text-stone-600">
                                        — {cartaActual.ciudad}
                                      </span>
                                    </p>
                                    {cartaActual.comportamiento && (
                                      <p className="mt-1.5 inline-flex items-center rounded-full border border-amber-900/20 bg-amber-100/70 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-stone-700">
                                        Me porté: {cartaActual.comportamiento}
                                      </p>
                                    )}
                                  </div>

                                  {/* Estampilla postal y matasellos */}
                                  <div
                                    aria-hidden="true"
                                    className="relative flex items-center"
                                  >
                                    <div className="pointer-events-none -mr-4 flex h-14 w-14 -rotate-12 flex-col items-center justify-center rounded-full border-2 border-dashed border-stone-500/45 text-center text-[7px] font-bold uppercase leading-tight tracking-wider text-stone-600/70">
                                      <span>Deploy</span>
                                      <span>Polo Norte</span>
                                      <span>24 Dic</span>
                                    </div>
                                    <div className="stamp-perforated">
                                      <div className="flex h-16 w-14 flex-col items-center justify-center border border-red-900/35 bg-[#fef2f2] p-1 text-center">
                                        <span className="text-lg leading-none text-red-800">
                                          ★
                                        </span>
                                        <span className="mt-1 text-[8px] font-bold uppercase leading-tight tracking-wider text-red-900">
                                          Correo
                                          <br />
                                          Aéreo
                                        </span>
                                        <span className="mt-0.5 text-[7px] font-semibold text-emerald-900">
                                          200 OK
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Cuerpo manuscrito de la respuesta de Santa */}
                                <div className="font-handwriting text-xl leading-relaxed text-[#2c1e16] whitespace-pre-line sm:text-[23px]">
                                  {cuerpo}
                                </div>

                                {/* Firma manuscrita de Santa */}
                                <div className="mt-5 flex justify-end border-b border-dashed border-amber-900/20 pb-4">
                                  <p className="font-handwriting -rotate-1 text-2xl font-bold tracking-wide text-red-900 sm:text-[28px]">
                                    {firma}
                                  </p>
                                </div>

                                {/* Pie de la postal con el texto enviado (si está disponible) */}
                                {cartaActual.carta && (
                                  <div className="mt-4 rounded-lg border border-amber-900/10 bg-amber-50/70 p-3.5 text-xs text-stone-700">
                                    <p className="font-semibold text-stone-900">
                                      Tu carta enviada:
                                    </p>
                                    <p className="mt-1 italic leading-relaxed">
                                      &ldquo;{cartaActual.carta}&rdquo;
                                    </p>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })()
                  ) : (
                    <div className="flex min-h-[360px] flex-col justify-between rounded-xl border border-slate-800 bg-[#0b1117] p-5 sm:p-6">
                      {/* Terminal / JSON del pipeline de IA */}
                      <div className="overflow-hidden rounded-lg border border-slate-800 bg-[#0d151e]">
                        <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-2">
                          <span className="font-mono text-[11px] text-slate-400">
                            santa-ai-pipeline.log
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-400">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            ready
                          </span>
                        </div>
                        <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-300">
                          <code>{`{
  "taller": "Polo Norte · Santa Developer",
  "modelo": "gemini-3.8-flash",
  "plataforma": "Vertex AI (global)",
  "estado": "esperando_tu_carta",
  "rodolfo_led": "#ef4444"
}`}</code>
                        </pre>
                      </div>

                      {/* Flujo visual de 3 pasos */}
                      <div className="my-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="rounded-lg border border-slate-800 bg-[#111923] p-3">
                          <p className="font-mono text-[11px] font-semibold text-red-400">
                            01 · PROMPT
                          </p>
                          <p className="mt-1 text-xs text-slate-300">
                            Escribe tu carta y ciudad en el editor.
                          </p>
                        </div>
                        <div className="rounded-lg border border-slate-800 bg-[#111923] p-3">
                          <p className="font-mono text-[11px] font-semibold text-emerald-400">
                            02 · VERTEX AI
                          </p>
                          <p className="mt-1 text-xs text-slate-300">
                            Santa Developer redacta una respuesta única.
                          </p>
                        </div>
                        <div className="rounded-lg border border-slate-800 bg-[#111923] p-3">
                          <p className="font-mono text-[11px] font-semibold text-amber-300">
                            03 · POSTAL
                          </p>
                          <p className="mt-1 text-xs text-slate-300">
                            Recibe tu postal manuscrita y sellada.
                          </p>
                        </div>
                      </div>

                      <p className="text-center text-xs text-slate-400">
                        Completa el formulario de la izquierda para generar tu
                        primera postal con IA.
                      </p>
                    </div>
                  )
                ) : cargandoRecientes ? (
                  <div className="flex min-h-[360px] items-center justify-center font-mono text-sm text-slate-400">
                    Cargando historial de cartas...
                  </div>
                ) : cartasRecientes.length === 0 ? (
                  <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-[#0b1117] p-8 text-center">
                    <p className="font-mono text-sm font-semibold text-slate-200">
                      {"// "}El buzón aún espera el primer request
                    </p>
                    <p className="mt-2 max-w-sm text-sm text-slate-400">
                      Cuando alguien envíe su carta al Polo Norte, aparecerá
                      aquí en el registro reciente.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {cartasRecientes.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-xl border border-slate-800 bg-[#0b1117] p-4 transition hover:border-emerald-500/40"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-slate-100">
                              {item.nombre}{" "}
                              <span className="font-normal text-slate-400">
                                · {item.ciudad}
                              </span>
                              {item.comportamiento && (
                                <span className="ml-2 rounded-full border border-slate-700 bg-slate-800/80 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                                  {item.comportamiento}
                                </span>
                              )}
                            </p>
                          </div>
                          <span className="font-mono text-xs text-slate-500">
                            {formatearFecha(item.createdAt)}
                          </span>
                        </div>
                        <p className="mt-2 line-clamp-2 text-sm text-slate-300">
                          {item.respuesta}
                        </p>
                        <div className="mt-3 flex justify-end">
                          <button
                            type="button"
                            onClick={() => abrirPostalDeLista(item)}
                            className="font-mono text-xs font-semibold text-emerald-400 underline-offset-4 hover:underline focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                          >
                            Ver postal de Santa →
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
