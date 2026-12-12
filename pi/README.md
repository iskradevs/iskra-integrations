# Iskra for Pi

Select Iskra Fast, Balanced or Powerful in Pi. Pi controls local tool execution. Prompts and tool results go to Iskra.

1. Create a key with `chat:run` and `llm:raw` in [Iskra](https://iskrabot.ru/help/api-keys/). Supply it as `ISKRA_API_KEY` from your secret manager.
2. Run `pi install npm:@iskradevs/pi-iskra@0.1.0`.
3. Start `pi --model iskra/iskra-llm-balanced`.

Iskra bills in MT. Pi requires numerical USD costs. The displayed $0 means there is no USD estimate and usage may consume your balance.

Remove with `pi remove npm:@iskradevs/pi-iskra@0.1.0`. Revoke the key in Iskra to stop future requests.

[Setup from GitHub, model IDs and client limits](https://github.com/iskradevs/iskra-integrations#pi)
