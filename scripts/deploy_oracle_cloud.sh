#!/usr/bin/env bash
# ==============================================================================
# HydraWatch Omninemesis — Oracle Cloud Always Free One-Click Deployment Script
# Target: Oracle Cloud Infrastructure (OCI) Ampere ARM / x86_64 Ubuntu VM
# ==============================================================================

set -e

echo "=== 🚀 Deploying HydraWatch Omninemesis Platform on Oracle Cloud ==="

# Check Docker installation
if ! command -v docker &> /dev/null; then
    echo "[!] Docker not found. Installing Docker Engine..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sh get-docker.sh
    rm get-docker.sh
fi

# Check Docker Compose installation
if ! command -v docker-compose &> /dev/null; then
    echo "[!] Installing Docker Compose..."
    sudo apt-get update && sudo apt-get install -y docker-compose-plugin docker-compose
fi

echo "[+] Preparing directories and database volumes..."
mkdir -p backend/reports_storage
mkdir -p nginx

echo "[+] Building and launching Docker container stack..."
docker-compose down || true
docker-compose up -d --build

echo "=== ✅ Deployment Complete! ==="
echo "Access Next.js Web App  : http://$(curl -s ifconfig.me)"
echo "Access FastAPI Docs API : http://$(curl -s ifconfig.me)/docs"
echo "API Telemetry Ingest    : http://$(curl -s ifconfig.me)/api/v1/telemetry"
