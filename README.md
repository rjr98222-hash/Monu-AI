# MONU AI

Minimal Flutter personal voice assistant with Bangla speech input and spoken replies.

## Security architecture
The Android app no longer sends an OpenAI API key directly. It sends chat messages to a Cloudflare Worker. The Worker keeps the OpenAI API key in a server-side secret and requires a separate MONU access token.

## Deploy the backend (one-time setup)
1. Create/sign in to a Cloudflare account and open Workers & Pages.
2. Create a Worker named `monu-ai-api`, then paste the contents of `backend/src/index.js` into its editor and deploy.
3. In the Worker **Settings → Variables and Secrets**, add two **Secrets**:
   - `OPENAI_API_KEY`: your new OpenAI API key (paste only into Cloudflare, never into GitHub or ChatGPT).
   - `MONU_ACCESS_TOKEN`: create a long random value (at least 32 characters). Keep it private.
4. Deploy the Worker again if Cloudflare asks. Your endpoint will be `https://monu-ai-api.<your-subdomain>.workers.dev`.

## Configure the app
Open MONU AI → Settings:
- Backend URL: paste the Worker URL.
- MONU access token: paste the same value saved as the `MONU_ACCESS_TOKEN` Worker secret.
- Never paste the OpenAI API key into the app.

The app stores the Worker URL and access token on the device. A determined person can extract a token from an APK/device, so this token is a basic access gate, not a complete user-account system. Rotate it if exposed and configure Cloudflare rate limiting before public distribution.

## Build APK
GitHub Actions builds the release APK on every push to `main`. Open the repository's Actions tab, select **Build MONU AI APK**, and download the `monu-ai-release-apk` artifact after a successful run.

## Requirements
An OpenAI API account with API billing enabled and an internet connection are required. ChatGPT subscription does not include API usage.
