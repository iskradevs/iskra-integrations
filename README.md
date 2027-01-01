# Iskra for coding tools

[По-русски](README.ru.md) · [API keys](https://iskrabot.ru/help/api-keys/) · [Report a problem](https://github.com/iskradevs/iskra-integrations/issues)

Pick an Iskra model in **Crush, OpenCode or Pi** to edit files and run tests with the client's tools. Ask the Iskra agent for a second opinion from the [terminal](#ask-iskra-from-the-terminal) or over MCP.

| Task | Secret environment variable | Key permissions |
| --- | --- | --- |
| Coding client | `ISKRA_API_KEY` | `chat:run` and `llm:raw` |
| Terminal review | `ISKRA_REVIEW_KEY` | `chat:run` |
| Review over MCP | `ISKRA_MCP_KEY` | `chat:run` for the example below |

Create separate keys in [profile settings](https://cloud.iskrabot.ru/settings/api-keys). Use your secret manager to supply just the relevant variable to each client. Review any local execution permissions. A child process may inherit environment variables. Keep keys out of project files, command history and issues. Revoke a key in Iskra settings to cut off future requests.

Iskra meters usage in **MT (МТ)**. Check your plan and balance in Iskra. Clients that require numeric USD prices can show $0 when a USD estimate is unavailable. Requests can still use your balance.

## Crush

With `ISKRA_API_KEY` available, install the provider and open a project.

```sh
crush plugin install iskradevs/iskra-integrations@v0.1.0
crush run --model iskra/iskra-llm-balanced --small-model iskra/iskra-llm-fast "Reply with OK without using any tools."
```

[The plugin](iskra.sh) registers three routes and leaves the default selection to you. To remove it, switch models and run `crush plugin uninstall iskradevs/iskra-integrations`.

## OpenCode

Merge only `providers.iskra` from [opencode/opencode.json](opencode/opencode.json) into your OpenCode **2.x** configuration, normally `~/.config/opencode/opencode.json`. Keep your other providers and settings. To remove Iskra, select another provider and delete the added entry.

We recommend **Iskra Powerful** for coding. It has the largest [input budget](#provider-reference) and did best in a [community test on two synthetic tasks](https://github.com/sanioka/iskra-integrations/blob/b0f47540867f065bf913d888dd903dd69a3cdb23/opencode/202612-opencode-integration-improvements/report/opencode-iskra-report.md). Longer histories can cost more MT. Try it without changing your default model.

```sh
opencode run --standalone --model iskra/iskra-llm-powerful "Reply with OK without using any tools."
```

## Pi

```sh
pi install git:github.com/iskradevs/iskra-integrations@d84dabfca1c4b099720c2ef5fc93798eb419d0a1
pi --list-models iskra
pi --model iskra/iskra-llm-balanced
```

To remove, run `pi remove git:github.com/iskradevs/iskra-integrations@d84dabfca1c4b099720c2ef5fc93798eb419d0a1`. For a configuration-only setup, merge [pi/models.json](pi/models.json) into `~/.pi/agent/models.json` instead of installing the package. Remove `providers.iskra` to undo that setup.

## Ask Iskra from the terminal

Keep your current model in OpenCode, Pi or Crush. For a second opinion, run `iskra-review` yourself in a separate trusted terminal. This is a standalone command. It adds no client tools or slash commands.

On macOS or Linux with Node.js 22+, run this command from a trusted directory. npm downloads a [pinned revision](https://github.com/iskradevs/iskra-integrations/tree/a087d52fbc63d12ccc6b0eba694d48ffa0ae6563) from GitHub. No clone or npm login is required.

```sh
npm i -g --prefix "$HOME/.local" --allow-remote=root --ignore-scripts https://github.com/iskradevs/iskra-integrations/archive/a087d52fbc63d12ccc6b0eba694d48ffa0ae6563.tar.gz
```

Run `iskra-review --help` to check the installation. If your shell cannot find the command, add `$HOME/.local/bin` to `PATH`. To uninstall, run `npm uninstall -g --prefix "$HOME/.local" --ignore-scripts iskra-integrations`.

Create a personal key with only `chat:run`. Supply `ISKRA_REVIEW_KEY` to the review command through your secret manager. Keep it out of the coding client's environment. From the project you are working on, choose a question or a patch.

```sh
printf '%s\n' 'When should I invalidate this cache?' | iskra-review
git diff --no-color --no-ext-diff --no-textconv -- src/cache.ts | iskra-review
```

The command reads up to 64 KiB of UTF-8 without a BOM on standard input. It rejects invalid text, terminal controls and invisible formatting characters. Check the full preview for secrets. Type the four digits shown after the preview and press Enter to send the displayed message to `iskra-agent` on `cloud.iskrabot.ru`. Press Enter alone to cancel. A controlling terminal is required.

Each approval starts a separate conversation, can cost MT and stores the message and reply indefinitely under **Chats → ⋯ → API requests**. The agent can use server resources within its permissions. The CLI only sends the displayed instruction and your input. It prints the answer and never applies changes or continues the conversation. After four minutes or a connection failure, check the history before trying again. A new invocation can incur another charge.

**Optional usage estimate.** One key is enough. Separate keys named `iskra-review-opencode`, `iskra-review-pi`, `iskra-review-crush` or `iskra-review-cli` can help distinguish workflows. Names are voluntary, and reusing a key across clients makes this estimate less reliable. The CLI collects no telemetry. These labels say nothing about direct model usage.

## Second review with MCP

The remote uses Streamable HTTP at `https://cloud.iskrabot.ru/mcp`. The client sends an Authorization header containing `Bearer` followed by a space and the private key. [server.json](mcp/server.json) describes the remote for the MCP Registry.

- **Codex** — merge [mcp/codex.toml](mcp/codex.toml) into your personal `~/.codex/config.toml`. It allows only `openAIChatCompletions`. Remove with `codex mcp remove iskra`.
- **Claude Code** — merge [mcp/claude.json](mcp/claude.json) into a trusted project's `.mcp.json`. Keep the variable reference intact. Check the URL and review the tools before approval. Remove the `iskra` server entry to disconnect.

Start the client with `ISKRA_MCP_KEY` available. Check the server in `/mcp`. Other hosts can expose many tools depending on your profile. Limit access and keep approval prompts on.

Try [this sample tool call](mcp/review.json) or give your client the following request.

> Send only the sample patch below to Iskra via openAIChatCompletions with model iskra-agent. Ask for the affected line, the failure and one example. Do not send project files or run commands.
>
> ```diff
> --- a/calc.py
> +++ b/calc.py
> @@ -1,2 +1,2 @@
>  def add(a, b):
> -    return a + b
> +    return a - b
> ```

Expected finding — line 2 now subtracts. `add(2, 3)` returns −1 instead of 5. The call takes `arguments.body`. The text result contains a JSON response with the assistant's reply under `body.choices[0].message.content`.

## Provider reference

The coding presets use the OpenAI-compatible Chat Completions endpoint under `https://cloud.iskrabot.ru/api/openai/v1`. Authenticate with an Iskra bearer key. Check `GET /models` on your deployment before using `POST /chat/completions`.

| Selector | API model ID | OpenCode input tokens | OpenCode output tokens |
| --- | --- | ---: | ---: |
| Iskra Fast | `iskra-llm-fast` | 32,768 | 16,384 |
| Iskra Balanced | `iskra-llm-balanced` | 32,768 | 16,384 |
| Iskra Powerful | `iskra-llm-powerful` | 131,072 | 16,384 |

OpenCode sends the output limit as `max_tokens`. Its [automatic compaction](https://opencode.ai/docs/compaction/) reserves part of the input budget as a buffer. With default settings, OpenCode starts summarizing history at about 111,000 tokens for Powerful and 17,000 for Fast and Balanced. The snippet preserves your global compaction settings. The declared `limit.context` of 1,000,000 does not guarantee that the server will accept a request that large.

Crush and Pi use a 32,768-token window including up to 4,096 output tokens. All budgets are client settings. Server limits and the underlying model can vary by deployment and availability. The profiles expose a hosted text API and supply no model weights.

- The client sends conversation content and tool results to Iskra. It controls local edits, commands and approvals. The raw route bypasses Iskra's agent workflow and skills. Only send code you may share with the service.
- The API forwards client tools, tool results, temperature, top-p and stream options. It supports SSE, text and JSON object mode. JSON Schema output is unsupported. The presets expose no top-k or guaranteed reasoning controls.
- `iskra-llm` aliases Powerful. `iskra-agent` uses Iskra's server-side workflow and may use connected resources according to the profile. It rejects nonempty client tool lists. The presets omit both IDs.
- If access fails, check the selected profile, both permissions for raw mode and raw mode availability. For a context error reduce the input. Check usage and run status before retrying a timeout.

## Verification

Run `npm test` at the repo root with Node.js 22+ and Python 3.9+ on macOS or Linux. The CLI tests use a pseudo-terminal, a fake key and a stubbed network. To run only the configuration tests, use `node --test test/integrations.test.mjs`.

For a live coding check, copy [test/fixture](test/fixture) to an empty directory outside this checkout. `python3 -B test_calc.py` should fail initially. Ask the client to fix only the operator in `calc.py` and run that command again. Verify `ADD_TEST_OK`, the single change to `return a + b`, and unchanged `keep.txt` and `test_calc.py`.

We checked the updated OpenCode preset on Linux with versions 2.5.1, 2.6.6 and 2.6.7. A local mock server captured the request fields and simulated token usage to trigger compaction. A separate live Iskra API check confirmed that `max_tokens` limited the response.

Before the OpenCode budget update, we ran the coding sample with Crush 1.0.0, OpenCode 2.5.1 and Pi 1.10.0 on macOS using Balanced. An isolated local relay forwarded requests to Iskra and kept the real key out of the test clients. Each client fixed the operator and ran the test. Each of the three routes also returned a function call in a separate API check. The MCP review was verified directly against the remote. These checks cover one synthetic example. They do not measure performance on real projects.
