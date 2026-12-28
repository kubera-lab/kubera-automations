# KUBERA postcode evidence intake — local n8n demo

A small, original automation reconstructed on 27 December 2026 from a brief. The previously mentioned attachment was not available. It is **not recovered original code**, not a publicly deployed service, and not a substitute for the private GeoAI product.

![The two n8n workflows](docs/screenshots/n8n-workflows.svg)

## What it does

POST one postcode → strict input validation → Postcodes.io lookup → England/centroid validation → Environment Agency Flood Map for Planning OGC Features with CQL2 spatial intersection → structured JSON with source URLs, retrieval timestamps, attribution and limits. No LLM, credentials, database, private project code or paid API.

The workflow is exported **inactive**. It uses nine standard n8n nodes and no community nodes. Network failures, invalid inputs, unexpected data and incomplete flood responses return explicit errors rather than assume safety.

## Run independent checks (no n8n needed)

Requires Node.js 22 or later. From this folder:

```sh
node test.mjs
node test.mjs --live
```

The first command tests the exact JavaScript in the workflow's Code nodes with controlled input. The second also sends GET requests to the official Postcodes.io and EA APIs. No test creates data or calls a paid API.

Observed on Mini-PC, 27 December 2026 UTC: **9/9 PASS**, including two postcode lookups and two EA queries over live public APIs. CR4 4NN resolved to Merton; the EA response contained no mapped zone 2/3 intersections at the postcode centroid. Positive control SW1A 0AA returned one feature with `flood_zone: "FZ3"`; that value is correctly normalized to 3. The test checks exact Code-node logic and the JSON graph, **not the n8n engine**. A separate runtime acceptance was performed below.

## Runtime acceptance (27 December 2026 UTC)

An isolated disposable n8n **2.50.20** instance (Node.js 24.24.0) imported the published workflow from commit `edd31a8e2dd5478705fd9ff6e61805e0929eb782`. All nine node parameters, types/versions and connections matched the exported JSON. The service listened only on localhost.

- Invalid postcode POST: HTTP 400, `invalid_input`.
- CR4 4NN POST: HTTP 200, `checked`, Merton; no mapped zone 2/3 returned at the postcode centroid, with both source records present.
- The temporary workflow was unpublished and the server stopped. No public endpoint, account or permanent n8n service was created.

This verifies the demo's engine execution, not a public deployment, future source-data stability or building-level flood safety.

## Mini-PC live acceptance (28 December 2026 UTC)

A separate local Windows instance of n8n 2.50.20 with Node 24.24.0 is installed and running. Its owner setup completed and the exact nine-node workflow was imported and published locally. Health returned ok; the editor/webhook and runner broker listen only on 127.0.0.1. Real POST tests returned HTTP 400 `invalid_input` for XXX and HTTP 200 `checked`, Merton for CR4 4NN. Both public-source records were present. No externally reachable endpoint or autostart was created. [Setup](n8n-setup.md) · [Execution evidence](executions-evidence.md).

## Second automation: weekly price paid report

`n8n-ppd-weekly-report.workflow.json` runs every Monday at 07:00 (Europe/London) or by hand. It requests registered sales for one postcode district (CR4) from HM Land Registry Price Paid Data and saves a short Markdown report: the last 7 days, the last 90 days, the source link, attribution and limits. It holds totals only, no addresses. No LLM, credentials or paid API.

- An empty week is normal: sales reach the register weeks or months late, and the report says so.
- If the source fails or returns unexpected data, the run stops with an error and no report is written.
- Before import, replace `YOUR-USER` in the **Save report** node and create the folder. By default n8n may write files only inside `.n8n-files` in the user's home folder, so the report goes to `.n8n-files/reports`.
- The schedule fires only while the computer and n8n are on. There is no autostart, and a missed Monday is not caught up.

Tests of the exact Code-node logic, offline: `node --test test-ppd-report.mjs` (6 tests). One manual run on the Mini-PC on 28 December 2026 succeeded and the schedule was activated; no scheduled run has happened yet. [Report and evidence](executions-evidence.md#weekly-price-paid-report).

## Import to an existing private n8n instance

1. Open an already authorized local/private n8n instance, create a new workflow, choose **Import JSON**, and select `n8n-property-intake.workflow.json`.
2. Open the Property intake webhook node and select the **Test URL**. Start listening for a test event. Use that exact URL; do not enable the production endpoint.
3. For a typical local instance at port 5678:

```sh
curl --request POST 'http://127.0.0.1:5678/webhook-test/kubera-property-intake' \
  --header 'Content-Type: application/json' \
  --data '{"postcode":"CR4 4NN"}'
```

PowerShell:

```powershell
Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:5678/webhook-test/kubera-property-intake' -ContentType 'application/json' -Body '{"postcode":"CR4 4NN"}'
```

4. Inspect every node result and the final response. Test missing/invalid input and an API error without enabling a public webhook. Leave the workflow inactive afterwards.

The workflow requests no preservation of success/error/manual execution data. Confirm that the actual n8n instance respects these settings and has appropriate logging, access control and retention. Never expose an unauthenticated webhook publicly; authenticate, restrict access and limit request rates before any remote use. Use no private property or client data while testing.

## Example result (abridged from the real API run, not an n8n execution)

```json
{
  "verdict": "checked",
  "postcode": "CR4 4NN",
  "district": "Merton",
  "centroid": {
    "longitude": -0.165912,
    "latitude": 51.402959,
    "crs": "OGC:CRS84",
    "precision": "postcode centroid, not building"
  },
  "flood": {
    "matches": 0,
    "mappedZonesIntersectingCentroid": [],
    "extentClassification": "No mapped zone 2 or 3 returned at postcode centroid"
  }
}
```

The full JSON includes source retrieval time, exact request links, attribution, scope and limitations. "Checked" means both public-source queries returned complete responses. It does not mean the property is safe.

| HTTP outcome | Meaning |
|---|---|
| 200 | Source queries completed; inspect evidence and limits. |
| 400 | Invalid postcode input shape or format. |
| 404 | Postcode source reports no current record. |
| 422 | Not England (flood dataset coverage limit). |
| 502 | A source failed, returned incomplete results, or unexpected data. No risk conclusion. |

## Limitations

- Postcodes are represented by a centroid, not a surveyed building location. Flood Map for Planning is a planning indicator, not a property-level flood assessment. No surface-water, groundwater, climate-future, insurance, decision or valuation conclusion.
- The national map represents river/sea extents without considering defence benefits; local conditions and separate official datasets matter.
- No EPC lookup: MHCLG access, terms and permissions are separate prerequisites. No EPC address, listing information, or private source code is used.
- No pagination: if the flood response is incomplete or advertises more results, the demo returns unavailable. This is intentional for evidence integrity.
- The demo passed isolated cloud and local Windows execution on n8n 2.50.20. No system service, auto-start or remote webhook was deployed; other versions and installations have not been tested. This is an independent demo, not an official n8n template.

## Sources and licences

- [Postcodes.io lookup documentation](https://postcodes.io/docs/postcode/lookup/) and [licences](https://postcodes.io/docs/licences/). Great Britain postcode data is available under OS OpenData terms; Northern Ireland has separate obligations and is excluded. The response preserves published Ordnance Survey, Royal Mail, National Statistics and NRS attribution.
- [EA Flood Map for Planning catalogue](https://www.data.gov.uk/dataset/104434b0-5263-4c90-9b1e-e43b1d57c750/flood-map-for-planning-flood-zones1), [official collection](https://environment.data.gov.uk/geoservices/datasets/04532375-a198-476e-985e-0579a0a11b47/ogc/features/v1/collections/Flood_Zones_2_3_Rivers_and_Sea), [queryable fields](https://environment.data.gov.uk/geoservices/datasets/04532375-a198-476e-985e-0579a0a11b47/ogc/features/v1/collections/Flood_Zones_2_3_Rivers_and_Sea/queryables), [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Data attribution is included in each successful response; the provider's terms apply to data, separately from this demo code.
- n8n official docs: [Import/export](https://docs.n8n.io/workflows/export-import/), [Webhook](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/), [HTTP Request](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.httprequest/), [Code](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.code/), [If](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.if/), [Respond to Webhook](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.respondtowebhook/).

Code: MIT, Nikola Kubera. External provider data and n8n itself retain their respective licences.
