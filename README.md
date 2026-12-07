# DenisDEV — portfolio

Static site, no build step. Serve the folder with any static server.

- `index.html` — all content
- `css/styles.css` — fonts and design tokens at the top, then one block per section
- `js/main.js` — navigation, scroll progress, reveals, hero stripes and portrait tilt, skills toggle, project preview, copy buttons, email form
- `assets/` — avatar and banner (AVIF/WebP), self-hosted fonts, icon sprite

## Turning on the email form

The form in the Contact section is disabled until it has somewhere to send to.
Set `data-endpoint` on `<form id="contact-form">` in `index.html` to the URL of a
form-to-email service that accepts a POST of form fields (Formspree, Web3Forms,
a serverless function). The script then enables the fields, hides the
"Coming soon" label and posts `name`, `contact` and `message` to that URL.

## Icons

`assets/icons.svg` is generated: `node tools/build-icons.mjs <path-to-simple-icons/icons>`.
Brand marks are from [simple-icons](https://simpleicons.org) (CC0). Libraries with no
brand mark use neutral glyphs drawn in that script.

## Fonts

Geist, Geist Mono and Pixelify Sans, all under the SIL Open Font License.
