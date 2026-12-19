"use client";
import { useState, useEffect, useMemo, useRef } from "react";
import GameChrome from "@/app/components/GameChrome";
import { barajar } from "@/lib/barajar";
import { ROUND_LENGTH } from "@/lib/roundLength";
import { chords_images } from "./chords_images";
import {
  CheckCircle2,
  XCircle,
  ArrowLeft,
  ArrowRight,
  Home,
} from "lucide-react";
import GameOverModal from "@/app/components/GameOverModal";
import { useAbandono } from "@/app/components/useAbandono";
import { useAnswerSound } from "@/app/components/useAnswerSound";
import LoadingBars from "@/app/components/LoadingBars";
import Backdrop from "@/app/components/Backdrop";
import HandToggle from "@/app/components/HandToggle";
import { fretboardFlipClass, useLeftHanded } from "@/lib/handedness";

export default function TriadsGame() {

  // Los nombres que se leen son los de lib/chordNames.ts: en el papel un
  // acorde pone "dim" y "aug", no "Disminuido" y "Aumentado".
  const opcionesAcordes = ["Mayor", "Menor", "aug", "dim"];

  const [quizList, setQuizList] = useState<typeof chords_images>([]);
  const [isMounted, setIsMounted] = useState(false);
  const [leftHanded, setLeftHanded] = useLeftHanded();
  const [step, setStep] = useState(0);
  const [results, setResults] = useState<(null | "correct" | "wrong")[]>(
    Array(24).fill(null),
  );
  const [userAnswers, setUserAnswers] = useState<(string | null)[]>(
    Array(24).fill(null),
  );
  const [isImageLoading, setIsImageLoading] = useState(true);
  const [gameOver, setGameOver] = useState(false);

  // Si se va a media partida, queda apuntada como abandonada. Lo que ve el
  // alumno no cambia: esto no pinta nada.
  useAbandono(results, gameOver);
  useAnswerSound(results);
  const [isReviewing, setIsReviewing] = useState(false);
  const [showFeedback, setShowFeedback] = useState<null | "correct" | "wrong">(
    null,
  );

  useEffect(() => {
    const shuffled = barajar(chords_images)
      .slice(0, ROUND_LENGTH);
    setQuizList(shuffled);
    setResults(Array(shuffled.length).fill(null));
    setUserAnswers(Array(shuffled.length).fill(null));
    setIsMounted(true);
  }, []);

  const currentQuestion = quizList[step];

  useEffect(() => {
    if (quizList.length > 0) {
      quizList.forEach((q) => {
        const img = new Image();
        img.src = `/assets/diapason_triadas/${q.image}`;
      });
    }
  }, [quizList]);

  useEffect(() => {
    if (currentQuestion) {
      setIsImageLoading(true);
      const img = new Image();
      img.src = `/assets/diapason_triadas/${currentQuestion.image}`;
      if (img.complete) setIsImageLoading(false);
      img.onload = () => setIsImageLoading(false);
    }
  }, [step, currentQuestion?.image]);

  const progresoMaximo = useMemo(() => {
    const firstEmpty = userAnswers.indexOf(null);
    return firstEmpty === -1 ? quizList.length : firstEmpty;
  }, [userAnswers, quizList]);
  const correctCount = useMemo(
    () => results.filter((r) => r === "correct").length,
    [results],
  );
  const totalQuestions = quizList.length || 24;


  /**
   * El enunciado, en una constante porque ahora se pinta dos veces: en la
   * pantalla de carga y en la partida. Lo segundo es lo nuevo, y va a propósito.
   *
   * `GameChrome` es quien pone el <h1> de la pantalla, y aquí abajo se devolvía
   * un div vacío mientras `isMounted` fuera false. Como la baraja se hace en el
   * cliente, ese div vacío era TODO lo que se llevaba quien pidiera la página
   * sin ejecutar JavaScript —un buscador, sin ir más lejos—: seis palabras y
   * ningún encabezado. Ahora la cabecera está desde el primer pintado, que
   * además es lo que se quiere para quien entra con mala conexión.
   *
   * Dice TRÍADA y no ACORDE, que es lo que ponía, porque la pantalla de
   * séptimas tenía este mismo texto palabra por palabra: dos ejercicios
   * distintos con el mismo titular.
   */
  const enunciado = (
    <GameChrome>
      ¿Qué tipo de{" "}
      <span className="text-black drop-shadow-[0_1.2px_1.2px_rgba(255,255,255,0.8)]">
        TRÍADA
      </span>{" "}
      es?
    </GameChrome>
  );

  if (!isMounted || !currentQuestion)
    return (
      <div className="relative min-h-dvh flex flex-col font-sans overflow-x-hidden text-white">
        <Backdrop />
        <div className="relative z-10 min-h-dvh flex flex-col">{enunciado}</div>
      </div>
    );

  // A la izquierda, el texto del botón; a la derecha, la etiqueta con la que
  // están marcadas las imágenes en chords_images.ts. No se tocan las de la
  // derecha: son datos, no texto que se lea.
  const mapping: Record<string, string> = {
    Mayor: "Mayores",
    Menor: "Menores",
    aug: "aug",
    dim: "dim",
  };

  const reverseMapping: Record<string, string> = {
    Mayores: "Mayor",
    Menores: "Menor",
    aug: "aug",
    dim: "dim",
  };

  // Opción correcta expresada como texto de botón ("Mayor", "Menor"...)
  const correctOption = reverseMapping[currentQuestion.answer] || "";

  const handleAnswer = (notaSeleccionada: string) => {
    if (userAnswers[step] !== null || gameOver || !!showFeedback) return;
    setIsReviewing(false);

    const isCorrect = mapping[notaSeleccionada] === currentQuestion.answer;
    setShowFeedback(isCorrect ? "correct" : "wrong");

    const newResults = [...results];
    newResults[step] = isCorrect ? "correct" : "wrong";
    setResults(newResults);

    const newAnswers = [...userAnswers];
    newAnswers[step] = notaSeleccionada;
    setUserAnswers(newAnswers);

    setTimeout(
      () => {
        setShowFeedback(null);
        if (step < quizList.length - 1) {
          setStep(step + 1);
        } else {
          setGameOver(true);
        }
      },
      isCorrect ? 300 : 700,
    );
  };

  const goBack = () => {
    setIsReviewing(true);
    setShowFeedback(null);
    setStep((prev) => Math.max(0, prev - 1));
  };

  const goNext = () => {
    const nextStep = step + 1;
    setStep(nextStep);
    setShowFeedback(null);
    if (nextStep >= progresoMaximo) setIsReviewing(false);
  };

  const getSolucionTexto = () => reverseMapping[currentQuestion.answer] || "";

  // Calcula el estilo de cada botón según el estado actual
  const getButtonStyle = (nota: string) => {
    const isAnswered = userAnswers[step] !== null;
    const isThisCorrect = nota === correctOption;
    const isThisSelected = nota === userAnswers[step];

    // Justo después de responder (showFeedback activo): marca correcto en verde y error en rojo
    if (showFeedback) {
      if (isThisCorrect)
        return "bg-green-500/30 border-green-400 text-white scale-[1.02]";
      if (isThisSelected && showFeedback === "wrong")
        return "bg-red-500/30 border-red-400 text-white";
      return "opacity-30 border-white/10 bg-white/5 text-white";
    }

    // Revisando una pregunta ya contestada: muestra correcto en verde y el error en rojo
    if (isReviewing && isAnswered) {
      if (isThisCorrect) return "bg-green-500/30 border-green-400 text-white";
      if (isThisSelected && results[step] === "wrong")
        return "bg-red-500/20 border-red-400/60 text-white";
      return "opacity-30 border-white/10 bg-white/5 text-white";
    }

    // Estado normal (sin responder aún)
    return "border-white/10 bg-white/5 text-white hover:bg-amber-500 hover:text-black";
  };

  return (
    <div className="relative min-h-dvh flex flex-col font-sans overflow-x-hidden text-white">
      <Backdrop />

      <div className="relative z-10 min-h-dvh flex flex-col">
      {enunciado}

      <div className="flex-1 flex flex-col items-center justify-center px-4 pb-4 pt-4 md:px-6 md:pb-6 md:pt-6 z-10 w-full max-w-5xl mx-auto">
        {/* TÍTULO */}

        {/* CARTA DE PREGUNTA */}
        <div className="relative flex flex-col items-center w-full max-w-sm md:max-w-md mb-10">
          <div className="mb-2 flex w-full justify-end">
            <HandToggle leftHanded={leftHanded} onChange={setLeftHanded} />
          </div>

          <div
            className={`bg-white p-2 md:p-2 rounded-[2.5rem] md:rounded-[3.5rem] shadow-2xl w-full h-44 md:h-52 flex items-center justify-center border-4 relative overflow-hidden transition-all duration-300 ${
              showFeedback === "correct"
                ? "border-green-500 scale-[1.02]"
                : showFeedback === "wrong"
                  ? "border-red-500 animate-shake"
                  : "border-white"
            }`}
          >
            <div className="absolute top-3 right-5 text-black/5 font-black italic text-lg md:text-xl">
              #{step + 1}
            </div>

            {showFeedback && (
              <div className="absolute inset-0 z-20 flex items-center justify-center backdrop-blur-[1px] bg-white/40">
                {showFeedback === "correct" ? (
                  <CheckCircle2 className="text-green-500 w-16 h-16 md:w-24 md:h-24 animate-bounce" />
                ) : (
                  <XCircle className="text-red-500 w-16 h-16 md:w-20 md:h-20" />
                )}
              </div>
            )}

            {isImageLoading && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-white">
                <LoadingBars className="h-6 text-amber-500" label="Cargando el ejercicio" />
              </div>
            )}

            <img
              key={currentQuestion.image}
              src={`/assets/diapason_triadas/${currentQuestion.image}`}
              alt="Acorde"
              className={`${fretboardFlipClass(leftHanded)} max-h-full max-w-full object-contain transition-all duration-300 ${isImageLoading ? "opacity-0" : "opacity-100"}`}
            />
          </div>

          {/* BADGE DE SOLUCIÓN (Solo en revisión o error) */}
          <div
            className={`absolute -bottom-8 left-1/2 -translate-x-1/2 z-30 transition-all duration-300 transform ${
              (isReviewing || showFeedback === "wrong") &&
              userAnswers[step] !== null
                ? "translate-y-0 opacity-100"
                : "translate-y-4 opacity-0 pointer-events-none"
            }`}
          >
            <div className="px-6 py-2 rounded-2xl border-2 border-amber-400/50 bg-black/90 backdrop-blur-xl flex flex-col items-center shadow-2xl min-w-[140px]">
              <span className="text-[7px] text-amber-400 uppercase font-black tracking-widest">
                Solución
              </span>
              {/* normal-case y no `uppercase`: la solución ahora puede ser
                  "dim" o "aug", y en mayúsculas se leerían como siglas. Ver
                  lib/chordNames.ts. */}
              <span className="text-xs md:text-sm font-bold text-white normal-case italic">
                {getSolucionTexto()}
              </span>
            </div>
          </div>
        </div>

        {/* BOTONES DE RESPUESTA GRID */}
        <div
          className={`bg-black/40 p-4 md:p-8 rounded-[2rem] md:rounded-[3rem] border border-white/10 w-full backdrop-blur-md transition-all ${
            showFeedback ? "pointer-events-none" : ""
          }`}
        >
          <div className="grid grid-cols-2 gap-3 md:gap-4">
            {opcionesAcordes.map((nota) => (
              <button
                key={nota}
                disabled={userAnswers[step] !== null || !!showFeedback}
                onClick={() => handleAnswer(nota)}
                className={`py-4 md:py-6 rounded-xl border transition-all active:scale-95 shadow-sm ${getButtonStyle(nota)}`}
              >
                <span className="text-xs md:text-sm font-bold">{nota}</span>
              </button>
            ))}
          </div>
        </div>

        {/* PROGRESO Y CONTROLES */}
        <div className="w-full mt-5 md:mt-8 flex flex-col items-center gap-6">
          <div className="flex items-center justify-between w-full max-w-md gap-4">
            <button
              onClick={goBack}
              className={`p-3 bg-white/5 border border-white/10 text-white rounded-full transition-all ${step === 0 ? "opacity-0 pointer-events-none" : "opacity-100"}`}
            >
              <ArrowLeft size={20} />
            </button>

            <div className="flex flex-wrap justify-center gap-1 p-2 bg-black/20 rounded-2xl border border-white/5 max-w-[240px] md:max-w-none">
              {results.map((res, i) => (
                <div
                  key={i}
                  onClick={() => {
                    if (userAnswers[i] !== null) {
                      setIsReviewing(true);
                      setStep(i);
                    }
                  }}
                  className={`w-5 h-5 md:w-6 md:h-6 rounded-md border flex items-center justify-center text-[7px] font-black cursor-pointer transition-all ${
                    res === "correct"
                      ? "bg-green-500 text-white border-green-400"
                      : res === "wrong"
                        ? "bg-red-500 text-white border-red-400"
                        : i === step
                          ? "border-amber-400 bg-white/20 scale-110 shadow-[0_0_10px_rgba(251,191,36,0.4)]"
                          : "border-white/5 text-white/5"
                  }`}
                >
                  {i + 1}
                </div>
              ))}
            </div>

            <button
              onClick={goNext}
              className={`p-3 bg-amber-500 text-black rounded-full shadow-lg transition-all ${
                isReviewing || (userAnswers[step] !== null && !showFeedback)
                  ? "opacity-100"
                  : "opacity-0 pointer-events-none"
              }`}
            >
              <ArrowRight size={20} />
            </button>
          </div>
        </div>

        <footer className="mt-auto pb-4 pt-2 text-center text-slate-600 text-[8px] tracking-[0.6em] uppercase">
          © 2026 21st Century Music
        </footer>
      </div>

      {/* MODAL GAME OVER */}
      {gameOver && (
        <GameOverModal correct={correctCount} total={totalQuestions} />
      )}
      </div>
    </div>
  );
}
