// lib/statementPrompt.ts
// Use these with Gemini so the reply is real JSON (no code fences, no stray commas).

export function buildStatementPrompt() {
  return `
Analyze the uploaded bank statement and extract EVERY transaction row.

For each transaction return:
- date: DD/MM/YYYY exactly as printed
- description: the full narration as printed
- merchant: the payee or merchant name, or null if unclear
- debit: amount withdrawn as a plain number (no commas, no currency symbol), 0 if none
- credit: amount deposited as a plain number, 0 if none
- balance: the running balance printed on that row as a plain number, or null
- category: a short, consistent category name (for example Food & Dining, Travel, Transfer, Income)
- is_transfer: true for moves between the account holder's own accounts or person-to-person payments
- is_refund: true for refunds and reversals
- is_uncertain: true when you are not confident about the row

Rules:
- Do not invent or guess missing information; use null instead.
- Keep rows in the same order as the statement.
- Reuse the same category name for similar transactions.
- Return only JSON matching the schema.
`.trim();
}

// Pass as responseMimeType: "application/json" + responseSchema (adapt to your SDK's types)
export const statementResponseSchema = {
  type: "OBJECT",
  properties: {
    transactions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          date: { type: "STRING" },
          description: { type: "STRING" },
          merchant: { type: "STRING", nullable: true },
          debit: { type: "NUMBER" },
          credit: { type: "NUMBER" },
          balance: { type: "NUMBER", nullable: true },
          category: { type: "STRING" },
          is_transfer: { type: "BOOLEAN" },
          is_refund: { type: "BOOLEAN" },
          is_uncertain: { type: "BOOLEAN" },
        },
        required: ["date", "description", "debit", "credit", "category", "is_transfer", "is_refund", "is_uncertain"],
      },
    },
  },
  required: ["transactions"],
};