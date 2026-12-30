# shellcheck shell=bash
# The way from the domain to PortOS: DNS, HTTPS, our own Caddy or the proxy that is here already. Read in by ops/portos.
#
# Whatever belongs to another project is only looked at. What has to be added there is written out for the owner.

CADDY_ADMIN=unix//run/caddy/admin.sock
NEIGHBOR_BLOCK="$STATE_DIR/portos.caddy"

# example.com also has www.example.com. An address like os.example.com has no www.
www_domain() { [[ "$PORTOS_DOMAIN" == *.*.* ]] || echo "www.$PORTOS_DOMAIN"; }

# --- who holds the ports -----------------------------------------------------

project_of() { docker inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' "$1"; }

# The container that takes the visitors of this server, if it is a container of somebody else.
neighbor_container() {
  local id port
  for port in 443 80; do
    for id in $(docker ps -q --filter "publish=$port"); do
      [[ "$(project_of "$id")" == portos ]] || { echo "$id" && return; }
    done
  done
  # On the network of the server a container publishes nothing, so there only its image tells.
  for id in $(docker ps -q --filter network=host); do
    [[ "$(project_of "$id")" != portos && "$(docker inspect -f '{{.Config.Image}}' "$id")" =~ caddy|nginx|traefik|haproxy ]] || continue
    echo "$id" && return
  done
}

# A container sees no 127.0.0.1 of the server. PortOS has to come into its network, and the default one knows no names.
network_of_neighbor() {
  local id
  id="$(neighbor_container)"
  [[ -n "$id" ]] || return 0
  docker inspect -f '{{range $name, $_ := .NetworkSettings.Networks}}{{println $name}}{{end}}' "$id" | grep -vxE 'host|bridge|none|' | head -n 1 || true
}

# Decided once. A neighbor that is only down for a moment must not lose its ports to us.
choose_proxy() {
  if [[ -z "$PORTOS_PROXY" ]]; then
    PORTOS_PROXY=own
    if port_is_busy 80 || port_is_busy 443; then
      PORTOS_PROXY=other
      say 'Ports 80 and 443 are already taken on this server. PortOS leaves them alone and stands behind whoever holds them.'
    fi
  fi
  if [[ "$PORTOS_PROXY" == other ]] && { [[ -z "$PORTOS_NETWORK" ]] || ! docker network inspect "$PORTOS_NETWORK" >/dev/null 2>&1; }; then
    PORTOS_NETWORK="$(network_of_neighbor)"
  fi
  [[ "$PORTOS_PROXY" != own ]] || PORTOS_NETWORK=''
  [[ -n "$PORTOS_PORT" ]] || PORTOS_PORT="$(free_port_from 3027)"
}

check_ports() {
  local port id
  if [[ "$PORTOS_PROXY" == own ]] && ! is_running caddy; then
    for port in 80 443; do
      ! port_is_busy "$port" || die "port $port is taken by another program. If that is the proxy of another project: ops/portos set proxy other"
    done
  fi
  id="$(container_of web)"
  [[ -n "$id" && "$(docker port "$id" 3000 2>/dev/null)" == *":$PORTOS_PORT" ]] || ! port_is_busy "$PORTOS_PORT" ||
    die "port $PORTOS_PORT is taken. Take a free one: ops/portos set port $(free_port_from "$PORTOS_PORT")"
}

# --- Caddy -------------------------------------------------------------------

# The lines of Caddy for PortOS, the same in our Caddy and in a neighbor's.
# While a new version starts, visitors wait a moment instead of seeing an error.
caddy_site() { # where PortOS is
  local www
  www="$(www_domain)"
  cat <<CADDY
$PORTOS_DOMAIN {
	encode zstd gzip
	reverse_proxy $1 {
		lb_try_duration 20s
		lb_try_interval 250ms
	}
}
CADDY
  [[ -z "$www" ]] || printf '%s {\n\tredir https://%s{uri} permanent\n}\n' "$www" "$PORTOS_DOMAIN"
}

caddyfile() {
  printf '{\n\tadmin %s\n\tpersist_config off\n\tskip_install_trust\n' "$CADDY_ADMIN"
  [[ "$PORTOS_TLS" != internal ]] || printf '\tlocal_certs\n'
  printf '}\n\n'
  caddy_site web:3000
}

# Also takes our Caddy away when the ports were given to somebody else.
start_caddy() {
  if [[ "$PORTOS_PROXY" != own ]]; then
    local id
    id="$(container_of caddy)"
    [[ -z "$id" ]] || docker rm -f "$id" >/dev/null
    return 0
  fi
  mkdir -p "$STATE_DIR/caddy"
  caddyfile >"$STATE_DIR/caddy/Caddyfile"
  chmod 755 "$STATE_DIR/caddy" && chmod 644 "$STATE_DIR/caddy/Caddyfile"
  compose up -d --no-deps --wait --wait-timeout 60 caddy || return 1
  compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile --address "$CADDY_ADMIN" >/dev/null 2>&1 || {
    compose restart caddy && sleep 2 && is_running caddy
  }
}

# --- the proxy of somebody else ----------------------------------------------

cmd_proxy() {
  local id project='' upstream="127.0.0.1:$PORTOS_PORT" mount='' folder='' repo=''
  if [[ "$PORTOS_PROXY" == own ]]; then
    say 'PortOS has its own proxy, there is nothing to add.'
    return
  fi
  if ! port_is_busy 443 && ! port_is_busy 80; then
    warn 'nobody holds ports 80 and 443 now. Start the proxy that was there, or give PortOS the ports: ops/portos set proxy own'
    return
  fi
  [[ -z "$PORTOS_NETWORK" ]] || upstream=portos:3000
  { echo '# portos' && caddy_site "$upstream"; } >"$NEIGHBOR_BLOCK"
  id="$(neighbor_container)"
  if [[ -n "$id" ]]; then
    project="$(project_of "$id")"
    # Where the neighbor's compose files lie, two folders above them is its repository.
    repo="$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project.working_dir"}}' "$id")"
    repo="$(dirname -- "$(dirname -- "$repo")")"
    mount="$(docker inspect -f '{{range .Mounts}}{{if or (eq .Destination "/etc/caddy") (eq .Destination "/etc/caddy/Caddyfile")}}{{.Source}}{{end}}{{end}}' "$id")"
    case "$project" in
      plr) folder="$(dirname -- "$mount")" ;;
      prism) folder="$mount" ;;
    esac
  fi
  say
  if [[ "$project" == plr && -n "$folder" ]]; then
    say 'Plan Like Rahmani holds ports 80 and 443. Show it PortOS once:'
    say
    if grep -qsxF "$PORTOS_DOMAIN {" "$folder/Caddyfile.extra"; then
      say "  $PORTOS_DOMAIN is already in $folder/Caddyfile.extra. Apply it: $repo/ops/plr start --no-build"
      say "  If what stands there is old, replace it with $NEIGHBOR_BLOCK"
    else
      say "  cat $NEIGHBOR_BLOCK >> $folder/Caddyfile.extra && $repo/ops/plr start --no-build"
    fi
  elif [[ "$project" == prism && -n "$folder" ]]; then
    say 'Prism holds ports 80 and 443. Show it PortOS once:'
    say
    say "  cp $NEIGHBOR_BLOCK $folder/sites/portos.caddy && $repo/ops/prism start"
  elif [[ "$project" == you-thought ]]; then
    warn 'the Caddy of the portfolio (you-thought) holds ports 80 and 443. It rewrites its Caddyfile on every start and'
    warn 'has no place for other sites yet, so ops/site needs that first. The lines it would need are in:'
    say "  $NEIGHBOR_BLOCK"
  else
    [[ -z "$id" ]] || say "The container $(docker inspect -f '{{.Name}}' "$id" | tr -d /) holds ports 80 and 443."
    [[ -z "$id" || -n "$PORTOS_NETWORK" || "$(docker inspect -f '{{.HostConfig.NetworkMode}}' "$id")" == host ]] ||
      warn 'it is in a Docker network without names and cannot see PortOS. Give it a network of its own, then: ops/portos start'
    say 'Add one of the two to the proxy that holds ports 80 and 443, and reload it.'
    say
    say '--- Caddy ---'
    cat "$NEIGHBOR_BLOCK"
    say
    say '--- nginx ---'
    nginx_site "$upstream"
    say
    say "Certificate for nginx: sudo certbot --nginx -d $PORTOS_DOMAIN$(www="$(www_domain)" && printf '%s' "${www:+ -d $www}")"
  fi
  say
  say 'Check afterwards: ops/portos doctor'
}

nginx_site() {
  cat <<NGINX
server {
    listen 80;
    listen [::]:80;
    server_name $PORTOS_DOMAIN $(www_domain);
    if (\$host != $PORTOS_DOMAIN) { return 301 https://$PORTOS_DOMAIN\$request_uri; }
    location / {
        proxy_pass http://$1;
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-Proto \$scheme;
        # Live updates (Server-Sent Events) must pass at once and may stay open for long.
        proxy_http_version 1.1;
        proxy_set_header Connection '';
        proxy_buffering off;
        proxy_read_timeout 1h;
    }
}
NGINX
}

# --- DNS ---------------------------------------------------------------------

own_addresses() { hostname -I | tr ' ' '\n' | sed '/^$/d'; }
# Not the addresses of a home network, of Docker or of Tailscale.
public_address() { own_addresses | grep -E '^[0-9.]+$' | grep -vE '^(10|127|169\.254|192\.168|172\.(1[6-9]|2[0-9]|3[01])|100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7]))\.' | head -n 1 || true; }
dns_of() { { getent ahosts "$1" || true; } | awk '{ print $1 }' | sort -u; }

# Empty: all is well. Otherwise what is wrong, in one line.
dns_problem() { # domain
  local found foreign ip
  ip="$(public_address)"
  found="$(dns_of "$1")"
  if [[ -z "$found" ]]; then
    say "$1 has no DNS record yet. It needs an A record to ${ip:-the address of this server}"
    return
  fi
  foreign="$(grep -vxF -f <(own_addresses) <<<"$found" | paste -sd ' ' || true)"
  [[ -n "$foreign" ]] || return 0
  say "$1 leads to $foreign, not to this server${ip:+ ($ip)}. Fix the A record and delete an extra AAAA one. Behind Cloudflare this is expected"
}

show_dns() {
  local ip www
  ip="$(public_address)"
  www="$(www_domain)"
  say 'DNS records, set them where the domain was bought:'
  say "  A  $PORTOS_DOMAIN  ${ip:-the address of this server}"
  [[ -z "$www" ]] || say "  A  $www  ${ip:-the address of this server}"
}

# Let's Encrypt gives a certificate only to a domain that leads here, and after several failures it makes one wait.
wait_for_dns() {
  local problem answer
  [[ "$PORTOS_TLS" == public ]] || return 0
  while problem="$(dns_problem "$PORTOS_DOMAIN")" && [[ -n "$problem" ]]; do
    say
    warn "$problem"
    show_dns
    [[ -t 0 ]] || return 0
    read -r -p 'Done? Enter: check again. n: start anyway, the certificate comes later: ' answer || return 0
    [[ "$answer" != [nN]* ]] || return 0
  done
}

# --- does it open? -----------------------------------------------------------

page_here() { curl -fsS --noproxy 127.0.0.1 --max-time 10 "http://127.0.0.1:$PORTOS_PORT/" 2>/dev/null; }

# The same page has to come over the domain, because another site of this server would answer too.
# Both have to answer: two failed requests would otherwise look like two equal pages.
same_page_over_https() { # what else curl has to know
  local here there
  here="$(page_here)" || return 1
  there="$(curl -fsS --noproxy "$PORTOS_DOMAIN" --max-time 10 "$@" "https://$PORTOS_DOMAIN/" 2>/dev/null)" || return 1
  [[ -n "$here" && "$here" == "$there" ]]
}

opens_here() {
  local flags=(--resolve "$PORTOS_DOMAIN:443:127.0.0.1")
  [[ "$PORTOS_TLS" == public ]] || flags+=(-k)
  same_page_over_https "${flags[@]}"
}

# For a visitor from outside: over the real DNS. Some servers can't reach their own address, then DNS and HTTPS each
# have to be right by themselves. A certificate of our own making is only for trying.
opens_over_https() {
  if [[ "$PORTOS_TLS" == internal ]]; then opens_here; else same_page_over_https || { opens_here && [[ -z "$(dns_problem "$PORTOS_DOMAIN")" ]]; }; fi
}

# The last thing that every start says.
tell_if_open() {
  local until=$((SECONDS + 90)) dns
  dns="$(dns_problem "$PORTOS_DOMAIN")"
  # Without DNS, or with a proxy that doesn't know PortOS yet, there is nothing to wait for.
  [[ "$PORTOS_PROXY" == own && (-z "$dns" || "$PORTOS_TLS" == internal) ]] || until=$SECONDS
  say
  while ! opens_over_https; do
    if ((SECONDS >= until)); then
      warn "PortOS runs on the server, but https://$PORTOS_DOMAIN does not open yet"
      [[ -z "$dns" ]] || { warn "$dns" && show_dns; }
      if [[ "$PORTOS_PROXY" == other ]]; then
        cmd_proxy
      else
        say 'Caddy keeps trying to get the certificate. What is in the way: ops/portos doctor'
      fi
      return
    fi
    sleep 3
  done
  say "✓ Done, PortOS is open: https://$PORTOS_DOMAIN"
}
