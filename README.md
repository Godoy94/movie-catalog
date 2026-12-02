# Cartaz

Catálogo de filmes e séries em português. A mesma interface e as mesmas funções estão implementadas três vezes neste repositório: Angular, React e Vue.

Feito por [Gustavo Godoy](https://www.linkedin.com/in/gustavogodoy1994/), desenvolvedor front-end.

Sem chave da TMDB o app abre em modo demonstração, com 47 filmes e séries locais. Com a chave, a home, a busca e a ficha de cada título passam a vir da API em `pt-BR`.

## O que dá para fazer

- Home com o destaque da semana e a grade de títulos
- Busca com atraso de 400 ms
- Filtro por filme, série e gênero
- Carregar mais resultados
- Ficha com sinopse, avaliação, elenco e link do trailer quando existe
- Favoritos gravados no `localStorage` (`cartaz.favorites`)
- Esqueletos de carregamento, erro com nova tentativa e layout responsivo no tema escuro

## Telas

A interface é a mesma nos três apps. As capturas abaixo foram feitas localmente, no modo demonstração.

| Angular | React | Vue |
| --- | --- | --- |
| ![Home do Angular no desktop](docs/screenshots/angular-desktop-home.png) | ![Home do React no desktop](docs/screenshots/react-desktop-home.png) | ![Home do Vue no desktop](docs/screenshots/vue-desktop-home.png) |
| ![Home do Angular no celular](docs/screenshots/angular-mobile-home.png) | ![Home do React no celular](docs/screenshots/react-mobile-home.png) | ![Home do Vue no celular](docs/screenshots/vue-mobile-home.png) |

Ficha e favoritos, no mesmo visual:

![Ficha de Cidade de Deus](docs/screenshots/angular-desktop-details.png)

![Lista de favoritos](docs/screenshots/react-desktop-favorites.png)

![Ficha no celular](docs/screenshots/vue-mobile-details.png)

## Chave da TMDB

1. Crie uma conta em [themoviedb.org](https://www.themoviedb.org/signup).
2. Abra [Configurações → API](https://www.themoviedb.org/settings/api) e peça uma chave de desenvolvedor.
3. Use a **API Key v3**. O app manda essa chave como `api_key`. O token de leitura (Bearer) não substitui a v3 aqui.
4. Na raiz do repositório:

```bash
cp .env.example .env
```

5. Preencha no `.env`:

```bash
VITE_TMDB_API_KEY=sua_chave_v3
```

Não commite o `.env` nem cole a chave em arquivo versionado. Ela entra no bundle do navegador, porque a TMDB é chamada direto do client.

### Na Vercel

Crie um projeto para cada pasta, com **Root Directory** igual a `angular`, `react` ou `vue`. O `vercel.json` de cada uma define o build, a pasta de saída e o rewrite de SPA. O `package.json` pede Node `22.x`.

Em **Environment Variables** do projeto, crie `VITE_TMDB_API_KEY` com a chave v3 e marque Production (e Preview, se quiser). O Angular também aceita `TMDB_API_KEY`. O script `angular/scripts/apply-tmdb-env.mjs` grava a chave vazia ou a da variável antes do `ng build`. React e Vue leem `VITE_TMDB_API_KEY` no build do Vite. Sem a variável, o deploy continua no modo demonstração.

## Como rodar

Na raiz, cada pasta é um app independente. Instale e suba uma de cada vez:

```bash
cd angular && npm install && npm start
```

[http://127.0.0.1:4200](http://127.0.0.1:4200)

```bash
cd react && npm install && npm run dev
```

[http://127.0.0.1:5173](http://127.0.0.1:5173)

```bash
cd vue && npm install && npm run dev
```

[http://127.0.0.1:5174](http://127.0.0.1:5174)

O `.env` da raiz vale para os três: o Vite está com `envDir` apontando para o pai, e o script do Angular lê esse arquivo. O build, dentro da pasta do app:

```bash
npm run build
```

## Testes

Dá para rodar a suíte sem chave da TMDB. Sem a chave, entra o catálogo local. Os testes que simulam a API usam uma chave falsa e interceptam o `fetch` ou o `HttpClient`, então nada sai para a rede.

Na pasta de cada versão:

```bash
npm test
```

O Angular usa o Vitest pelo `ng test`, já sem ficar em watch. React e Vue usam Vitest com Testing Library. No React também tem lint, `npm run lint`. Vue e Angular não têm script de lint.

O GitHub Actions repete esse caminho nas três pastas: instala, roda o lint quando o `package.json` tem o script, executa os testes e faz o build. O workflow está em `.github/workflows/ci.yml`.

Se quiser ver o teste reexecutar enquanto mexe no código, use `npx ng test` no Angular ou `npx vitest` no React e no Vue.

## Angular, React e Vue

| | Angular | React | Vue |
| --- | --- | --- | --- |
| Dados | `HttpClient` no `TmdbService`. A tela guarda itens, página, loading e erro em Signals. Sem chave, o serviço usa o catálogo local. | TanStack Query. `useInfiniteQuery` pagina a home e `useQuery` abre a ficha, com cache e deduplicação. | Pinia. `useBrowseStore` chama `fetch`, guarda a página e o erro. A ficha fica no componente. |
| Rotas | `provideRouter`, componentes standalone. Busca, tipo e gênero vão na query string. | React Router. `useSearchParams` na home, `NavLink` no cabeçalho, rota `/titulo/:tipo/:id`. | Vue Router. A query string é a fonte da busca e dos filtros; `RouterLink` marca a rota ativa. |
| Estado | Signals na interface. `FavoritesService` lê e grava `localStorage`. | Estado de servidor no Query Client. Favoritos com `useSyncExternalStore` em volta do `localStorage`. | Pinia para o catálogo e para os favoritos. A lista usa a mesma chave `cartaz.favorites`. |
| Testes | Vitest pelo `ng test` e TestBed. Cobre busca, filtros, ficha, favoritos, lista vazia, erro de rede e o `HttpClient` com a TMDB simulada. | Vitest e Testing Library. Cobre o catálogo, a busca, a ficha, os favoritos e a falha da API, sem chave de verdade. | Vitest e Testing Library, com Pinia. Cobre a home, a ficha, a lista vazia e a loja de busca, inclusive resposta atrasada. |
