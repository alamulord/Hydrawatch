"""
HydraWatch Reports API Router
Endpoints for generating, listing, and downloading executive compliance reports.
"""

import os
from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models import Report, WaterBody, User
from app.core.security import get_current_active_user
from app.services.report_service import (
    calculate_water_body_aggregates,
    generate_csv_report_file,
    generate_pdf_report_file,
    REPORTS_DIR
)

router = APIRouter(prefix="/reports", tags=["Compliance Reports"])

class ReportGenerateRequest(BaseModel):
    title: str
    water_body_id: str
    start_date: datetime
    end_date: datetime
    format: str = "pdf" # "pdf" or "csv"
    report_type: str = "compliance" # "compliance", "limnological_audit", "executive_summary"

class ReportResponse(BaseModel):
    id: str
    title: str
    water_body_id: str
    water_body_name: Optional[str] = None
    format: str
    report_type: str
    file_path: str
    file_size_bytes: int
    created_at: datetime

    class Config:
        from_attributes = True

@router.post("/generate", response_model=ReportResponse, status_code=status.HTTP_201_CREATED)
def generate_report(
    req: ReportGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Generates an executive compliance report for a water body in PDF or CSV format."""
    water_body = db.query(WaterBody).filter(WaterBody.id == req.water_body_id).first()
    if not water_body:
        raise HTTPException(status_code=404, detail="Water body not found")

    aggregates = calculate_water_body_aggregates(db, req.water_body_id, req.start_date, req.end_date)

    timestamp_str = datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')
    ext = "csv" if req.format.lower() == "csv" else "pdf"
    file_name = f"Report_{req.water_body_id[:8]}_{timestamp_str}.{ext}"
    file_path = os.path.join(REPORTS_DIR, file_name)

    if ext == "csv":
        generate_csv_report_file(req.title, water_body.name, aggregates, file_path)
    else:
        generate_pdf_report_file(req.title, water_body.name, aggregates, file_path)

    file_size = os.path.getsize(file_path) if os.path.exists(file_path) else 1024

    report = Report(
        title=req.title,
        water_body_id=req.water_body_id,
        user_id=current_user.id,
        format=req.format.lower(),
        report_type=req.report_type,
        file_path=file_path,
        file_size_bytes=file_size,
        summary_json=aggregates
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    return ReportResponse(
        id=report.id,
        title=report.title,
        water_body_id=report.water_body_id,
        water_body_name=water_body.name,
        format=report.format,
        report_type=report.report_type,
        file_path=report.file_path,
        file_size_bytes=report.file_size_bytes,
        created_at=report.created_at
    )

@router.get("", response_model=List[ReportResponse])
def list_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Lists all previously generated compliance reports."""
    reports = db.query(Report).order_by(Report.created_at.desc()).all()
    results = []
    for r in reports:
        wb = db.query(WaterBody).filter(WaterBody.id == r.water_body_id).first()
        results.append(ReportResponse(
            id=r.id,
            title=r.title,
            water_body_id=r.water_body_id,
            water_body_name=wb.name if wb else "Unknown Ecosystem",
            format=r.format,
            report_type=r.report_type,
            file_path=r.file_path,
            file_size_bytes=r.file_size_bytes,
            created_at=r.created_at
        ))
    return results

@router.get("/{report_id}/download")
def download_report(
    report_id: str,
    db: Session = Depends(get_db)
):
    """Downloads a generated PDF or CSV compliance report artifact."""
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report or not os.path.exists(report.file_path):
        raise HTTPException(status_code=404, detail="Report file not found")

    media_type = "text/csv" if report.format == "csv" else "application/pdf"
    file_name = os.path.basename(report.file_path)
    return FileResponse(path=report.file_path, filename=file_name, media_type=media_type)
