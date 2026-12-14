// Configuración única de Firebase para todo el sitio (proyecto arteria-62901).
// Estos datos son públicos por diseño: los protege firestore.rules, no el secreto.
// Si se agrega otra obra participativa, importar desde acá y no repetir la configuración.
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const configuracion = {
  apiKey: 'AIzaSyDRUNxt9m8NoEzQJLyb9CF5F7oOgB5JyG8',
  authDomain: 'arteria-62901.firebaseapp.com',
  projectId: 'arteria-62901',
  storageBucket: 'arteria-62901.appspot.com',
  messagingSenderId: '530161523000',
  appId: '1:530161523000:web:7b8e3315564be4abdfc9cd',
};

export const app = getApps().length ? getApp() : initializeApp(configuracion);
export const db = getFirestore(app);
