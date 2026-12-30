#!/usr/bin/env bash
# shellcheck disable=SC2034  # settings are read by the functions under test
# What ops/portos makes of the owner's answers. Needs neither Docker nor the net: bash ops/tests/answers.test.sh
set -euo pipefail
OPS_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
for part in common settings proxy release; do
  # shellcheck source=/dev/null
  . "$OPS_DIR/lib/$part.sh"
done
# shellcheck disable=SC2034  # read by the functions under test
failed=0
is() { [[ "$2" == "$3" ]] || { failed=1 && printf '✗ %s: got "%s", want "%s"\n' "$1" "$2" "$3"; }; }

is 'address from a browser' "$(clean_domain ' https://WWW.Maivand.dev/works ')" maivand.dev
is 'subdomain' "$(clean_domain os.maivand.dev)" os.maivand.dev
for wrong in '' maivand 'a b' 'maivand.dev;ls' '-a.dev' '{$X}.dev'; do
  is "not a domain: $wrong" "$(clean_domain "$wrong" || echo no)" no
done

is 'portfolio' "$(clean_portfolio https://Maivand.dev/)" https://maivand.dev
is 'portfolio without scheme' "$(clean_portfolio maivand.dev)" https://maivand.dev
is 'no portfolio' "$(clean_portfolio none)" ''
is 'plain http refused' "$(clean_portfolio http://maivand.dev || echo no)" no
is 'wildcard refused' "$(clean_portfolio 'https://*.dev' || echo no)" no

PORTOS_DOMAIN=maivand.dev && is 'www of a domain' "$(www_domain)" www.maivand.dev
PORTOS_DOMAIN=os.maivand.dev && is 'no www of a subdomain' "$(www_domain)" ''

PORTOS_PORTFOLIO=''
is 'same portfolio: none' "$(portfolio_changed abc && echo yes || echo no)" no
is 'portfolio removed' "$(portfolio_changed abc-p1 && echo yes || echo no)" yes
PORTOS_PORTFOLIO=https://maivand.dev
number="$(printf '%s' "$PORTOS_PORTFOLIO" | cksum | cut -d' ' -f1)"
is 'same portfolio' "$(portfolio_changed "abc-changed-p$number" && echo yes || echo no)" no
is 'portfolio added' "$(portfolio_changed abc && echo yes || echo no)" yes

((failed == 0)) && echo '✓ ops/portos understands the answers'
exit "$failed"
