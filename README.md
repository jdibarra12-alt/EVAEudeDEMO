# EVA – GitHub Pages ready (no Jekyll issues)
This package contains:
- `index.html` (links external `app.js` and `styles.css`)
- `app.js` (all chatbot logic + simple EUDE news fetch)
- `styles.css` (UI)
- `.nojekyll` (prevents Jekyll from altering files)

## Deploy to GitHub Pages
1) Create a repo (e.g., `eva-demo`) and upload **all files from this ZIP** to the **root** of the repo.
2) Go to **Settings → Pages** and set:
   - Source: *Deploy from a branch*
   - Branch: `main` / folder: `/ (root)`
3) Open: `https://YOUR_USERNAME.github.io/eva-demo/`

Tips if something looks off:
- Ensure files are at the repo root (not in a subfolder).
- Keep the `.nojekyll` file.
- Do not paste code into README; keep it in the files.
