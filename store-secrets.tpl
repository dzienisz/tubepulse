# Store publishing secrets shared by all of the publisher's extensions, as
# 1Password references (no secret values in this file). Same item & field names
# as `comment-vibe` and `chrome-ssr-csr`:
# Item "Extension store secrets" in the Personal vault.
#
# Inject into dzienisz/tubepulse via 1Password CLI (`op`) + GitHub CLI (`gh`):
#   op inject -i store-secrets.tpl -o store-secrets.env \
#     && gh secret set -f store-secrets.env -R dzienisz/tubepulse \
#     ; rm -f store-secrets.env
#
# Note: `CWS_EXTENSION_ID` (hmafjlkbcklombchdmciohhcfkpmbeon) and
# `CWS_PUBLISHER_ID` (37f11b80-76f2-4113-9541-4c4c93c68550) are already set.
# For Microsoft Edge Add-ons (after initial manual Partner Center submission):
#   gh secret set EDGE_PRODUCT_ID -R dzienisz/tubepulse

CWS_CLIENT_ID={{ op://Personal/Extension store secrets/CWS_CLIENT_ID }}
CWS_CLIENT_SECRET={{ op://Personal/Extension store secrets/CWS_CLIENT_SECRET }}
CWS_REFRESH_TOKEN={{ op://Personal/Extension store secrets/CWS_REFRESH_TOKEN }}
CWS_PUBLISHER_ID={{ op://Personal/Extension store secrets/CWS_PUBLISHER_ID }}

AMO_JWT_ISSUER={{ op://Personal/Extension store secrets/AMO_JWT_ISSUER }}
AMO_JWT_SECRET={{ op://Personal/Extension store secrets/AMO_JWT_SECRET }}

EDGE_CLIENT_ID={{ op://Personal/Extension store secrets/EDGE_CLIENT_ID }}
EDGE_API_KEY={{ op://Personal/Extension store secrets/EDGE_API_KEY }}
