# Architecture

See the root README (Structure and "Phase 4 reference") for the layout, API, storage and security decisions.

- **Web**: Next.js App Router. Feature folders own their hooks and components; shared tokens live in `globals.css`.
- **API**: FastAPI + SQLAlchemy. Routers are thin; services own authorization and transactions.
- **Storage**: `StorageProvider` protocol with a provider registry (local today; S3/Cloudinary reserved).
- **Editor**: Fabric.js engine is framework-agnostic; React reads immutable snapshots. Documents reference images by library path.
- Planned next: AI services via Celery/Redis, brand kit (not started).
