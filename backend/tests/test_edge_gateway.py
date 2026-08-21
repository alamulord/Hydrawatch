import os
import sys
import tempfile
import pytest

# Add project root to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from edge.gateway_daemon import OfflineCache

@pytest.fixture
def cache():
    # Create temp file path
    tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    tmp_path = tmp.name
    tmp.close()

    cache_obj = OfflineCache(db_path=tmp_path)
    yield cache_obj

    if os.path.exists(tmp_path):
        try:
            os.remove(tmp_path)
        except OSError:
            pass

def test_offline_cache_enqueue_and_flush(cache: OfflineCache):
    # Initial count must be 0
    assert cache.get_queued_count() == 0

    # 1. Enqueue 3 test packets
    for i in range(3):
        cache.enqueue({
            "device_id": "HW-ASV-TEST",
            "metrics": {"ph": 7.0 + i, "temperature_c": 22.0}
        })

    assert cache.get_queued_count() == 3

    # 2. Mock success callback function
    flushed_items = []
    def mock_post_success(payload):
        flushed_items.append(payload)
        return True

    # 3. Flush queue
    flushed_count = cache.flush_queue(mock_post_success)
    assert flushed_count == 3
    assert cache.get_queued_count() == 0
    assert len(flushed_items) == 3

def test_offline_cache_partial_flush_on_failure(cache: OfflineCache):
    # Enqueue 3 packets
    for i in range(3):
        cache.enqueue({"sample": i})

    assert cache.get_queued_count() == 3

    # Mock callback that fails on 2nd packet
    attempts = [0]
    def mock_post_partial(payload):
        attempts[0] += 1
        return attempts[0] == 1 # First succeeds, second fails

    flushed_count = cache.flush_queue(mock_post_partial)
    assert flushed_count == 1
    assert cache.get_queued_count() == 2
