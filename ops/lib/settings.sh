# shellcheck shell=bash
# What the owner decides, and where it is kept. Read in by ops/portos.
#
# settings.env holds plain KEY=value lines. It is read, never run.
# A new setting: a name in SETTINGS, a default in load_settings, a line in cmd_config, a case in cmd_set.

SETTINGS_FILE="$STATE_DIR/settings.env"
SETTINGS=(PORTOS_DOMAIN PORTOS_PROXY PORTOS_NETWORK PORTOS_PORT PORTOS_TLS PORTOS_PORTFOLIO)
DEFAULT_DOMAIN=os.maivand.dev
DEFAULT_PORTFOLIO=https://maivand.dev

load_settings() {
  # PROXY own: our Caddy holds 80 and 443. other: a proxy of somebody else does. Empty: not decided yet.
  export PORTOS_DOMAIN='' PORTOS_PROXY='' PORTOS_NETWORK='' PORTOS_PORT='' PORTOS_TLS=public PORTOS_PORTFOLIO=''
  local name value
  [[ -f "$SETTINGS_FILE" ]] || return 0
  while IFS='=' read -r name value; do
    [[ " ${SETTINGS[*]} " != *" $name "* ]] || printf -v "$name" '%s' "$value"
  done <"$SETTINGS_FILE"
}

save_settings() {
  local name
  for name in "${SETTINGS[@]}"; do printf '%s=%s\n' "$name" "${!name}"; done >"$SETTINGS_FILE.new"
  chmod 600 "$SETTINGS_FILE.new"
  mv -f "$SETTINGS_FILE.new" "$SETTINGS_FILE"
}

is_set_up() { [[ -n "$PORTOS_DOMAIN" && -n "$PORTOS_PROXY" ]]; }
need_setup() { is_set_up || die 'PortOS is not set up yet. Begin with: ops/portos start'; }

# --- the answers -------------------------------------------------------------

# "https://OS.Maivand.dev/x" means os.maivand.dev.
clean_domain() {
  local host="${1,,}"
  host="${host//[[:space:]]/}"
  host="${host#*://}"
  host="${host%%/*}"
  host="${host%.}"
  host="${host#www.}"
  [[ ${#host} -le 253 && "$host" =~ ^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$ ]] || return 1
  echo "$host"
}

# "none" means no website (prints nothing). Otherwise one https:// address, as next.config.mjs wants it.
clean_portfolio() {
  local host
  [[ "${1,,}" != none ]] || return 0
  [[ "${1,,}" != http://* ]] || return 1
  host="${1,,}"
  host="${host#https://}"
  host="${host%%/*}"
  [[ "$host" =~ ^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$ ]] || return 1
  echo "https://$host"
}

ask_domain() {
  local answer host now="${PORTOS_DOMAIN:-$DEFAULT_DOMAIN}"
  while true; do
    read -r -p "Domain of PortOS [$now]: " answer || die 'no answer, nothing changed'
    if host="$(clean_domain "${answer:-$now}")"; then break; fi
    warn "\"$answer\" does not look like a domain. Example: $DEFAULT_DOMAIN"
  done
  PORTOS_DOMAIN="$host"
}

ask_portfolio() {
  local answer site now="${PORTOS_PORTFOLIO:-none}"
  is_set_up || now="$DEFAULT_PORTFOLIO"
  while true; do
    read -r -p "Website that may show PortOS inside itself, or none [$now]: " answer || die 'no answer, nothing changed'
    if site="$(clean_portfolio "${answer:-$now}")"; then break; fi
    warn "\"$answer\" is not an https:// address. Example: $DEFAULT_PORTFOLIO"
  done
  PORTOS_PORTFOLIO="$site"
}

# --- commands ----------------------------------------------------------------

cmd_setup() {
  [[ -t 0 ]] || die "questions need a terminal. Without one: ops/portos set domain $DEFAULT_DOMAIN, then ops/portos start"
  ask_portfolio
  ask_domain
  apply_settings
}

# Saves, and lets a site that runs know at once.
apply_settings() {
  choose_proxy
  save_settings
  if [[ -n "$(release_of current)" ]] && is_running web; then
    cmd_start
  else
    say 'Saved. Start PortOS: ops/portos start'
  fi
}

cmd_set() {
  local value
  case "${1:-}" in
    domain)
      value="$(clean_domain "${2:-}")" || die "give a domain, for example: ops/portos set domain $DEFAULT_DOMAIN"
      # Before the first start the portfolio is not decided yet; take the usual one.
      is_set_up || PORTOS_PORTFOLIO="$DEFAULT_PORTFOLIO"
      PORTOS_DOMAIN="$value"
      ;;
    portfolio)
      [[ -n "${2:-}" ]] && value="$(clean_portfolio "$2")" || die "give an https:// address or none, for example: ops/portos set portfolio $DEFAULT_PORTFOLIO"
      PORTOS_PORTFOLIO="$value"
      ;;
    port)
      [[ "${2:-}" =~ ^[0-9]{4,5}$ && "$2" -ge 1024 && "$2" -le 65535 ]] || die 'give a port from 1024, for example: ops/portos set port 3027'
      PORTOS_PORT="$2"
      ;;
    proxy)
      case "${2:-}" in
        own | other) PORTOS_PROXY="$2" PORTOS_NETWORK='' ;;
        *) die 'own: PortOS holds ports 80 and 443. other: another proxy does. Example: ops/portos set proxy other' ;;
      esac
      ;;
    tls)
      case "${2:-}" in
        public | internal) PORTOS_TLS="$2" ;;
        *) die 'public: a real certificate. internal: self-signed, only for trying without a domain' ;;
      esac
      ;;
    *) die 'you can set: domain, portfolio, proxy, port, tls. Example: ops/portos set domain os.maivand.dev' ;;
  esac
  [[ -n "$PORTOS_DOMAIN" ]] || die "set the domain first: ops/portos set domain $DEFAULT_DOMAIN"
  apply_settings
}

cmd_config() {
  local proxy='own Caddy'
  [[ "$PORTOS_PROXY" == own ]] || proxy="another${PORTOS_NETWORK:+, Docker network $PORTOS_NETWORK}"
  say "domain     $PORTOS_DOMAIN"
  say "portfolio  ${PORTOS_PORTFOLIO:-none}"
  say "proxy      $proxy"
  say "port       127.0.0.1:$PORTOS_PORT"
  [[ "$PORTOS_TLS" == public ]] || say 'tls        internal: self-signed, browsers will not accept it'
  say "folder     $STATE_DIR"
}
