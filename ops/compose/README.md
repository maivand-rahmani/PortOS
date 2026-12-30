# ops/compose

Docker Compose layers that `ops/portos` combines.

- `compose.yaml`: PortOS.
- `compose.caddy.yaml`: our own HTTPS, when ports 80 and 443 are free.
- `compose.network.yaml`: joins the network of another proxy.
