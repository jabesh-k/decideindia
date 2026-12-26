# Decide India - Jumper Wires

**Your city. Your voice. Your future.**

A five-city participatory budgeting pilot built from Decide Chennai V1. The app contains Chennai, Mumbai, Bengaluru, Kolkata and Delhi. It starts in demo mode. Sample proposals, events, money and certificates have no official standing.

<img width="500" height="1000" alt="image" src="https://github.com/user-attachments/assets/77f8f815-b964-4966-94c5-eba3e57a8a03" />




## First look

Open the separate HTML preview in a desktop browser. It includes a sample resident and example interactions. Refreshing resets the sample records. Preferences, search history and any saved budget plan can remain on the device. Map tiles, external links and calendar actions require a network connection. The preview uses the same React screens and core voting logic as the source app. Accounts, uploads, phone calls and identity verification are simulated or disabled there. Avoid entering personal information.

The home page groups features into four roomy areas: **Explore** for projects and the map, **Decide** for proposals, discussion and budgets, **Contribute** for volunteering and events, and **Track** for delivery and impact. The desktop sidebar names the related pages under each area. On mobile, use the bottom navigation and Menu for the remaining pages.

Try this path in the preview.

1. Choose Mumbai from the top left. Open a project and save it.
2. Open Voting. Give one project 8 votes and another 6. The wallet shows all 100 credits spent. Review and submit the demo ballot.
3. Change to Kolkata. Its wallet has its own balance. Return to Mumbai to see the previous allocation.
4. Open Volunteer, select a shift, apply and check My service. In Chennai, a sample completed activity shows a practice certificate.
5. Open Communities to join a group and start a poll. In the message panel, accept an example connection request.
6. Open More features in the desktop sidebar or Menu on mobile. Try SMS & IVR, saved projects, profile and other supporting pages.

## Windows setup

Extract the entire ZIP into a new folder. Keep your old site and its data until you have tested the replacement. Install Node.js 24 with npm. Double-click **Start-Local-Windows.cmd** in the folder containing package.json. Alternatively, open PowerShell in that folder and run these commands.

```powershell
npm ci
npm run dev -- --hostname 127.0.0.1
```

Open [localhost](http://127.0.0.1:3000). Sign up with a test address and a new test password. The local demo uses SQLite at .data/india.sqlite, skips email delivery and never needs cloud credentials. Stop the process with Ctrl+C. The initial installation needs internet access.

To grant a registered local test account organiser access, open a second terminal in the same folder, replace the example address and run this command.

```powershell
npm run admin -- organiser@example.test
```

Reload the app. Open **My account → Administration** for project review and voting rounds. **Organiser desk** manages activities, volunteer approvals, service statements and challenge evidence. Register a second test account for independent review. An organiser cannot approve their own service. To revoke the local bootstrap flag append `remove` to the command.

## GitHub and Hostinger

This is a server-rendered Next.js app with a Node API. Keep the source intact. Uploading the HTML preview to public_html only presents the demo.

1. Make a backup of the current repository, deployment and database. Start with a separate branch or new repository and a staging site. Copy the extracted contents, including the hidden .gitignore, to the repository root. Check that package.json is at that level. Remove obsolete V2-only files from the staging copy. Keep secrets, .data, node_modules and .next out of Git.
2. Use a dedicated Supabase project for staging. Run **supabase/001_civic.sql** in its SQL editor. This creates the di schema, access functions and a private civic-media bucket. The previous dc schema is separate. This release does not import old proposals, members, uploaded evidence or ballots. Never combine open voting rounds. Keep existing records in their original environment until a migration has been reviewed.
3. Configure Supabase Auth with the exact staging origin and allow the routes /auth/callback and /auth/reset-password. Set email verification and enabled providers there.
4. In your Hostinger Node.js application connect the staging branch or use this source ZIP. Choose the package.json directory as the root. Use Node 24, npm ci, npm run build and npm start. The server uses the supplied PORT. The .next output is handled by Next.js.
5. Enter the following values in the hosting environment before building. Only create variables that you need. The settings in docs are templates for reference. They do not contain working keys.

| Variable | Value |
|---|---|
| DC_BACKEND | supabase |
| DC_DEMO | true for staging |
| NEXT_PUBLIC_APP_URL | Exact HTTPS origin without a trailing slash |
| NEXT_PUBLIC_SUPABASE_URL | Supabase project URL |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Publishable browser key |
| SUPABASE_SERVICE_ROLE_KEY | Fresh server-only Supabase secret with service access |
| DC_ADMIN_UID | Supabase Auth user UUID for the bootstrap organiser, after account creation |
| DC_CONTACT | Public organiser email, if provided |

6. Register an account, set DC_ADMIN_UID privately in hosting, rebuild and test the workflows above. Check all five cities, account recovery, mobile layout, server logs and data persistence. Do not publish a credential in chat or a repository. Revoke any previously exposed server secret.
7. For a real advisory consultation use an empty, separate Supabase deployment with DC_DEMO=false. It starts without sample data or open ballots. Create your profile, verify participants against the organiser's roster, review proposals, then open the first round from Administration → Voting. Users cannot approve themselves. Assign a distinct randomly generated roster reference beginning R- followed by 12 to 40 uppercase letters or digits after checking residency. Never use a personal document number. Only a digest is stored. This check cannot establish one-person-one-vote without a trusted external roster and process.
8. Only switch the public site after confirming the staged result. Keep the old branded deployment and configuration available for rollback. This package includes no DNS or hosting changes.

## Optional services

| Feature | Setup |
|---|---|
| Map | NEXT_PUBLIC_GOOGLE_MAPS_API_KEY and optional NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID. Enable the map and places services on your own restricted browser key. Without Google the app uses Leaflet with OpenStreetMap tiles. NEXT_PUBLIC_MAPBOX_TOKEN enables an alternate tile source. |
| Google login | DC_GOOGLE_OAUTH=true and matching Supabase provider settings |
| Other sign-ins | DI_OAUTH accepts a comma-separated subset of apple,azure,github,linkedin_oidc. Enable corresponding providers, callback URLs and manual identity linking in Supabase. Keep provider secrets in the provider configuration. |
| Mobile login | DC_PHONE_OTP=true and Supabase phone authentication with a configured delivery provider |
| College domain | DI_CAMPUS_DOMAINS accepts approved domains separated by commas. It checks confirmed email domains only. |
| WhatsApp | DI_WHATSAPP is the organiser’s opt-in contact number including country code. The link prepares a request for the user to send. The organiser handles delivery and unsubscribe requests separately. |
| Email confirmations | RESEND_API_KEY and RESEND_FROM with a verified sender. The user must opt in. |
| Discussion and writing assistance | OPENAI_API_KEY and OPENAI_MODEL. Moderators can review cited drafts before publication. The built-in quote digest works without AI. |
| Phone participation | See [the phone guide](docs/PHONE.md). Phone voting and mobile OTP are separate services. |

Profile URLs for LinkedIn, GitHub and Instagram are self-declared. The calendar link opens a prefilled event. Certificate sharing opens LinkedIn with a verification link. Experience statements are written by organisers. Partner training, gifts, recommendations and placements are only available when explicitly offered by an actual partner. Hours never change voting power.

## Further reading

- [Architecture, operating limits and data handling](docs/ARCHITECTURE.md)
- [Testing and preview build](docs/TESTS.md)
- [Photography sources supplied with V1](public/photos/sources.txt)
- [Chennai map credit](public/Readme.md)
