# Mini-PC runtime evidence

Verified 28 December 2026 UTC on a Windows Mini-PC, n8n 2.50.20 / Node.js 24.24.0. The exact workflow from commit `05303dc4e30f223cb2753548beba913d04ea2e74` (Git blob `4bfb71236f2e82f9a487817a58994a600455ca4f`) was imported and all nine node definitions and connections matched the export. Publish CLI returned exit 0. The local workflow was active and the editor/webhook and runner broker listened only on 127.0.0.1:5678 and :5679 respectively. Health returned status ok. Below are the two real POST responses; no owner credentials or personal data are included.

## XXX — HTTP 400

UTC: 2026-12-28T11:47:32.351646+00:00

```json
{
  "verdict": "invalid_input",
  "message": "Send JSON containing only a UK postcode string."
}
```

## CR4 4NN — HTTP 200

UTC: 2026-12-28T11:47:32.601482+00:00

```json
{
  "verdict": "checked",
  "meaning": "The two source requests returned valid, complete responses; not a safety certificate.",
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
    "extentClassification": "No mapped zone 2 or 3 returned at postcode centroid",
    "scope": "Current river/sea planning extents, ignoring defences. Does not establish risk for individual properties."
  },
  "sources": [
    {
      "name": "Postcodes.io / ONSPD",
      "requestUrl": "https://api.postcodes.io/postcodes/CR44NN",
      "retrievedAt": "2026-12-28T11:47:32.483Z",
      "licence": "OS OpenData for GB postcodes",
      "licenceUrl": "https://postcodes.io/docs/licences/",
      "attribution": "Contains Ordnance Survey data © Crown copyright and database right 2025; Contains Royal Mail data © Royal Mail copyright and database right 2025; Contains National Statistics data © Crown copyright and database right 2025; Contains NRS data © Crown copyright and database right 2025."
    },
    {
      "name": "Environment Agency Flood Map for Planning - Flood Zones",
      "requestUrl": "https://environment.data.gov.uk/geoservices/datasets/04532375-a198-476e-985e-0579a0a11b47/ogc/features/v1/collections/Flood_Zones_2_3_Rivers_and_Sea/items?f=application%2Fgeo%2Bjson&filter-lang=cql2-text&filter=S_INTERSECTS(shape%2C%20POINT(-0.165912%2051.402959))&limit=10",
      "retrievedAt": "2026-12-28T11:47:32.601Z",
      "licence": "Open Government Licence",
      "licenceUrl": "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/",
      "catalogue": "https://www.data.gov.uk/dataset/104434b0-5263-4c90-9b1e-e43b1d57c750/flood-map-for-planning-flood-zones1",
      "attribution": "© Environment Agency copyright and/or database right 2025. All rights reserved."
    }
  ],
  "limitations": [
    "Postcode centroid only; no building geometry.",
    "No EPC, valuation, insurance, or legal decision.",
    "Not a surface-water, groundwater, coastal erosion or future climate-risk assessment."
  ]
}
```

A checked response means two source requests completed, not a property-level safety finding. No second workflow was installed or tested. No public tunnel, administrative service or auto-start was configured.
