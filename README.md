# Wooden four-in-a-row game

A React board game for two people on one screen. Sixteen wooden pieces,
four two-way traits. Choose your own piece each turn, or play the harder way,
where your opponent chooses it for you.

    npm install
    npm run dev      # play locally
    npm test         # rules tests
    npm run build    # static site in dist/

- `src/game.js`: the rules, as pure functions
- `src/App.jsx`, `src/Piece.jsx`, `src/style.css`: the interface

## Deploying to GitHub Pages

1. On GitHub, open Settings > Pages and set Source to "GitHub Actions".
2. Push to `main`. `.github/workflows/deploy.yml` runs the tests, builds the
   site and publishes it. You can also start it by hand from the Actions tab.

Asset paths are relative, so the site works under any repository name.
