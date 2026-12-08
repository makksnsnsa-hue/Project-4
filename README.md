# Personal Portfolio

A vibrant, responsive personal portfolio for Murad Mammadli's SITE 1101 course project at ADA University. The site is built with HTML, CSS, and vanilla JavaScript, with no framework or build step.

## Project structure

```text
Project-4/
├── index.html
├── about.html
├── projects.html
├── css/
│   └── style.css
├── js/
│   └── main.js
└── assets/
    └── images/
        ├── profile.jpg
        ├── project1.jpg
        ├── project2.jpg
        └── project3.jpg
```

The shared stylesheet and page layout keep navigation, typography, color, and spacing consistent throughout the portfolio. The site is designed to work as a static GitHub Pages project.

## Pages and features

- **Home:** A short introduction and profile portrait.
- **About:** Background, skills, activities, and the CS & Athlete Quest Arena. Visitors earn XP by unlocking skill nodes and completing the Hour of Code milestone challenge; rank, badges, and discoveries persist in local storage. A `?milestone=web` query preselects that quiz answer, and `#quest-arena` links directly to the challenge.
- **Projects:** Three project cards for the course project, Hour of Code, and robotics.
- **Shared UI:** Responsive navigation, a high-contrast visual theme, and a GitHub link in the footer.

Replace the bracketed personal and project prompts with your own accurate information. Add your own portrait and project screenshots to `assets/images/` using the filenames above. No email address is displayed.

## GitHub Pages

1. Push the project to the `main` branch of `makksnsnsa-hue/Project-4`.
2. In GitHub, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
4. Visit <https://makksnsnsa-hue.github.io/Project-4/>.

All site links and asset paths are relative, so the project works from the repository subpath on GitHub Pages.

## Suggested three-step workflow

1. Set up the folders, README, shared styles, and home page.
2. Add the About page and the quest interactions.
3. Add project content and images, then check every page and link.

Commit each step separately so the project history shows its progress.
