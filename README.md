# Contractor Book - GitHub Pages app

## Folder structure
```
index.html            main page
manifest.webmanifest  makes it installable on the phone
sw.js                 offline support
css/style.css         look and feel
js/app.js             all app logic
icons/                app icons
```

## Put it online (free)
Note: this is version 2. Use it with the version 2 Google Sheet setup zip.
1. Create a free account at github.com and click **New repository**. Name it `contractor-book`, keep it **Public**, click **Create**.
2. Click **uploading an existing file**, unzip this folder and drag **all its contents** (keep the folders) in. Click **Commit changes**.
3. Go to **Settings > Pages**. Under Source choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and **Save**.
4. After about a minute your app is live at `https://YOUR-NAME.github.io/contractor-book/`.
5. Open that link on the phone. In the **Setup** tab paste your Web app URL and Access key (from the sheet setup guide).
6. Install it: Chrome menu **> Add to Home screen** (iPhone Safari: Share **> Add to Home Screen**).

## Updating later
Upload the changed files to the repository again and commit. The app refreshes itself.
