# Decide India landing page

The public homepage is at `/`. Choosing a city opens the existing workspace at a link such as `/?city=chennai`. Saved project links, sign-in and authentication callbacks continue to use the existing app.

## Update the connected GitHub repository

Use **Decide-India-Update.zip** if your repository still matches the supplied source. **Decide-India-Full.zip** contains the whole Next.js project, including this update. You only need one ZIP.

1. Extract the update on your computer. Open the repository at the level where you see `package.json`.
2. In GitHub, choose **Add file → Upload files**. Drag in the extracted `app`, `public`, `scripts` and `tests` folders and this guide together. Keep their folder structure. Alternatively, copy the contents into your local checkout and use GitHub Desktop to commit and push.
3. Review the changes. The existing route in `app/[[...path]]/page.tsx` and the browser checks in `tests/resident.spec.ts` are updated. All other files in the update are new. If you have newer edits in those two files, merge them first.
4. Commit to the branch connected to Hostinger. If automatic deployment is off, redeploy that branch in your existing Node.js app. Keep the existing domain, environment variables, and database. No new keys, SQL or dependencies are required.
5. Open [the homepage](https://decideindia.itsjabesh.com/) and try **Choose your city**. Confirm you can open a project. Check the menu and background video on a phone.

The ZIP and preview HTML are for downloading. Upload the extracted source to GitHub. The Next.js project runs through Node.js.

## Local checks

Use Node.js 24 and run these commands in the folder with `package.json`.

```sh
npm ci
npm test
npm run build
npm start
```

Open [localhost](http://localhost:3000/). To run the browser suite, install the Playwright Chromium browser and run `npm run test:e2e`. The suite uses its own temporary local database.

## Preview and editing

- The separate **Decide-India-Landing.html** preview has its own copy of the media and uses example projects. Open it in a browser. The city and account links go to the hosted site and require internet access. Generate another copy with `node scripts/landing-preview.mjs ../Decide-India-Landing.html`.
- Edit the landing content in `app/Landing.tsx` and the layout in `app/landing.css`. If you use different photos, update the preview script's image list too.
- With `DC_DEMO=false`, the featured section links to each city's challenge. In demo mode, it links to five sample projects. The example ballot starts with 50 credits left. Reset clears all allocations and restores all 100. It never submits votes or writes to the database.
- Video starts muted when the browser permits it. It pauses off screen or when the tab is hidden. Visitors with reduced motion or a supported data-saving preference can start playback manually. If playback fails, the site keeps the still image.

## Credits

[Live Shive, Bandra–Worli Sea Link, Mumbai, India, via Pexels](https://www.pexels.com/video/bandra-worli-sea-link-mumbai-india-27890193/). The video is trimmed, adapted for two screen sizes and encoded without audio. The JPEG fallback images come from the same footage. See [Pexels licence](https://www.pexels.com/license/).

The other images come from the project's existing [photography collection](public/photos/sources.txt). They illustrate the locations and types of projects. Demo proposals do not represent funded municipal commitments.
