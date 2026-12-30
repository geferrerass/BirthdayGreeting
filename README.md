# BirthdayGreeting — recovered deployed website

This is a reconstruction of the publicly served website files from two browser HAR captures, **not the original editable ChatGPT Sites project**.

## Contents

- `index.html` and original deployed CSS/JavaScript
- Recovered image and audio assets, including the photo collection
- GitHub Pages-ready static file layout

## Deploy

Upload all contents of this directory (not its enclosing ZIP) to the root of `geferrerass/BirthdayGreeting`. In GitHub Settings > Pages, select **Deploy from a branch**, branch `main`, folder `/ (root)`. Expected URL: `https://geferrerass.github.io/BirthdayGreeting/`.

## Known limitations

The HTML references `assets/starlight.mp3`, which was **not present in the captured HAR**. The birthday background tune may not play until you supply that file. Other files loaded only during uncaptured interactions may also be absent.

The ChatGPT-specific injected site widget was removed from index.html to make the recovered site independent of ChatGPT hosting. Browser microphone features require HTTPS and user permission. Please test on mobile and desktop.

## Missing references detected

- `assets/jens/`
- `assets/memory-photos.png`
- `assets/starlight.mp3`

