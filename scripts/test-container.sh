#!/usr/bin/env bash
#
# test-container.sh — joue la suite Playwright de la trousse dans le conteneur
# officiel Playwright, pour un rendu de snapshots identique quel que soit le poste
# (baseline unique, plateforme figée). Aucun docker-compose requis.
#
# Usage :
#   scripts/test-container.sh [args playwright...]
#   scripts/test-container.sh                          # toute la suite
#   scripts/test-container.sh tests/table-*.spec.ts    # un sous-ensemble
#   scripts/test-container.sh --update-snapshots       # (re)génère les baselines
#   scripts/test-container.sh -g @table                # filtrer par tag
#   scripts/test-container.sh --arm64                  # conteneur arm64 natif (Apple Silicon)
#   scripts/test-container.sh --amd64                  # conteneur amd64 (défaut)
#
# Plateforme du conteneur (par ordre de priorité) :
#   1. --arm64 ou --amd64 sur la ligne de commande (retiré avant l'appel à Playwright) ;
#   2. variable d'environnement PW_PLATFORM (ex. linux/arm64), pour un réglage durable ;
#   3. linux/amd64 par défaut.
# Avec yarn : `yarn test --arm64`. Sur Apple Silicon, arm64 évite l'émulation x86 et
# s'exécute beaucoup plus vite ; les baselines de référence restent celles d'amd64.
#
# Détails :
# - L'image Playwright suit la version de package.json (aucune dérive possible).
# - Rendu figé en linux/amd64 par défaut pour rester déterministe entre postes Intel
#   et Apple Silicon, et avec une future CI amd64. L'image est multi-architecture.
# - node_modules de l'hôte JAMAIS réutilisé (binaires natifs macOS vs Linux) :
#   volume anonyme + install dans le conteneur. Le cache yarn est partagé entre
#   worktrees via un volume nommé, donc le réinstall reste rapide.
# - Multi-worktree : chaque exécution est lancée depuis son propre répertoire et
#   est éphémère (--rm) ; les tests sont en file:// (aucun port), donc plusieurs
#   worktrees tournent en parallèle sans conflit.
# - Rapport HTML généré sans serveur bloquant (open:'never' dans la config) ;
#   consultable via `yarn playwright show-report` après le run.
#
set -euo pipefail

cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"

if ! command -v docker >/dev/null 2>&1; then
  echo "✖ Docker introuvable. Installe Docker Desktop (ou colima) puis relance." >&2
  exit 127
fi

PW_VERSION="$(node -p "(require('./package.json').devDependencies||{})['@playwright/test'] || (require('./package.json').dependencies||{})['@playwright/test']" | tr -d '^~ ')"
if [ -z "${PW_VERSION}" ] || [ "${PW_VERSION}" = "undefined" ]; then
  echo "✖ Impossible de lire la version de @playwright/test dans package.json." >&2
  exit 1
fi

IMAGE="mcr.microsoft.com/playwright:v${PW_VERSION}-noble"
PLATFORM="${PW_PLATFORM:-linux/amd64}"

# --arm64 / --amd64 : choix de la plateforme, retirés des arguments transmis à Playwright.
PW_ARGS=()
FLAG_PLATFORM=""
for arg in "$@"; do
  case "${arg}" in
    --arm64 | --amd64)
      if [ -n "${FLAG_PLATFORM}" ] && [ "${FLAG_PLATFORM}" != "linux/${arg#--}" ]; then
        echo "✖ --arm64 et --amd64 sont exclusifs." >&2
        exit 2
      fi
      FLAG_PLATFORM="linux/${arg#--}"
      ;;
    *) PW_ARGS+=("${arg}") ;;
  esac
done
[ -n "${FLAG_PLATFORM}" ] && PLATFORM="${FLAG_PLATFORM}"
set -- ${PW_ARGS[@]+"${PW_ARGS[@]}"}

# Avertissement (sans refus) : les baselines -linux.png sont la référence commune, comparée par la
# CI en amd64. Les régénérer sous une autre plateforme peut y introduire un rendu légèrement différent.
if [ "${PLATFORM}" != "linux/amd64" ]; then
  for arg in "$@"; do
    case "${arg}" in
      --update-snapshots | --update-snapshots=* | -u)
        echo "⚠ Baselines mises à jour en ${PLATFORM} : la référence commune (CI) est linux/amd64." >&2
        echo "  Relance avec --amd64 pour régénérer, ou vérifie le rendu avant de commiter." >&2
        break
        ;;
    esac
  done
fi

echo "▶ Image      : ${IMAGE}"
echo "▶ Plateforme : ${PLATFORM}"
echo "▶ Répertoire : $(pwd)"
echo "▶ Args PW    : $*"

exec docker run --rm \
  --platform="${PLATFORM}" \
  -e YARN_CACHE_FOLDER=/opt/yarn-cache \
  -v "$PWD":/work -w /work \
  -v /work/node_modules \
  -v pw-yarn-cache:/opt/yarn-cache \
  "${IMAGE}" \
  bash -lc '
    set -e
    corepack enable >/dev/null 2>&1 || true
    command -v yarn >/dev/null 2>&1 || npm i -g yarn@1.22.22 >/dev/null 2>&1
    yarn install --frozen-lockfile
    yarn fastest "$@"
  ' _ "$@"
