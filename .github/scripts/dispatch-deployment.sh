#!/usr/bin/env bash

set -euo pipefail

if [[ $# -ne 4 ]]; then
    echo "Usage: $0 <service> <image@digest> <source-repository> <source-sha>" >&2
    exit 2
fi

service="$1"
image="$2"
source_repository="$3"
source_sha="$4"

if [[ "$service" != "web-front" ]]; then
    echo "Unsupported deployment service: $service" >&2
    exit 2
fi

expected_image_prefix="ghcr.io/catchnextmoving/web-front@sha256:"
digest="${image#"$expected_image_prefix"}"
if [[ "$image" == "$digest" || ! "$digest" =~ ^[0-9a-f]{64}$ ]]; then
    echo "Image must use the immutable GHCR digest for web-front." >&2
    exit 2
fi

if [[ "$source_repository" != "catchNextMoving/web-front" ]]; then
    echo "Source repository must be catchNextMoving/web-front." >&2
    exit 2
fi

if [[ -z "$source_sha" ]]; then
    echo "Source commit SHA is required." >&2
    exit 2
fi

gh api \
    --method POST \
    -H "Accept: application/vnd.github+json" \
    -H "X-GitHub-Api-Version: 2022-11-28" \
    /repos/catchNextMoving/deployment/actions/workflows/deploy-service.yml/dispatches \
    -f ref=main \
    -f "inputs[service]=$service" \
    -f "inputs[image]=$image" \
    -f "inputs[source_repository]=$source_repository" \
    -f "inputs[source_sha]=$source_sha"
