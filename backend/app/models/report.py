import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, JSON
from app.db.session import Base

def generate_uuid():
    return str(uuid.uuid4())

class Report(Base):
    __tablename__ = "reports"

    id = Column(String, primary_key=True, default=generate_uuid)
    title = Column(String, nullable=False)
    water_body_id = Column(String, ForeignKey("water_bodies.id"), nullable=False)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    format = Column(String, nullable=False, default="pdf")
    report_type = Column(String, nullable=False, default="compliance")
    file_path = Column(String, nullable=False)
    file_size_bytes = Column(Integer, default=0)
    summary_json = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
