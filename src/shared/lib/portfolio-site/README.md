# portfolio-site

The connection between PortOS and the portfolio website that shows PortOS inside itself.

## Files

- `index.ts`: the address of the website and the message that tells the portfolio that PortOS runs.

The address comes from `NEXT_PUBLIC_PORTFOLIO_ORIGIN`. `next.config.mjs` checks it and builds the security headers from it. While it is not set, no website can show PortOS inside itself and no message is sent.
