# Store Check-In Skills

This repository contains the shared skill library for Store Check-In.

## What lives here

Each folder under `skills/` is a self-contained skill.

A skill should include:

- `SKILL.md`: the trigger metadata and the core workflow
- `references/`: docs the agent should read when needed
- `assets/`: templates or reference implementations the agent can start from

Current skills:

- `store-check-in-tab`: build Store Check-In embedded tabs that behave like kiosk-native surfaces through the Store Check-In bridge

## Repository layout

```text
skills/
  store-check-in-tab/
    SKILL.md
    references/
      bridge-contract.md
    assets/
      reference-carousel.html
      reference-carousel.js
```

## How to use these skills

Read the skill’s `SKILL.md` first. That file should stay small and should tell the agent:

- when to use the skill
- which references to load
- which assets to start from
- which constraints matter for Store Check-In

For example, `store-check-in-tab` tells the agent to:

- read the embedded-tab bridge contract first
- start from the reference carousel assets
- keep authored runtime code in `.js`
- prefer Store Check-In-owned bridge commands for catalog, product, cart, and analytics work

## Store Check-In conventions

These skills should reflect Store Check-In’s real runtime constraints and platform boundaries.

- Treat Store Check-In as the host application.
- Prefer host-owned interfaces over exposing upstream credentials directly to embedded surfaces.
- Keep Shopify examples pinned to the version the product currently supports.
- Keep runtime examples production-shaped, not toy snippets.
- If a skill includes frontend code for tabs, scripts should be `.js` because they run inside a Cloudflare dynamic worker.

## Adding a new skill

Add a new folder under `skills/<skill-name>/`.

Recommended structure:

```text
skills/<skill-name>/
  SKILL.md
  references/
  assets/
```

Guidelines:

- Keep `SKILL.md` concise and procedural.
- Put detailed contracts, schemas, and API notes in `references/`.
- Put starter HTML, JS, templates, and sample implementations in `assets/`.
- Avoid repo noise inside a skill folder. The top-level README should explain the repo; the skill itself should explain the workflow.
- Write skills so they can be copied into another environment without depending on local repo-only assumptions.

## Versioning and maintenance

This repo is the source of truth for Store Check-In skills, but each consuming project may copy a snapshot of a skill into its own workspace.

That means changes here should be treated like product-facing documentation changes:

- keep examples current
- remove customer-specific data from references
- update bridge contracts when runtime behavior changes
- refresh starter assets when the recommended implementation changes

## Current focus

The first skill in this repo is `store-check-in-tab`.

It covers:

- Store Check-In embedded tab authoring
- the `kiosk-embedded-tab` message contract
- host-managed catalog and product access
- cart and navigation commands
- shared analytics events
- a reference carousel that can be adapted into a collection view, quiz-like tab, or custom commerce surface
