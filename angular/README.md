# Cartaz — Angular

App standalone do catálogo, com Signals, `HttpClient` e Vitest. O guia completo, as capturas e a comparação com React e Vue estão no [README da raiz](../README.md).

```bash
npm install
npm start    # http://127.0.0.1:4200
npm test
npm run build
```

A chave fica em `VITE_TMDB_API_KEY` ou `TMDB_API_KEY` (arquivo `.env` na raiz do monorepo, ou variável de ambiente). `scripts/apply-tmdb-env.mjs` roda antes de `start` e `build`. Sem chave, o catálogo local entra no lugar da TMDB.

Na Vercel, use **Root Directory** `angular`. O `vercel.json` publica `dist/angular/browser` e reescreve as rotas para `index.html`. Node 22.
