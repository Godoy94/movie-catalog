# Cartaz — Vue

App Vite com Vue 3, TypeScript, Vue Router e Pinia. O guia completo está no [README da raiz](../README.md).

```bash
npm install
npm run dev  # http://127.0.0.1:5174
npm test
npm run build
```

`VITE_TMDB_API_KEY` é lida no build. No monorepo, coloque a chave no `.env` da raiz. Na Vercel, defina a variável no projeto com **Root Directory** `vue`. Sem chave, o app usa o catálogo local. Node 22. O `vercel.json` reescreve as rotas da SPA para `index.html`.

`npm test` roda o Vitest uma vez, com Testing Library. Não precisa de chave: sem ela o app usa o catálogo local, e a TMDB só aparece com o `fetch` simulado.
