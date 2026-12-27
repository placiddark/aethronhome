# THE HALF-WAY HOUSE OF AETHRON

# aethronhome · Taneros · Est. 2025

For easy descent into the lower dimensions, thou mayest visit the Half-Way House of Aethron.

**Live site:** <your GitHub Pages URL here>

## What this is

A single-page House with four facilities, a six-card Comis archive from 2025, a four-stage
rite (WASH · GLOW · FLUSH · RETURN), and a Wall that holds every joke the House has been given.

## What this copy can and cannot do

This repository is the **static mirror**. GitHub Pages serves files, not processes, so on this
copy the House can be read but not fed · the ingest form is disabled and the page says so plainly.

The archive lives in `archive/*.json` · one file per entry. The page reads it at load time.

| Copy | Serves | Ingest | Archive source |
|---|---|---|---|
| GitHub Pages (this repo) | yes | **no** | `archive/index.json` (baked at commit time) |
| `python house_server.py` locally | yes | **yes** | `archive/*.json`, live |

## Running the open House

```bash
cd aethronhome
python house_server.py
# http://localhost:8731
```

`POST /api/ingest` writes a new JSON file into `archive/` and the Wall re-reads it.

## Layout

```
index.html      shell + all CSS
engine.js       reads the archive, renders, runs the rite
archive/        the House's only memory
  index.json    baked manifest for the static mirror
  *.json        one entry per joke / comis / facility / rite stage
```

In manure we trust.
