# Cartaz — React

App Vite com React, TypeScript, React Router e TanStack Query. O guia completo está no [README da raiz](../README.md).

```bash
npm install
npm run dev  # http://127.0.0.1:5173
npm test
npm run build
```

`VITE_TMDB_API_KEY` é lida no build. No monorepo, coloque a chave no `.env` da raiz (`envDir` aponta para o pai). Na Vercel, defina a variável no projeto com **Root Directory** `react`. Sem chave, o app usa o catálogo local. Node 22. O `vercel.json` reescreve as rotas da SPA para `index.html`.

`npm test` roda o Vitest uma vez. A suíte não precisa de chave: o modo demonstração usa o catálogo local, e as chamadas da TMDB ficam no `fetch` simulado.
