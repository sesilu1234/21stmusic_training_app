import type { Metadata } from "next";
import AppShell from "../components/AppShell";
import StudentsOnlyGate from "../components/StudentsOnlyGate";
import SettingsView from "./SettingsView";
import { PRIVADO } from "@/lib/seo";
import { currentStudent } from "@/lib/session";

/**
 * Ajustes de la cuenta y del aparato. Se abre desde el menú de usuario.
 *
 * Dos clases de ajuste, guardados en sitios distintos a propósito:
 *  - Salir en el cuadro de honor: de la cuenta, en la base de datos (lo leen
 *    los demás alumnos, así que tiene que valer en cualquier aparato).
 *  - Sonido de corrección: del aparato, en el navegador.
 */
export const metadata: Metadata = { title: "Ajustes", robots: PRIVADO };

export const dynamic = "force-dynamic";

export default async function AjustesPage() {
  const student = await currentStudent();

  if (!student) {
    return (
      <StudentsOnlyGate
        intro="Los ajustes son para los alumnos de 21st Century Music."
        backLabel="Volver a los juegos"
        loginNext="/ajustes"
      >
        <></>
      </StudentsOnlyGate>
    );
  }

  return (
    <AppShell displayName={student.displayName} role={student.role}>
      <SettingsView who={student.displayName} />
    </AppShell>
  );
}
