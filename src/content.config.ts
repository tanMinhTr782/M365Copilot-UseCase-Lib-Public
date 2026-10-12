import { defineCollection } from 'astro:content';
import { scenarioLoader } from './lib/scenario-loader';
import { scenarioSchema } from './lib/scenario-schema';

export const collections = {
    scenarios: defineCollection({
        loader: scenarioLoader(),
        schema: scenarioSchema,
    }),
};
