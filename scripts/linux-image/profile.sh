export PATH=/bin
export HOME=/mnt/portos/Documents
export HISTFILE=/root/.bash_history
export TERM=xterm-256color
PS1="\\u@portos:\\w\\$ "
# Remembered so PortOS can end this terminal when its window closes.
echo $$ > /run/$(basename $(tty)).pid
cd
