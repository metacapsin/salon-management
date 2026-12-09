# Glamaura app download page

Permanent address (inside the QR code): https://glamora.metacaps.in/download

- `site/download/` is the page. It is plain HTML, separate from the React website.
- `site/download/release.json` decides what the button does. Empty `apkUrl` shows "Download coming soon".

## Publishing a new version (each step needs approval)
1. In `mobile/app.json` raise `version` and `android.versionCode`.
2. `cd mobile` then `npx eas-cli build -p android --profile preview` (keep the same Expo project and keystore).
3. `python download-page/tools/verify-apk.py new.apk` must show only PASS.
4. Upload it as `downloads/glamaura-<version>.apk` (never overwrite an old file).
5. Put the version, size, sha256, date and `/downloads/glamaura-<version>.apk` into `release.json`.
6. Raise `PREVIOUS_VERSION_CODE` in `verify-apk.py`.

## Google Play later
Set `playStoreUrl` in `release.json`. The QR code stays the same.

## Check server space first
    df -h /var/www
    du -sh /var/www/*

## Back up the signing key
`cd mobile` then `npx eas-cli credentials -p android`, and download the keystore. Keep it private, outside Git.
Without this key, installed apps cannot be updated.
