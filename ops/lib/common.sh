# shellcheck shell=bash
# Messages, folders, Docker. Read in by ops/portos.

REPO_ROOT="$(cd -- "$OPS_DIR/.." && pwd)"
# Next to a checkout called "app" (~/server/portos/app), otherwise inside it.
if [[ "$(basename -- "$REPO_ROOT")" == app ]]; then
  STATE_DIR="$(dirname -- "$REPO_ROOT")/state"
else
  STATE_DIR="$REPO_ROOT/.state"
fi

say() { printf '%s\n' "$*"; }
warn() { printf '! %s\n' "$*" >&2; }
die() {
  printf '✗ %s\n' "$*" >&2
  exit 1
}

need_tools() {
  local tool
  for tool in git curl flock; do
    command -v "$tool" >/dev/null || die "this server has no $tool. Install: sudo apt install git curl util-linux"
  done
  command -v docker >/dev/null || die 'this server has no Docker. How to install: https://docs.docker.com/engine/install/'
  docker compose version >/dev/null 2>&1 || die 'Docker has no compose plugin. Install: sudo apt install docker-compose-plugin'
  docker info >/dev/null 2>&1 || die "Docker does not answer this user. Turn it on: sudo systemctl enable --now docker. Give access: sudo usermod -aG docker $(id -un), then log in again"
}

# Two commands that change something never run at once. `update` keeps the lock when it hands over to its new version.
take_lock() {
  mkdir -p "$STATE_DIR/caddy" 2>/dev/null && [[ -w "$STATE_DIR" ]] ||
    die "no access to $STATE_DIR. Run the command as the same user as the first time"
  chmod 700 "$STATE_DIR"
  [[ -z "${PORTOS_LOCKED:-}" ]] || return 0
  exec 9>"$STATE_DIR/lock"
  flock -n 9 || die 'another ops/portos command is running. Wait for it to finish'
  export PORTOS_LOCKED=1
}

git_here() { git -C "$REPO_ROOT" "$@"; }

# --- Docker ------------------------------------------------------------------

compose() {
  local folder="$OPS_DIR/compose" files
  files=(-f "$folder/compose.yaml")
  [[ "$PORTOS_PROXY" != own ]] || files+=(-f "$folder/compose.caddy.yaml")
  [[ -z "$PORTOS_NETWORK" ]] || files+=(-f "$folder/compose.network.yaml")
  PORTOS_STATE="$STATE_DIR" PORTOS_RELEASE="${PORTOS_RELEASE:-none}" \
    docker compose --progress quiet -p portos --env-file /dev/null "${files[@]}" "$@"
}

container_of() { docker ps -aq --filter label=com.docker.compose.project=portos --filter label=com.docker.compose.oneoff=False --filter "label=com.docker.compose.service=$1" | head -n 1; }

is_running() {
  local id
  id="$(container_of "$1")"
  [[ -n "$id" && "$(docker inspect -f '{{.State.Running}}' "$id")" == true ]]
}

# --- the server --------------------------------------------------------------

# From the kernel's own table, so it needs neither root nor other programs.
port_is_busy() {
  local hex
  printf -v hex ':%04X' "$1"
  { cat /proc/net/tcp /proc/net/tcp6 2>/dev/null || true; } |
    awk -v port="$hex" '$4 == "0A" && substr($2, length($2) - 4) == port { busy = 1 } END { exit !busy }'
}

free_port_from() {
  local port="$1"
  while port_is_busy "$port"; do port=$((port + 1)); done
  echo "$port"
}
