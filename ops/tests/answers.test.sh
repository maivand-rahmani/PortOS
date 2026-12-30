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

# Whether the site opens: both requests have to answer with the same page.
opens() { same_page_over_https && echo yes || echo no; }
PORTOS_PORT=3027
curl() { return 7; }
is 'nothing answers' "$(opens)" no
curl() { [[ "$*" == *https://* ]] && return 7; echo page; }
is 'only the server itself answers' "$(opens)" no
curl() { echo page; }
is 'same page on both' "$(opens)" yes
curl() { [[ "$*" == *https://* ]] && echo other || echo page; }
is 'another site answers' "$(opens)" no

# Each set of edits gets its own version, the same edits the same one.
REPO_ROOT="$(mktemp -d)"
trap 'rm -rf "$REPO_ROOT"' EXIT
PORTOS_PORTFOLIO=''
git_here init -q && echo one >"$REPO_ROOT/a" && git_here add a &&
  git_here -c user.name=t -c user.email=t@t commit -qm a
clean="$(release_in_folder)"
echo two >"$REPO_ROOT/a" && edited="$(release_in_folder)"
echo three >"$REPO_ROOT/a" && again="$(release_in_folder)"
is 'same edits, same version' "$(release_in_folder)" "$again"
echo x >"$REPO_ROOT/new" && added="$(release_in_folder)"
is 'every change is its own version' "$(printf '%s\n' "$clean" "$edited" "$again" "$added" | sort -u | wc -l)" 4

((failed == 0)) && echo '✓ ops/portos understands the answers'
exit "$failed"
