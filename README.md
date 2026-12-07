# Fresh and Bold

Fresh and Bold is a responsive, image-centric portfolio theme for [Ghost](https://ghost.org), derived from the [London theme](https://github.com/TryGhost/London). It was originally developed for [Nihar Sawant's personal site](https://nihar.sawant.me) and is released under the MIT license.

**Demo: https://nihar.sawant.me**

## Features

### Ghost CMS content

The theme renders content from Ghost, including posts, pages, navigation, search, member-aware subscription forms, and Ghost editor cards.

The portfolio homepage is authored in Ghost CMS. Its content and section-specific HTML and CSS can be managed there rather than hardcoded into the theme. Ghost's `{{ghost_head}}` and `{{ghost_foot}}` helpers are included in the default template so Ghost can provide metadata and site or post code injection.

### Responsive navigation and page transitions

- Responsive site navigation with active-page styling for navigation links and the site logo.
- Hamburger navigation for smaller screens, with the menu arranged for mobile use.
- Responsive search.
- Swup page transitions, including synchronization of Ghost-injected head styles and page body classes during client-side navigation.

### Light and dark themes

The theme toggle follows the system color preference by default. A visitor's manual choice is saved in local storage and restored on later visits. Dark-mode styling covers the site navigation, links, forms, tables, dividers, buttons, and Ghost bookmark cards.

### Ghost cards, buttons, and images

- Ghost bookmark cards use consistent styling across pages, including a "Read more" link and animated arrow.
- Secondary buttons use an outline style.
- Images uploaded through Ghost have rounded corners.
- Clicking a content image opens a full-screen preview on a black backdrop. The image keeps its aspect ratio and is sized to the viewport. Visitors can close it with the close button, by clicking the backdrop, or by pressing Escape.

### Article and Photo Journal archives

The custom Articles and Photo Journal templates display posts tagged `articles` and `photo-journal`. They initially render up to 15 posts and load more as the visitor scrolls. A centered loading indicator appears during loading, with a retry control if a request fails.

> **Portal support:** Ghost Portal is currently unavailable in this theme.


&nbsp;

![fresh and bold](https://user-images.githubusercontent.com/731954/84570721-ebc8b180-adac-11ea-8221-5869edef2243.jpg)

&nbsp;

## Repository Structure

Ghost uses a simple templating language called [Handlebars](http://handlebarsjs.com/) for its themes. If you are interested in building a Ghost theme for yourself, please visit the full [API documentation](https://ghost.org/docs/themes/).

The theme includes these templates:

- `default.hbs` — Shared page layout, navigation, theme toggle, and Ghost injection helpers.
- `index.hbs` — Home page content from the configured Ghost page.
- `post.hbs` — Individual posts.
- `page.hbs` — Individual pages.
- `tag.hbs` — Tag archives.
- `author.hbs` — Author archives.
- `rss-feed.hbs` — RSS feed template.

Fresh and Bold also includes these custom templates:

- `custom-articles.hbs` — Article archive for posts tagged `articles`.
- `custom-photo-journal.hbs` — Photo Journal archive for posts tagged `photo-journal`.
- `custom-portfolio.hbs` — Portfolio page template.
- `custom-post-without-featured-image.hbs` — Post template that does not require a featured image and includes related articles.
- `custom-subscribe.hbs` — Dedicated subscribe page.

The Articles and Photo Journal templates use Ghost's public Content API for infinite scrolling. They do not use an Admin API key.


## Development

Styles are compiled with Gulp and PostCSS. Install [Node.js](https://nodejs.org/) and npm, then run these commands from the theme's root directory:

```bash
$ npm install
$ npm run dev
```

Edit files under `assets/css/`; the development task watches and compiles them to `assets/built/`.

Run the theme checks with:

```bash
$ npm test
```

This builds the theme and runs GScan.

The `zip` Gulp task packages the theme files into `dist/<theme-name>.zip`, which you can then upload to your site.

```bash
$ npm run zip
```

## Tips

### Configure routes and redirects

Ghost routes and redirects are configured separately from the theme and are not included in its ZIP. In a self-hosted Ghost install, these files are typically kept at `content/settings/routes.yaml` and `content/data/redirects.json`.

Before changing a live site, download its current files from **Ghost Admin → Settings → Labs** and merge the rules you need. See Ghost's [manual backup guide](https://ghost.org/docs/faq/manual-backup/) for the download workflow.

For a self-hosted install, `content/settings/routes.yaml` can define routes, collections, and taxonomy URLs. Adapt page slugs and templates to fit your site:

```yaml
routes:
  /:
    data: page.home
    template: index
  /rss/:
    template: rss-feed
    content_type: text/xml

collections:
  /:
    permalink: /{slug}/
    template: index

taxonomies:
  tag: /tag/{slug}/
  author: /author/{slug}/
```

For example, `content/data/redirects.json` can redirect previous tag and work URLs:

```json
[
  { "from": "/tag/articles/", "to": "/thoughts/", "permanent": true },
  { "from": "/tag/portfolio-projects/", "to": "/work/", "permanent": true },
  { "from": "/tag/photo-journal/", "to": "/photo-journal/", "permanent": true },
  { "from": "/work/", "to": "/portfolio/", "permanent": true }
]
```

Keep redirects that match URLs your site has published and change their destinations when your slugs differ. Ghost supports the older JSON redirect format, but recommends YAML for new redirect files. See [Implementing redirects in Ghost](https://ghost.org/tutorials/implementing-redirects/) for current format details. Upload the files in **Settings → Labs**, or place them at the paths above in a self-hosted install. Restart Ghost after editing routes directly on disk so the new routes load.

### Preview the theme with a symlink

To preview theme changes in a local Ghost instance, create a symbolic link from its themes directory to this repository:

```bash
$ cd /path-to-ghost-instance/content/theme
$ ln -s /absolute-path-to-theme-repo/fresh-and-bold fresh-and-bold
```

Check the link with `ls -la`, then activate the theme in Ghost Admin under **Settings → Theme**. Changes to the linked theme will be available in the local instance.

## PostCSS Features Used

- Autoprefixer: Don't worry about writing browser prefixes of any kind, it's all done automatically with support for the latest 2 major versions of every browser.
- Variables: Simple pure CSS variables
- [Color Function](https://github.com/postcss/postcss-color-function)


## Copyright & License

Copyright (c) 2013-2026 Nihar Sawant - Released under the [MIT license](LICENSE).
