#!/usr/bin/env python3
"""Colector Linux de solo lectura, sin elevación automática de privilegios."""
import json
import os
import socket
import time
import urllib.request
import uuid
from datetime import datetime, timezone
from pathlib import Path
from hardware import collect_hardware

URL = os.environ.get('METRICS_API', 'http://127.0.0.1:3000/api/v1/metrics/samples')
KEY = os.environ.get('METRICS_AGENT_KEY', '')
SOURCE = os.environ.get('METRICS_SOURCE', '')
KIND = os.environ.get('METRICS_KIND', 'real')
QUEUE = Path(os.environ.get('METRICS_QUEUE', str(Path.home() / '.rc-homelab-metrics-queue.json')))

def cpu_times():
    with open('/proc/stat', encoding='utf-8') as f:
        fields = [int(x) for x in f.readline().split()[1:]]
    return sum(fields[:8]), fields[3] + fields[4]

def collect():
    total1, idle1 = cpu_times()
    time.sleep(1)
    total2, idle2 = cpu_times()
    with open('/proc/meminfo', encoding='utf-8') as f:
        mem = {parts[0].rstrip(':'): int(parts[1]) * 1024 for line in f if len(parts := line.split()) >= 2}
    with open('/proc/uptime', encoding='utf-8') as f:
        uptime = float(f.read().split()[0])
    l1, l5, l15 = os.getloadavg()
    if total2 <= total1:
        raise ValueError('No hay intervalo de CPU válido')
    return {'cpu': 100 * (1 - (idle2-idle1)/(total2-total1)), 'ramUsed': mem['MemTotal']-mem['MemAvailable'], 'ramTotal': mem['MemTotal'], 'swapUsed': mem['SwapTotal']-mem['SwapFree'], 'swapTotal': mem['SwapTotal'], 'load1': l1, 'load5': l5, 'load15': l15, 'uptime': uptime}

def sample():
    result = {'id': str(uuid.uuid4()), 'source': SOURCE, 'hostname': socket.gethostname(), 'kind': KIND, 'observedAt': datetime.now(timezone.utc).isoformat(), 'status': 'ok'}
    try:
        result.update(collect())
        try:
            result['hardware'] = collect_hardware()
        except (OSError, ValueError, KeyError, TypeError) as exc:
            result['hardware'] = {'errors': {'collector': type(exc).__name__}}
    except (OSError, ValueError, KeyError) as exc:
        result.update(status='error', error=type(exc).__name__)
    return result

def save(items):
    QUEUE.parent.mkdir(parents=True, exist_ok=True)
    tmp = QUEUE.with_suffix('.tmp')
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w', encoding='utf-8') as f:
        json.dump(items, f)
    os.replace(tmp, QUEUE)

def deliver(items):
    delivered = 0
    while items:
        req = urllib.request.Request(URL, data=json.dumps(items[0]).encode(), headers={'Authorization': 'Bearer '+KEY, 'Content-Type': 'application/json'}, method='POST')
        try:
            with urllib.request.urlopen(req, timeout=10) as response:
                if response.status != 200:
                    break
        except OSError:
            break
        items.pop(0)
        delivered += 1
        # La API deduplica por UUID: tras un corte se pueden reenviar las
        # últimas muestras sin perder ninguna ni reescribir la cola en cada envío.
        if delivered % 20 == 0:
            save(items)
    if delivered % 20:
        save(items)
    return items

def expire(items):
    # La API conserva únicamente 90 días; una cola antigua no debe bloquear las muestras nuevas.
    now = datetime.now(timezone.utc).timestamp()
    current = [item for item in items if now - datetime.fromisoformat(item['observedAt']).timestamp() < 90 * 86400]
    if len(current) != len(items):
        print('Se descartaron muestras pendientes fuera de la retención de 90 días.', flush=True)
        items[:] = current
        save(items)

def main():
    if len(KEY) < 32 or not SOURCE or KIND not in ('real', 'synthetic'):
        raise SystemExit('Configura METRICS_AGENT_KEY (mínimo 32 caracteres), METRICS_SOURCE y METRICS_KIND.')
    try:
        items = json.loads(QUEUE.read_text(encoding='utf-8')) if QUEUE.exists() else []
    except (ValueError, OSError):
        raise SystemExit('No se pudo leer la cola local; consérvala para revisión.')
    while True:
        started = time.monotonic()
        expire(items)
        items.append(sample())
        save(items)
        deliver(items)
        time.sleep(max(0, 30 - (time.monotonic()-started)))

if __name__ == '__main__':
    main()
