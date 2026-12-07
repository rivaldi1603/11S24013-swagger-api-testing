# Swagger API Testing - Movies API

Starter project praktikum untuk mempelajari OpenAPI 3.0, Swagger Editor, Swagger UI, dan pengujian API CRUD.

## Prasyarat

- Node.js 20 atau lebih baru (npm sudah termasuk dalam instalasi Node.js)
- Browser modern
- Terminal / PowerShell

## Menjalankan project

1. Ekstrak ZIP dan buka folder project di terminal.
2. Instal dependency:

   ```bash
   npm install
   ```

3. Jalankan server:

   ```bash
   npm start
   ```

4. Buka halaman berikut:
   - Swagger UI: http://localhost:3000/docs
   - Health check: http://localhost:3000/health
   - OpenAPI YAML: http://localhost:3000/openapi.yaml

Server berjalan di port 3000 secara default. Atur port dengan environment variable `PORT` bila port tersebut sudah digunakan.

## Otorisasi

Klik tombol **Authorize** pada Swagger UI, lalu masukkan token berikut (tanpa mengetik awalan `Bearer`):

```text
praktikum-token-123
```

Token hanya untuk latihan lokal, bukan untuk production. Ubah dengan environment variable `API_TOKEN` bila diperlukan.

## Endpoint

| Method | Path | Fungsi |
|---|---|---|
| GET | `/api/movies` | Mengambil seluruh film |
| POST | `/api/movies` | Menambahkan film |
| GET | `/api/movies/{id}` | Mengambil satu film |
| PUT | `/api/movies/{id}` | Mengganti seluruh data film |
| PATCH | `/api/movies/{id}` | Mengubah sebagian data film |
| DELETE | `/api/movies/{id}` | Menghapus film |

Semua endpoint `/api` membutuhkan Bearer token. Data film disimpan di memori, sehingga data kembali ke data awal saat server direstart.

## Pengujian otomatis opsional

Pastikan server sedang berjalan pada terminal pertama, lalu di terminal kedua jalankan:

```bash
npm run test:api
```

Script ini menjalankan smoke test berurutan untuk health check, autentikasi, GET, POST, PUT, PATCH, DELETE, dan skenario error. Ini adalah script Node.js pendamping, bukan fitur test runner bawaan Swagger UI.

## Struktur folder

```text
swagger-api-testing/
├── .github/workflows/api-test.yml
├── scripts/smoke-test.js
├── openapi.yaml
├── package.json
├── server.js
└── README.md
```

## Catatan keamanan

Token default, data in-memory, dan server lokal ini hanya untuk praktikum. Jangan gunakan token tersebut pada sistem nyata. Untuk production, gunakan penyimpanan rahasia, HTTPS, token yang dikelola dengan benar, database, dan pembatasan CORS sesuai origin yang diizinkan.
