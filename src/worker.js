// RedacPol: puerta de acceso. Solo entra quien tiene un enlace personal (…/?k=CLAVE).
// Aquí solo se guardan las huellas SHA-256 de las claves, nunca las claves.
// Para quitar el acceso a alguien, borra su línea y publica.
const KEYS = {
 "1e8e53bd063d870d5779705e383a740f58c17c26ce0948493f2d2acf5db8d518": "Alejandro",
 "dba3379116925f6e90347263c8b2975e1b79aac2e86dda0a0055aeabebe98726": "Compañero 1",
 "5aafcd1ec1e9a9a124fa5bbb651ee0889ce0ed20e4874aa8f1ee9377ae5b8d4e": "Compañero 2"
};
const PUBLICO = /^\/(sw\.js|manifest\.webmanifest|icon-192\.png|icon-512\.png|icon-maskable-512\.png|apple-touch-icon\.png|favicon\.ico)$/;
async function huella(t) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}
const PUERTA = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RedacPol</title>
<style>body{font-family:system-ui,sans-serif;background:#eef3fd;color:#14213d;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:24px;box-sizing:border-box}div{background:#fff;border-radius:16px;padding:28px 24px;max-width:380px;box-shadow:0 6px 24px rgba(31,69,214,.12);text-align:center}h1{font-size:22px;margin:0 0 10px;color:#1f45d6}p{font-size:16px;line-height:1.5;margin:0}</style></head>
<body><div><h1>⚡ RedacPol</h1><p>Versión en pruebas con acceso personal.<br><br>Para entrar, abre el enlace personal que te han enviado.</p></div></body></html>`;
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (PUBLICO.test(url.pathname)) return env.ASSETS.fetch(req);
    const k = url.searchParams.get("k");
    if (k && KEYS[await huella(k)]) {
      return new Response(null, { status: 302, headers: {
        "Location": "/",
        "Set-Cookie": `rp=${k}; Max-Age=34000000; Path=/; Secure; HttpOnly; SameSite=Lax`,
        "Cache-Control": "no-store" } });
    }
    const c = (req.headers.get("Cookie") || "").match(/(?:^|;\s*)rp=([^;]+)/);
    if (c && KEYS[await huella(c[1])]) return env.ASSETS.fetch(req);
    return new Response(PUERTA, { status: 403, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
  }
};
