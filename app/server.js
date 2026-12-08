const express = require('express');
const client = require('prom-client');
const app = express();
const PORT = 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const register = new client.Registry();
client.collectDefaultMetrics({ register });

const httpDuration = new client.Histogram({
  name: 'webmail_http_request_duration_seconds',
  help: 'Durée des requêtes HTTP en secondes',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 2]
});

const httpTotal = new client.Counter({
  name: 'webmail_http_requests_total',
  help: 'Nombre total de requêtes HTTP',
  labelNames: ['method', 'route', 'status_code']
});

register.registerMetric(httpDuration);
register.registerMetric(httpTotal);

let mails = [
  { id: 1, from: 'admin@webmail.local', to: 'user@webmail.local', subject: 'Bienvenue', body: 'Bonjour, ceci est votre boîte mail de test.' },
  { id: 2, from: 'alerte@soc.local', to: 'user@webmail.local', subject: 'Rappel sécurité', body: 'Vérifiez vos paramètres de sécurité.' }
];

app.use((req, res, next) => {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const duration = Number(process.hrtime.bigint() - start) / 1e9;
    const route = req.route ? req.route.path : req.path;
    httpDuration.observe({ method: req.method, route, status_code: res.statusCode }, duration);
    httpTotal.inc({ method: req.method, route, status_code: res.statusCode });
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      duration_sec: duration.toFixed(4)
    }));
  });
  next();
});

app.get('/health', (req, res) => res.status(200).json({ status: 'UP' }));

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

const escapeHtml = (str) => String(str)
  .replace(/&/g, '&')
  .replace(/</g, '<')
  .replace(/>/g, '>')
  .replace(/"/g, '"');
function renderWebmailPage({ q, rows, count }) {
  const safeQ = escapeHtml(q ?? '');
  const safeCount = Number.isFinite(Number(count)) ? Number(count) : 0;

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Webmail Sécurisé & Supervisé</title></head>
<body style="font-family:Arial,sans-serif;max-width:800px;margin:30px auto;">
  <h1>Webmail — AppSec & Observability</h1>
  <form method="GET" action="/">
    <input type="text" name="q" value="${safeQ}" placeholder="Rechercher un mail..." />
    <button type="submit">Rechercher</button>
    <a href="/">Réinitialiser</a>
  </form>
  <p>Résultat recherche : ${safeQ}</p>
  <h3>Envoyer un message</h3>
  <form method="POST" action="/send">
    <input type="text" name="to" placeholder="Destinataire" required />
    <input type="text" name="subject" placeholder="Objet" required />
    <input type="text" name="body" placeholder="Message" required />
    <button type="submit">Envoyer</button>
  </form>
  <h3>Boîte de réception (${safeCount})</h3>
  ${rows}
</body>
</html>`;
}
app.get('/', (req, res) => {
  const q = req.query.q || '';
  const filtered = mails.filter(m =>
    m.subject.toLowerCase().includes(q.toLowerCase()) ||
    m.body.toLowerCase().includes(q.toLowerCase())
  );

  const rows = filtered.map(m => `
    <div style="border:1px solid #ccc;padding:10px;margin:8px 0;">
      <b>De :</b> ${escapeHtml(m.from)} | <b>Objet :</b> ${escapeHtml(m.subject)}
      <p>${escapeHtml(m.body)}</p>
    </div>
  `).join('');

 res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(renderWebmailPage({ q, rows, count: filtered.length }));
});

app.post('/send', (req, res) => {
  const { to, subject, body } = req.body;
  mails.unshift({
    id: mails.length + 1,
    from: 'user@webmail.local',
    to: to || 'dest@webmail.local',
    subject: subject || '(Sans objet)',
    body: body || ''
  });
  res.redirect('/');
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(JSON.stringify({ timestamp: new Date().toISOString(), event: 'SERVER_STARTED', port: PORT }));
});
