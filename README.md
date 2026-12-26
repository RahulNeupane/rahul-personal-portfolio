# Rahul Neupane — Personal Portfolio

A responsive personal portfolio website for Rahul Neupane, built as a lightweight static site with the existing design and interactions preserved.

## Included

- Responsive portfolio homepage
- Dark/light theme toggle
- Mobile navigation
- Scroll-triggered animations
- Lightweight Three.js supercar drift scene with racing track, smoke particles and cinematic lighting
- Interactive skills section
- Project filtering and project details modal
- Journey timeline
- Contact form validation with an optional backend endpoint
- SEO, canonical URL, Open Graph, and Twitter metadata
- Profile photo in `assets/rahul-neupane-profile.png`

## Project structure

```text
rahul-personal-portfolio/
├── assets/
│   └── rahul-neupane-profile.png
├── index.html
├── package.json
├── vercel.json
├── .gitignore
└── README.md
```

## Run locally

### Option A: open the static site directly

Open `index.html` in a browser. The website does not require a backend to display its pages and interactions.

### Option B: run with Vite

Install Node.js 18 or newer, then run:

```bash
npm install
npm run dev
```

Open the local URL shown by Vite, usually `http://localhost:5173`.

## Create a production build

```bash
npm run build
npm run preview
```

The production output is generated in `dist/`.

## Customize the site

Open `index.html` and edit the `siteConfig`, `skills`, `projects`, and `journeyItems` objects near the bottom of the file.

At minimum, update:

- `siteConfig.email`
- `siteConfig.social.github`
- `siteConfig.social.linkedin`
- `siteConfig.formEndpoint` if you want the contact form to submit messages
- Project URLs in the `projects` array

The current contact form is safe preview mode when `formEndpoint` is blank. It validates the fields but does not send data anywhere.

## Deploy to Vercel

### Via the Vercel dashboard

1. Push the contents of this folder to `RahulNeupane/rahul-personal-portfolio`.
2. Sign in to [Vercel](https://vercel.com/).
3. Select **Add New → Project**.
4. Import `RahulNeupane/rahul-personal-portfolio` from GitHub.
5. Keep the default settings. Vercel detects the included `package.json` and uses `npm run build`.
6. Click **Deploy**.

### Via the Vercel CLI

```bash
npm install
npx vercel
```

For a production deployment:

```bash
npx vercel --prod
```

No environment variables or secrets are required for the current static website.

## Connect `rahulneupane1.com.np`

After deploying on Vercel:

1. Open the project in Vercel and go to **Settings → Domains**.
2. Add `rahulneupane1.com.np`.
3. Vercel will show the exact DNS records required for your domain.
4. Add those records at the DNS provider that manages your `.com.np` domain.
5. Wait for DNS propagation, then confirm that Vercel issues the HTTPS certificate.

Use the DNS values shown by Vercel rather than copying generic values from another hosting provider, because the exact record can vary by account and configuration.

## Security check

This repository contains no API keys, passwords, private keys, or credential files. The `.gitignore` excludes common environment files and local build/development artifacts.
