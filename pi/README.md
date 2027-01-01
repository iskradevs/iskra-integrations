# Iskra for Pi

Use your Iskra subscription to work on code in Pi. Choose Fast, Balanced or Powerful. Pi runs tools locally and controls file edits and commands. Iskra receives the conversation and tool results.

## Setup

1. [Create an Iskra API key](https://iskrabot.ru/help/api-keys/) with `chat:run` and `llm:raw`. Your workspace must allow raw model access.
2. Make `ISKRA_API_KEY` available to Pi from your secret manager. Keep the key out of your repository.
3. Install the package and check the available routes.

```sh
pi install npm:@iskradevs/pi-iskra
pi --list-models iskra
```

If you installed the [GitHub package](https://github.com/iskradevs/iskra-integrations#pi) or added `providers.iskra` to `models.json`, remove that configuration before installing the npm package.

## Start a session

```sh
pi --model iskra/iskra-llm-powerful
```

Use `/model` to switch routes. The other IDs are `iskra/iskra-llm-fast` and `iskra/iskra-llm-balanced`. All three support text and Pi's tools. Each uses a 32,768-token window with up to 4,096 tokens for a reply.

**Iskra charges in MT.** Pi's $0 estimate means there is no fixed USD token price. Requests can still use your balance. Raw model access bypasses Iskra's server-side agent, skills and memory.

## Remove

Run `pi remove npm:@iskradevs/pi-iskra`. Revoke the API key in Iskra if you no longer need it.

[Report an issue](https://github.com/iskradevs/iskra-integrations/issues) with your Pi version and model ID. Please omit credentials and private code.
