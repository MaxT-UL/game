// Kleiner Zwischenserver für Pl@ntNet als Cloudflare Worker (kostenlos bis 100.000 Anfragen am Tag).
// Er verwahrt den API-Schlüssel geheim und reicht nur Anfragen von deiner Spieladresse an Pl@ntNet weiter.
// Einstellungen im Worker (Settings → Variables):
//   PLANTNET_KEY     dein Pl@ntNet-API-Schlüssel (als „Secret“ anlegen)
//   ALLOWED_ORIGINS  Adresse(n) des Spiels, mit Komma getrennt, z. B. https://deinname.github.io
export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    const ok = allowed.includes(origin);
    const cors = { 'Access-Control-Allow-Origin': ok ? origin : 'null', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Vary': 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (!ok) return new Response('Diese Adresse darf den Server nicht benutzen.', { status: 403, headers: cors });

    // nur die zwei Wege, die das Spiel braucht
    const url = new URL(req.url);
    if (!/^\/(identify\/[a-z0-9-]+|projects)$/.test(url.pathname)) return new Response('Nicht gefunden', { status: 404, headers: cors });
    url.searchParams.delete('api-key');
    url.searchParams.set('api-key', env.PLANTNET_KEY);

    const r = await fetch('https://my-api.plantnet.org/v2' + url.pathname + url.search, {
      method: req.method,
      body: req.method === 'POST' ? req.body : undefined,
      headers: req.method === 'POST' ? { 'Content-Type': req.headers.get('Content-Type') || '' } : {}
    });
    return new Response(await r.arrayBuffer(), { status: r.status, headers: { ...cors, 'Content-Type': r.headers.get('Content-Type') || 'application/json' } });
  }
};
