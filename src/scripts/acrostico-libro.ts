// Libro del Acróstico: muestra los versos aprobados y envía versos nuevos (quedan pendientes de moderación).
import { escucharAprobados, enviarVerso, PATRONES, LARGO_MAXIMO } from '../lib/acrostico';

const formulario = document.getElementById('acrosticForm') as HTMLFormElement;
const mensaje = document.getElementById('mensaje')!;
const contenedor = document.querySelector<HTMLElement>('.pages')!;
const anterior = document.querySelector<HTMLButtonElement>('.page-nav.prev')!;
const siguiente = document.querySelector<HTMLButtonElement>('.page-nav.next')!;
const actual = document.getElementById('current-page')!;
const total = document.getElementById('total-pages')!;

const portada = document.getElementById('page-0')!;
const paginaFinal = document.getElementById('page-final')!;
const paginaFormulario = document.getElementById('page-form')!;

const VERSOS_POR_PAGINA = 3;
let generadas: HTMLElement[] = [];
let paginaActual = 0;
let primeraCarga = true;

const todas = () => [portada, ...generadas, paginaFinal, paginaFormulario];

escucharAprobados(
  (lista) => {
    generadas.forEach((p) => p.remove());
    generadas = [];
    for (let i = 0; i < lista.length; i += VERSOS_POR_PAGINA) {
      const pagina = document.createElement('div');
      pagina.className = 'page poema';
      const contenido = document.createElement('div');
      contenido.className = 'page-content';
      for (const v of lista.slice(i, i + VERSOS_POR_PAGINA)) {
        const p = document.createElement('p');
        p.textContent = v.versoCompleto;
        contenido.appendChild(p);
      }
      const numero = document.createElement('div');
      numero.className = 'page-number';
      numero.textContent = String(i / VERSOS_POR_PAGINA + 1);
      pagina.append(contenido, numero);
      contenedor.insertBefore(pagina, paginaFinal);
      generadas.push(pagina);
    }
    total.textContent = String(todas().length);
    // Con #sumar (el QR de la proyección) se abre directamente el formulario
    if (primeraCarga && location.hash === '#sumar') {
      mostrar(todas().length - 1);
      document.getElementById('lineU')?.focus();
    } else {
      // Mantiene la página en la que estaba la persona
      mostrar(Math.min(paginaActual, todas().length - 1));
    }
    primeraCarga = false;
  },
  (error) => {
    console.error(error);
    mostrarMensaje('No se pudieron cargar los versos. Probá recargar la página.', 'error');
  },
);

formulario.addEventListener('submit', async (e) => {
  e.preventDefault();
  const valor = (id: string) => (document.getElementById(id) as HTMLInputElement).value.trim();
  const U = valor('lineU');
  const P = valor('lineP');
  const M = valor('lineM');

  const campos: [string, string, RegExp, string][] = [
    ['lineU', U, PATRONES.U, 'La palabra con U tiene que empezar con U mayúscula (o Ú).'],
    ['lineP', P, PATRONES.P, 'La palabra con P tiene que empezar con P mayúscula.'],
    ['lineM', M, PATRONES.M, 'La palabra con M tiene que empezar con M mayúscula.'],
  ];
  for (const [id, texto, patron, error] of campos) {
    const input = document.getElementById(id) as HTMLInputElement;
    const valido = patron.test(texto) && texto.length <= LARGO_MAXIMO;
    input.setAttribute('aria-invalid', String(!valido));
    if (!valido) {
      input.focus();
      return mostrarMensaje(error, 'error');
    }
  }

  const boton = formulario.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  boton.disabled = true;
  try {
    await enviarVerso(U, P, M);
    formulario.reset();
    mostrarMensaje('¡Gracias! Tu verso quedó en revisión y se sumará al poema cuando se apruebe.', 'success');
  } catch (error) {
    console.error(error);
    mostrarMensaje('No se pudo enviar el verso. Probá de nuevo en un momento.', 'error');
  } finally {
    boton.disabled = false;
  }
});

function mostrarMensaje(texto: string, tipo: 'success' | 'error') {
  mensaje.textContent = texto;
  mensaje.className = tipo;
}

function mostrar(indice: number) {
  todas().forEach((pagina, i) => {
    const activa = i === indice;
    pagina.classList.toggle('active', activa);
    pagina.setAttribute('aria-hidden', String(!activa));
    pagina.inert = !activa;
  });
  paginaActual = indice;
  actual.textContent = String(indice + 1);
  siguiente.disabled = indice >= todas().length - 1;
  anterior.disabled = indice <= 0;
}

anterior.addEventListener('click', () => {
  if (paginaActual > 0) mostrar(paginaActual - 1);
});
siguiente.addEventListener('click', () => {
  if (paginaActual < todas().length - 1) mostrar(paginaActual + 1);
});

// Flechas del teclado cuando el libro tiene el foco (no mientras se escribe en el formulario)
contenedor.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) return;
  if (e.key === 'ArrowRight') { siguiente.click(); e.preventDefault(); }
  else if (e.key === 'ArrowLeft') { anterior.click(); e.preventDefault(); }
});

mostrar(0);
