# Backend Guidelines

- Use Java 21, Spring Boot 3, and Maven wrapper builds.
- Organize the backend as a parent POM with cohesive modules: shared contracts, core domain, infrastructure/engine, and independently deployable services.
- Keep dependency versions in parent `dependencyManagement`; children declare dependencies without repeating versions.
- Keep controllers thin, validate request DTOs, place transactions at service boundaries, and map persistence objects away from API contracts.
- Prefer explicit configuration properties, structured logging, health checks, and integration tests for database and HTTP boundaries.
- Never copy DSP product names, private repositories, credentials, internal endpoints, or proprietary business rules into a generated project.
