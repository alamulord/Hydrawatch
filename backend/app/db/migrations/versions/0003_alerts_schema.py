"""alerts schema

Revision ID: 0003_alerts_schema
Revises: 0002_extended_sensors_and_devices
Create Date: 2026-07-26 02:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '0003_alerts_schema'
down_revision: Union[str, None] = '0002_extended_sensors_and_devices'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    op.create_table(
        'alerts',
        sa.Column('id', sa.String(), nullable=False, primary_key=True),
        sa.Column('reading_id', sa.String(), sa.ForeignKey('sensor_readings.id'), nullable=False),
        sa.Column('device_id', sa.String(), sa.ForeignKey('devices.id'), nullable=False),
        sa.Column('water_body_id', sa.String(), sa.ForeignKey('water_bodies.id'), nullable=True),
        sa.Column('title', sa.String(), nullable=False),
        sa.Column('severity', sa.String(), nullable=False, server_default='Medium'),
        sa.Column('category', sa.String(), nullable=False, server_default='Physical Anomaly'),
        sa.Column('general_summary', sa.Text(), nullable=False),
        sa.Column('scientific_detail', sa.Text(), nullable=False),
        sa.Column('action_item', sa.Text(), nullable=False),
        sa.Column('status', sa.String(), nullable=False, server_default='active'),
        sa.Column('acknowledged_by_user_id', sa.String(), sa.ForeignKey('users.id'), nullable=True),
        sa.Column('acknowledged_at', sa.DateTime(), nullable=True),
        sa.Column('resolved_by_user_id', sa.String(), sa.ForeignKey('users.id'), nullable=True),
        sa.Column('resolved_at', sa.DateTime(), nullable=True),
        sa.Column('resolution_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False)
    )
    op.create_index(op.f('ix_alerts_reading_id'), 'alerts', ['reading_id'], unique=False)
    op.create_index(op.f('ix_alerts_device_id'), 'alerts', ['device_id'], unique=False)
    op.create_index(op.f('ix_alerts_water_body_id'), 'alerts', ['water_body_id'], unique=False)

def downgrade() -> None:
    op.drop_index(op.f('ix_alerts_water_body_id'), table_name='alerts')
    op.drop_index(op.f('ix_alerts_device_id'), table_name='alerts')
    op.drop_index(op.f('ix_alerts_reading_id'), table_name='alerts')
    op.drop_table('alerts')
