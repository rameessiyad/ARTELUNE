from fastapi import APIRouter, Depends

from app.api.cookies import verify_csrf
from app.api.v1.endpoints import assets, auth, designs, files, health, presentations, projects, templates, workspaces

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(files.router)

# Cookie-authenticated resources: every state-changing request must pass the CSRF check.
protected = APIRouter(dependencies=[Depends(verify_csrf)])
protected.include_router(workspaces.router)
protected.include_router(assets.router)
protected.include_router(projects.router)
protected.include_router(designs.router)
protected.include_router(presentations.router)
protected.include_router(templates.router)
api_router.include_router(protected)