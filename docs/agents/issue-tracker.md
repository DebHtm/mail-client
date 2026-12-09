# Issue tracker

Issues and specs live as Markdown files in `.scratch/`.

## Conventions

- Use one directory per feature at `.scratch/<feature-slug>/`.
- Save the spec as `.scratch/<feature-slug>/spec.md`.
- Save each implementation ticket as `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01`.
- Record the triage state on a `Status:` line near the top of the ticket. Use the values in `triage-labels.md`.
- Append comments under `## Comments` at the bottom of the ticket.

## Publish and fetch

To publish a spec or ticket, create its file at the appropriate path and create the parent directory if needed. To fetch a ticket, read its path or resolve the supplied number within the feature's `issues/` directory.

## Wayfinding

- Store the map in `.scratch/<effort>/map.md` with the Notes, Decisions-so-far, and Fog sections.
- Save each child ticket in `.scratch/<effort>/issues/<NN>-<slug>.md`, numbered from `01`. Put the question in the body and record its `Type:` as `research`, `prototype`, `grilling`, or `task`.
- Record dependencies on a `Blocked by: NN, NN` line. A ticket is unblocked when every listed ticket has `Status: resolved`.
- Select the lowest-numbered open, unblocked, unclaimed ticket. Save `Status: claimed` before starting work.
- To resolve a ticket, append the result under `## Answer`, set `Status: resolved`, and add a short summary and link to Decisions-so-far in `map.md`.
