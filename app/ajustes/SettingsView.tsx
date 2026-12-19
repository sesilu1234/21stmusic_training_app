"use client";

import { Settings } from "lucide-react";
import BarsAvatar from "@/app/components/BarsAvatar";
import { useHonorSetting } from "@/app/honor/HonorToggle";
import { useAnswerSoundEnabled } from "@/app/components/useAnswerSound";
import { HONOR_ENABLED, HONOR_MEDALS_VISIBLE } from "@/lib/site";

/**
 * Dos ajustes, en una sola tarjeta y en filas, como los ajustes de un móvil:
 * qué es a la izquierda, el interruptor a la derecha. Arriba, de quién es la
 * cuenta, con su avatar: que se vea que esto es tuyo y no una página suelta.
 */
export default function SettingsView({ who }: { who: string }) {
  const honor = useHonorSetting(who);
  const [soundOn, setSoundOn] = useAnswerSoundEnabled();

  return (
    <div className="mx-auto max-w-lg">
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/60 shadow-2xl backdrop-blur-md">
        <header className="flex items-center gap-4 border-b border-white/10 bg-white/[0.04] px-5 py-5">
          <span className="relative h-14 w-14 flex-shrink-0">
            <span className="block h-full w-full overflow-hidden rounded-full ring-2 ring-white/10">
              <BarsAvatar name={who} className="h-full w-full" />
            </span>
            <span className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full border border-white/15 bg-slate-800 text-amber-300">
              <Settings size={13} strokeWidth={2} />
            </span>
          </span>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-white md:text-2xl">Ajustes</h1>
            <p className="truncate text-sm text-white/60">{who}</p>
          </div>
        </header>

        <div className="divide-y divide-white/10">
          {HONOR_ENABLED && (
            <Row
              title="Salir en el cuadro de honor"
              text={
                HONOR_MEDALS_VISIBLE
                  ? "Muestra tu nombre y tus medallas en el cuadro, y tu puesto en el reto diario."
                  : "Muestra tu nombre y tu resultado en el ranking del reto diario."
              }
              on={honor.on}
              onToggle={honor.change}
              disabled={honor.on === null || honor.pending}
              error={honor.error}
            />
          )}

          <Row
            title="Sonido al corregir"
            text="Suena un aviso cada vez que contestas: uno si aciertas y otro si fallas."
            on={soundOn}
            onToggle={() => setSoundOn(!soundOn)}
          />
        </div>
      </div>
    </div>
  );
}

const Row = ({
  title,
  text,
  on,
  onToggle,
  disabled = false,
  error,
}: {
  title: string;
  text: string;
  /** null mientras llega el dato. */
  on: boolean | null;
  onToggle: () => void;
  disabled?: boolean;
  error?: string | null;
}) => (
  <div className="flex items-center gap-4 px-5 py-4">
    <div className="min-w-0 flex-1">
      <p className="text-[15px] font-semibold text-white">{title}</p>
      <p className="mt-1 text-[13px] leading-5 text-white/70">{text}</p>
      {error && <p className="mt-2 text-[13px] text-rose-300">{error}</p>}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={on === true}
      aria-label={title}
      onClick={onToggle}
      disabled={disabled}
      className={`relative h-7 w-12 flex-shrink-0 rounded-lg border transition-colors disabled:cursor-default ${
        on === null
          ? "border-white/10 bg-white/5"
          : on
            ? "border-emerald-400/60 bg-emerald-500"
            : "border-white/15 bg-white/15"
      }`}
    >
      {on !== null && (
        <span
          className={`absolute top-[3px] h-5 w-5 rounded-md bg-white shadow transition-[left] ${on ? "left-[23px]" : "left-[3px]"}`}
        />
      )}
    </button>
  </div>
);
