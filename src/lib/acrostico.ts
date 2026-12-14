// Datos del Acróstico (colección versosUPM). Las mismas reglas que valida firestore.rules.
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';

export const COLECCION = 'versosUPM';
export type Estado = 'pendiente' | 'aprobado' | 'rechazado';

export interface Verso {
  id: string;
  versoCompleto: string;
  estado?: Estado;
  fecha: Date | null;
}

export const versos = () => collection(db, COLECCION);

export function aVerso(id: string, data: Record<string, unknown>): Verso | null {
  const texto = data.versoCompleto;
  if (typeof texto !== 'string' || texto.trim() === '') return null; // documentos con la forma anterior
  const ts = data.timestamp as Timestamp | null | undefined;
  return {
    id,
    versoCompleto: texto,
    estado: data.estado as Estado | undefined,
    fecha: ts && typeof ts.toDate === 'function' ? ts.toDate() : null,
  };
}

export const porFecha = (a: Verso, b: Verso) =>
  (a.fecha?.getTime() ?? Infinity) - (b.fecha?.getTime() ?? Infinity);

/** Escucha solo los versos aprobados, ordenados del más viejo al más nuevo.
 *  Se ordena en el navegador para no necesitar un índice compuesto en Firestore. */
export function escucharAprobados(alCambiar: (v: Verso[]) => void, alFallar?: (e: Error) => void) {
  const q = query(versos(), where('estado', '==', 'aprobado'));
  return onSnapshot(
    q,
    (snap) => {
      const lista: Verso[] = [];
      snap.forEach((d) => {
        const v = aVerso(d.id, d.data());
        if (v) lista.push(v);
      });
      alCambiar(lista.sort(porFecha));
    },
    alFallar,
  );
}

export const PATRONES = { U: /^[UÚ]/, P: /^P/, M: /^M/ } as const;
export const LARGO_MAXIMO = 120;

export async function enviarVerso(U: string, P: string, M: string) {
  return addDoc(versos(), {
    versoCompleto: `${U} ${P} ${M}`,
    palabras: { U, P, M },
    timestamp: serverTimestamp(),
    estado: 'pendiente',
  });
}
