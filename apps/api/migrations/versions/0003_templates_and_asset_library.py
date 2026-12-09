"""templates, template favorites, asset folders and extended asset metadata

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-09 12:00:00

Existing `assets` rows are preserved: columns are renamed in place and new columns are backfilled.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0003"
down_revision: Union[str, Sequence[str], None] = "0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ---- asset folders
    op.create_table(
        "asset_folders",
        sa.Column("workspace_id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=80), nullable=False),
        sa.Column("parent_folder_id", sa.Uuid(), nullable=True),
        sa.Column("created_by", sa.Uuid(), nullable=False),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["workspace_id"], ["workspaces.id"], name=op.f("fk_asset_folders_workspace_id_workspaces"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["parent_folder_id"], ["asset_folders.id"], name=op.f("fk_asset_folders_parent_folder_id_asset_folders"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], name=op.f("fk_asset_folders_created_by_users"), ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_asset_folders")),
    )
    op.create_index("ix_asset_folders_workspace_parent", "asset_folders", ["workspace_id", "parent_folder_id"])

    # ---- assets: rename + extend (data preserving)
    op.alter_column("assets", "filename", new_column_name="original_filename")
    op.alter_column("assets", "content_type", new_column_name="mime_type")
    op.alter_column("assets", "size_bytes", new_column_name="file_size")
    op.add_column("assets", sa.Column("folder_id", sa.Uuid(), nullable=True))
    op.add_column("assets", sa.Column("name", sa.String(length=255), nullable=True))
    op.add_column("assets", sa.Column("file_type", sa.String(length=16), nullable=True))
    op.add_column("assets", sa.Column("asset_url", sa.String(length=2048), nullable=True))
    op.add_column("assets", sa.Column("width", sa.Integer(), nullable=True))
    op.add_column("assets", sa.Column("height", sa.Integer(), nullable=True))
    op.add_column("assets", sa.Column("is_favorite", sa.Boolean(), server_default="false", nullable=False))
    op.add_column("assets", sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False))
    op.execute("UPDATE assets SET name = original_filename")
    op.execute(
        "UPDATE assets SET file_type = CASE mime_type WHEN 'image/png' THEN 'png' WHEN 'image/jpeg' THEN 'jpg' "
        "WHEN 'image/webp' THEN 'webp' WHEN 'image/gif' THEN 'gif' ELSE 'png' END"
    )
    op.execute("UPDATE assets SET asset_url = '/api/v1/files/' || storage_key")
    op.alter_column("assets", "name", nullable=False)
    op.alter_column("assets", "file_type", nullable=False)
    op.alter_column("assets", "asset_url", nullable=False)
    op.create_foreign_key(op.f("fk_assets_folder_id_asset_folders"), "assets", "asset_folders", ["folder_id"], ["id"], ondelete="SET NULL")
    op.create_index("ix_assets_workspace_folder", "assets", ["workspace_id", "folder_id"])
    op.create_index("ix_assets_workspace_created", "assets", ["workspace_id", "created_at"])

    # ---- templates
    op.create_table(
        "templates",
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("slug", sa.String(length=140), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("category", sa.Enum("social_post", "instagram_story", "youtube_thumbnail", "poster", "presentation", "logo", "business_card", "banner", "invitation", "custom", name="templatecategory", native_enum=False, length=24), nullable=False),
        sa.Column("thumbnail_url", sa.String(length=2048), nullable=True),
        sa.Column("canvas_width", sa.Integer(), nullable=False),
        sa.Column("canvas_height", sa.Integer(), nullable=False),
        sa.Column("background_color", sa.String(length=16), server_default="#FFFFFF", nullable=False),
        sa.Column("serialized_canvas_json", sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql"), nullable=False),
        sa.Column("is_published", sa.Boolean(), server_default="true", nullable=False),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_templates")),
    )
    op.create_index(op.f("ix_templates_slug"), "templates", ["slug"], unique=True)
    op.create_index("ix_templates_published_category", "templates", ["is_published", "category"])

    op.create_table(
        "template_favorites",
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("template_id", sa.Uuid(), nullable=False),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name=op.f("fk_template_favorites_user_id_users"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["template_id"], ["templates.id"], name=op.f("fk_template_favorites_template_id_templates"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_template_favorites")),
        sa.UniqueConstraint("user_id", "template_id", name="uq_template_favorites_user_template"),
    )
    op.create_index(op.f("ix_template_favorites_user_id"), "template_favorites", ["user_id"])
    op.create_index(op.f("ix_template_favorites_template_id"), "template_favorites", ["template_id"])


def downgrade() -> None:
    op.drop_table("template_favorites")
    op.drop_table("templates")
    op.drop_index("ix_assets_workspace_created", table_name="assets")
    op.drop_index("ix_assets_workspace_folder", table_name="assets")
    op.drop_constraint(op.f("fk_assets_folder_id_asset_folders"), "assets", type_="foreignkey")
    for col in ("updated_at", "is_favorite", "height", "width", "asset_url", "file_type", "name", "folder_id"):
        op.drop_column("assets", col)
    op.alter_column("assets", "file_size", new_column_name="size_bytes")
    op.alter_column("assets", "mime_type", new_column_name="content_type")
    op.alter_column("assets", "original_filename", new_column_name="filename")
    op.drop_index("ix_asset_folders_workspace_parent", table_name="asset_folders")
    op.drop_table("asset_folders")
