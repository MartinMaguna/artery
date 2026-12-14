import {
  db,
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp
} from './firebase-config.js';

const acrosticForm = document.getElementById('acrosticForm');
const mensajeElement = document.getElementById('mensaje');
const pagesContainer = document.querySelector('.pages');
const prevBtn = document.querySelector('.page-nav.prev');
const nextBtn = document.querySelector('.page-nav.next');
const currentPageSpan = document.getElementById('current-page');
const totalPagesSpan = document.getElementById('total-pages');

let versosColaborativos = [];
let paginasGeneradas = [];
let currentPage = 0;
const versosPorPagina = 3;

const portada = document.getElementById('page-0');
const formPage = document.getElementById('page-form');
const finalPage = document.getElementById('page-final');

const todasLasPaginasEstaticas = [portada, finalPage, formPage];

// 🔄 Escucha los cambios en tiempo real desde Firestore
const q = query(collection(db, 'versosUPM'), orderBy('timestamp', 'asc'));
onSnapshot(q, (snapshot) => {
  versosColaborativos = [];
  snapshot.forEach((doc) => {
    const data = doc.data();
    const versoCompleto = data.versoCompleto;
    if (typeof versoCompleto === 'string' && versoCompleto.trim() !== '') {
      versosColaborativos.push(versoCompleto);
    }
  });
  generarPaginasPoema();
  // Mantiene la página en la que estaba la persona (antes volvía siempre a la portada)
  const total = 1 + paginasGeneradas.length + 2;
  mostrarPagina(Math.min(currentPage, total - 1));
});

// ➕ Enviar nuevos versos como un solo documento
acrosticForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const lineU = document.getElementById('lineU').value.trim();
  const lineP = document.getElementById('lineP').value.trim();
  const lineM = document.getElementById('lineM').value.trim();

  // Permitir solo U o Ú mayúscula
  // Las mismas reglas que valida Firestore (firestore.rules)
  const campos = [
    ['lineU', lineU, /^[UÚ]/, 'La palabra con U tiene que empezar con U mayúscula (o Ú).'],
    ['lineP', lineP, /^P/, 'La palabra con P tiene que empezar con P mayúscula.'],
    ['lineM', lineM, /^M/, 'La palabra con M tiene que empezar con M mayúscula.'],
  ];
  for (const [id, valor, patron, error] of campos) {
    const input = document.getElementById(id);
    const valido = patron.test(valor) && valor.length <= 120;
    input.setAttribute('aria-invalid', String(!valido));
    if (!valido) {
      input.focus();
      return mostrarMensaje(error, 'error');
    }
  }

  const versoCompleto = `${lineU} ${lineP} ${lineM}`;

  try {
    await addDoc(collection(db, 'versosUPM'), {
      versoCompleto: versoCompleto,
      palabras: { U: lineU, P: lineP, M: lineM },
      timestamp: serverTimestamp()
    });

    acrosticForm.reset();
    mostrarMensaje('¡Gracias! Tu verso ya es parte del poema.', 'success');
  } catch (error) {
    console.error(error);
    mostrarMensaje('Error al guardar los versos. Inténtalo de nuevo.', 'error');
  }
});

function mostrarMensaje(texto, tipo) {
  mensajeElement.textContent = texto;
  mensajeElement.className = tipo;
  // El mensaje queda visible hasta el próximo envío (antes desaparecía a los 4 segundos)
}

// 🧱 Generar páginas dinámicamente
function generarPaginasPoema() {
  // Eliminar páginas generadas previamente
  paginasGeneradas.forEach(p => p.remove());
  paginasGeneradas = [];

  for (let i = 0; i < versosColaborativos.length; i += versosPorPagina) {
    const page = document.createElement('div');
    page.className = 'page poema';
    page.setAttribute('aria-hidden', 'true');
    const pageContent = document.createElement('div');
    pageContent.className = 'page-content';

    versosColaborativos.slice(i, i + versosPorPagina).forEach(verso => {
      const p = document.createElement('p');
      p.textContent = verso;
      pageContent.appendChild(p);
    });

    const pageNumber = document.createElement('div');
    pageNumber.className = 'page-number';
    pageNumber.textContent = Math.floor(i / versosPorPagina) + 1;

    page.appendChild(pageContent);
    page.appendChild(pageNumber);

    // Insertar antes de la página final
    pagesContainer.insertBefore(page, finalPage);
    paginasGeneradas.push(page);
  }

  // Total de páginas: portada (1) + dinámicas + final (1) + formulario (1)
  const total = 1 + paginasGeneradas.length + 2;
  totalPagesSpan.textContent = total;
}

// 🧭 Mostrar página activa por índice
function mostrarPagina(idx) {
  const allPages = [portada, ...paginasGeneradas, finalPage, formPage];

  allPages.forEach((page, i) => {
    if (i === idx) {
      page.classList.add('active');
      page.setAttribute('aria-hidden', 'false');
      page.inert = false;
    } else {
      page.classList.remove('active');
      page.setAttribute('aria-hidden', 'true');
      page.inert = true;
    }
  });

  currentPage = idx;
  currentPageSpan.textContent = idx + 1;
  nextBtn.disabled = currentPage >= allPages.length - 1;
  prevBtn.disabled = currentPage <= 0;
}

// ⬅️➡️ Navegación
prevBtn.addEventListener('click', () => {
  if (currentPage > 0) mostrarPagina(currentPage - 1);
});

nextBtn.addEventListener('click', () => {
  const total = 1 + paginasGeneradas.length + 2;
  if (currentPage < total - 1) mostrarPagina(currentPage + 1);
});

// ⌨️ Flechas del teclado cuando el libro tiene el foco (no mientras se escribe en el formulario)
pagesContainer.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) return;
  if (e.key === 'ArrowRight') { nextBtn.click(); e.preventDefault(); }
  else if (e.key === 'ArrowLeft') { prevBtn.click(); e.preventDefault(); }
});
