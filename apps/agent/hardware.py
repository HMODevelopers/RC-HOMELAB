"""Observaciones Linux de sólo lectura; nunca ejecuta comandos suministrados por clientes."""
import json
import math
import os
import re
import subprocess
import time
from pathlib import Path

SMART_INTERVAL = 3600
_smart_cache = {}
_previous = {}

# Los destinos privilegiados son fijos y no aceptan argumentos.
LVM_HELPERS = {name: '/usr/local/sbin/rc-homelab-' + name for name in ('pvs', 'vgs', 'lvs')}
SMART_HELPERS = {'/dev/sda': '/usr/local/sbin/rc-homelab-smart-sda', '/dev/sdb': '/usr/local/sbin/rc-homelab-smart-sdb'}
SUDO = '/usr/bin/sudo'


def command(args, timeout=2, smart_output=False):
    try:
        result = subprocess.run(args, capture_output=True, text=True, timeout=timeout, check=False,
                                env={'PATH': '/usr/sbin:/usr/bin:/sbin:/bin', 'LC_ALL': 'C'})
        # smartctl usa bits de salida para informar condiciones SMART; su JSON sigue siendo útil.
        if not smart_output and (result.returncode or 'permission denied' in result.stderr.lower() or 'failure to communicate' in result.stderr.lower()):
            return None, 'consulta fallida'
        try:
            data = json.loads(result.stdout)
            if smart_output:
                metadata = data.get('smartctl') if isinstance(data, dict) else None
                status = metadata.get('exit_status') if isinstance(metadata, dict) else None
                if type(status) is not int or status < 0 or status > 255 or status != result.returncode:
                    return None, 'respuesta SMART no válida'
            return data, None
        except (ValueError, TypeError):
            return None, 'salida no disponible'
    except FileNotFoundError:
        return None, 'herramienta no instalada'
    except PermissionError:
        return None, 'permiso insuficiente'
    except subprocess.TimeoutExpired:
        return None, 'tiempo de espera agotado'
    except OSError:
        return None, 'error de lectura'


def smart(device, now):
    cached = _smart_cache.get(device)
    if cached and now - cached[0] < SMART_INTERVAL:
        return cached[1]
    helper = SMART_HELPERS.get(device)
    if helper:
        data, error = command([SUDO, '-n', helper], timeout=5, smart_output=True)
    else:
        data, error = None, 'disco sin consulta SMART autorizada'
    result = {'observedAt': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'error': error}
    if data:
        messages = data.get('smartctl', {}).get('messages', [])
        exit_status = data.get('smartctl', {}).get('exit_status', 0)
        if exit_status & 7:
            result['error'] = 'acceso o consulta SMART fallida'
        temperature = data.get('temperature', {}).get('current')
        if not isinstance(temperature, (int, float)) or isinstance(temperature, bool) or not math.isfinite(temperature) or not -40 <= temperature <= 150:
            temperature = None
        result.update(passed=data.get('smart_status', {}).get('passed'),
                      temperature=temperature,
                      powerOnHours=data.get('power_on_time', {}).get('hours'),
                      messages=[str(m.get('string', ''))[:200] for m in messages[:5]],
                      exitStatus=exit_status)
        attributes = data.get('ata_smart_attributes', {}).get('table', [])
        result['attributes'] = [{'id': a.get('id'), 'name': a.get('name'), 'value': a.get('value'),
                                 'threshold': a.get('thresh'), 'whenFailed': a.get('when_failed'),
                                 'raw': a.get('raw', {}).get('value')}
                                for a in attributes[:64] if a.get('id') in (5, 187, 188, 196, 197, 198, 199)]
        nvme = data.get('nvme_smart_health_information_log', {})
        result['nvme'] = {k: nvme[k] for k in ('critical_warning', 'media_errors', 'num_err_log_entries', 'percentage_used', 'available_spare', 'available_spare_threshold') if k in nvme}
    _smart_cache[device] = (now, result)
    return result


def sensors():
    found = []
    for base in sorted(Path('/sys/class/hwmon').glob('hwmon*')):
        try:
            chip = (base / 'name').read_text().strip()[:100]
        except OSError:
            continue
        for path in sorted(base.glob('temp*_input')):
            try:
                value = float(path.read_text()) / 1000
                if not math.isfinite(value) or not -40 <= value <= 150:
                    continue
                labelpath = path.with_name(path.name.replace('_input', '_label'))
                label = labelpath.read_text().strip()[:100] if labelpath.exists() else path.stem
                found.append({'chip': chip, 'label': label, 'celsius': value})
            except (OSError, ValueError):
                continue
    return found[:128]


def rate(key, values, now):
    previous = _previous.get(key)
    _previous[key] = (now, values)
    if not previous or now <= previous[0] or len(values) != len(previous[1]):
        return [None] * len(values)
    return [(current-old)/(now-previous[0]) if current >= old else None for current, old in zip(values, previous[1])]


def network(now):
    result = []
    for path in sorted(Path('/sys/class/net').glob('*')):
        try:
            rx = int((path / 'statistics/rx_bytes').read_text())
            tx = int((path / 'statistics/tx_bytes').read_text())
            speed = None
            try:
                speed = int((path / 'speed').read_text())
                if speed <= 0: speed = None
            except (OSError, ValueError): pass
            r, t = rate('net:' + path.name, [rx, tx], now)
            result.append({'name': path.name, 'state': (path / 'operstate').read_text().strip(),
                           'speedMbps': speed, 'rxBytes': rx, 'txBytes': tx, 'rxPerSecond': r, 'txPerSecond': t})
        except (OSError, ValueError): continue
    return result[:128]


def processes(now):
    rows = []
    live = set()
    ticks = os.sysconf('SC_CLK_TCK')
    page = os.sysconf('SC_PAGE_SIZE')
    for path in Path('/proc').iterdir():
        if not path.name.isdigit(): continue
        try:
            stat = (path / 'stat').read_text()
            end = stat.rfind(')')
            name = stat[stat.find('(')+1:end][:100]
            parts = stat[end+2:].split()
            elapsed = int(parts[11]) + int(parts[12])
            start = int(parts[19])
            memory = max(0, int(parts[21])) * page
            key = 'pid:' + path.name + ':' + str(start)
            live.add(key)
            cpu = rate(key, [elapsed], now)[0]
            rows.append({'pid': int(path.name), 'name': name, 'state': parts[0], 'cpuPercent': None if cpu is None else cpu * 100 / ticks, 'memoryBytes': memory})
        except (OSError, ValueError, IndexError): continue
    for key in list(_previous):
        if key.startswith('pid:') and key not in live:
            del _previous[key]
    rows.sort(key=lambda r: (r['cpuPercent'] or 0, r['memoryBytes']), reverse=True)
    # No se leen argumentos, entorno ni descriptores: pueden contener secretos.
    return rows[:512], len(rows)


def disk_io(now):
    rows = []
    try:
        for line in Path('/proc/diskstats').read_text().splitlines():
            f = line.split()
            if len(f) < 14: continue
            name = f[2]
            if not (Path('/sys/block') / name).exists(): continue
            read, write = int(f[5]) * 512, int(f[9]) * 512
            r, w = rate('disk:' + name, [read, write], now)
            rows.append({'name': name, 'readBytes': read, 'writeBytes': write, 'readPerSecond': r, 'writePerSecond': w})
    except (OSError, ValueError): pass
    return rows[:128]


def read_lvm(key):
    helper = LVM_HELPERS[key]
    value, error = command([SUDO, '-n', helper], timeout=5)
    if error:
        return [], error
    try:
        rows = value['report'][0][key[:-1]]
        if not isinstance(rows, list): raise ValueError()
        return rows, None
    except (TypeError, KeyError, IndexError, ValueError):
        return [], 'salida de LVM no válida'


def collect_hardware():
    now = time.monotonic()
    errors = {}
    block, error = command(['lsblk', '--json', '--bytes', '--output', 'NAME,PATH,TYPE,MODEL,SIZE,ROTA,FSTYPE,MOUNTPOINTS'])
    if error: errors['lsblk'] = error
    disks = []
    smart_deadline = time.monotonic() + 6
    for disk in (block or {}).get('blockdevices', [])[:128]:
        if disk.get('type') == 'disk' and re.fullmatch(r'/dev/[A-Za-z0-9._-]+', disk.get('path') or ''):
            cached = _smart_cache.get(disk['path'])
            if cached and now - cached[0] < SMART_INTERVAL:
                disk['smart'] = cached[1]
            elif time.monotonic() < smart_deadline:
                disk['smart'] = smart(disk['path'], now)
            else:
                disk['smart'] = cached[1] if cached else {'error': 'consulta pendiente'}
        disks.append(disk)
    mounts, error = command(['findmnt', '--json', '--bytes', '--output', 'TARGET,SOURCE,FSTYPE,SIZE,USED,AVAIL', '--list'])
    if error: errors['findmnt'] = error
    lvm = {}
    for key, cmd in [('pvs', 'pvs'), ('vgs', 'vgs'), ('lvs', 'lvs')]:
        lvm[key], error = read_lvm(cmd)
        if error: errors[key] = error
    model = None
    try:
        for line in Path('/proc/cpuinfo').read_text().splitlines():
            if line.startswith('model name'):
                model = line.split(':', 1)[1].strip()[:200]; break
    except OSError: errors['cpu'] = 'error de lectura'
    process_rows, process_count = processes(now)
    return {'cpuModel': model, 'sensors': sensors(), 'disks': disks, 'mounts': (mounts or {}).get('filesystems', [])[:256],
            'lvm': lvm, 'diskIo': disk_io(now), 'network': network(now), 'processes': process_rows, 'processCount': process_count, 'errors': errors}
