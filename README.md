# Ross Douglas portfolio

A personal portfolio featuring professional experience, photography and interactive
machine-learning and browser experiments.

**Live site:** https://portfolio.observalabs.link/

## Projects

- **Collision Lab:** an interactive physics environment with simulation, dataset
  collection and neural-network training through a Node/Python backend.
- **GAN MNIST:** handwritten-digit generation using a pretrained GAN, with
  inference performed entirely in the browser.
- **Binary fuzzer:** a browser-based exploration of mutation and binary inputs.
- **Image steganography:** encoding and recovering messages inside images locally
  in the browser.

The site also includes a résumé, professional experience and a photo gallery.

## Architecture

Cloudflare Worker `ross-portfolio` serves generated pages and static assets.
Backend requests pass through Cloudflare Tunnel to a local Nginx gateway, with
Collision Lab running in a separate container. The GAN model is downloaded on
demand from the backend and cached at the edge; inference remains client-side.
Browser-owned experiments are stored locally in the browser.

```mermaid
flowchart TD
    Repo["GitHub: rdougla3/portfolio"] -->|"push main"| Builds["Cloudflare Workers Builds"]
    Builds -->|"build and deploy"| Worker["Worker: ross-portfolio"]
    Browser["Browser: portfolio.observalabs.link"] --> Worker

    subgraph Cloudflare["Cloudflare"]
        Worker -->|"pages, photos, CSS and browser demos"| Assets["Worker Static Assets"]
        Worker -->|"backend requests through existing zone Route"| Tunnel["Cloudflare Tunnel"]
    end

    subgraph Server["Local server"]
        Tunnel --> Gateway["portfolio container: Nginx gateway"]
        Gateway -->|"lab UI, modules and uncached API"| Lab["collision-lab container: Node and Python/PyTorch"]
        Gateway --> Weights["GAN weights: versioned model file"]
        Lab --> Runtime["Persistent volume: portfolio_collision-runtime"]
    end

    Weights -.->|"download on demand; cache versioned responses at the edge"| Browser
    Browser --> Local["Browser: GAN inference, fuzzing, steganography and experiment storage"]
```

Frontend deployments are independent of the local containers. Static portfolio
pages remain available when the backend is offline; Collision Lab operations and
uncached model downloads depend on the backend connection.

## Source structure

| Path | Purpose |
| --- | --- |
| `content/` | Page content, templates, résumé data, photographs and browser demos |
| `site.css` | Shared site styling |
| `build.mjs` | Static page generation with LiquidJS, Markdown and YAML |
| `cloudflare/` | Worker request routing and static response headers |
| `gan-model.json` | Versioned model URL, size and SHA-256 descriptor |
| `scripts/check-photo-metadata.mjs` | Photo metadata validation during builds |
| `wrangler.json` | Worker and static asset configuration |

The frontend uses Node.js 22 and npm. Cloudflare Workers Builds generates and
deploys the site from `main`. The model weights and backend services are maintained
separately from this repository. Photographs retain rendering information while
excluding location, capture-time and camera metadata.
