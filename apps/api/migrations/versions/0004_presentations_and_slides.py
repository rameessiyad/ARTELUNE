"""presentations and slides

Revision ID: 0004
Revises: 0003
Create Date: 2026-12-22 21:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = '0004'
down_revision: Union[str, Sequence[str], None] = '0003'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

JSON_TYPE = sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), 'postgresql')


def upgrade() -> None:
    op.create_table('presentations',
    sa.Column('project_id', sa.Uuid(), nullable=False),
    sa.Column('workspace_id', sa.Uuid(), nullable=False),
    sa.Column('slide_width', sa.Integer(), nullable=False),
    sa.Column('slide_height', sa.Integer(), nullable=False),
    sa.Column('version', sa.Integer(), server_default='1', nullable=False),
    sa.Column('id', sa.Uuid(), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['project_id'], ['projects.id'], name=op.f('fk_presentations_project_id_projects'), ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['workspace_id'], ['workspaces.id'], name=op.f('fk_presentations_workspace_id_workspaces'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_presentations'))
    )
    op.create_index(op.f('ix_presentations_project_id'), 'presentations', ['project_id'], unique=True)
    op.create_index(op.f('ix_presentations_workspace_id'), 'presentations', ['workspace_id'], unique=False)
    op.create_table('slides',
    sa.Column('presentation_id', sa.Uuid(), nullable=False),
    sa.Column('position', sa.Integer(), nullable=False),
    sa.Column('layout', sa.String(length=32), server_default='blank', nullable=False),
    sa.Column('canvas_json', JSON_TYPE, nullable=False),
    sa.Column('background_color', sa.String(length=16), server_default='#FFFFFF', nullable=False),
    sa.Column('notes', sa.Text(), server_default='', nullable=False),
    sa.Column('is_hidden', sa.Boolean(), server_default='false', nullable=False),
    sa.Column('id', sa.Uuid(), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['presentation_id'], ['presentations.id'], name=op.f('fk_slides_presentation_id_presentations'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_slides'))
    )
    op.create_index('ix_slides_presentation_position', 'slides', ['presentation_id', 'position'], unique=False)


def downgrade() -> None:
    op.drop_index('ix_slides_presentation_position', table_name='slides')
    op.drop_table('slides')
    op.drop_index(op.f('ix_presentations_workspace_id'), table_name='presentations')
    op.drop_index(op.f('ix_presentations_project_id'), table_name='presentations')
    op.drop_table('presentations')
