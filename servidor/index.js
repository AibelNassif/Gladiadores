import { mkdirSync } from 'node:fs';
import { crearJuego } from './juego.js';
import { crearServidor } from './web.js';
import { crearGoogle } from './google.js';

const { PUERTO = 3000, DATOS = 'datos', HORA = '21:00', ZONA = 'America/Argentina/Buenos_Aires', HTTPS, GOOGLE_CLIENTE, GOOGLE_SECRETO, DIRECCION, IP_REAL = '' } = process.env;
if (GOOGLE_CLIENTE && !(GOOGLE_SECRETO && DIRECCION)) throw new Error('Para entrar con Google hacen falta GOOGLE_CLIENTE, GOOGLE_SECRETO y DIRECCION.');
const google = GOOGLE_CLIENTE ? crearGoogle({ cliente: GOOGLE_CLIENTE, secreto: GOOGLE_SECRETO, direccion: DIRECCION }) : null; // sin esto, se entra con nombre y clave
if (!/^([01]\d|2[0-2]):[0-5]\d$/.test(HORA)) throw new Error('HORA va como 21:00, y no más tarde de 22:59 para que entren todas las peleas del día.');
mkdirSync(DATOS, { recursive: true });
// Los ludus de un elemento empiezan un mundo nuevo. Las bases anteriores (juego.db y mundo2.db) quedan intactas, sin usar.
const juego = crearJuego({ ruta: `${DATOS}/mundo3.db`, hora: HORA, zona: ZONA }); juego.iniciar();
const latir = () => { try { juego.latido(); } catch (e) { console.error('Falló el latido', e); } }; latir(); setInterval(latir, 1000);
crearServidor(juego, { https: HTTPS === '1', google, ipReal: IP_REAL.toLowerCase() }).listen(PUERTO, () => console.log(`Gladiadores en http://localhost:${PUERTO} · peleas a las ${HORA} (${ZONA})`));
