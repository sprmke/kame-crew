#!/usr/bin/env bash
# SessionStart: inject the same-change docs mandate. Cursor, Claude, and OpenCode
# cannot auto-load alwaysApply .mdc rules.
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/_repo.sh"

emit_context "DOCS SYNC (mandatory): material code or behavior changes must update the matching docs in the SAME change. Product behavior and commands → README.md. Architecture or data model → AGENTS.md. Page or route UX → the matching guide under ${DOCS_PATH}/. Keep AGENTS.md and the README consistent with what actually ships."
