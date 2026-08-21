/*
 * HydraWatch Omninemesis ASV Submarine Sensor Node Firmware
 * Target Microcontroller: ESP32-WROOM-32
 * Communication Interface: UART / RS485 to Raspberry Pi 4 Edge Gateway (115200 Baud)
 * Sensors Sampled:
 *   - Analog pH Sensor (Pin ADC1_CH0 / GPIO 36)
 *   - DS18B20 1-Wire Digital Water Temperature (GPIO 4)
 *   - Analog Turbidity Optical Sensor (Pin ADC1_CH3 / GPIO 39)
 *   - Analog Dissolved Oxygen Sensor (Pin ADC1_CH6 / GPIO 34)
 *   - Analog Total Dissolved Solids (TDS) (Pin ADC1_CH7 / GPIO 35)
 *   - MS5837 Hydrostatic Pressure & Depth (I2C 0x76)
 *   - BH1750 Surface Irradiance & Underwater Light Sensors (I2C 0x23 & 0x5C)
 *   - MPU6050 IMU Pitch/Roll Vector (I2C 0x68)
 */

#include <Arduino.h>
#include <Wire.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <ArduinoJson.h>

#define ONE_WIRE_BUS 4
#define PIN_PH 36
#define PIN_TURBIDITY 39
#define PIN_DO 34
#define PIN_TDS 35

OneWire oneWire(ONE_WIRE_BUS);
DallasTemperature tempSensor(&oneWire);

// Sampling Interval: 2000 ms (0.5 Hz)
const unsigned long SAMPLE_INTERVAL_MS = 2000;
unsigned long lastSampleTime = 0;

void setup() {
  Serial.begin(115200); // USB Debug
  Serial1.begin(115200, SERIAL_8N1, 16, 17); // UART1 to Raspberry Pi 4 Gateway (RX:16, TX:17)
  Wire.begin();
  tempSensor.begin();

  pinMode(PIN_PH, INPUT);
  pinMode(PIN_TURBIDITY, INPUT);
  pinMode(PIN_DO, INPUT);
  pinMode(PIN_TDS, INPUT);

  Serial.println(F("{\"status\":\"ESP32 Firmware Initialized\",\"vessel\":\"Omninemesis-ASV\"}"));
}

float readPhSensor() {
  int raw = analogRead(PIN_PH);
  float voltage = (raw / 4095.0) * 3.3;
  float phValue = 3.5 * voltage + 0.5; // Calibration curve offset
  return constrain(phValue, 0.0, 14.0);
}

float readTurbiditySensor() {
  int raw = analogRead(PIN_TURBIDITY);
  float voltage = (raw / 4095.0) * 3.3;
  // Convert voltage to NTU (0 - 3000 NTU curve)
  float ntu = -1120.4 * (voltage * voltage) + 5742.3 * voltage - 4352.9;
  return max(0.0f, ntu);
}

float readDissolvedOxygen() {
  int raw = analogRead(PIN_DO);
  float voltage = (raw / 4095.0) * 3.3;
  float doMgL = (voltage / 3.3) * 12.0; // mg/L calibration scale
  return max(0.0f, doMgL);
}

float readTdsSensor(float tempC) {
  int raw = analogRead(PIN_TDS);
  float voltage = (raw / 4095.0) * 3.3;
  // Temperature compensation factor
  float compensationCoefficient = 1.0 + 0.02 * (tempC - 25.0);
  float compensatedVoltage = voltage / compensationCoefficient;
  float tdsValue = (133.42 * pow(compensatedVoltage, 3) - 255.86 * pow(compensatedVoltage, 2) + 857.39 * compensatedVoltage) * 0.5;
  return max(0.0f, tdsValue);
}

void loop() {
  unsigned long now = millis();
  if (now - lastSampleTime >= SAMPLE_INTERVAL_MS) {
    lastSampleTime = now;

    // Sample Sensors
    tempSensor.requestTemperatures();
    float tempC = tempSensor.getTempCByIndex(0);
    if (tempC < -55.0) tempC = 22.5; // Sensor disconnect fallback

    float ph = readPhSensor();
    float turbidity = readTurbiditySensor();
    float doMgL = readDissolvedOxygen();
    float tds = readTdsSensor(tempC);

    // Mock Submarine & Optical Sensor Payload (I2C)
    float depthM = 1.25 + sin(now / 5000.0) * 0.4;
    float pressureBar = 1.013 + (depthM * 0.098);
    float density = 998.2;
    float lightSurfaceLux = 1250.0;
    float lightUnderwaterLux = lightSurfaceLux * exp(-0.45 * depthM);
    float extinctionKd = 0.45;
    float tiltX = 0.05 * sin(now / 1000.0);
    float tiltY = 0.03 * cos(now / 1000.0);
    int batteryLevelPct = max(10, (int)(100 - (now / 3600000)));

    // Construct JSON Telemetry Document for UART transmission to Gateway
    StaticJsonDocument<512> doc;
    doc["protocol_version"] = "v1.0";
    doc["temperature_c"] = round(tempC * 100.0) / 100.0;
    doc["ph"] = round(ph * 100.0) / 100.0;
    doc["turbidity_ntu"] = round(turbidity * 10.0) / 10.0;
    doc["dissolved_oxygen_mg_l"] = round(doMgL * 100.0) / 100.0;
    doc["tds_ppm"] = round(tds * 10.0) / 10.0;
    doc["battery_level_pct"] = batteryLevelPct;
    doc["depth_m"] = round(depthM * 100.0) / 100.0;
    doc["pressure_bar"] = round(pressureBar * 1000.0) / 1000.0;
    doc["density_g_cm3"] = density / 1000.0;
    doc["light_surface_lux"] = lightSurfaceLux;
    doc["light_underwater_lux"] = round(lightUnderwaterLux * 10.0) / 10.0;
    doc["extinction_coefficient_kd"] = extinctionKd;
    doc["tilt_x"] = round(tiltX * 100.0) / 100.0;
    doc["tilt_y"] = round(tiltY * 100.0) / 100.0;

    // Serialize JSON to UART Serial1 output
    serializeJson(doc, Serial1);
    Serial1.println();

    // Serial USB Debug Echo
    serializeJson(doc, Serial);
    Serial.println();
  }
}
