#!/usr/bin/env python3
"""Builds public/linux/ from Ubuntu 18.04 i386 packages. Run: python3 scripts/linux-image/build.py

Needs dpkg-deb. The packages are pinned by checksum, so the output only changes when this file does.
"""
import gzip, hashlib, os, shutil, subprocess, tempfile, urllib.request

POOL = "http://archive.ubuntu.com/ubuntu/pool/main/"
PACKAGES = {
    "l/linux/linux-image-4.15.0-213-generic_4.15.0-213.224_i386.deb": "da5497ea532127f11b9be52628cf3f5b6f65100e69866c2291752092f043529d",
    "l/linux/linux-modules-4.15.0-213-generic_4.15.0-213.224_i386.deb": "076985ccd17b561d5feddf434dcaf48c915208801ba4325bb81c41be742862f7",
    "s/seabios/seabios_1.10.2-1ubuntu1_all.deb": "977fe38fe2eaae8666b1201ae742db8619f2dea928932a35af9907164aacae62",
    "b/busybox/busybox-static_1.27.2-2ubuntu3.4_i386.deb": "5185502a1fa5893b87cbf17b2f39492b8cf3d7ad73d79bd215f405949d80a34b",
    "b/bash/bash_4.4.18-2ubuntu1.3_i386.deb": "e3bd3ace7d76ad857bc4ae14e856ce02acef847012a8b3f263cb705707aeb0f6",
    "g/glibc/libc6_2.27-3ubuntu1.6_i386.deb": "b5b72ab4176ee5f1d3e364fae9a2a502c87abd6436341ff78f3b65583d04e766",
    "n/ncurses/libtinfo5_6.1-1ubuntu1.18.04.1_i386.deb": "2bd579eb8853721477b6e2488de089df8a6eff2f3f6013ecad804feec92662b1",
}
OUTPUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/linux")

work = tempfile.mkdtemp()
R = os.path.join(work, "root")
for path, checksum in PACKAGES.items():
    data = urllib.request.urlopen(POOL + path).read()
    if hashlib.sha256(data).hexdigest() != checksum:
        raise SystemExit("checksum mismatch: " + path)
    package = os.path.join(work, os.path.basename(path))
    with open(package, "wb") as f:
        f.write(data)
    subprocess.run(["dpkg-deb", "-x", package, R], check=True)

out = {}


def add(name, data=b'', mode=0o100755, rdev=(0,0)): out[name]=(mode,data,rdev)
def d(name): add(name, mode=0o40755)
for n in 'bin lib lib/modules proc sys dev etc tmp mnt mnt/portos root'.split(): d(n)
add('dev/console', mode=0o20600, rdev=(5,1))
def read(path):
    if os.path.islink(path):
        path = os.path.join(os.path.dirname(path), os.readlink(path))
    with open(path, "rb") as f:
        return f.read()
add('bin/busybox', read(R+'/bin/busybox'))
for a in 'sh mount insmod setsid cttyhack ls cat cp mv rm mkdir rmdir grep sed awk head tail sort uniq wc find xargs touch echo pwd env stty clear less vi nano tar gzip du df ps kill sleep date whoami uname dirname basename cut tr tee diff patch md5sum sha256sum chmod ln sync poweroff reboot free top which printf seq yes od hexdump'.split():
    add('bin/'+a, b'busybox', mode=0o120777)
add('bin/bash', read(R+'/bin/bash'))
L=R+'/lib/i386-linux-gnu/'
add('lib/ld-linux.so.2', read(L+'ld-2.27.so'))
for so in ['libc.so.6','libdl.so.2','libtinfo.so.5','libnss_files.so.2']:
    add('lib/'+so, read(L+so))
M=R+'/lib/modules/4.15.0-213-generic/kernel/'
for i,m in enumerate(['fs/fscache/fscache.ko','net/9p/9pnet.ko','net/9p/9pnet_virtio.ko','fs/9p/9p.ko']):
    add('lib/modules/'+os.path.basename(m), read(M+m), mode=0o100644)
add('etc/passwd', b'root:x:0:0:root:/mnt/portos/Documents:/bin/bash\n', 0o100644)
add('etc/profile', b'export PATH=/bin\nexport HOME=/mnt/portos/Documents\nexport HISTFILE=/root/.bash_history\nexport TERM=xterm-256color\nPS1="\\\\u@linux:\\\\w\\\\$ "\ncd\n', 0o100644)
add('etc/nsswitch.conf', b'passwd: files\ngroup: files\n', 0o100644)
add('etc/group', b'root:x:0:\n', 0o100644)
add('init', b'''#!/bin/sh
mount -t proc proc /proc
mount -t sysfs sys /sys
mount -t devtmpfs dev /dev
for m in fscache 9pnet 9pnet_virtio 9p; do insmod /lib/modules/$m.ko; done
# The window size comes with the boot options, and later changes over the second serial port.
for word in $(cat /proc/cmdline); do
  case $word in portos.rows=*) rows=${word#*=};; portos.cols=*) cols=${word#*=};; esac
done
stty -F /dev/ttyS0 rows ${rows:-24} cols ${cols:-80}
while read -r rows cols; do stty -F /dev/ttyS0 rows $rows cols $cols; done < /dev/ttyS1 &
mount -t 9p -o trans=virtio,version=9p2000.L,cache=none host9p /mnt/portos
exec setsid cttyhack /bin/bash --login
''')
def rec(name, mode, data, rdev, ino):
    h='070701'+''.join('%08X'%v for v in (ino,mode,0,0,1,0,len(data),0,0,rdev[0],rdev[1],len(name)+1,0))
    b=h.encode()+name.encode()+b'\0'; b+=b'\0'*(-len(b)%4); b+=data; b+=b'\0'*(-len(b)%4); return b
blob=b''.join(rec(n,*v,i+1) for i,(n,v) in enumerate(out.items()))+rec('TRAILER!!!',0,b'',(0,0),0)
with open(os.path.join(OUTPUT, "initrd.gz"), "wb") as f:
    f.write(gzip.compress(blob, 9, mtime=0))
for source, name in [(R + "/boot/vmlinuz-4.15.0-213-generic", "vmlinuz"), (R + "/usr/share/seabios/bios.bin", "bios.bin")]:
    shutil.copyfile(source, os.path.join(OUTPUT, name))
for name in ["v86.wasm", "libv86.mjs"]:
    shutil.copyfile(os.path.join(OUTPUT, "../../node_modules/v86/build", name), os.path.join(OUTPUT, name))
shutil.rmtree(work)
