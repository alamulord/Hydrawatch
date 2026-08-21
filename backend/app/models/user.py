from sqlalchemy import Column, String, Boolean, DateTime
from datetime import datetime
import uuid
import enum
from app.db.session import Base

def generate_uuid():
    return str(uuid.uuid4())

class UserRole(str, enum.Enum):
    RESEARCHER = "researcher"
    DEVELOPER = "developer"
    ADMIN = "admin"
    AUDITOR = "auditor"

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=generate_uuid)
    email = Column(String, nullable=False, unique=True, index=True)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=True)
    role = Column(String, default=UserRole.RESEARCHER.value, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
