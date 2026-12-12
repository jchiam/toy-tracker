# Spec Delta

## MODIFIED Requirements

### Requirement: Only factual fields are extracted

The pipeline SHALL NOT store image files in the repository and SHALL NOT persist descriptive prose from the source. Images obtained from the source SHALL go only to the image CDN. The pipeline SHALL fetch sequentially with at least one second between requests, including image downloads, and SHALL NOT run as part of the app build. Image CDN upload credentials SHALL be read only from variables that are not exposed to client code.

#### Scenario: No source assets stored

- **WHEN** the pipeline completes
- **THEN** the repository contains no image files or description text obtained from the source site

#### Scenario: Upload key not exposed

- **WHEN** the app is built
- **THEN** the image CDN private key is not present in the client bundle

## ADDED Requirements

### Requirement: Catalog is refreshed by a weekly workflow

A scheduled GitHub Actions workflow SHALL run the pipeline once a week and on manual dispatch, with the image CDN private key supplied from a repository secret. When the run changes any file, the workflow SHALL open a pull request with the changes for review and SHALL NOT commit to `main` directly. When the run changes nothing, the workflow SHALL open no pull request. When the secret is unset, the workflow SHALL fail before fetching anything.

#### Scenario: New product listed upstream

- **WHEN** the weekly run finds a product on the official lineup that `products.json` lacks
- **THEN** the workflow opens a pull request adding it, with its shots already on the image CDN

#### Scenario: Nothing changed upstream

- **WHEN** the weekly run produces a byte-identical catalog
- **THEN** no branch or pull request is created

#### Scenario: Upload key missing

- **WHEN** the workflow runs without the image CDN private key secret
- **THEN** it fails naming the missing secret and writes nothing
