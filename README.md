# bestmcserver.net

Minecraft hosting dashboard base for bestmcserver.net.

## GitHub Pages

Publish this folder to a GitHub repository named `bestmcserver`.

Your GitHub Pages URL should be:

```text
https://valdagz.github.io/bestmcserver/
```

If you meant `valdagz.github.me`, that is probably a typo. GitHub Pages normally uses `github.io`.

## Supabase redirect URL

In Supabase, add this URL under Authentication -> URL Configuration -> Redirect URLs:

```text
https://valdagz.github.io/bestmcserver/
```

For local testing, also keep:

```text
http://127.0.0.1:4174
```
