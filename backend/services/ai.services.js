// import { GoogleGenAI } from "@google/genai";
// import { ApiError } from "../utils/ApiError.js";

// let client = null;

// const getClient = () =>{
//     const apiKey = process.env.GEMINI_API_KEY;
//     if(!apiKey){
//         throw new ApiError(
//             503, "gemini api key is not configured. add gemini_api_key to the backend .env file."
//         );
//         }
        
//         if (!client) client = new GoogleGenAI({ apiKey });
//         return client;
    
// };

// const MODEL = () => process.env.GEMINI_MODEL || "gemini-3.8-flash";
// export const isAIConfigured = () => Boolean(process.env.GEMINI_API_KEY);


// const generateJSON = async (prompt, schema) => {
//     const ai = getClient();

//     try {
//         const response = await ai.models.generateContent({
//             model: MODEL(),
//             contents: prompt,
//             config: {
//                 responseMimeType: "application/json",
//                 responseSchema: schema,
//                 temperature: 0.6,
//             },
//         });

//         return JSON.parse(response.text);
//     } catch (err) {
//         console.error("Gemini JSON error:", err?.message || err);

//         throw new ApiError(
//             502,
//             "AI request failed. Please try again in a moment."
//         );
//     }
// };

// export const generateLeadSummary = async (lead) => {
//     const prompt = `You are an expert B2B sales analyst for a CRM called TTP CRM.
// Analyse the following sales lead and produce a concise assessment.

// Lead details:
// - Name: ${lead.name || "N/A"}
// - Company: ${lead.company || "N/A"}
// - Email: ${lead.email || "N/A"}
// - Current pipeline stage: ${lead.status || "New"}
// - Potential deal value: $${lead.value || 0}
// - Source: ${lead.source || "Unknown"}
// - Notes: ${lead.notes || "None"}

// Return JSON only.`;

//     const schema = {
//         type: "object",
//         properties: {
//             summary: {
//                 type: "string",
//                 description: "2-3 sentence executive summary of the lead",
//             },
//             riskScore: {
//                 type: "integer",
//                 description: "Risk of losing this deal, 0 (safe) to 100 (high risk)",
//             },
//             suggestedPriority: {
//                 type: "string",
//                 enum: ["Low", "Medium", "High"],
//             },
//         },
//         required: ["summary", "riskScore", "suggestedPriority"],
//     };

//     return generateJSON(prompt, schema);
// };


// export const generateEmail = async ({ lead, purpose, tone, sender }) => {
//     const prompt = `You are a senior sales rep writing on behalf of ${
//         sender?.name || "our team"
//     }${sender?.company ? ` at ${sender.company}` : ""}.

// Write a professional sales email.
// Purpose: ${purpose || "follow-up"}
// Desired tone: ${tone || "friendly and professional"}

// Recipient (lead) details:
// - Name: ${lead?.name || "there"}
// - Company: ${lead?.company || "N/A"}
// - Pipeline stage: ${lead?.status || "New"}
// - Context / notes: ${lead?.notes || "None"}

// Return JSON only with a compelling subject line and a complete email body.
// Use line breaks (\\n) in the body. Keep it under 180 words. Sign off as ${
//         sender?.name || "the TTP CRM team"
//     }.`;

//     const schema = {
//         type: "object",
//         properties: {
//             subject: { type: "string" },
//             body: { type: "string" },
//         },
//         required: ["subject", "body"],
//     };

//     return generateJSON(prompt, schema);
// };



// export const generateSalesInsights = async (pipelineStats) => {
//     const prompt = `You are a revenue-operations advisor. Given this snapshot of a
// sales pipeline, identify what is working, what is at risk, and concrete actions
// to improve conversion.

// Pipeline snapshot (JSON):
// ${JSON.stringify(pipelineStats, null, 2)}

// Return JSON only.`;

//     const schema = {
//         type: "object",
//         properties: {
//             headline: {
//                 type: "string",
//                 description: "One-sentence summary of pipeline health",
//             },
//             insights: {
//                 type: "array",
//                 description: "3-5 specific, data-driven observations",
//                 items: { type: "string" },
//             },
//             recommendations: {
//                 type: "array",
//                 description: "3-5 prioritized, actionable recommendations",
//                 items: { type: "string" },
//             },
//             healthScore: {
//                 type: "integer",
//                 description: "Overall pipeline health, 0-100",
//             },
//         },
//         required: [
//             "headline",
//             "insights",
//             "recommendations",
//             "healthScore",
//         ],
//     };

//     return generateJSON(prompt, schema);
// };

 import { GoogleGenAI } from "@google/genai";
import { ApiError } from "../utils/ApiError.js";

let client = null;

const getClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        throw new ApiError(
            503,
            "Gemini API key is not configured. Add GEMINI_API_KEY to the backend .env file."
        );
    }

    if (!client) client = new GoogleGenAI({ apiKey });
    return client;
};

const getModels = () => {
    const primary = process.env.GEMINI_MODEL || "gemini-3.8-flash";
    const fallbacks = ["gemini-3.5-flash", "gemini-3.5-flash-lite"];
    return [...new Set([primary, ...fallbacks])];
};

export const isAIConfigured = () => Boolean(process.env.GEMINI_API_KEY);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isTransientError = (err) => {
    const status = err?.status || err?.code;
    const msg = String(err?.message || "");
    return status === 503 || status === 429 || msg.includes('"code":503') || msg.includes('"code":429');
};

const generateJSON = async (prompt, schema) => {
    const ai = getClient();
    const models = getModels();
    let lastError;

    for (const model of models) {
        for (let attempt = 0; attempt < 2; attempt++) {
            try {
                const response = await ai.models.generateContent({
                    model,
                    contents: prompt,
                    config: {
                        responseMimeType: "application/json",
                        responseSchema: schema,
                        temperature: 0.6,
                    },
                });

                return JSON.parse(response.text);
            } catch (err) {
                lastError = err;

                if (isTransientError(err)) {
                    console.warn(
                        `Gemini transient error on ${model} (attempt ${attempt + 1}):`,
                        err?.message || err
                    );
                    if (attempt === 0) {
                        await sleep(800 + Math.floor(Math.random() * 400));
                        continue;
                    }
                    break; // Move to the next fallback model
                }

                // Non-transient error (bad schema, invalid key, etc.) -> fail immediately
                console.error("Gemini JSON error:", err?.message || err);
                throw new ApiError(
                    502,
                    "AI request failed. Please try again in a moment."
                );
            }
        }
    }

    console.error("All Gemini fallback models failed:", lastError?.message || lastError);
    throw new ApiError(
        503,
        "AI service is currently experiencing high demand. Please try again shortly."
    );
};

export const generateLeadSummary = async (lead) => {
    const prompt = `You are an expert B2B sales analyst for a CRM called TTP CRM.
Analyse the following sales lead and produce a concise assessment.

Lead details:
- Name: ${lead.name || "N/A"}
- Company: ${lead.company || "N/A"}
- Email: ${lead.email || "N/A"}
- Current pipeline stage: ${lead.status || "New"}
- Potential deal value: $${lead.value || 0}
- Source: ${lead.source || "Unknown"}
- Notes: ${lead.notes || "None"}

Return JSON only.`;

    const schema = {
        type: "object",
        properties: {
            summary: {
                type: "string",
                description: "2-3 sentence executive summary of the lead",
            },
            riskScore: {
                type: "integer",
                description: "Risk of losing this deal, 0 (safe) to 100 (high risk)",
            },
            suggestedPriority: {
                type: "string",
                enum: ["Low", "Medium", "High"],
            },
        },
        required: ["summary", "riskScore", "suggestedPriority"],
    };

    return generateJSON(prompt, schema);
};

export const generateEmail = async ({ lead, purpose, tone, sender }) => {
    const prompt = `You are a senior sales rep writing on behalf of ${
        sender?.name || "our team"
    }${sender?.company ? ` at ${sender.company}` : ""}.

Write a professional sales email.
Purpose: ${purpose || "follow-up"}
Desired tone: ${tone || "friendly and professional"}

Recipient (lead) details:
- Name: ${lead?.name || "there"}
- Company: ${lead?.company || "N/A"}
- Pipeline stage: ${lead?.status || "New"}
- Context / notes: ${lead?.notes || "None"}

Return JSON only with a compelling subject line and a complete email body.
Use line breaks (\\n) in the body. Keep it under 180 words. Sign off as ${
        sender?.name || "the TTP CRM team"
    }.`;

    const schema = {
        type: "object",
        properties: {
            subject: { type: "string" },
            body: { type: "string" },
        },
        required: ["subject", "body"],
    };

    return generateJSON(prompt, schema);
};

export const generateSalesInsights = async (pipelineStats) => {
    const prompt = `You are a revenue-operations advisor. Given this snapshot of a
sales pipeline, identify what is working, what is at risk, and concrete actions
to improve conversion.

Pipeline snapshot (JSON):
${JSON.stringify(pipelineStats, null, 2)}

Return JSON only.`;

    const schema = {
        type: "object",
        properties: {
            headline: {
                type: "string",
                description: "One-sentence summary of pipeline health",
            },
            insights: {
                type: "array",
                description: "3-5 specific, data-driven observations",
                items: { type: "string" },
            },
            recommendations: {
                type: "array",
                description: "3-5 prioritized, actionable recommendations",
                items: { type: "string" },
            },
            healthScore: {
                type: "integer",
                description: "Overall pipeline health, 0-100",
            },
        },
        required: [
            "headline",
            "insights",
            "recommendations",
            "healthScore",
        ],
    };

    return generateJSON(prompt, schema);
};