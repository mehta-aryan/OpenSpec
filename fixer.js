/**
 * fixer.js
 *
 * AI-powered fix generation for OpenSpec.
 * Sends a broken HTML snippet and its violation description to an open-weight
 * model (hosted on Groq) and returns the corrected, WCAG-compliant HTML.
 *
 * Architecture Note (FOSS):
 *   This module uses the Groq API purely as a fast inference provider.
 *   The default model (openai/gpt-oss-20b) is an Apache 2.0 open-weight model.
 *   The prompt is self-contained — to switch models or providers (e.g., Ollama),
 *   set GROQ_MODEL or swap this file.
 */

"use strict";

const Groq = require("groq-sdk");

const DEFAULT_MODEL = "openai/gpt-oss-20b";

let groq = null;

function _getClient() {
  if (!groq) {
    groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return groq;
}

/**
 * Strips markdown code fences that LLMs sometimes emit despite being
 * instructed not to.
 *
 * @param {string} text - Raw string returned by the model.
 * @returns {string} Clean HTML with no surrounding fences.
 */
function _stripFences(text) {
  return text
    .replace(/^```[\w]*\r?\n?/, "")
    .replace(/\r?\n?```$/, "")
    .trim();
}

/**
 * Generates a WCAG-compliant fix for a broken HTML snippet.
 *
 * @param {string} brokenHtml - The raw HTML snippet containing the violation.
 * @param {string} violationDescription - Human-readable description of the axe-core rule that was violated.
 * @param {string} violationId - The axe-core rule ID (e.g., "image-alt", "label").
 * @returns {Promise<string>} A promise that resolves to the fixed raw HTML string.
 */
async function fixViolation(brokenHtml, violationDescription, violationId) {
  const systemPrompt = `You are an expert web accessibility engineer.
Your only job is to fix HTML code to make it WCAG 2.1 AA compliant.
Rules you MUST follow:
- Return ONLY the corrected raw HTML snippet. No explanations, no markdown, no code fences.
- Do NOT change any existing attributes, classes, IDs, or content unless required for the fix.
- Do NOT add new elements unless the fix strictly requires it (e.g., a <label>).
- Your entire response must be the fixed HTML and nothing else.`;

  const userPrompt = `Fix the following HTML snippet to resolve this accessibility violation.

Violation Rule: ${violationId}
Violation Description: ${violationDescription}

Broken HTML:
${brokenHtml}`;

  const model = process.env.GROQ_MODEL || DEFAULT_MODEL;
  const requestOptions = {
    model,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.2,
    max_completion_tokens: 1024,
  };

  if (model.startsWith("openai/gpt-oss")) {
    requestOptions.reasoning_effort = "low";
  }

  const chatCompletion = await _getClient().chat.completions.create(requestOptions);
  const raw = chatCompletion.choices[0]?.message?.content;

  if (!raw || !raw.trim()) {
    throw new Error("Groq API returned an empty response for the fix.");
  }

  return _stripFences(raw);
}

module.exports = { fixViolation };

