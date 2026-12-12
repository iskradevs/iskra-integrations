# Crush provider plugin. Your model selection stays unchanged.
provider add iskra --name Iskra --type completions \
  --base-url https://cloud.iskrabot.ru/api/openai/v1 \
  --api-key "$ISKRA_API_KEY" --discover-models false

model add iskra/iskra-llm-fast --name "Iskra Fast" --context-window 32768 --default-max-tokens 4096
model add iskra/iskra-llm-balanced --name "Iskra Balanced" --context-window 32768 --default-max-tokens 4096
model add iskra/iskra-llm-powerful --name "Iskra Powerful" --context-window 32768 --default-max-tokens 4096
