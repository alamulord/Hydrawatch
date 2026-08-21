import os
import sys
import tempfile
import pytest

# Add project root to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from edge.orange_pi_gateway import OrangePiOfflineCache, read_stm32_uart_stream

@pytest.fixture
def opi_cache():
    tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    tmp_path = tmp.name
    tmp.close()

    cache_obj = OrangePiOfflineCache(db_path=tmp_path)
    yield cache_obj

    if os.path.exists(tmp_path):
        try:
            os.remove(tmp_path)
        except OSError:
            pass

def test_stm32_uart_stream_structure():
    packet = read_stm32_uart_stream()
    assert packet["hw"] == "STM32F407"
    assert "ph" in packet
    assert "temperature_c" in packet
    assert "turbidity_ntu" in packet
    assert "dissolved_oxygen_mg_l" in packet

def test_orange_pi_store_and_forward_cache(opi_cache: OrangePiOfflineCache):
    assert opi_cache.get_queued_count() == 0

    opi_cache.enqueue({
        "device_id": "HW-ASV-OPI-TEST",
        "metrics": {"ph": 7.1, "temperature_c": 22.5}
    })

    assert opi_cache.get_queued_count() == 1

    flushed = []
    def mock_4g_callback(payload):
        flushed.append(payload)
        return True

    count = opi_cache.flush_queue(mock_4g_callback)
    assert count == 1
    assert opi_cache.get_queued_count() == 0
