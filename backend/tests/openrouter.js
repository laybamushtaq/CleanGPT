import { OpenRouter } from '@openrouter/sdk';
import dotenv from 'dotenv';

dotenv.config({ path: '../.env' });
const openRouter = new OpenRouter({
    apiKey: process.env.OPENROUTER_API_KEY,
});

const completion = await openRouter.chat.send({
    chatGenerationParams: {
        model: 'openrouter/auto',
        messages: [
            {
                role: 'user',
                content: 'Explain quantum entanglement in simple terms',
            },
        ],
    }
});
console.log(completion.choices);
console.log(completion.choices[0].message.content);
console.log('Model used:', completion.model);
