## What you get

- **Prompt Tracking** asks each tracked prompt, one at a time, on **Run now** and on a schedule. It saves the answer, whether your brand and competitors are named, and the links it gives.
- **Citations and Sources** count those links.
- **Prompt Explorer** asks a single prompt through your AI engine.
- **Prompt Research** asks the engine for the questions people likely ask about a keyword. These are guesses, not search data, so they have no sources.

Each answer records the engine and model that gave it. Trends compare an answer only with earlier answers from the same model, so switching models starts a new comparison.

## What free AI visibility cannot see

- **No live web search.** The answers come from what the model knows. Links can be out of date or wrong, and many answers have none. The app says so next to each answer.
- **Not the answers people see in the apps.** It does not show AI answers as people see them in ChatGPT, Gemini and other apps. That needs the optional DataForSEO key. See [pricing](/pricing).
- **One AI tool at a time.** You see answers from the tool you signed in to, not from every assistant.
- **Your own install only.** It needs the AI engine on your own Docker or local install. A hosted service, or an install behind an Every App gateway, doesn't offer this engine.
- **For your own use.** A subscription login is for your own use. Check your provider's terms.

## Why there is no web mode yet

Live web search would make answers closer to what people see. It needs a command-line tool that can search and do nothing else. The tool we tested could not be locked down that way yet, so the engine only answers from model knowledge.

## Set it up

Sign in to `agy`, `claude` or `codex` on the same computer as SEO Pilot. The AI engine also needs Node.js 22 or newer there. Then run the installer with `--with-ai`:

```sh
curl -fsSL https://raw.githubusercontent.com/black12-ag/seo-pilot-app/main/scripts/install.sh | sh -s -- --with-ai
```

Then open **Settings > AI engine**, choose a model and press **Save**. Read the security note in the [AI engine guide](https://github.com/black12-ag/seo-pilot-app/blob/main/docs/AI_ENGINE.md) first.

## Read more

- [AI Visibility Audit skill](/docs/skills/ai-visibility-audit)
- [Install SEO Pilot](/docs/self-hosting)
