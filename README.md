# Oddkin

A React board game for two, or one against the computer. Sixteen creatures,
four two-way traits, and your opponent chooses what you have to place.

    npm install
    npm run dev      # play locally
    npm test         # rules and computer-player tests
    npm run build    # static site in dist/

- `src/game.js`: the rules, as pure functions
- `src/ai.js`: the computer player
- `src/App.jsx`, `src/Creature.jsx`, `src/style.css`: the interface

## Deploying to GitHub Pages

1. On GitHub, open Settings > Pages and set Source to "GitHub Actions".
2. Push to `main`. `.github/workflows/deploy.yml` runs the tests, builds the
   site and publishes it. You can also start it by hand from the Actions tab.

Asset paths are relative, so the site works under any repository name.
