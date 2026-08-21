/*
 * ESP32 Auxiliary Wi-Fi SoftAP Bridge & Field Diagnostic Server
 * Target: ESP32-WROOM-32
 * Role:
 *   1. Bridges local UART stream from STM32 microcontroller over Wi-Fi.
 *   2. Hosts HTTP Server on SoftAP (http://192.168.4.1) for field technicians
 *      to inspect sensor calibration and battery voltage live on a mobile phone/tablet.
 */

#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <ArduinoJson.h>

const char *AP_SSID = "HydraWatch-Field-ASV-01";
const char *AP_PASS = "hydrawatch2026";

WebServer server(80);

// Global live cache of STM32 sensor packet
float live_ph = 7.05;
float live_temp = 22.4;
float live_turb = 5.4;
int battery_pct = 92;

void handleRoot() {
  String html = "<!DOCTYPE html><html><head><title>HydraWatch Field Diagnostic</title>";
  html += "<meta name='viewport' content='width=device-width, initial-scale=1'>";
  html += "<style>body{background:#0f172a;color:#fff;font-family:sans-serif;padding:20px;}";
  html += ".card{background:#1e293b;padding:15px;border-radius:10px;margin-bottom:10px;}";
  html += ".val{font-size:24px;font-weight:bold;color:#06b6d4;}</style></head><body>";
  html += "<h2>HydraWatch ASV Field Diagnostics</h2>";
  html += "<div class='card'><div>pH Sensor</div><div class='val'>" + String(live_ph, 2) + "</div></div>";
  html += "<div class='card'><div>Water Temperature</div><div class='val'>" + String(live_temp, 1) + " &deg;C</div></div>";
  html += "<div class='card'><div>Turbidity</div><div class='val'>" + String(live_turb, 1) + " NTU</div></div>";
  html += "<div class='card'><div>Vessel Battery</div><div class='val'>" + String(battery_pct) + "%</div></div>";
  html += "<p>Status: STM32 UART Stream Active</p></body></html>";

  server.send(200, "text/html", html);
}

void handleTelemetryJson() {
  StaticJsonDocument<256> doc;
  doc["ph"] = live_ph;
  doc["temperature_c"] = live_temp;
  doc["turbidity_ntu"] = live_turb;
  doc["battery_pct"] = battery_pct;

  String output;
  serializeJson(doc, output);
  server.send(200, "application/json", output);
}

void setup() {
  Serial.begin(115200);
  Serial1.begin(115200, SERIAL_8N1, 16, 17); // STM32 UART Rx/Tx

  WiFi.softAP(AP_SSID, AP_PASS);
  IPAddress myIP = WiFi.softAPIP();
  Serial.print("ESP32 Field Access Point IP: ");
  Serial.println(myIP);

  server.on("/", handleRoot);
  server.on("/api/diagnostics", handleTelemetryJson);
  server.begin();
}

void loop() {
  server.handleClient();
  // Read incoming STM32 UART packets
  if (Serial1.available()) {
    String line = Serial1.readStringUntil('\n');
    StaticJsonDocument<512> doc;
    DeserializationError err = deserializeJson(doc, line);
    if (!err) {
      if (doc.containsKey("ph")) live_ph = doc["ph"];
      if (doc.containsKey("temp")) live_temp = doc["temp"];
      if (doc.containsKey("turb")) live_turb = doc["turb"];
      if (doc.containsKey("battery")) battery_pct = doc["battery"];
    }
  }
}
