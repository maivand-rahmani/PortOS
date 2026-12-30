# Runs one command an app sent, in a folder PortOS prepared: command, input and cwd go in,
# out, err and code come back. Only the first megabyte of each stream is kept.
job=$1
limit=1048576
export PATH=/bin HOME=/mnt/portos/Documents TERM=dumb
cd "$(cat $job/cwd)" 2>/dev/null || { echo "no such folder: $(cat $job/cwd)" >$job/err; echo 1 >$job/code; exit; }
# What is over the limit is still read, so a command that prints a lot runs to its end.
keep() { head -c $limit >$1; cat >/dev/null; }
{ { /bin/bash $job/command <$job/input 2>&3 3>&-; echo $? >$job/code; } | keep $job/out; } 3>&1 | keep $job/err
