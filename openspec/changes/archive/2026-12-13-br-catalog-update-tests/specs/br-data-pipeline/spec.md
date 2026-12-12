# Spec Delta

## MODIFIED Requirements

### Requirement: Catalog is refreshed by a weekly workflow

A scheduled GitHub Actions workflow SHALL run the pipeline once a week and on manual dispatch, with the image CDN private key supplied from a repository secret. When the run changes any file, the workflow SHALL run the unit test suite against the changed data, then open a pull request with the changes for review, and SHALL NOT commit to `main` directly. A failing suite SHALL NOT prevent the pull request: it SHALL open as a draft that reports the failure. When the run changes nothing, the workflow SHALL open no pull request. When the secret is unset, the workflow SHALL fail before fetching anything.

#### Scenario: New product listed upstream

- **WHEN** the weekly run finds a product on the official lineup that `products.json` lacks
- **THEN** the workflow opens a pull request adding it, with its shots already on the image CDN

#### Scenario: Nothing changed upstream

- **WHEN** the weekly run produces a byte-identical catalog
- **THEN** no branch or pull request is created

#### Scenario: Upload key missing

- **WHEN** the workflow runs without the image CDN private key secret
- **THEN** it fails naming the missing secret and writes nothing

#### Scenario: New data breaks a unit test

- **WHEN** the unit suite fails against the updated catalog
- **THEN** the workflow still opens the pull request, as a draft whose body says the tests failed and links the run
