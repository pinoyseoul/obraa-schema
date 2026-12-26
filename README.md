# obraa-schema

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25638337.svg)](https://doi.org/10.5281/zenodo.25638337)

JSON Schema definitions, DataCite 4.6 SSSOM crosswalk, and validated manifest examples for Open Bond for Rights and Asset Authenticity (OBRAA) manifests (`v1.0`).

- Canonical `$id`: `https://obraa.org/schemas/obraa-asset-v1.0.json`
- Draft-04 companion (EOSC MSCR compatible): [`schemas/obraa-asset-v1.0.draft04.json`](schemas/obraa-asset-v1.0.draft04.json)
- Zenodo Concept DOI: `https://doi.org/10.5281/zenodo.25638337`
- FAIRsharing Record: `https://fairsharing.org/9568`
- License: Apache-2.0 (schemas and examples), CC BY 4.0 (documentation), CC0-1.0 (SSSOM crosswalk)

## Repository Layout

| Path | Description |
| :--- | :--- |
| `schemas/obraa-asset-v1.0.json` | Canonical JSON Schema (`draft/2020-12`), mirrored from `obraa.org` |
| `schemas/obraa-asset-v1.0.draft04.json` | Flat `draft-04` companion without `allOf`/`oneOf`/`anyOf`/`not` |
| `crosswalks/obraa-to-datacite-4.6.sssom.tsv` | SSSOM mapping table to DataCite 4.6, Dublin Core, COAR, and W3C TDMRep |
| `examples/academic-preprint.json` | Active scholarly preprint (ARK + Zenodo DOI, ORCID, ROR, CC-BY-4.0) |
| `examples/creative-audiovisual.json` | Active audiovisual work (ARK + ISAN/EIDR, ISNI, C2PA, shared splits) |
| `examples/withdrawn-tombstone.json` | Withdrawn record (`status: "withdrawn"`, HTTP 410 tombstone metadata) |
| `tests/validate.mjs` | AJV positive, negative, 2020-12/draft-04 parity, and SSSOM CURIE checks |
| `CHANGELOG.md` | Schema version history |

## Field and Standards Alignment

### Core Metadata (Aligned with Existing Standards)

| Field | Standard / Controlled Vocabulary |
| :--- | :--- |
| `pid`, `scheme` | 12 persistent identifier schemes: `ark`, `doi`, `handle`, `eidr`, `isan`, `isrc`, `ismn`, `isbn`, `issn`, `swhid`, `urn`, `arxiv` |
| `related_pids` | DataCite `relationType` / Schema.org (`sameAs`, `isIdenticalTo`, `isVersionOf`) |
| `resource_type` | DataCite 4.6 `resourceTypeGeneral` controlled vocabulary, extended with `Patent` |
| `access_rights`, `access_rights_uri` | COAR Access Rights Vocabulary (`open`, `restricted`, `embargoed`, `metadata_only`) |
| `creators[].orcid`, `isni`, `affiliation.ror`, `wikidata`, `lei` | ORCID, ISNI, ROR, Wikidata, ISO 17442 LEI |
| `rights.tdm_reservation`, `rights.tdm_policy_url` | W3C TDM Reservation Protocol (`TDMRep`) |
| `integrity.sha256`, `canonicalization`, `digest_standard`, `c2pa_generator` | RFC 8785 (JCS), RFC 9530 (`Content-Digest`), C2PA provenance |
| `status`, `withdrawal` | Persistent identifier tombstone semantics (`active`, `withdrawn`) |

### OBRAA Profile Extensions

The following fields extend standard bibliographic profiles for authorship disclosure and creative rights management:

- `ai_disclosure`: Four-value profile vocabulary (`none`, `editorial_assist`, `computational_tool`, `synthetic`).
- `title_chain`: Append-only ownership and assignment log (`holders` and `transfers`).
- `royalty_allocation`: Optional economic distribution shares summing to 100%.
- `versions`: Immutable revision log linking `commit_hash`, `parent_commit_hash`, and `downstream_pid`.

## Live Resolver HTTP Contract

Manifests and identifier resolution are served across `dx.obraa.org` and `obraa.org`:

```bash
# Fetch a Profile A JSON manifest (CORS: *)
curl -H "Accept: application/json" "https://obraa.org/api/manifest/<pid>.json"

# Query EOSC PIDMR-compatible 3-mode resolution (landingpage | metadata | resource)
curl "https://dx.obraa.org/v1/metaresolvers/resolve?pid=<pid>&pidMode=metadata&redirect=false"

# Request ARK ERC metadata (?) or persistence commitment (??)
curl -H "Accept: text/plain" "https://dx.obraa.org/<ark>?"
curl -H "Accept: text/plain" "https://dx.obraa.org/<ark>??"
```

Relevant response headers on live endpoints:
- `Content-Digest: sha-256=:<hex>:` (RFC 9530, when a verified file digest is present)
- `TDM-Reservation: 1`, `TDM-Policy`, `Content-Usage: ai=n`, `X-Robots-Tag: noai, noimageai` (when TDM reservation is active)
- `HTTP 410 Gone` for withdrawn/tombstoned identifiers

## Validation

Using Node.js (AJV `draft/2020-12` + `draft-04` + negative tests + SSSOM check):

```bash
npm install
npm test
```

Using Python (`check-jsonschema`):

```bash
pip install check-jsonschema
check-jsonschema --schemafile schemas/obraa-asset-v1.0.json examples/*.json
```

## Versioning Policy

`https://obraa.org/schemas/obraa-asset-v1.0.json` is versioned by URL. Additive, backward-compatible optional fields will be published under `v1.1`; breaking changes to required fields or enums will be published under `v2.0`.
