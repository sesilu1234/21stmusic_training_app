"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileCheck2, LogIn, LogOut, Palette, Settings, Trophy, Users } from "lucide-react";
import BarsAvatar from "./BarsAvatar";
import ThemeToggle from "./ThemeToggle";
import { logout } from "@/app/actions";
import { canSeeAlumnario, canSeeMuestrario, roleLabel } from "@/lib/roles";
import { HONOR_ENABLED } from "@/lib/site";
import type { StudentRole } from "@/lib/students";

/**
 * Esquina derecha de la cabecera. Con sesión: el avatar del alumno, que abre
 * un desplegable con el tema y el cerrar sesión. Sin sesión: un botón de entrar
 * y el tema suelto, porque entrar es opcional y no queremos dar la impresión de
 * que la app está cerrada.
 *
 * Aquí es donde salen las páginas internas —el alumnario y el muestrario— y
 * solo para quien puede abrirlas. Enseñar un enlace que luego contesta "no
 * existe" es peor que no enseñarlo, así que el menú y las páginas preguntan lo
 * mismo a `lib/roles`.
 *
 * `role` llega del servidor, del alumno de la sesión. No se decide nada aquí
 * con ello: esto solo dibuja. Quien de verdad cierra la puerta es cada página,
 * que vuelve a mirar el rol en el servidor.
 */
export default function UserMenu({
  displayName,
  role,
}: {
  displayName?: string | null;
  role?: StudentRole;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // Al navegar, el menú se cierra. Se ajusta durante el render en vez de con
  // un efecto: así no hay un frame con el menú abierto en la página nueva.
  const [lastPathname, setLastPathname] = useState(pathname);
  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    setIsOpen(false);
  }

  useEffect(() => {
    if (!isOpen) return;

    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  if (!displayName) {
    return (
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <Link
          href={`/login?next=${encodeURIComponent(pathname)}`}
          className="flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/10 px-3 py-2 text-[10px] font-black uppercase tracking-wider text-amber-200 transition hover:border-amber-300/60 hover:bg-amber-400/20 hover:text-white"
        >
          <LogIn size={13} strokeWidth={2} />
          <span className="hidden sm:inline">Entrar</span>
        </Link>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Cuenta de ${displayName}`}
        // Sin aro ni halo: el dibujo ya tiene su propio fondo y cualquier
        // marco alrededor lo convertía en una medalla. Lo único que hace al
        // pasar por encima es crecer, y se queda algo crecido mientras el
        // menú está abierto.
        className={`group relative grid h-10 w-10 place-items-center rounded-full transition-transform duration-200 ease-out hover:scale-110 active:scale-95 ${
          isOpen ? "scale-105" : ""
        }`}
      >
        {/* El dibujo llena el hueco entero: la baldosa ya trae su propio
            fondo, así que se recorta en redondo y hace de avatar.

            La sombra va aquí y no en el SVG porque el `overflow-hidden` de
            este mismo span se comería un `drop-shadow` de dentro. Como el
            recorte es un círculo, un `box-shadow` normal lo sigue exacto. */}
        <span className="grid h-full w-full place-items-center overflow-hidden rounded-full shadow-[0_2px_8px_rgba(0,0,0,0.55)]">
          <BarsAvatar name={displayName} className="h-full w-full" />
        </span>
      </button>

      {isOpen && (
        <div
          role="menu"
          // Gris pizarra un punto más claro que la barra de arriba, y no casi
          // negro: así se separa de ella sin meter un color propio (el morado
          // de la versión anterior chocaba con la foto, sobre todo en claro).
          className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-60 overflow-hidden rounded-2xl border border-white/15 bg-slate-800/90 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl"
        >
          <div className="flex items-center gap-3 px-2.5 pb-3 pt-2">
            <span className="h-9 w-9 flex-shrink-0 overflow-hidden rounded-full ring-2 ring-white/10">
              <BarsAvatar name={displayName} className="h-full w-full" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold leading-tight text-white">{displayName}</span>
              <span className="mt-0.5 block truncate text-[11px] leading-tight text-amber-300/90">
                {role ? roleLabel(role) : "Alumno de la escuela"}
              </span>
            </span>
          </div>

          {/* Exámenes: cualquiera con sesión los crea y los hace, no hay
              roles. Aquí estaba "Mis notas": se quitó, porque unos apuntes
              guardados en la cuenta podían leerse como meterse en lo privado
              del alumno. */}
          <MenuSection>
            <MenuLink href="/examenes" Icon={FileCheck2} pathname={pathname}>Exámenes</MenuLink>
            {HONOR_ENABLED && (
              <MenuLink href="/honor" Icon={Trophy} pathname={pathname}>Cuadro de honor</MenuLink>
            )}
            {/* Salir o no en el cuadro y el sonido de corrección van en
                /ajustes: el menú se quedaba corto para tanto interruptor. */}
            <MenuLink href="/ajustes" Icon={Settings} pathname={pathname}>Ajustes</MenuLink>
          </MenuSection>

          {(canSeeAlumnario(role) || canSeeMuestrario(role)) && (
            <MenuSection label="Profesorado">
              {canSeeAlumnario(role) && (
                <MenuLink href="/alumnario" Icon={Users} pathname={pathname}>Alumnario</MenuLink>
              )}
              {canSeeMuestrario(role) && (
                <MenuLink href="/muestrario" Icon={Palette} pathname={pathname}>Muestrario</MenuLink>
              )}
            </MenuSection>
          )}

          <div className="mt-0.5 flex items-center justify-between gap-2 border-t border-white/10 px-1 pt-1.5">
            <ThemeToggle compact />
            <form action={logout}>
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white/60 transition hover:bg-rose-500/15 hover:text-rose-200"
              >
                <LogOut size={14} strokeWidth={1.9} />
                Cerrar sesión
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const MenuSection = ({ label, children }: { label?: string; children: React.ReactNode }) => (
  <div className="border-t border-white/10 py-1">
    {label && <p className="px-2.5 pb-0.5 pt-1.5 text-[11px] font-semibold text-white/40">{label}</p>}
    {children}
  </div>
);

const MenuLink = ({
  href,
  Icon,
  pathname,
  children,
}: {
  href: string;
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  /** La página en la que se está: esa opción sale marcada. */
  pathname: string;
  children: React.ReactNode;
}) => {
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      role="menuitem"
      aria-current={active ? "page" : undefined}
      className={`group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-semibold transition ${
        active ? "bg-white/10 text-white" : "text-white/75 hover:bg-white/[0.07] hover:text-white"
      }`}
    >
      <Icon
        size={16}
        strokeWidth={1.9}
        className={`flex-shrink-0 transition-colors ${
          active ? "text-amber-300" : "text-white/45 group-hover:text-amber-300"
        }`}
      />
      <span className="flex-1">{children}</span>
      {active && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-amber-300" />}
    </Link>
  );
};
