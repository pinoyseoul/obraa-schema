# Changelog

## [1.1.0] - 2026-12-27
- Promoted COAR `resource_type_uri`, OBRAA 8-class `resource_class`, and COAR `access_rights_uri` to `required` in both Draft 2020-12 and Draft-04 schemas.
- Added DataCite `Poster` and `Presentation` resource types, expanded `related_pids[].relation` (`isPartOf`, `hasPart`, `isSupplementTo`, `isSupplementedBy`, `isDerivedFrom`, `cites`, `isCitedBy`), and added `creators[].role`, `subjects`, and `funding`.
- Removed hardcoded `"DataCite 4.6"` version lock-in across schema descriptions, docs, and Zenodo metadata, and renamed `crosswalks/obraa-to-datacite.sssom.tsv` (22 mappings).

## [1.0.2] - 2026-12-26

- Aligned schema titles, package metadata, `codemeta.json`, and documentation with the canonical full name: Open Bond for Rights and Asset Authenticity (OBRAA).
- Linked the FAIRsharing registry record (`https://fairsharing.org/9568`) and Zenodo Concept DOI (`10.5281/zenodo.25638337`) in metadata files.

## [1.0.1] - 2026-12-26

- Added `.zenodo.json` and `CITATION.cff` for automated Zenodo DOI archival and native GitHub citation support.

## [1.0.0] - 2026-12-25

- Initial public release of `obraa-asset-v1.0.json` (`draft/2020-12`) matching live `https://obraa.org/schemas/obraa-asset-v1.0.json`.
- Added flat `draft-04` companion schema (`obraa-asset-v1.0.draft04.json`) for EOSC MSCR compatibility.
- Added SSSOM crosswalk (`crosswalks/obraa-to-datacite.sssom.tsv`) mapping OBRAA fields to DataCite, Dublin Core, COAR Access Rights, and W3C TDMRep.
- Added validated examples covering Academic IP (`academic-preprint.json`), Creative IP (`creative-audiovisual.json`), and withdrawn records (`withdrawn-tombstone.json`).
