import http from 'node:http';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 4173);
const maxBodyBytes = 12_000;
const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const supabaseKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBodyBytes) throw new Error('body_too_large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

async function insertRow(table, row) {
  if (!supabaseUrl || !supabaseKey) throw new Error('database_not_configured');
  const response = await fetch(`${supabaseUrl}/rest/v1/${table}`, {
    method: 'POST',
    headers: {
      apikey: supabaseKey,
      authorization: `Bearer ${supabaseKey}`,
      'content-type': 'application/json',
      prefer: 'return=representation'
    },
    body: JSON.stringify(row),
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) {
    const errorText = await response.text();
    console.error(`Database insert failed (${table}): ${response.status} ${errorText.slice(0, 500)}`);
    throw new Error('database_write_failed');
  }
  const rows = await response.json();
  return rows[0];
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'x-content-type-options': 'nosniff' });
    return createReadStream(path.join(root, 'index.html')).pipe(res);
  }
  if (req.method === 'GET' && url.pathname === '/healthz') return sendJson(res, 200, { ok: true });
  if (req.method === 'POST' && (url.pathname === '/api/reports' || url.pathname === '/api/reservations')) {
    try {
      const data = await readJson(req);
      let table, row;
      if (url.pathname === '/api/reports') {
        row = {
          issue_type: String(data.type || '').trim().slice(0, 100),
          place: String(data.place || '').trim().slice(0, 180),
          details: String(data.details || '').trim().slice(0, 3000)
        };
        table = 'reports';
        if (!row.issue_type || !row.place || !row.details) return sendJson(res, 400, { error: 'Please include an issue type, place, and description.' });
      } else {
        row = {
          station_id: Number(data.stationId),
          station_name: String(data.stationName || '').trim().slice(0, 180),
          station_type: String(data.type || '').trim().slice(0, 40)
        };
        table = 'reservation_requests';
        if (!Number.isInteger(row.station_id) || !row.station_name || !['Parking', 'Charging'].includes(row.station_type)) return sendJson(res, 400, { error: 'Invalid reservation request.' });
      }
      const saved = await insertRow(table, row);
      return sendJson(res, 201, { id: saved.id, createdAt: saved.created_at });
    } catch (error) {
      if (error.message === 'body_too_large') return sendJson(res, 413, { error: 'Request is too large.' });
      if (error instanceof SyntaxError) return sendJson(res, 400, { error: 'Invalid JSON.' });
      if (error.message === 'database_not_configured') return sendJson(res, 503, { error: 'The shared database has not been configured yet.' });
      return sendJson(res, 503, { error: 'Could not save this request. Please try again.' });
    }
  }
  res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});

server.listen(port, '0.0.0.0', () => console.log(`Alloy is available on port ${port}`));
