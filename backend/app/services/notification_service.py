import logging
import urllib.request
import urllib.error
import json
from typing import List, Optional
from app.core.config import settings
from app.models.telemetry import Alert, Device, WaterBody

logger = logging.getLogger(__name__)

def generate_alert_email_html(alert: Alert, device_serial: str, water_body_name: str) -> str:
    """Generates a responsive HTML email body for SendGrid notifications."""
    severity_color = "#E11D48" if alert.severity in ["High", "Critical"] else "#F59E0B"
    return f"""
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #0f172a; color: #f8fafc; margin: 0; padding: 20px; }}
        .card {{ background: #1e293b; border-radius: 12px; border: 1px solid #334155; max-width: 600px; margin: 0 auto; overflow: hidden; }}
        .header {{ background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 24px; border-bottom: 2px solid {severity_color}; }}
        .badge {{ background-color: {severity_color}; color: #ffffff; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: bold; text-transform: uppercase; }}
        .content {{ padding: 24px; line-height: 1.6; }}
        .section-title {{ font-size: 12px; text-transform: uppercase; color: #94a3b8; letter-spacing: 1px; margin-top: 16px; margin-bottom: 4px; font-weight: bold; }}
        .box {{ background: #0f172a; padding: 16px; border-radius: 8px; border-left: 4px solid #06b6d4; font-size: 14px; margin-bottom: 16px; }}
        .footer {{ text-align: center; padding: 16px; font-size: 12px; color: #64748b; border-t: 1px solid #334155; }}
      </style>
    </head>
    <body>
      <div class="card">
        <div class="header">
          <span class="badge">{alert.severity} ALERT</span>
          <h2 style="color: #ffffff; margin-top: 12px; margin-bottom: 4px;">{alert.title}</h2>
          <p style="color: #94a3b8; font-size: 13px; margin: 0;">Water Body: <strong>{water_body_name}</strong> | Device: <strong>{device_serial}</strong></p>
        </div>
        <div class="content">
          <div class="section-title">General Executive Summary</div>
          <div class="box" style="border-left-color: {severity_color};">
            {alert.general_summary}
          </div>

          <div class="section-title">Scientific Limnology Detail</div>
          <p style="font-size: 13px; color: #cbd5e1; background: #0f172a; padding: 12px; border-radius: 8px;">
            {alert.scientific_detail}
          </p>

          <div class="section-title">Recommended Action Item</div>
          <div class="box" style="border-left-color: #10b981; color: #6ee7b7;">
            <strong>Action Required:</strong> {alert.action_item}
          </div>
        </div>
        <div class="footer">
          HydraWatch Water Quality Diagnostics Engine &bull; Automated Telemetry Alert System
        </div>
      </div>
    </body>
    </html>
    """

def send_alert_email_notification(
    alert: Alert,
    device_serial: str = "Unknown Device",
    water_body_name: str = "Unspecified Water Body",
    recipients: Optional[List[str]] = None
) -> bool:
    """
    Dispatches SendGrid email notifications for High and Critical severity alerts.
    If SENDGRID_API_KEY is not set, gracefully logs email notification.
    """
    if recipients is None:
        recipients = ["alerts@hydrawatch.org"]

    sendgrid_key = getattr(settings, "SENDGRID_API_KEY", "") or ""
    from_email = getattr(settings, "SENDGRID_FROM_EMAIL", "alerts@hydrawatch.org")

    html_content = generate_alert_email_html(alert, device_serial, water_body_name)

    if not sendgrid_key or sendgrid_key == "YOUR_SENDGRID_API_KEY_HERE":
        logger.info(
            f"[MOCK SENDGRID EMAIL] Alert '{alert.title}' ({alert.severity}) triggered for {water_body_name}. "
            f"Recipients: {recipients}"
        )
        return True

    # SendGrid Web API v3 Request Payload
    payload = {
        "personalizations": [{"to": [{"email": r} for r in recipients]}],
        "from": {"email": from_email, "name": "HydraWatch Alerts"},
        "subject": f"[{alert.severity} ALERT] {alert.title} - {water_body_name}",
        "content": [{"type": "text/html", "value": html_content}]
    }

    try:
        req = urllib.request.Request(
            "https://api.sendgrid.com/v3/mail/send",
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {sendgrid_key}",
                "Content-Type": "application/json"
            },
            method="POST"
        )
        with urllib.request.urlopen(req) as response:
            if response.status in (200, 202):
                logger.info(f"SendGrid email successfully sent to {recipients} for Alert ID {alert.id}")
                return True
    except Exception as e:
        logger.error(f"Failed to dispatch SendGrid email notification: {e}")

    return False
