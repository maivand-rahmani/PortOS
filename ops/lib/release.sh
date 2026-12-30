# shellcheck shell=bash
# Versions: build, try, switch, go back. Read in by ops/portos.
#
# An image is named after the commit it was built from, plus the portfolio address, which is built into the page.
# The files `current` and `previous` name the version that runs and the one before it. Only these two images are kept.

release_of() { cat "$STATE_DIR/$1" 2>/dev/null || true; } # current | previous
has_image() { [[ -n "$1" ]] && docker image inspect "portos:$1" >/dev/null 2>&1; }

# Tells one set of edits from another, so that each gets its own image and the previous one stays to go back to.
edits_fingerprint() {
  { git_here diff --binary HEAD && (cd -- "$REPO_ROOT" && git ls-files -z --others --exclude-standard | xargs -0 -r cksum --); } |
    cksum | cut -d' ' -f1
}

# A commit, "-changed<number>" with edits of one's own, "-p<number>" with a portfolio.
release_in_folder() {
  local release
  release="$(git_here rev-parse --short=12 HEAD 2>/dev/null)" || die "$REPO_ROOT is not a git checkout, the version is unknown"
  [[ -z "$(git_here status --porcelain)" ]] || release+="-changed$(edits_fingerprint)"
  [[ -z "$PORTOS_PORTFOLIO" ]] || release+="-p$(printf '%s' "$PORTOS_PORTFOLIO" | cksum | cut -d' ' -f1)"
  echo "$release"
}

# --- build -------------------------------------------------------------------

check_room() {
  local memory disk
  memory="$(awk '/^(MemAvailable|SwapFree):/ { sum += $2 } END { print int(sum / 1024) }' /proc/meminfo)"
  disk="$(df -Pm "$STATE_DIR" | awk 'NR == 2 { print $4 }')"
  ((disk >= 4000)) || die "only $disk MB of disk are free, the build needs about 4000. What takes space: docker system df"
  ((memory >= 2000)) || warn "$memory MB of memory with swap are free, the build needs about 2000. If it breaks off, add swap:
  sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab"
}

build() { # release
  local log="$STATE_DIR/build.log"
  check_room
  say "Building version $1. It takes a few minutes; a running site stays open meanwhile."
  docker build -f "$OPS_DIR/docker/Dockerfile" --build-arg "NEXT_PUBLIC_PORTFOLIO_ORIGIN=$PORTOS_PORTFOLIO" \
    -t "portos:$1" "$REPO_ROOT" >"$log" 2>&1 && return 0
  tail -n 25 "$log" >&2
  warn "the build failed. Its whole log: $log"
  return 1
}

# The new version runs beside the site for a moment, without a port, and has to answer. The site itself isn't touched.
try_release() { # release
  local name=portos-try health='' _
  docker rm -f "$name" >/dev/null 2>&1 || true
  PORTOS_RELEASE="$1" compose run -d --no-deps --name "$name" web >/dev/null || return 1
  for _ in {1..45}; do
    health="$(docker inspect -f '{{.State.Running}} {{.State.Health.Status}}' "$name")"
    [[ "$health" == 'true starting' ]] || break
    sleep 1
  done
  [[ "$health" == 'true healthy' ]] || docker logs --tail 25 "$name" >&2
  docker rm -f "$name" >/dev/null 2>&1 || true
  [[ "$health" == 'true healthy' ]]
}

# --- switch ------------------------------------------------------------------

run_release() { # release
  PORTOS_RELEASE="$1" compose up -d --no-deps --wait --wait-timeout 90 web && page_here >/dev/null
}

# Puts a version in the place of the one that runs. If it doesn't come up there, the old one comes back.
switch_to() { # release
  local before
  before="$(release_of current)"
  if ! run_release "$1"; then
    compose logs --tail 25 web >&2 || true
    [[ -n "$before" && "$before" != "$1" ]] && has_image "$before" || die "version $1 did not come up. What is wrong: ops/portos doctor"
    warn "version $1 did not come up, bringing back $before"
    run_release "$before" || die "$before did not come up either, so the new version is not the reason. What is wrong: ops/portos doctor"
    die "the previous version runs, $before"
  fi
  if [[ "$before" != "$1" ]]; then
    [[ -z "$before" ]] || echo "$before" >"$STATE_DIR/previous"
    echo "$1" >"$STATE_DIR/current"
  fi
  forget_old_images
}

forget_old_images() {
  local tag
  for tag in $(docker image ls portos --format '{{.Tag}}'); do
    [[ "$tag" == "$(release_of current)" || "$tag" == "$(release_of previous)" ]] || docker image rm "portos:$tag" >/dev/null 2>&1 || true
  done
}

# From the files in the folder to a site that runs.
build_and_switch() {
  local release
  release="$(release_in_folder)"
  if ! has_image "$release"; then
    build "$release" || die 'the site was not touched'
  fi
  try_release "$release" || die "version $release does not answer, so the site was not touched"
  switch_to "$release"
}

# The running version was built for another portfolio address.
portfolio_changed() { # current release
  local wanted=''
  [[ -z "$PORTOS_PORTFOLIO" ]] || wanted="p$(printf '%s' "$PORTOS_PORTFOLIO" | cksum | cut -d' ' -f1)"
  local built=''
  [[ "$1" != *-p* ]] || built="p${1##*-p}"
  [[ "$wanted" != "$built" ]]
}

# --- commands ----------------------------------------------------------------

cmd_start() {
  local current
  if ! is_set_up; then
    if [[ -t 0 ]]; then
      ask_portfolio
      ask_domain
    else
      PORTOS_DOMAIN="${PORTOS_DOMAIN:-$DEFAULT_DOMAIN}"
      PORTOS_PORTFOLIO="$DEFAULT_PORTFOLIO"
    fi
  fi
  choose_proxy
  save_settings
  check_ports
  [[ "$PORTOS_PROXY" != own ]] || is_running caddy || wait_for_dns
  current="$(release_of current)"
  if has_image "$current" && [[ "${1:-}" != --build ]] && ! portfolio_changed "$current"; then
    switch_to "$current"
  else
    build_and_switch
  fi
  start_caddy || die 'PortOS runs, but its proxy did not start. Why: ops/portos logs caddy'
  tell_if_open
}

cmd_update() {
  local branch
  need_setup
  [[ -z "$(git_here status --porcelain --untracked-files=no)" ]] ||
    die "$REPO_ROOT has changes of its own, an update would overwrite them. See: git -C $REPO_ROOT status"
  branch="$(git_here symbolic-ref --short -q HEAD)" || die "the checkout is on no branch. Return: git -C $REPO_ROOT switch main"
  say "Taking what is new in $branch."
  git_here pull -q --ff-only || die 'git could not get the new version, nothing changed'
  # From here on with the new version of these commands.
  exec "$OPS_DIR/portos" finish-update
}

cmd_finish_update() {
  if [[ "$(release_in_folder)" == "$(release_of current)" ]] && is_running web; then
    say "✓ Already the newest version, $(release_of current)."
    return
  fi
  build_and_switch
  start_caddy || die 'PortOS was updated, but its proxy did not start. Why: ops/portos logs caddy'
  say "✓ Version $(release_of current) runs. Go back: ops/portos rollback"
  tell_if_open
}

cmd_rollback() {
  local previous
  need_setup
  previous="$(release_of previous)"
  has_image "$previous" || die 'there is no previous version on this server'
  try_release "$previous" || die "version $previous does not answer, so the site was not touched"
  # A portfolio address changed since then comes back with its version, so that `start` does not undo the rollback.
  portfolio_changed "$previous" && warn 'this version was built for another portfolio address; the next start builds for the current one again'
  switch_to "$previous"
  say "✓ Version $previous runs. Back to the newer one: ops/portos rollback"
}

cmd_restart() {
  need_setup
  [[ -n "$(container_of web)" ]] || die 'PortOS is not running. Start it: ops/portos start'
  docker restart "$(container_of web)" >/dev/null
  switch_to "$(release_of current)"
  start_caddy || die 'the proxy did not start. Why: ops/portos logs caddy'
  say '✓ Restarted.'
}

cmd_stop() {
  need_setup
  compose down
  say 'PortOS is stopped. Settings and certificates are kept. Start: ops/portos start'
}

cmd_logs() {
  local service=web follow=() arg
  for arg in "$@"; do
    case "$arg" in
      -f) follow=(-f) ;;
      web | caddy) service="$arg" ;;
      *) die 'like this: ops/portos logs, ops/portos logs -f, ops/portos logs caddy' ;;
    esac
  done
  [[ -n "$(container_of "$service")" ]] || die "$service is not running"
  docker logs --tail 200 --timestamps "${follow[@]}" "$(container_of "$service")"
}
