import { readFileSync } from 'node:fs'

export default function install(pi) {
  const { providers } = JSON.parse(readFileSync(new URL('./models.json', import.meta.url), 'utf8'))
  pi.registerProvider('iskra', {
    ...providers.iskra,
    models: providers.iskra.models.map(model => ({
      ...model,
      input: ['text'],
      reasoning: false,
      label: 'Billed in MT by Iskra · USD estimate unavailable',
      // Pi requires numeric USD fields. Iskra accounts for usage in MT.
      cost: {input: 0, output: 0, cacheRead: 0, cacheWrite: 0},
    })),
  })
}
