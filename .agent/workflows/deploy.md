---
description: How to deploy the application to Firebase Hosting
---

## Deploy Workflow

Every deployment MUST follow these steps in order:

### 1. Bump the version in `package.json`
- Use semantic versioning (e.g., `1.0.0-beta.3` → `1.0.0-beta.4`)
- The version is displayed in the site footer (`components/Footer.tsx`), imported from `package.json`

### 2. Build
// turbo
```bash
npm run build
```

### 3. Commit
```bash
git add . && git commit -m "<conventional commit message>"
```

### 4. Deploy
```bash
firebase deploy --only hosting
```

## Rules
- **NEVER deploy without committing first**
- **ALWAYS bump the version before committing**
- The version in the footer lets us identify which deployment is live
