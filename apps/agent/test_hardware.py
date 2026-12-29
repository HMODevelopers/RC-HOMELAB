import unittest
import tempfile
import subprocess
from pathlib import Path
from unittest.mock import patch
import hardware

class HardwareTests(unittest.TestCase):
    def setUp(self):
        hardware._previous.clear()
        hardware._smart_cache.clear()

    def test_counters_do_not_invent_first_sample_and_detect_reset(self):
        self.assertEqual(hardware.rate('nic', [100, 50], 10), [None, None])
        self.assertEqual(hardware.rate('nic', [200, 90], 20), [10, 4])
        self.assertEqual(hardware.rate('nic', [10, 100], 30), [None, 1])

    def test_smart_exit_bits_and_cached_errors_are_visible(self):
        data = {'smartctl': {'exit_status': 8, 'messages': []}, 'smart_status': {'passed': False},
                'ata_smart_attributes': {'table': [{'id': 197, 'name': 'Pending', 'raw': {'value': 2}}]}}
        with patch.object(hardware, 'command', return_value=(data, None)) as cmd:
            first = hardware.smart('/dev/sda', 100)
            second = hardware.smart('/dev/sda', 200)
        self.assertFalse(first['passed'])
        self.assertEqual(first['attributes'][0]['raw'], 2)
        self.assertEqual(first, second)
        self.assertEqual(cmd.call_count, 1)

    def test_sensors_drop_invalid_values_without_replacing_with_zero(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            chip = root / 'hwmon0'
            chip.mkdir()
            (chip / 'name').write_text('test-chip')
            (chip / 'temp1_input').write_text('45000')
            (chip / 'temp1_label').write_text('CPU')
            (chip / 'temp2_input').write_text('900000')
            (chip / 'temp3_input').write_text('invalid')
            with patch.object(hardware, 'Path', return_value=root):
                readings = hardware.sensors()
            self.assertEqual(readings, [{'chip':'test-chip','label':'CPU','celsius':45.0}])

    def test_invalid_smart_temperature_is_not_a_reading(self):
        with patch.object(hardware, 'command', return_value=({'smartctl': {'exit_status':0}, 'temperature': {'current':255}}, None)):
            self.assertIsNone(hardware.smart('/dev/sda', 1)['temperature'])

    def test_smart_command_failure_is_not_a_pass(self):
        with patch.object(hardware, 'command', return_value=({'smartctl': {'exit_status':4}}, None)):
            value = hardware.smart('/dev/sda', 1)
        self.assertIsNone(value['passed'])
        self.assertTrue(value['error'])

    def test_read_lvm_uses_only_fixed_helper_without_arguments(self):
        output = {'report': [{'pv': [{'pv_name': '/dev/test'}]}]}
        with patch.object(hardware, 'command', return_value=(output, None)) as run:
            rows, error = hardware.read_lvm('pvs')
        self.assertEqual(rows[0]['pv_name'], '/dev/test')
        self.assertIsNone(error)
        self.assertEqual(run.call_args.args[0], ['/usr/bin/sudo', '-n', '/usr/local/sbin/rc-homelab-pvs'])

    def test_smart_privileged_retry_uses_fixed_device_wrapper(self):
        ok = {'smartctl': {'exit_status': 8}, 'smart_status': {'passed': False}, 'temperature': {'current': 35}}
        with patch.object(hardware, 'command', return_value=(ok, None)) as run:
            result = hardware.smart('/dev/sda', 1)
        self.assertFalse(result['passed'])
        self.assertEqual(result['temperature'], 35)
        self.assertEqual(run.call_args.args[0], ['/usr/bin/sudo', '-n', '/usr/local/sbin/rc-homelab-smart-sda'])

    def test_unknown_disk_never_constructs_privileged_command(self):
        with patch.object(hardware, 'command') as run:
            result=hardware.smart('/dev/unrecognized', 1)
        self.assertEqual(run.call_count, 0)
        self.assertIn('sin consulta SMART autorizada', result['error'])

    def test_lvm_permission_warning_is_not_accepted_as_empty_result(self):
        completed = subprocess.CompletedProcess([], 0, '{"report": []}', 'Permission denied')
        with patch.object(hardware.subprocess, 'run', return_value=completed):
            value, error = hardware.command(['pvs', '--readonly'])
        self.assertIsNone(value)
        self.assertEqual(error, 'consulta fallida')

    def test_smart_exit_bits_are_consistent_with_process_exit(self):
        response = subprocess.CompletedProcess([], 8, '{"smartctl":{"exit_status":8}}', '')
        with patch.object(hardware.subprocess, 'run', return_value=response):
            data, error = hardware.command(['/usr/bin/sudo','-n','/usr/local/sbin/rc-homelab-smart-sda'], smart_output=True)
        self.assertEqual(data['smartctl']['exit_status'], 8)
        self.assertIsNone(error)
        response.returncode = 0
        with patch.object(hardware.subprocess, 'run', return_value=response):
            data, error = hardware.command(['/usr/bin/sudo','-n','/usr/local/sbin/rc-homelab-smart-sda'], smart_output=True)
        self.assertIsNone(data)
        self.assertEqual(error, 'respuesta SMART no válida')
        response.stdout = '{"smartctl":"no válido"}'
        with patch.object(hardware.subprocess, 'run', return_value=response):
            data, error = hardware.command(['/usr/bin/sudo','-n','/usr/local/sbin/rc-homelab-smart-sda'], smart_output=True)
        self.assertIsNone(data)
        self.assertEqual(error, 'respuesta SMART no válida')

    def test_helpers_reject_arguments_before_executing_commands(self):
        root = Path(__file__).resolve().parents[2] / 'ops' / 'b04-readonly'
        for name in ('rc-homelab-pvs', 'rc-homelab-vgs', 'rc-homelab-lvs', 'rc-homelab-smart-sda', 'rc-homelab-smart-sdb'):
            result = subprocess.run(['/bin/sh', str(root / name), '--unexpected'], capture_output=True)
            self.assertEqual(result.returncode, 64, name)

    def test_smart_missing_tool_does_not_report_health(self):
        with patch.object(hardware, 'command', return_value=(None, 'herramienta no instalada')):
            value = hardware.smart('/dev/sda', 100)
        self.assertEqual(value['error'], 'herramienta no instalada')
        self.assertNotIn('passed', value)

if __name__ == '__main__': unittest.main()
