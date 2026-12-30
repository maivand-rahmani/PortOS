# Runs one command an app sent, in a folder PortOS prepared: command, input and cwd go in,
# out, err and code come back. Only the first megabyte of each stream is kept.
job=$1
limit=1048576
export PATH=/bin HOME=/mnt/portos/Documents TERM=dumb
cd "$(cat $job/cwd)" 2>/dev/null || { echo "no such folder: $(cat $job/cwd)" >$job/err; echo 1 >$job/code; exit; }
{ { /bin/bash $job/command <$job/input 2>&3 3>&-; echo $? >$job/code; } | head -c $limit >$job/out; } 3>&1 | head -c $limit >$job/err
