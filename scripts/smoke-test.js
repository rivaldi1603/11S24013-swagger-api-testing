'use strict';

const assert = require('node:assert/strict');

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:3000';
const TOKEN = process.env.API_TOKEN || 'praktikum-token-123';
const authHeaders = {
  Authorization: `Bearer ${TOKEN}`,
  'Content-Type': 'application/json'
};

async function request(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, options);
  const text = await response.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  return { response, body };
}

async function main() {
  console.log(`Menjalankan smoke test terhadap ${BASE_URL}`);

  let result = await request('/health');
  assert.equal(result.response.status, 200, 'Health check harus 200');
  assert.equal(result.body.status, 'ok', 'Health status harus ok');
  console.log('PASS - Health check');

  result = await request('/api/movies');
  assert.equal(result.response.status, 401, 'Tanpa token harus 401');
  console.log('PASS - Proteksi token menghasilkan 401');

  result = await request('/api/movies', { headers: authHeaders });
  assert.equal(result.response.status, 200, 'GET all harus 200');
  assert.ok(Array.isArray(result.body), 'GET all harus menghasilkan array');
  console.log('PASS - GET all movies');

  const newMovie = {
    title: 'The Matrix',
    director: 'The Wachowskis',
    genre: 'Science Fiction',
    releaseYear: 1999,
    rating: 8.7
  };
  result = await request('/api/movies', {
    method: 'POST', headers: authHeaders, body: JSON.stringify(newMovie)
  });
  assert.equal(result.response.status, 201, 'POST harus 201');
  assert.equal(result.body.title, newMovie.title, 'Title harus sesuai');
  assert.ok(typeof result.body.id === 'string', 'ID harus berupa string');
  const createdId = result.body.id;
  console.log('PASS - POST create movie');

  result = await request(`/api/movies/${createdId}`, { headers: authHeaders });
  assert.equal(result.response.status, 200, 'GET by ID harus 200');
  assert.equal(result.body.id, createdId, 'ID harus sama dengan data yang dibuat');
  console.log('PASS - GET movie by ID');

  const replacement = {
    title: 'The Matrix Reloaded',
    director: 'The Wachowskis',
    genre: 'Science Fiction',
    releaseYear: 2003,
    rating: 7.2
  };
  result = await request(`/api/movies/${createdId}`, {
    method: 'PUT', headers: authHeaders, body: JSON.stringify(replacement)
  });
  assert.equal(result.response.status, 200, 'PUT harus 200');
  assert.equal(result.body.title, replacement.title, 'PUT harus mengganti title');
  console.log('PASS - PUT update movie');

  result = await request(`/api/movies/${createdId}`, {
    method: 'PATCH', headers: authHeaders, body: JSON.stringify({ rating: 9.0 })
  });
  assert.equal(result.response.status, 200, 'PATCH harus 200');
  assert.equal(result.body.rating, 9.0, 'PATCH harus mengubah rating');
  assert.equal(result.body.title, replacement.title, 'PATCH tidak boleh menghapus title');
  console.log('PASS - PATCH partial update');

  result = await request('/api/movies', {
    method: 'POST', headers: authHeaders,
    body: JSON.stringify({ title: 'Invalid Movie' })
  });
  assert.equal(result.response.status, 400, 'Body tidak lengkap harus 400');
  console.log('PASS - Validasi request body menghasilkan 400');

  result = await request('/api/movies/ID-TIDAK-ADA', { headers: authHeaders });
  assert.equal(result.response.status, 404, 'ID yang tidak ada harus 404');
  console.log('PASS - ID tidak ditemukan menghasilkan 404');

  result = await request(`/api/movies/${createdId}`, {
    method: 'DELETE', headers: authHeaders
  });
  assert.equal(result.response.status, 200, 'DELETE harus 200');
  assert.equal(result.body.success, true, 'DELETE harus mengembalikan success true');
  console.log('PASS - DELETE movie');

  result = await request(`/api/movies/${createdId}`, { headers: authHeaders });
  assert.equal(result.response.status, 404, 'Data setelah dihapus harus 404');
  console.log('PASS - Verifikasi data sudah terhapus');

  console.log('\nSemua smoke test berhasil.');
}

main().catch((error) => {
  console.error('\nFAIL - API smoke test:', error.message);
  process.exitCode = 1;
});
