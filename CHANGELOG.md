# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-13

### Added

- First version of the WaterFurnace integration: it signs in to the WaterFurnace cloud (Symphony) and offers one read-only heat pump device per gateway.
- Features: room temperature and humidity, heating and cooling setpoints, entering water, leaving water and leaving air temperatures, five power draws and the mode of operation.
- Scene triggers "Mode of operation changed" and "Heat pump offline", scene action "Refresh a heat pump", dashboard widget "Heat pump", and a "Test the connection" button.
- Documentation and manifest texts in English, French, German and Spanish, and a cover image.

### Changed

- The SDK `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

### Removed

- The demonstration devices, weather provider and scene entries of the template.

[Unreleased]: https://github.com/gboulvin/gladys-waterfurnace/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-waterfurnace/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-waterfurnace/releases/tag/v1.1.0
