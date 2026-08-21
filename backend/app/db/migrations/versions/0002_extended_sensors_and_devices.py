"""extended sensors and devices

Revision ID: 0002_extended_sensors_and_devices
Revises: 0001_initial_schema
Create Date: 2026-07-26 01:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '0002_extended_sensors_and_devices'
down_revision: Union[str, None] = '0001_initial_schema'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # Add extended columns to water_bodies
    op.add_column('water_bodies', sa.Column('country', sa.String(), nullable=False, server_default='Zimbabwe'))
    op.add_column('water_bodies', sa.Column('region', sa.String(), nullable=True))
    op.add_column('water_bodies', sa.Column('area_km2', sa.Float(), nullable=True))
    op.add_column('water_bodies', sa.Column('description', sa.Text(), nullable=True))

    # Add extended columns to devices
    op.add_column('devices', sa.Column('firmware_version', sa.String(), nullable=False, server_default='0.1.0'))
    op.add_column('devices', sa.Column('last_seen_at', sa.DateTime(), nullable=True))

    # Add extended submarine & optical sensor columns to sensor_readings
    op.add_column('sensor_readings', sa.Column('depth_m', sa.Float(), nullable=True))
    op.add_column('sensor_readings', sa.Column('pressure_bar', sa.Float(), nullable=True))
    op.add_column('sensor_readings', sa.Column('density_g_cm3', sa.Float(), nullable=True))
    op.add_column('sensor_readings', sa.Column('light_surface_lux', sa.Float(), nullable=True))
    op.add_column('sensor_readings', sa.Column('light_underwater_lux', sa.Float(), nullable=True))
    op.add_column('sensor_readings', sa.Column('extinction_coefficient_kd', sa.Float(), nullable=True))
    op.add_column('sensor_readings', sa.Column('tilt_x', sa.Float(), nullable=True))
    op.add_column('sensor_readings', sa.Column('tilt_y', sa.Float(), nullable=True))

def downgrade() -> None:
    op.drop_column('sensor_readings', 'tilt_y')
    op.drop_column('sensor_readings', 'tilt_x')
    op.drop_column('sensor_readings', 'extinction_coefficient_kd')
    op.drop_column('sensor_readings', 'light_underwater_lux')
    op.drop_column('sensor_readings', 'light_surface_lux')
    op.drop_column('sensor_readings', 'density_g_cm3')
    op.drop_column('sensor_readings', 'pressure_bar')
    op.drop_column('sensor_readings', 'depth_m')
    op.drop_column('devices', 'last_seen_at')
    op.drop_column('devices', 'firmware_version')
    op.drop_column('water_bodies', 'description')
    op.drop_column('water_bodies', 'area_km2')
    op.drop_column('water_bodies', 'region')
    op.drop_column('water_bodies', 'country')
