'use strict';

const express = require('express');
const swaggerUi = require('swagger-ui-express');
const yaml = require('js-yaml');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const API_TOKEN = process.env.API_TOKEN || 'praktikum-token-123';
const openapiPath = path.join(__dirname, 'openapi.yaml');
const openapiSpec = yaml.load(fs.readFileSync(openapiPath, 'utf8'));

app.use(express.json());

// Data awal untuk latihan. Data tersimpan di memori dan akan kembali seperti semula
// ketika server dihentikan lalu dijalankan ulang.
let movies = [
  {
    id: '101',
    title: 'Inception',
    director: 'Christopher Nolan',
    genre: 'Science Fiction',
    releaseYear: 2010,
    rating: 8.8
  },
  {
    id: '102',
    title: 'Interstellar',
    director: 'Christopher Nolan',
    genre: 'Science Fiction',
    releaseYear: 2014,
    rating: 8.7
  }
];

function requireBearerToken(req, res, next) {
  const authorization = req.get('Authorization') || '';
  const token = authorization.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length).trim()
    : '';

  if (!token || token !== API_TOKEN) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Token tidak ada atau tidak valid. Gunakan Bearer token praktikum.'
    });
  }
  next();
}

function validateMovie(data, { partial = false } = {}) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return 'Body harus berupa objek JSON.';
  }

  const allowedFields = ['title', 'director', 'genre', 'releaseYear', 'rating'];
  const unknownFields = Object.keys(data).filter((key) => !allowedFields.includes(key));
  if (unknownFields.length > 0) {
    return `Field tidak dikenal: ${unknownFields.join(', ')}.`;
  }

  if (partial && Object.keys(data).length === 0) {
    return 'Body PATCH harus berisi minimal satu field.';
  }

  const requiredFields = ['title', 'director', 'genre', 'releaseYear', 'rating'];
  if (!partial) {
    const missing = requiredFields.filter((key) => data[key] === undefined);
    if (missing.length > 0) {
      return `Field wajib belum diisi: ${missing.join(', ')}.`;
    }
  }

  for (const key of ['title', 'director', 'genre']) {
    if (data[key] !== undefined && (typeof data[key] !== 'string' || !data[key].trim())) {
      return `Field ${key} harus berupa teks dan tidak boleh kosong.`;
    }
  }
  if (data.releaseYear !== undefined && (!Number.isInteger(data.releaseYear) || data.releaseYear < 1888)) {
    return 'releaseYear harus berupa bilangan bulat minimal 1888.';
  }
  if (data.rating !== undefined && (typeof data.rating !== 'number' || data.rating < 0 || data.rating > 10)) {
    return 'rating harus berupa angka dari 0 sampai 10.';
  }
  return null;
}

// Health check tidak membutuhkan token.
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Movies API is running.' });
});

// Semua endpoint data di bawah /api membutuhkan Bearer token.
app.use('/api', requireBearerToken);

app.get('/api/movies', (req, res) => {
  res.status(200).json(movies);
});

app.post('/api/movies', (req, res) => {
  const validationError = validateMovie(req.body);
  if (validationError) {
    return res.status(400).json({ error: 'Bad Request', message: validationError });
  }

  const movie = { id: randomUUID(), ...req.body };
  movies.push(movie);
  res.status(201).json(movie);
});

app.get('/api/movies/:id', (req, res) => {
  const movie = movies.find((item) => item.id === req.params.id);
  if (!movie) {
    return res.status(404).json({ error: 'Not Found', message: 'Movie tidak ditemukan.' });
  }
  res.status(200).json(movie);
});

app.put('/api/movies/:id', (req, res) => {
  const index = movies.findIndex((item) => item.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Not Found', message: 'Movie tidak ditemukan.' });
  }

  const validationError = validateMovie(req.body);
  if (validationError) {
    return res.status(400).json({ error: 'Bad Request', message: validationError });
  }

  movies[index] = { id: req.params.id, ...req.body };
  res.status(200).json(movies[index]);
});

app.patch('/api/movies/:id', (req, res) => {
  const index = movies.findIndex((item) => item.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Not Found', message: 'Movie tidak ditemukan.' });
  }

  const validationError = validateMovie(req.body, { partial: true });
  if (validationError) {
    return res.status(400).json({ error: 'Bad Request', message: validationError });
  }

  const updatedMovie = { ...movies[index], ...req.body, id: req.params.id };
  const mergedValidationError = validateMovie({
    title: updatedMovie.title,
    director: updatedMovie.director,
    genre: updatedMovie.genre,
    releaseYear: updatedMovie.releaseYear,
    rating: updatedMovie.rating
  });
  if (mergedValidationError) {
    return res.status(400).json({ error: 'Bad Request', message: mergedValidationError });
  }

  movies[index] = updatedMovie;
  res.status(200).json(movies[index]);
});

app.delete('/api/movies/:id', (req, res) => {
  const index = movies.findIndex((item) => item.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Not Found', message: 'Movie tidak ditemukan.' });
  }

  const [deletedMovie] = movies.splice(index, 1);
  res.status(200).json({
    success: true,
    message: 'Movie berhasil dihapus.',
    id: deletedMovie.id
  });
});

app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiSpec, {
  explorer: true,
  customSiteTitle: 'Movies API - Swagger UI',
  swaggerOptions: { persistAuthorization: true }
}));

app.get('/openapi.yaml', (req, res) => {
  res.type('text/yaml').sendFile(openapiPath);
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not Found', message: 'Route tidak tersedia.' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Movies API berjalan di http://localhost:${PORT}`);
    console.log(`Swagger UI tersedia di http://localhost:${PORT}/docs`);
    console.log('Token praktikum default: praktikum-token-123');
  });
}

module.exports = app;
