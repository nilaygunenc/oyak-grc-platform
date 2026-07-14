from sqlalchemy import Column, Integer, String, BigInteger, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base


class Attachment(Base):
    __tablename__ = "attachments"

    id = Column(Integer, primary_key=True, index=True)
    file_name = Column(String(500), nullable=False)
    file_size = Column(BigInteger, nullable=False)  # in bytes
    file_type = Column(String(100), nullable=True)  # MIME type
    storage_path = Column(String(1000), nullable=False)  # local path or S3 key
    entity_type = Column(String(100), nullable=False, index=True)
    # e.g. 'risk', 'policy', 'finding', 'regulation'
    entity_id = Column(Integer, nullable=False, index=True)
    uploaded_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<Attachment id={self.id} file={self.file_name} entity={self.entity_type}:{self.entity_id}>"
