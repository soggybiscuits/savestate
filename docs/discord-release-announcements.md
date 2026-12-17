# SaveState Discord release announcements

This integration posts a formatted announcement to the SaveState Discord server when a **GitHub Release is published**. Ordinary commits, pull requests, and merges do not send community notifications. It uses a Discord webhook, not a continuously running bot.

## Connect the Discord channel (one-time setup)

1. In Discord, open **SaveState → ┊・patch-notes → Edit Channel → Integrations → Webhooks**.
2. Select **New Webhook** (or **Create Webhook**), name it **SaveState Updates**, and keep the destination channel set to `┊・patch-notes`.
3. Choose **Copy Webhook URL**. **Keep the URL private**; anyone with the URL can post to that channel.
4. In GitHub, open **soggybiscuits/savestate → Settings → Secrets and variables → Actions**.
5. In the **Secrets** tab, choose **New repository secret**. Set:
   - **Name:** `DISCORD_RELEASE_WEBHOOK_URL`
   - **Secret:** the complete Discord webhook URL
6. Save the secret.

The existing Discord setup bot is **not** needed for announcements.

## Optional: Ping members who selected the Updates role

You can leave this off initially to avoid unexpected notifications.

1. In Discord enable **User Settings → Advanced → Developer Mode**.
2. In the server role list, copy the ID of the existing **Updates** role.
3. In GitHub open **Settings → Secrets and variables → Actions → Variables → New repository variable**:
   - **Name:** `DISCORD_UPDATES_ROLE_ID`
   - **Value:** the numeric Discord role ID
4. Ensure the webhook can mention that role (make the role mentionable or grant appropriate channel permissions if needed).

Only real release announcements mention this role. Test messages never ping anybody. If the variable is absent, no role is mentioned.

## Test the integration

1. Visit **Actions → Announce SaveState releases on Discord**.
2. Select **Run workflow → main → Run workflow**.
3. Confirm the workflow is green and that `┊・patch-notes` receives a **SaveState · Integration test** embed.

If the job reports `Missing DISCORD_RELEASE_WEBHOOK_URL repository secret`, follow the setup instructions above. A Discord HTTP 401/404 often means the webhook has been deleted or its URL was copied incorrectly.

## Publish an actual announcement

Open the repository **Releases → Draft a new release**, choose a tag (for example, `v0.1.0`), fill in a title and release notes, and click **Publish release**. The announcement is automatically posted to `┊・patch-notes`, using the GitHub release title, version, description, and link. Published pre-releases use a different accent color.

Use **GitHub Releases**, not ordinary tags or pushes, to publish announcements. This workflow runs only on `release: published` or manual test dispatch.

## Security

- Never commit the webhook URL to the repository or paste it into chat.
- If it leaks, delete the webhook in Discord and create a new one; update the GitHub secret.
- The workflow has read-only repository permissions and uses no third-party GitHub Actions.
