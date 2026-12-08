# PeerTalk on Netlify

PeerTalk is a supervised peer-conversation practice tool. Tyler is a fictional AI practice character.

## What's in this folder

| Path | What it is |
|---|---|
| `public/index.html` | The whole app: staff setup, video call, staff panel, data collection, report |
| `public/tyler.jpg` | Tyler's picture |
| `netlify/functions/chat.mjs` | Server function at `/api/chat`. It holds the Anthropic API key and forwards the conversation to Claude |
| `netlify.toml` | Tells Netlify where the site and the function are |

There is no build step and nothing to install.

## Before you deploy

1. **Anthropic API key.** Sign in at https://console.anthropic.com, add billing, then create a key under **API keys**. Usage is billed to that account per token.
2. **Staff access code.** Pick a passphrase to give your BCBAs and RBTs. Without it, anyone who finds the URL could use your API credit.

## Deploy (recommended: GitHub + Netlify)

1. Create a new **private** repository on GitHub and upload everything in this folder, keeping the folder structure.
2. In Netlify: **Add new project → Import an existing project → GitHub**, then choose the repository. Leave the build command empty. Netlify reads the rest from `netlify.toml`. Click **Deploy**.
3. In the project: **Project configuration → Environment variables → Add a variable**:
   - `ANTHROPIC_API_KEY` = your key (mark it as secret)
   - `PEERTALK_ACCESS_CODE` = your staff passphrase
   - Optional: `MODEL_FAST` (default `claude-haiku-5-5`, used for live conversation) and `MODEL_RICH` (default `claude-sonnet-5-5`, used for the "Richer" setting and AI session observations)
4. **Deploys → Trigger deploy → Deploy project**, so the function picks up the variables.
5. Open the site URL, enter the access code on the setup screen, and click **Test Tyler's voice and AI**. The first dot should turn green.

### Alternative: Netlify CLI

```
npm install -g netlify-cli
netlify login
cd peertalk-netlify
netlify deploy --prod
netlify env:set ANTHROPIC_API_KEY "sk-ant-..." --secret
netlify env:set PEERTALK_ACCESS_CODE "your-passphrase"
netlify deploy --prod
```

### About drag-and-drop

Netlify Drop is built for static files. If you try it and the setup screen says it can't reach the PeerTalk server function, redeploy with one of the methods above.

## Using it

- Use **Chrome or Edge** on a computer or Android tablet. Speech recognition is built into those browsers. Safari support varies, and Firefox has none. Staff can always type what the client said in the staff panel.
- Allow the microphone when the browser asks.
- Headphones, or moderate speaker volume, stop Tyler's voice being picked up as the client's speech.
- Tyler's voice comes from the device, so it differs between computers. Try voices on the setup screen.

## Privacy and data

- No accounts and no client names. Sessions get anonymous IDs.
- Transcripts and scores live only in the open browser tab until staff export them. Saved configurations stay in that browser.
- The client's speech is turned into text by the browser. In Chrome and Edge that sends audio to Google's or Microsoft's speech service.
- Conversation text goes through the Netlify function to Anthropic's API. The function doesn't store or log it.
- This app has not been verified as HIPAA or COPPA compliant. Before clinical use, check your organization's requirements. That includes whether you need a Business Associate Agreement with Anthropic and with any other service that handles session data.

## Troubleshooting

| Setup screen says | Fix |
|---|---|
| Enter the staff access code | Type the passphrase you set as `PEERTALK_ACCESS_CODE` |
| That access code wasn't accepted | The passphrase doesn't match the Netlify variable |
| Server is missing ANTHROPIC_API_KEY | Add the variable, then trigger a new deploy |
| Can't reach the PeerTalk server function | The function wasn't deployed. Use GitHub or the CLI instead of drag-and-drop |
| Tyler's reply failed (rate_limited) | Anthropic rate limit or billing issue. Check the Anthropic Console |
