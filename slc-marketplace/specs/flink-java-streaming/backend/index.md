# Flink Backend Guidelines

- Use Apache Flink 1.20 LTS, Java 11, Maven, and the DataStream API.
- Separate job assembly, source/sink adapters, domain transformations, serialization schemas, and configuration.
- Give operators stable explicit UIDs; preserve them across compatible upgrades so savepoint state can be restored.
- Choose event time and watermarks deliberately. Document allowed lateness, idle sources, ordering, and late-data behavior.
- Enable checkpointing for stateful production jobs. Define checkpoint storage, restart strategy, state backend, and externalized checkpoint retention.
- Make sinks idempotent or transactional and document delivery semantics end to end.
- Keep Flink-provided dependencies scoped as `provided`; build a reproducible application artifact and verify dependency conflicts.
