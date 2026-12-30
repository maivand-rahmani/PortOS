# PortOS on your own server

One command, `ops/portos`, runs PortOS in Docker, gets HTTPS for it, updates it and brings the previous version back if a new one does not come up. It works like `ops/site` of the portfolio and `ops/plr` of Plan Like Rahmani.

## First start

1. **DNS.** Where `maivand.dev` was bought, add an `A` record with the server's address. For `os.maivand.dev` the name is `os`.
2. **On the server** (Linux with Docker, `docker compose`, git and curl), as a user in the `docker` group:

```sh
git clone https://github.com/maivand-rahmani/portos.git ~/server/portos/app && ~/server/portos/app/ops/portos start
```

The first start asks two things (Enter takes the default): the website that may show PortOS inside itself (`https://maivand.dev`, or `none`) and the domain of PortOS (`os.maivand.dev`). Then it builds, starts and says whether the address opens.

## Every day

Run from `~/server/portos/app`. All commands: `ops/portos help`.

| Command | What it does |
| --- | --- |
| `ops/portos status` | What runs, which version, does the site open |
| `ops/portos update` | Get the new version. If it does not come up, the old one stays |
| `ops/portos rollback` | Back to the version that ran before. Again: forth |
| `ops/portos doctor` | Find what is wrong and say how to fix it |
| `ops/portos logs`, `logs -f`, `logs caddy` | Log of PortOS, live, of HTTPS |
| `ops/portos start`, `stop`, `restart` | Start, stop, restart |
| `ops/portos set domain NAME`, `set portfolio URL` | Change an answer. A new portfolio address means a new build |
| `ops/portos config`, `setup` | Show the settings, ask again |

After a reboot of the server PortOS comes back by itself.

## When ports 80 and 443 are taken

That is the case on a server that already runs Plan Like Rahmani or Prism. `ops/portos` sees it, touches nothing of theirs and stands behind the proxy that is there. At the end it prints one command that shows that proxy the new site; run it once. To print it again: `ops/portos proxy`. For another Caddy or nginx it prints the lines to add.

One case is not automatic yet: if the portfolio's own Caddy (`you-thought`) holds the ports, `ops/site` has no place for another site and needs that added first.

To hand over the ports: `ops/portos set proxy own` or `set proxy other`.

## Where things are

All in `~/server/portos/state` (in `.state/` inside the checkout if its folder is not called `app`): `settings.env`, `build.log`, the Caddyfile. Certificates are in the Docker volume `portos_certificates`.

PortOS keeps visitors' files in their own browser, so there is nothing to back up on the server.

## The folder

- `portos`: the command.
- `lib/`: its parts.
- `compose/`: the Docker Compose layers.
- `docker/`: the image.
- `tests/`: checks of the script, without Docker: `bash ops/tests/answers.test.sh`.
