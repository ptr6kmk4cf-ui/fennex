<p align="center"><img src="brand/icon.svg" width="96" height="96" alt="Fennex fox logo"></p>

<h1 align="center">Fennex</h1>

<p align="center"><b>Fennex hears what others miss: a free warning before AI-labelled images and videos are shown.</b></p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT licence"></a>
  <a href="https://github.com/ptr6kmk4cf-ui/fennex/releases/latest"><img src="https://img.shields.io/github/v/release/ptr6kmk4cf-ui/fennex" alt="Latest release"></a>
  <a href="https://www.jsdelivr.com/package/gh/ptr6kmk4cf-ui/fennex"><img src="https://img.shields.io/jsdelivr/gh/hm/ptr6kmk4cf-ui/fennex" alt="jsDelivr hits"></a>
</p>

Website: https://ptr6kmk4cf-ui.github.io/fennex/

Fennex reads the AI labels that files carry themselves (Content Credentials / C2PA, the IPTC digital source type, China's GB 45438 label, generator marks, Stable Diffusion / ComfyUI settings) in the visitor's browser, and covers labelled images and videos with a notice and a **Show anyway** button. Nothing is uploaded, no cookies, no account, no paid plan.

## Use it

Add one script tag to the `<head>` of your pages:

```html
<script src="https://ptr6kmk4cf-ui.github.io/fennex/fennex-guard.js"></script>
```

or the pinned CDN copy:

```html
<script src="https://cdn.jsdelivr.net/gh/ptr6kmk4cf-ui/fennex@v0.1.1/fennex-guard.js"></script>
```

The old name `fennex-ai-warning.js` still works.

- **WordPress:** download [fennex-ai-warning.zip](fennex-ai-warning.zip) and upload it under Plugins > Add New > Upload Plugin.
- **Phone check:** check a photo or video yourself at https://ptr6kmk4cf-ui.github.io/fennex/phone/

## Honest limits

- A missing label proves nothing: screenshots, re-saving and most social and messaging apps strip labels.
- Media from other websites can only be read if that site allows it (CORS).
- Labels are read, not cryptographically verified.
- The automatic detector for unlabelled video is not included yet: it still raises too many false alarms on real videos.

## Privacy

See [PRIVACY.md](PRIVACY.md).

## Licence

MIT, see [LICENSE](LICENSE).
