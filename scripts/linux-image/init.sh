#!/bin/sh
# The first program Linux runs. Lines that start with "portos:" show on the startup screen.
mount -t proc proc /proc
mount -t sysfs sys /sys
mount -t devtmpfs dev /dev
mkdir -p /dev/pts
mount -t devpts devpts /dev/pts
echo "portos: loading file system drivers" > /dev/ttyS0
for m in fscache 9pnet 9pnet_virtio 9p; do insmod /lib/modules/$m.ko; done
echo "portos: mounting your files at /mnt/portos" > /dev/ttyS0
mount -t 9p -o trans=virtio,version=9p2000.L,cache=none host9p /mnt/portos
echo "portos: starting the shells" > /dev/ttyS0
# Kernel messages stop here, so they don't land in a terminal.
dmesg -n 1

# Three terminals, one per serial port that works in this emulator. A shell that ends is started again.
for tty in ttyS0 ttyS1 ttyS2; do
  while :; do setsid sh -c "exec 0<>/dev/$tty 1>&0 2>&0; exec /bin/bash --login"; sleep 1; done &
done

# The control channel: PortOS sends window sizes, asks for a fresh terminal and runs commands.
mkdir -p /run
ln -s /proc/self/fd /dev/fd
exec 3<>/dev/hvc0
# Set while it is open: the settings are lost when the last program closes it.
stty raw -echo <&3
echo ready >&3
while read -r command tty rows cols <&3; do
  case $command in
    size) stty -F /dev/$tty rows $rows cols $cols ;;
    reset) kill -9 $(cat /run/$tty.pid) 2>/dev/null; rm -f /run/$tty.pid ;;
    # For these two the second word is the job's number. Each job gets its own process group.
    run)
      setsid sh -c "bash /etc/job.sh /mnt/portos/.portos/$tty; echo done $tty >/dev/hvc0" &
      echo $! > /run/job-$tty ;;
    cancel) kill -9 -$(cat /run/job-$tty) 2>/dev/null ;;
  esac
done
