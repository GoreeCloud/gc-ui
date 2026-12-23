# GoreeCloud UI — Keyline icons

Optional icon files for GoreeCloud UI: 2,429 [Keyline](https://github.com/keyline-icons/keyline-icons) icons in eight styles. The main `@goreecloud/ui` package has its own 42 icons and does not need this one.

Install it only from a file listed on a [GoreeCloud UI release](https://github.com/GoreeCloud/gc-ui/releases), with the same version as GoreeCloud UI. If a release does not list it, it was not released. It is not on the npm registry.

## Use

1. Choose one style, such as `@goreecloud/ui-keyline/rounded-stroke`, and serve that file from your own site.
2. Point to an icon by name:

```html
<button type="button" aria-label="Notifications">
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <use href="/icons/keyline-rounded-stroke.svg#keyline-bell"></use>
  </svg>
</button>
```

Each style is 1 to 2 MB. If you need only a few icons, use the export tool in the GoreeCloud UI repository to make a small file instead.

- **Styles:** `rounded` or `sharp`, each as `stroke`, `two-tone`, `duotone` or `fill`.
- **Names:** `@goreecloud/ui-keyline/registry` lists every icon and a checksum for each file.
- **License:** MIT, from Keyline Icons. Keep the notice (`@goreecloud/ui-keyline/license`) when you share the icons.

There is no code to run, and nothing contacts the network.
