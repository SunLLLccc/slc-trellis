# Streaming Contracts

- Version event schemas and define compatibility rules.
- Validate configuration at startup; never embed credentials in job artifacts.
- Emit metrics for throughput, lag, watermark progress, backpressure, checkpoint duration/failure, restarts, and sink errors.
- Test deterministic operators with Flink test harnesses and verify restart/savepoint compatibility for state changes.
