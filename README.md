# Sulaxmi Raskar - Portfolio

A launcher-style portfolio: an overview grid of eight products, each opening **full screen** as a live, running demo. Ordered by impact. Smooth open / back / switch between projects.

Projects: Bypass Stroke · Lifeline · SafePlate · Cosign · Exhale · SkillPulse · Lost Me · FLUX.1-dev Studio.

---

## Publish it at `https://sulaxmi22.github.io/portfolio/`

### Option A - Terminal (fastest, with the GitHub CLI `gh`)
From the folder that contains `index.html`:
```
cd ~/Downloads/portfolio
git init -b main
git add -A
git commit -m "Live portfolio"
gh repo create sulaxmi22/portfolio --public --source=. --push
gh api -X POST repos/sulaxmi22/portfolio/pages -f "source[branch]=main" -f "source[path]=/"
```
Wait about a minute, then open **https://sulaxmi22.github.io/portfolio/**.

### Option B - GitHub website (no terminal)
1. github.com/new -> Repository name: `portfolio` -> Public -> Create.
2. Click **uploading an existing file** -> drag in everything inside this folder (`index.html`, `demos/`, `README.md`) -> Commit.
3. Repo **Settings -> Pages** -> Source: Deploy from a branch -> Branch: **main** / **/(root)** -> Save.
4. After about a minute it is live at **https://sulaxmi22.github.io/portfolio/**.

---

## Folder layout
```
index.html                     the portfolio (launcher grid + full-screen focus)
demos/
  *.dc.html                    your 7 interactive project demos
  BypassStrokeDemo.html        the new animated Bypass Stroke demo
  support.js                   runtime that powers the .dc demos
  assets/flux-result.png       placeholder FLUX output (swap for a real render)
  thumbs/*.png                 grid thumbnails
```

## Still to finalize
- **Cosign and Lost Me repo links:** no public repos were found under your account, so their "Code" buttons are hidden. Send me the two URLs and I will add them.
- **Resume:** the Resume button is a placeholder - send your resume.pdf link.
- **Bypass Stroke photo:** the demo has a "your photo" slot. Attach the README screenshot / your photo and I will drop it in.
- **FLUX image:** replace `demos/assets/flux-result.png` with a real generation to make that demo's output authentic.
