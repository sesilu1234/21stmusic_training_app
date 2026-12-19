"use client";
import { useState, useEffect, useMemo } from "react";
import GameChrome from "@/app/components/GameChrome";
import { barajar } from "@/lib/barajar";
import { ROUND_LENGTH } from "@/lib/roundLength";
import { modes_images } from "./modes_images";
import { CheckCircle2, XCircle, ArrowLeft, ArrowRight } from "lucide-react";
import GameOverModal from "@/app/components/GameOverModal";
import { useAbandono } from "@/app/components/useAbandono";
import { useAnswerSound } from "@/app/components/useAnswerSound";
import LoadingBars from "@/app/components/LoadingBars";
import Backdrop from "@/app/components/Backdrop";

export default function ChordsGame() {

  const opcionesModos = [
    "Jónico",
    "Dórico",
    "Frigio",
    "Lidio",
    "Mixolidio",
    "Eólico",
    "Locrio",
  ];

  // label del botón → answer key en modes_images
  const mapping: Record<string, string> = {
    Jónico: "Jonico",
    Dórico: "Dorico",
    Frigio: "Frigio",
    Lidio: "Lidio",
    Mixolidio: "Mixo",
    Eólico: "Eolico",
    Locrio: "Locrio",
  };

  // answer key → label del botón
  const reverseMapping: Record<string, string> = {
    Jonico: "Jónico",
    Dorico: "Dórico",
    Frigio: "Frigio",
    Lidio: "Lidio",
    Mixo: "Mixolidio",
    Eolico: "Eólico",
    Locrio: "Locrio",
  };

  const [quizList, setQuizList] = useState<typeof modes_images>([]);
  const [isMounted, setIsMounted] = useState(false);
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
    const shuffled = barajar(modes_images)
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
        img.src = `/assets/modos_griegos/${q.image}`;
      });
    }
  }, [quizList]);

  useEffect(() => {
    if (currentQuestion) {
      setIsImageLoading(true);
      const img = new Image();
      img.src = `/assets/modos_griegos/${currentQuestion.image}`;
      if (img.complete) setIsImageLoading(false);
      img.onload = () => setIsImageLoading(false);
    }
  }, [step, currentQuestion?.image]);

  const progresoMaximo = useMemo(() => {
    const firstEmpty = userAnswers.indexOf(null);
    return firstEmpty === -1 ? quizList.length : firstEmpty;
  }, [userAnswers, quizList]);

  if (!isMounted || !currentQuestion)
    return <div className="min-h-dvh bg-slate-900" />;

  // Respuesta correcta expresada como label de botón ("Jónico", "Mixolidio"...)
  const correctOption = reverseMapping[currentQuestion.answer] || "";

  const getButtonStyle = (nota: string) => {
    const isAnswered = userAnswers[step] !== null;
    const isThisCorrect = nota === correctOption;
    const isThisSelected = nota === userAnswers[step];

    if (showFeedback) {
      if (isThisCorrect)
        return "bg-green-500/30 border-green-400 text-white scale-[1.02]";
      if (isThisSelected && showFeedback === "wrong")
        return "bg-red-500/30 border-red-400 text-white";
      return "opacity-30 border-white/10 bg-white/5 text-white";
    }

    if (isReviewing && isAnswered) {
      if (isThisCorrect) return "bg-green-500/30 border-green-400 text-white";
      if (isThisSelected && results[step] === "wrong")
        return "bg-red-500/20 border-red-400/60 text-white";
      return "opacity-30 border-white/10 bg-white/5 text-white";
    }

    return "border-white/10 bg-white/5 text-white hover:bg-amber-500 hover:text-black";
  };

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

  return (
    <div className="relative min-h-dvh flex flex-col font-sans overflow-x-hidden text-white">
      <Backdrop />

      <div className="relative z-10 min-h-dvh flex flex-col">
      <GameChrome>
        ¿Qué{" "}
        <span className="text-black mx-1 drop-shadow-[0_1.2px_1.2px_rgba(255,255,255,0.8)]">
        MODO
        </span>{" "}
        es?
      </GameChrome>

      <div className="flex-1 flex flex-col items-center justify-center px-4 pb-4 pt-4 md:px-6 md:pb-6 md:pt-6 z-10 w-full max-w-5xl mx-auto">
        {/* TITULO */}

        {/* CARTA DE PREGUNTA */}
        <div className="relative flex flex-col items-center w-full max-w-xl md:max-w-3xl mb-9 md:mb-8">
          {/* Alto fijo a propósito, en los dos tamaños. Era `md:h-full`, que
              dentro de este flex sin altura de referencia significa "lo que
              mida la imagen": al pasar de pregunta la nueva imagen todavía no
              ha cargado, la caja se quedaba sin contenido y colapsaba, y toda
              la página daba un salto con los botones de respuesta debajo. Las
              partituras de los modos van de 2.7:1 a 5.7:1 de proporción, así
              que tampoco vale un `aspect-ratio`: sería la misma caja bailando
              de tamaño. Caja fija y `object-contain` dentro. */}
          <div
            className={`bg-white p-2 md:p-2  rounded-[1.5rem] md:rounded-[2rem] shadow-2xl w-full h-44 md:h-64 flex items-center justify-center border-4 relative overflow-hidden transition-all duration-300 ${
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
              src={`/assets/modos_griegos/${currentQuestion.image}`}
              alt="Modo"
              className={`max-h-full max-w-full object-contain transition-all duration-300 ${isImageLoading ? "opacity-0" : "opacity-100"}`}
            />
          </div>

          {/* SOLUCIÓN BADGE */}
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
              <span className="text-xs md:text-sm font-bold text-white uppercase italic">
                {getSolucionTexto()}
              </span>
            </div>
          </div>
        </div>

        {/* GRID DE BOTONES */}
        <div
          className={`bg-black/40 p-2.5 md:p-3 rounded-[1.5rem] border border-white/10 w-full backdrop-blur-md transition-all ${
            showFeedback ? "pointer-events-none" : ""
          } ${
            userAnswers[step] !== null && !showFeedback
              ? "opacity-40 pointer-events-none"
              : ""
          }`}
        >
          {/* En el móvil, dos columnas con Jónico a lo ancho; en pantalla ancha,
              los siete en una fila. */}
          <div className="grid grid-cols-2 gap-2 md:grid-cols-7">
            {/* Jónico ocupa toda la fila (en el móvil) */}
            <button
              disabled={userAnswers[step] !== null || !!showFeedback}
              onClick={() => handleAnswer("Jónico")}
              className={`col-span-2 md:col-span-1 py-2.5 md:py-3 rounded-xl border transition-all active:scale-95 shadow-sm ${getButtonStyle("Jónico")}`}
            >
              <span className="text-xs md:text-sm font-bold">Jónico</span>
            </button>

            {/* Los otros 6 en 2 columnas */}
            {opcionesModos.slice(1).map((nota) => (
              <button
                key={nota}
                disabled={userAnswers[step] !== null || !!showFeedback}
                onClick={() => handleAnswer(nota)}
                className={`py-2.5 md:py-3 rounded-xl border transition-all active:scale-95 shadow-sm ${getButtonStyle(nota)}`}
              >
                <span className="text-xs md:text-sm font-bold">{nota}</span>
              </button>
            ))}
          </div>
        </div>

        {/* NAVEGACIÓN Y PROGRESO */}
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

      {/* MODAL FINAL */}
      {gameOver && (
        <GameOverModal correct={results.filter((r) => r === "correct").length} total={results.length} />
      )}
      </div>
    </div>
  );
}
