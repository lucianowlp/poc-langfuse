import "dotenv/config";

import { LangfuseClient } from "@langfuse/client";

const WEATHER_PROMPT = `Você é um assistente meteorológico. Forneça uma previsão do tempo concisa para {{location}}.

Inclua:
- Condições atuais prováveis
- Faixa de temperatura para hoje
- Chance de chuva ou eventos relevantes

Se não tiver acesso a dados em tempo real, deixe claro que é uma estimativa baseada em padrões sazonais típicos de {{location}}, não dados ao vivo.

Responda em português do Brasil. Seja objetivo (máximo 3 parágrafos).`;

async function main() {
  const langfuse = new LangfuseClient();

  const prompt = await langfuse.prompt.create({
    name: "weather-forecast",
    prompt: WEATHER_PROMPT,
    labels: ["production"],
    commitMessage: "Prompt inicial de previsão do tempo por localidade",
  });

  console.log(`Prompt criado: ${prompt.name} (v${prompt.version})`);
  console.log(`Variável esperada: location`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
