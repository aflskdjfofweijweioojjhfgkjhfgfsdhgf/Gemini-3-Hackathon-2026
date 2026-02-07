# Authenticate Careers

**Version 1.0.0-beta.2**

A modern resume builder powered by AI. Upload your resume or paste text, and our Gemini-powered parser will extract structured data for easy editing and export.

## Features

- 📄 **Document Upload** – Drag & drop PDF, TXT, or MD files
- 📝 **Text Paste** – Paste resume text directly
- 🤖 **AI Parsing** – Gemini 2.5 Flash extracts structured resume data
- ✏️ **Live Editor** – Edit your resume with real-time markdown preview
- 🌓 **Dark Mode** – Full dark mode support
- 🔐 **Firebase Auth** – Secure authentication with Google/Email

## Getting Started

**Prerequisites:** Node.js 18+

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure Firebase:
   - Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
   - Enable Authentication (Google & Email providers)
   - Enable AI Logic (Gemini API)
   - Copy your config to `services/firebase.ts`

3. Run the app:
   ```bash
   npm run dev
   ```

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS 4
- **Backend:** Firebase (Auth, AI Logic)
- **AI:** Gemini 2.5 Flash
- **Build:** Vite

## Roadmap

### 🔥 Next Up
- [ ] **Stripe Subscription Architecture** — Full payment-to-profile pipeline:
  - [ ] Pass Firebase UID as `client_reference_id` in Stripe Checkout
  - [ ] Firebase Cloud Function for Stripe webhook (`checkout.session.completed`)
  - [ ] Firestore user profile: `isPro`, `stripeCustomerId`, `subscriptionId`
  - [ ] React subscription context to gate Pro features
- [ ] **CodeMirror Editor** – Replace plain textarea with CodeMirror for markdown syntax highlighting and a professional editing experience

### 🚀 Future
- [ ] **Resume Templates** – Pre-built resume layouts and formatting options
- [ ] **Export to PDF** – Direct PDF export from the editor
- [ ] **Resume Sharing** — Public links for sharing formatted resumes
- [ ] **Team Plans** — Multi-seat billing for hiring teams

## License

MIT
