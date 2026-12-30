// Entrar con Google pidiendo lo mínimo: el alcance es solo `openid`, sin nombre, correo ni contactos.
// De la respuesta se usa nada más que `sub`, el número con que Google identifica la cuenta para este juego, y se guarda su hash.
import { randomBytes, createHash } from 'node:crypto';

const IDA = 'https://accounts.google.com/o/oauth2/v2/auth', CANJE = 'https://oauth2.googleapis.com/token';
const sha = (t, f = 'hex') => createHash('sha256').update(t).digest(f), azar = () => randomBytes(32).toString('base64url');

// pedir: el fetch que canjea el código (los tests ponen uno falso).
export function crearGoogle({ cliente, secreto, direccion, pedir = fetch }) {
  const vuelta = new URL('/entrar/google/vuelta', direccion).href;
  return {
    // Los secretos de la ida quedan en una galleta del navegador que empezó: nadie puede terminar el ingreso de otro.
    ida() {
      const estado = azar(), prueba = azar();
      const q = new URLSearchParams({ client_id: cliente, redirect_uri: vuelta, response_type: 'code', scope: 'openid', state: estado, nonce: sha(prueba + 'n'), code_challenge: sha(prueba, 'base64url'), code_challenge_method: 'S256', prompt: 'select_account' });
      return { url: `${IDA}?${q}`, galleta: `${estado}.${prueba}` };
    },
    async cuenta({ galleta, estado, codigo }) { // devuelve cómo se guarda esa cuenta en ludus.clave
      const [e, prueba] = (galleta ?? '').split('.'); if (!prueba || !codigo || e !== estado) throw new Error('la vuelta no corresponde a la ida');
      const r = await pedir(CANJE, { method: 'POST', body: new URLSearchParams({ code: codigo, client_id: cliente, client_secret: secreto, redirect_uri: vuelta, grant_type: 'authorization_code', code_verifier: prueba }), signal: AbortSignal.timeout(10000) });
      if (!r.ok) throw new Error(`Google respondió ${r.status}`);
      // Viene directo de Google por HTTPS: no hace falta verificar la firma, sí para quién es y si sigue vigente.
      const t = JSON.parse(Buffer.from((await r.json()).id_token.split('.')[1], 'base64url'));
      if (!['https://accounts.google.com', 'accounts.google.com'].includes(t.iss) || t.aud !== cliente || !(t.exp * 1000 > Date.now()) || t.nonce !== sha(prueba + 'n') || !t.sub) throw new Error('la respuesta de Google no es válida');
      return 'google:' + sha(String(t.sub));
    },
  };
}
