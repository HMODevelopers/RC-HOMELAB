import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import collector

class CollectorTests(unittest.TestCase):
    def test_collect_reads_linux_counters(self):
        with patch.object(collector.time, 'sleep'), patch.object(collector, 'cpu_times', side_effect=[(100, 30), (200, 50)]):
            values = collector.collect()
        self.assertAlmostEqual(values['cpu'], 80)
        self.assertGreater(values['ramTotal'], 0)
        self.assertGreaterEqual(values['uptime'], 0)

    def test_sample_records_error_without_fabricating_metrics(self):
        with patch.object(collector, 'collect', side_effect=OSError('privado')):
            value = collector.sample()
        self.assertEqual(value['status'], 'error')
        self.assertEqual(value['error'], 'OSError')
        self.assertNotIn('cpu', value)

    def test_expired_queue_does_not_block_recovery(self):
        with tempfile.TemporaryDirectory() as directory:
            with patch.object(collector, 'QUEUE', Path(directory)/'queue.json'):
                items = [{'observedAt':'2020-01-01T00:00:00+00:00'}, {'observedAt':collector.datetime.now(collector.timezone.utc).isoformat()}]
                collector.expire(items)
                self.assertEqual(len(items), 1)
                self.assertEqual(len(json.loads(collector.QUEUE.read_text())), 1)

    def test_partial_batch_is_saved_before_offline_retry(self):
        with tempfile.TemporaryDirectory() as directory:
            with patch.object(collector, 'QUEUE', Path(directory)/'queue.json'):
                items = [{'id':'primero'}, {'id':'segundo'}]
                collector.save(items)
                class Response:
                    status = 200
                    def __enter__(self): return self
                    def __exit__(self, *args): pass
                with patch.object(collector.urllib.request, 'urlopen', side_effect=[Response(), OSError('offline')]):
                    collector.deliver(items)
                self.assertEqual(json.loads(collector.QUEUE.read_text()), [{'id':'segundo'}])

    def test_queue_survives_failure_then_drains(self):
        with tempfile.TemporaryDirectory() as directory:
            with patch.object(collector, 'QUEUE', Path(directory)/'queue.json'):
                items = [{'id':'primero'}, {'id':'segundo'}]
                collector.save(items)
                with patch.object(collector.urllib.request, 'urlopen', side_effect=OSError('offline')):
                    collector.deliver(items)
                self.assertEqual(len(json.loads(collector.QUEUE.read_text())), 2)
                class Response:
                    status = 200
                    def __enter__(self): return self
                    def __exit__(self, *args): pass
                with patch.object(collector.urllib.request, 'urlopen', return_value=Response()):
                    collector.deliver(items)
                self.assertEqual(json.loads(collector.QUEUE.read_text()), [])

if __name__ == '__main__': unittest.main()
