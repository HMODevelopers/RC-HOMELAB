# Instalación manual del acceso limitado de B04

Instalación realizada por Carlos el 28/12/2026. El bloque siguiente queda como registro; no debe repetirse sobre la instalación existente. El usuario `carlos_dev` necesitó intervención administrativa para instalar los archivos. No se solicita ni se almacena la contraseña; debe introducirse únicamente en la terminal SSH del servidor.

Los archivos preparados están en `/tmp/rc-homelab-b04-access.UDzS1oZ4`. Los cinco scripts contienen comandos fijos sin argumentos externos; los de SMART consultan únicamente `/dev/sda` o `/dev/sdb`. Usan `env -i` y rutas absolutas. La regla sólo autoriza esos cinco scripts sin argumentos. Las rutas de disco son las observadas el 28/12/2026; si cambia su asignación, se deberá revisar esta lista de forma explícita. El acceso no permite comandos arbitrarios ni pruebas SMART destructivas.

En una terminal, conecta al servidor:

```bash
ssh -t carlos_dev@192.168.1.12
```

En la sesión SSH, ejecuta el siguiente bloque completo. Comprueba que termina con `INSTALACIÓN COMPLETADA`. Si se interrumpe o muestra un error, no repitas el bloque ni ejecutes limpiezas: comunica la salida para revisar el estado. Se comprobarán los hashes de los archivos instalados antes de activar la regla; se validarán la sintaxis aislada y la configuración completa con `visudo`.

```bash
sudo -v && (
  set -eu
  stage=/tmp/rc-homelab-b04-access.UDzS1oZ4
  for name in rc-homelab-pvs rc-homelab-vgs rc-homelab-lvs rc-homelab-smart-sda rc-homelab-smart-sdb; do
    if test -e "/usr/local/sbin/$name" || test -L "/usr/local/sbin/$name"; then
      printf 'Ya existe %s; instalación cancelada.\n' "$name" >&2; exit 1
    fi
  done
  for file in /etc/sudoers.d/rc-homelab-b04 /etc/sudoers.d/.rc-homelab-b04-pending; do
    if test -e "$file" || test -L "$file"; then
      printf 'Ya existe %s; instalación cancelada.\n' "$file" >&2; exit 1
    fi
  done
  sudo /usr/sbin/visudo -c -f /etc/sudoers
  for name in rc-homelab-pvs rc-homelab-vgs rc-homelab-lvs rc-homelab-smart-sda rc-homelab-smart-sdb; do
    sudo /usr/bin/install -o root -g root -m 0755 "$stage/$name" "/usr/local/sbin/$name"
  done
  sudo /usr/bin/sha256sum -c <<'RC_HOMELAB_HASHES'
96fb043af71d55e791a51090519833f58dc5a9139406fd0295d377d60012090d  /usr/local/sbin/rc-homelab-pvs
825893b4e2d7bbb586f5dd7990672de8835e01be9e3396fc7a2e89fe4298c4df  /usr/local/sbin/rc-homelab-vgs
c5cc0ca287710daaeb61398b7af6b2e57e8d7c50508eb7d6a18c0bd753320eae  /usr/local/sbin/rc-homelab-lvs
91eebcc9a525b70b86a7ceabd4b82abb08674891e63cd581a666aa329f073b68  /usr/local/sbin/rc-homelab-smart-sda
5b0253c03878430c3b92fe0d458eec3e433db9e7b9880974c1f7bef485495840  /usr/local/sbin/rc-homelab-smart-sdb
RC_HOMELAB_HASHES
  sudo /usr/bin/install -o root -g root -m 0440 "$stage/rc-homelab-b04.sudoers" /etc/sudoers.d/.rc-homelab-b04-pending
  sudo /usr/bin/sha256sum -c <<'RC_HOMELAB_POLICY_HASH'
ecdc7288804659622a85264d41852e24f1facdd96f84cb24334d24518063fe4b  /etc/sudoers.d/.rc-homelab-b04-pending
RC_HOMELAB_POLICY_HASH
  sudo /usr/sbin/visudo -c -f /etc/sudoers.d/.rc-homelab-b04-pending
  sudo /usr/bin/mv /etc/sudoers.d/.rc-homelab-b04-pending /etc/sudoers.d/rc-homelab-b04
  sudo /usr/sbin/visudo -c -f /etc/sudoers
  printf '\nINSTALACIÓN COMPLETADA\n'
)
```

Verificación realizada: los cinco archivos son propiedad de root y coinciden con los hashes; `sudo -k -n` rechazó argumentos adicionales y un ejecutable ajeno. Las cinco consultas sin contraseña funcionaron y una muestra real se recibió en la base de desarrollo. `carlos_dev` ya tenía una regla administrativa general con contraseña; esta instalación no la creó ni la modificó. La instancia temporal conservó y recuperó la cola anterior; posteriormente se verificaron muestras periódicas separadas por 30,001 s.

## Reversión posterior, si Carlos la autoriza

Retirar primero la regla y validar la configuración; retirar únicamente los cinco scripts de este paquete después de comprobar sus hashes y propiedad. No se borran datos ni dispositivos. Una vez retirado el acceso, el colector vuelve al modo sin privilegios y puede mostrar información no disponible.

```bash
sudo /usr/bin/rm /etc/sudoers.d/rc-homelab-b04
sudo /usr/sbin/visudo -c -f /etc/sudoers
sudo /usr/bin/rm /usr/local/sbin/rc-homelab-pvs /usr/local/sbin/rc-homelab-vgs /usr/local/sbin/rc-homelab-lvs /usr/local/sbin/rc-homelab-smart-sda /usr/local/sbin/rc-homelab-smart-sdb
```
