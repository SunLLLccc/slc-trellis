# Frontend Guidelines

- Use Vue 3 Composition API, Vite, Element Plus, Pinia, Vue Router, Axios, and Vitest.
- Group code by feature; keep reusable UI in `components`, transport logic in `api`, route policy in `router`, and cross-page state in Pinia stores.
- Centralize Axios base URL, authentication, error normalization, and cancellation. Components must not construct backend URLs.
- Test stores, route guards, and critical user flows. Keep environment-specific values in Vite environment files without committing secrets.
