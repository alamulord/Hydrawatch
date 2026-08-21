import math
from typing import Tuple, Optional
from app.schemas.telemetry import AnomalyCategory

def calculate_extinction_coefficient(
    light_surface_lux: Optional[float],
    light_underwater_lux: Optional[float],
    depth_m: Optional[float]
) -> Optional[float]:
    """
    Calculates optical extinction coefficient Kd (m^-1) from Beer-Lambert law:
    Kd = [ ln(I_surface) - ln(I_underwater) ] / depth_m
    """
    if (
        light_surface_lux is not None and light_surface_lux > 0 and
        light_underwater_lux is not None and light_underwater_lux > 0 and
        depth_m is not None and depth_m > 0
    ):
        if light_surface_lux >= light_underwater_lux:
            kd = (math.log(light_surface_lux) - math.log(light_underwater_lux)) / depth_m
            return round(kd, 3)
    return None

def detect_categorized_anomaly(
    ph: float,
    temp_c: float,
    turbidity_ntu: float,
    do_mg_l: float,
    tds_ppm: float,
    kd: Optional[float] = None
) -> Tuple[bool, Optional[AnomalyCategory], str]:
    """
    Evaluates telemetry metrics against domain rule threshold engines and categorizes anomalies.
    Returns (is_anomaly, anomaly_category, diagnostic_summary).
    """
    # 1. Security / Human Activity (Illegal Net Dragging / Poaching / Propeller Cavitation)
    if turbidity_ntu > 30.0 or (kd is not None and kd > 1.2):
        return (
            True,
            AnomalyCategory.SECURITY_POACHING,
            "Severe turbidity spike & underwater optical attenuation indicate potential illegal motor dredging or net dragging."
        )

    # 2. Chemical Balance (Acidic Runoff / Industrial Chemical Spill / TDS Surge)
    if ph < 5.5 or ph > 9.0 or tds_ppm > 500.0:
        return (
            True,
            AnomalyCategory.CHEMICAL_BALANCE,
            f"Chemical imbalance detected: pH {ph} or TDS {tds_ppm} ppm breaches safe ecological limits."
        )

    # 3. Biological (Eutrophication / Micro-Algae / Cyanobacteria Toxicity Risk)
    if do_mg_l < 3.5 or turbidity_ntu > 15.0:
        return (
            True,
            AnomalyCategory.BIOLOGICAL,
            f"Biological alert: Dissolved oxygen dip ({do_mg_l} mg/L) or turbidity ({turbidity_ntu} NTU) indicates eutrophication risk."
        )

    # 4. Physical Anomaly (Thermal Stratification / Extreme Heat Spike)
    if temp_c > 32.0 or temp_c < 4.0:
        return (
            True,
            AnomalyCategory.PHYSICAL_ANOMALY,
            f"Physical thermal anomaly: Water temperature {temp_c}°C outside normal baseline bounds."
        )

    return False, None, "Water parameters are within normal baseline."

def calculate_wqi(
    ph: float,
    temp_c: float,
    turbidity_ntu: float,
    do_mg_l: float,
    tds_ppm: float,
    depth_m: Optional[float] = None,
    light_surface_lux: Optional[float] = None,
    light_underwater_lux: Optional[float] = None,
    kd: Optional[float] = None
) -> Tuple[float, bool, Optional[AnomalyCategory]]:
    """
    Calculates Water Quality Index (WQI) on a 0-100 scale
    and flags categorized domain anomalies.
    """
    # Sub-indices weights
    # pH ideal range: 6.5 - 8.5
    ph_score = 100.0 - abs(ph - 7.0) * 20.0
    ph_score = max(0.0, min(100.0, ph_score))

    # DO ideal range > 5.0 mg/L
    do_score = min(100.0, (do_mg_l / 8.0) * 100.0)
    
    # Turbidity ideal < 10 NTU
    turb_score = max(0.0, 100.0 - (turbidity_ntu * 2.0))

    # TDS ideal < 500 ppm
    tds_score = max(0.0, 100.0 - (tds_ppm / 10.0))

    # Weighted Average
    wqi = (ph_score * 0.3) + (do_score * 0.3) + (turb_score * 0.2) + (tds_score * 0.2)
    wqi_score = round(max(0.0, min(100.0, wqi)), 2)

    # Calculate Kd if missing
    if kd is None and light_surface_lux is not None and light_underwater_lux is not None and depth_m is not None:
        kd = calculate_extinction_coefficient(light_surface_lux, light_underwater_lux, depth_m)

    # Categorized Anomaly Detection
    is_anomaly, category, _ = detect_categorized_anomaly(ph, temp_c, turbidity_ntu, do_mg_l, tds_ppm, kd)

    return wqi_score, is_anomaly, category
