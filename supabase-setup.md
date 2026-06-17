# Supabase setup for bestmcserver.net

Supabase is the website control layer. It can handle Google login, database records, and uploaded files. It cannot run Minecraft itself, so a VPS, dedicated server, or home machine still has to run the Minecraft server and write the join IP back to Supabase.

1. Create a Supabase project.
2. In Authentication, enable Google as a provider.
3. In Authentication, enable the Email provider.
4. Add your site URL to Supabase auth redirect URLs.
5. In Authentication email templates, edit the Magic Link / OTP template so it shows the code with `{{ .Token }}` instead of only using a confirmation link.
   Example text: `Your bestmcserver.net code is {{ .Token }}`
6. Run `supabase-schema.sql` in the Supabase SQL editor.
7. Create a private Storage bucket named `server-files` if the SQL did not create it.
8. Put your project URL and anon key in `supabase-config.js`. Without these, the website cannot send real verification emails.
9. Deploy an Edge Function named `provision-minecraft-server`, or have a separate VPS worker watch the `minecraft_servers` table for rows with `status = 'provisioning'`.

The real host machine should update `minecraft_servers` with:

```sql
update public.minecraft_servers
set status = 'online',
    join_address = 'YOUR_SERVER_IP:25565'
where id = 'SERVER_ID';
```

For a friendly address like `play.bestmcserver.net`, point a DNS `A` record to the real VPS IP.

## Email code login

The site uses Supabase `signInWithOtp` to send a real code and `verifyOtp` to check it. To make the email show a typed code, the Magic Link / OTP email template must include:

```text
{{ .Token }}
```

If `supabase-config.js` is empty, no email can be sent from the website.

## GitHub Pages URL

For the GitHub Pages version, add this redirect URL in Supabase:

```text
https://valdagz.github.io/bestmcserver/
```

GitHub Pages normally uses `github.io`, not `github.me`.
