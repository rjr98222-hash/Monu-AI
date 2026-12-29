# MONU AI

Minimal Flutter personal voice assistant with Bangla speech input and spoken replies.

## Security architecture
The Android app sends chat messages to a Cloudflare Worker. The Worker calls the Gemini API using a server-side secret and requires a separate MONU access token.

## Deploy the backend
1. Create/sign in to Cloudflare and open Workers & Pages.
2. Deploy the Worker named `monu-ai-api` from `backend/src/index.js`.
3. In Worker Settings → Variables and Secrets, add these Secrets:
   - `GEMINI_API_KEY`: your Gemini API key (keep it only in Cloudflare).
   - `MONU_ACCESS_TOKEN`: the same private access token configured in the app.
4. Redeploy the Worker after changing secrets.
5. The app backend endpoint is `https://monu-ai-api.rjr98222.workers.dev/chat`.

## Configure the app
Open MONU AI → Settings:
- Backend URL: `https://monu-ai-api.rjr98222.workers.dev/chat`
- MONU access token: the value saved as the `MONU_ACCESS_TOKEN` Worker secret.
- Never paste the Gemini API key into the app.

## Build APK
GitHub Actions builds the release APK on every push to `main`. Open the repository Actions tab and download the `monu-ai-release-apk` artifact after a successful run.

## Requirements
A valid Gemini API key, an active Cloudflare Worker deployment, and an internet connection are required. Gemini API free-tier quotas and availability may vary.
