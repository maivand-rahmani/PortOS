# shellcheck shell=bash
# How PortOS is doing, and what to do if it isn't. Read in by ops/portos.

cmd_status() {
  local id state='not running'
  id="$(container_of web)"
  [[ -z "$id" ]] || state="$(docker inspect -f '{{.State.Status}}, {{.State.Health.Status}}, since {{slice .State.StartedAt 0 16}} UTC' "$id")"
  say "portos   $state"
  say "version  $(release_of current)"
  if opens_over_https; then say "address  https://$PORTOS_DOMAIN opens"; else say "address  https://$PORTOS_DOMAIN does not open. Why: ops/portos doctor"; fi
  [[ -z "$id" ]] || say "memory   $(docker stats --no-stream --format '{{.MemUsage}}' "$id")"
  say "disk     $(df -Ph "$STATE_DIR" | awk 'NR == 2 { print $4 }') free"
}

# --- doctor ------------------------------------------------------------------

problems=0
good() { say "✓ $1"; }
bad() {
  problems=$((problems + 1))
  say "✗ $1"
  [[ -z "${2:-}" ]] || say "    $2"
}

# Each check says what it saw. A new one is a function see_… here and a word in cmd_doctor.
cmd_doctor() {
  local check
  command -v docker >/dev/null && docker info >/dev/null 2>&1 || {
    bad 'Docker does not answer' "sudo systemctl enable --now docker. No access: sudo usermod -aG docker $(id -un), then log in again"
    return 1
  }
  is_set_up || {
    bad 'PortOS is not set up yet' 'ops/portos start'
    return 1
  }
  for check in reboot room site proxy dns https; do
    "see_$check"
    # The rest needs a site that answers.
    [[ "$check" != site || "$problems" == 0 ]] || break
  done
  say
  if ((problems == 0)); then say 'All is well.'; else say "Problems found: $problems." && return 1; fi
}

see_reboot() {
  command -v systemctl >/dev/null && [[ -d /run/systemd/system ]] || return 0
  if systemctl is-enabled -q docker 2>/dev/null; then
    good 'after a reboot of the server PortOS comes back by itself'
  else
    bad 'Docker will not start after a reboot' 'sudo systemctl enable docker'
  fi
}

see_room() {
  local disk
  disk="$(df -Pm "$STATE_DIR" | awk 'NR == 2 { print $4 }')"
  if ((disk >= 4000)); then good "$((disk / 1024)) GB of disk are free"; else bad "only $disk MB of disk are free, an update will not build" 'what takes space: docker system df'; fi
}

see_site() {
  local id
  id="$(container_of web)"
  if [[ -z "$id" ]]; then
    bad 'PortOS is stopped' 'ops/portos start'
  elif [[ "$(docker inspect -f '{{.State.OOMKilled}}' "$id")" == true ]]; then
    bad 'PortOS ran out of memory' 'ops/portos restart. If it repeats, raise mem_limit in ops/compose/compose.yaml'
  elif ! is_running web || ! page_here >/dev/null; then
    bad 'PortOS does not answer on the server itself' 'ops/portos restart. No help: ops/portos logs, then ops/portos rollback'
  else
    good "PortOS answers, version $(release_of current)"
  fi
}

see_proxy() {
  local id holder='another program'
  if [[ "$PORTOS_PROXY" == own ]]; then
    if is_running caddy; then good 'our own Caddy holds ports 80 and 443'; else bad 'Caddy is not running' 'ops/portos start'; fi
  elif ! port_is_busy 443; then
    bad 'nobody holds port 443, and PortOS expects another proxy there' 'start that proxy, or give PortOS the ports: ops/portos set proxy own'
  else
    id="$(neighbor_container)"
    if [[ -n "$id" && "$(network_of_neighbor)" != "$PORTOS_NETWORK" ]]; then
      bad 'the proxy of this server is in another Docker network now' 'ops/portos start, then ops/portos proxy'
    else
      [[ -z "$id" ]] || holder="the container $(docker inspect -f '{{.Name}}' "$id" | tr -d /)"
      good "ports 80 and 443 are held by $holder"
    fi
  fi
}

see_dns() {
  local domain problem
  [[ "$PORTOS_TLS" == public ]] || return 0
  for domain in "$PORTOS_DOMAIN" $(www_domain); do
    problem="$(dns_problem "$domain")"
    if [[ -z "$problem" ]]; then good "$domain leads to this server"; else bad "$problem"; fi
  done
}

see_https() {
  local reason=''
  if opens_over_https; then
    good "https://$PORTOS_DOMAIN opens"
  elif [[ "$PORTOS_PROXY" == other ]]; then
    bad "https://$PORTOS_DOMAIN does not open PortOS" 'the proxy of the server does not know it. What to add: ops/portos proxy'
  else
    reason="$(docker logs --since 24h "$(container_of caddy)" 2>&1 | sed -n 's/.*"detail":"\([^"]*\)".*/\1/p' | tail -n 1 || true)"
    bad "https://$PORTOS_DOMAIN does not open${reason:+. the certificate authority answers: $reason}" 'check DNS above and that the host lets ports 80 and 443 through. Log: ops/portos logs caddy'
  fi
}
