"use client";

import { useEffect, useRef, useState } from "react";
import { createAudioContext, outputNode } from "@/lib/audioContext";
import type { Resultado } from "./useAbandono";

/**
 * Un soniquete al contestar: uno para el acierto y otro para el fallo.
 *
 * Por qué existe: la corrección al momento iba solo por colores (verde/rojo),
 * y a un alumno daltónico no le servía para ver dónde se equivocaba. El sonido
 * no depende del color: el acierto son dos notas agudas que suben, el fallo dos
 * notas graves y ásperas que bajan. Distintos en altura, en dirección y en
 * timbre, para que no haya que fijarse mucho.
 *
 * Cómo: mira el mismo `results` que ya usan los juegos (el de las casillas del
 * progreso). Cuando una pregunta pasa de sin contestar (null) a contestada,
 * suena. No suena al montar la pantalla, ni al volver atrás a revisar, ni al
 * reiniciar la partida (eso es pasar de contestada a null).
 */

const esAcierto = (result: Resultado) => result === true || result === "correct";

/**
 * Se puede apagar desde Ajustes. Se guarda en el navegador, como el tema o
 * diestro/zurdo: es una preferencia del aparato (en el móvil en clase quizá no
 * se quiere, en casa sí). Encendido por defecto: solo se guarda el "off".
 */
const SOUND_KEY = "21st_answer_sound";
const CHANGE_EVENT = "answer-sound-change";

const soundEnabled = () => {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
};

export const useAnswerSoundEnabled = () => {
  const [enabled, setEnabledState] = useState(true);

  useEffect(() => {
    const sync = () => setEnabledState(soundEnabled());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(CHANGE_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(CHANGE_EVENT, sync);
    };
  }, []);

  const setEnabled = (next: boolean) => {
    setEnabledState(next);
    try {
      window.localStorage.setItem(SOUND_KEY, next ? "on" : "off");
    } catch {
      // Sin almacenamiento se cambia solo para esta visita.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };

  return [enabled, setEnabled] as const;
};

/** Un contexto propio para estos avisos, creado la primera vez que suena. */
let ctx: AudioContext | null = null;

const tono = (
  ac: AudioContext,
  freq: number,
  start: number,
  dur: number,
  type: OscillatorType,
  peak: number,
) => {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain);
  gain.connect(outputNode(ac));
  osc.start(start);
  osc.stop(start + dur + 0.02);
};

export function playAnswerSound(acierto: boolean) {
  try {
    ctx ??= createAudioContext();
    const ac = ctx;
    if (ac.state === "suspended") void ac.resume();
    const t = ac.currentTime + 0.01;
    if (acierto) {
      // Mi6 → La6: "ding-ding" corto y hacia arriba.
      tono(ac, 1318.5, t, 0.14, "sine", 0.35);
      tono(ac, 1760, t + 0.09, 0.22, "sine", 0.35);
    } else {
      // Dos notas graves y rasposas hacia abajo: "bu-buu".
      tono(ac, 220, t, 0.16, "square", 0.12);
      tono(ac, 174.6, t + 0.13, 0.26, "square", 0.12);
    }
  } catch {
    // Sin Web Audio no hay soniquete; el juego sigue igual.
  }
}

export function useAnswerSound(results: readonly Resultado[]) {
  const previos = useRef<readonly Resultado[] | null>(null);

  useEffect(() => {
    const antes = previos.current;
    previos.current = results.slice();
    if (antes === null) return; // primer render: no se ha contestado nada ahora

    // La última que ha pasado de null a contestada en este cambio.
    let nueva: Resultado = null;
    for (let i = 0; i < results.length; i++) {
      if ((antes[i] ?? null) === null && results[i] !== null) nueva = results[i];
    }
    if (nueva !== null && soundEnabled()) playAnswerSound(esAcierto(nueva));
  });
}
