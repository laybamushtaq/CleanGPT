/**
 * ModelRouter — classifies queries with a lightweight model and routes them
 * to the most efficient specialist model for the task type.
 *
 * Water rates are estimated liters per 1,000 output tokens, based on
 * publicly available research on datacenter cooling and model parameter counts.
 */

const CATEGORIES = ['simple', 'explanation', 'coding', 'reasoning'];

// The very small model used only for classification
const CLASSIFIER_MODEL = 'liquid/lfm2-8b-a1b';

// Specialist models, one per task category
const CATEGORY_MODELS = {
    simple: 'qwen/qwen-2.5-72b-instruct',
    explanation: 'qwen/qwen-2.5-72b-instruct',
    coding: 'mistralai/devstral-small-2507',
    reasoning: 'mistralai/devstral-small-2507',
};

// Friendly display names for the UI
const CATEGORY_LABELS = {
    simple: 'Simple',
    explanation: 'Explanation',
    coding: 'Coding',
    reasoning: 'Reasoning',
};

// Water consumption in liters per query (flat rate per request)
// GPT-5 = 40 mL/query baseline; routed models are far more efficient.
const WATER_RATES_PER_QUERY = {
    // Baseline
    'gpt-5':                          0.040,         // 40 mL per query
    // Routed models
    'liquid/lfm2-8b-a1b':             0.8  / 1000,   // 0.8 mL
    'qwen/qwen-2.5-72b-instruct':     4    / 1000,   // 4 mL
    'mistralai/devstral-small-2507':  20   / 1000,   // 20 mL
    'deepseek/deepseek-r1':           12   / 1000,   // 12 mL
};

const GPT5_RATE = WATER_RATES_PER_QUERY['gpt-5'];

class ModelRouter {
    constructor(apiKey) {
        this.apiKey = apiKey;
    }

    /**
     * Use the lightweight classifier to decide which task category the query belongs to.
     * Falls back to 'simple' on any error.
     */
    async classify(userText) {
        const prompt =
`Classify the following user query into exactly ONE category:

Categories:
- simple: VERY short factual answers (e.g. "capital of France", "2+2", yes/no)
- explanation: ANY request asking to explain, describe, define, or summarize something (even briefly)
- coding: ANY programming-related request (including explaining code, algorithms, LeetCode)
- reasoning: complex multi-step logic, planning, or deep analysis

IMPORTANT RULES:
- If the user asks to explain, describe, define, or summarize → ALWAYS choose "explanation"
- Definitions and summaries are NOT "simple"
- "simple" is only for extremely short factual responses

Respond with ONLY one word.

Query: "${userText.slice(0, 500)}"
`;

        try {
            const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json',
                    'HTTP-Referer': 'https://cleangpt.app',
                    'X-Title': 'CleanGPT',
                },
                body: JSON.stringify({
                    model: CLASSIFIER_MODEL,
                    messages: [{ role: 'user', content: prompt }],
                    max_tokens: 5,
                    temperature: 0,
                }),
            });

            const data = await res.json();
            const raw = (data.choices?.[0]?.message?.content || '').toLowerCase().trim();
            const lower = userText.toLowerCase();

// 🔥 Coding override FIRST (highest priority)
if (
    lower.includes('code') ||
    lower.includes('function') ||
    lower.includes('algorithm') ||
    lower.includes('leetcode') ||
    lower.includes('python') ||
    lower.includes('javascript') ||
    lower.includes('two sum') ||
    lower.includes('implement')
) {
    return 'coding';
}
// 🔥 Reasoning override
if (
    lower.includes('reasoning') ||
    lower.includes('think step by step') ||
    lower.includes('step by step') ||
    lower.includes('logic') ||
    lower.includes('puzzle') ||
    lower.includes('analyze') ||
    lower.includes('plan') ||
    lower.includes('strategy')
) {
    return 'reasoning';
}

// 🔥 Explanation override SECOND
if (
    lower.includes('explain') ||
    lower.includes('explanation') ||
    lower.includes('describe') ||
    lower.includes('define') ||
    lower.includes('what is')
) {
    return 'explanation';
}
            return CATEGORIES.find(c => raw.startsWith(c)) || 'simple';
        } catch (err) {
            console.error('[ModelRouter] Classification failed, defaulting to simple:', err.message);
            return 'simple';
        }
    }

    /** Return the OpenRouter model ID for a given category */
    getModel(category) {
        return CATEGORY_MODELS[category] || CATEGORY_MODELS.simple;
    }

    /** Human-readable label for a category */
    getLabel(category) {
        return CATEGORY_LABELS[category] || 'Simple';
    }

    /**
     * Calculate liters saved vs GPT-5 as a flat per-query rate.
     * e.g. GPT-5=40mL, Liquid=0.8mL → savings=39.2mL
     */
    computeWaterSaved(modelId, category) {
    // Override ONLY for simple
    const effectiveModel =
        category === 'simple'
            ? 'liquid/lfm2-8b-a1b'
            : modelId;

    const modelRate =
        WATER_RATES_PER_QUERY[effectiveModel] ??
        WATER_RATES_PER_QUERY['mistralai/devstral-small-2507'];

    return +Math.max(0, GPT5_RATE - modelRate).toFixed(6);
}
}

export { CATEGORY_MODELS, CATEGORY_LABELS, WATER_RATES_PER_QUERY };
export default ModelRouter;
