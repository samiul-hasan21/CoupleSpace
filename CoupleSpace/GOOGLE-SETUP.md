# Enable Google sign-in in CoupleSpace

This guide covers the standalone web project. The private ChatGPT-hosted site uses its own sign-in page with a Google option. Its account list and data are separate.

## 1. Try the invitation flow locally

Install Node.js 24 with npm. Extract the project and run **Start-CoupleSpace.bat**. Wait for the development server, then open [localhost](http://localhost:5173/). The two demo accounts work only on a development server on localhost with the client ID left blank. Use test content only.

1. Select **first@example.test**, enter two nicknames, and open your space.
2. Choose **Invite your partner** on Home. Enter **second@example.test** and select **Create invitation**.
3. Open the same address in a private browser window. Choose **second@example.test**. You can also sign out of the first account before using the second.
4. Review who invited you, then select **Accept & join**. Add a test milestone to see it appear in both windows. These are dummy accounts. No email is needed.

## 2. Create the Google client

1. In [Google Cloud Console](https://console.cloud.google.com/), select a project or create one named CoupleSpace.
2. Open [Google Auth Platform](https://console.cloud.google.com/auth/overview). Complete the initial app setup if prompted. Use CoupleSpace as the app name, enter a support and contact email, and choose an external audience for personal Gmail accounts. If the project uses a test-user list, add both Gmail addresses under **Audience**.
3. Open [Clients](https://console.cloud.google.com/auth/clients), choose **Create client**, then **Web application**.
4. Under **Authorized JavaScript origins**, add each of the following on its own line.

   - `http://localhost`
   - `http://localhost:5173`

   If the terminal shows a different port, add that origin too. Use the exact origin in the browser. Leave redirect URIs empty for this button’s JavaScript callback.
5. Create the client. Copy only the **Client ID**, which ends in `.apps.googleusercontent.com`. This app does not use a client secret or any Gmail mailbox scopes.
6. Open `google.config.ts` beside `package.json`. Replace the empty string with your own public client ID and save.

```ts
export const googleWebClientId = "123456789-example.apps.googleusercontent.com";
```

7. Restart the launcher, then visit [localhost](http://localhost:5173/). Choose **Continue with Google**. A verified Gmail or Google Workspace account creates a CoupleSpace profile on its first visit. The test buttons disappear. Each Google account has separate data from the demo accounts.

## 3. Connect your partner

Create a space and enter both names. Choose **Invite your partner**, enter their exact Google account address and select **Create invitation**. This places a request inside CoupleSpace for seven days, including for someone who has yet to sign up. There is no searchable directory. Your profile name and email identify you to the recipient.

Use **Open Gmail draft** to review and send an email yourself, or **Copy link**. No email is sent automatically. Both people must open the same app deployment. A localhost address works only on the computer running the server. For two phones, use a shared HTTPS deployment.

The invited person signs in with that exact account, then chooses **Accept & join** or **Decline**. Existing users can review requests on Home or in Settings. Until acceptance you can cancel an invitation. After acceptance, each account can have one partner. A previous solo space stays separate and can be reopened from Settings. The current build has no self-service unpair feature. Only pair with someone you trust.

## 4. Before deploying independently

- Use a Cloudflare Worker with D1 bound as `DB` and R2 bound as `BUCKET`. The project uses a server API. Static hosting alone cannot run it.
- Configure your own resources for production. Apply the SQL files in `drizzle/` in numerical order, skipping any migrations already applied. Back up existing data first. The local bootstrap targets local storage only.
- Add the exact HTTPS origin of your deployed app to Google’s authorized JavaScript origins. Use the public ID in `google.config.ts` at build time or set the Worker binding `GOOGLE_CLIENT_ID` at runtime. A runtime value takes precedence. The server must be able to reach Google’s public signing keys.
- Build with `npm run build`. Use an HTTPS production deployment and keep the development server local. Demo logins are disabled in production. Without a configured ID, production sign-in stays disabled.
- A previous local mock identity and the hosted ChatGPT identities are separate from Google identities. No automatic account migration is performed.

## Troubleshooting

- **Origin mismatch** — Compare the browser’s scheme, host and port with the allowed origins. Use localhost consistently. Do not add a path.
- **No invitation** — Check the signed-in email on both screens, the deployment and the expiry. Cancel and recreate the invitation if needed.
- **Expired login** — Refresh once and sign in again. Use separate browser profiles for testing two people.
- **No Google button** — Check the configured ID and restart. Browser extensions or a network filter can also prevent the Google script from loading.

[Google client setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid) · [Server verification](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) · [Google button reference](https://developers.google.com/identity/gsi/web/reference/js-reference)
