# AI Translation Script for Question Bank

## Purpose
Automatically translate `explanation_english` to Chinese and generate Pinyin for the `question_bank` table.

## Required Columns
- `explanation_english` (source)
- `explanation_chinese` (target - to be filled)
- `explanation_pinyin` (target - to be filled)

---

## Option 1: Using OpenAI API (Recommended)

### Prerequisites
1. Get OpenAI API key from: https://platform.openai.com/api-keys
2. Set environment variable in Supabase Edge Function

### Edge Function: `translate-explanations`

```typescript
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface TranslationRequest {
  batchSize?: number;
  startFrom?: number;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const openaiKey = Deno.env.get("OPENAI_API_KEY");

    if (!openaiKey) {
      throw new Error("OPENAI_API_KEY not configured");
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const { batchSize = 10, startFrom = 0 }: TranslationRequest = await req.json();

    // Fetch questions that need translation
    const { data: questions, error: fetchError } = await supabase
      .from("question_bank")
      .select("id, explanation_english")
      .is("explanation_chinese", null)
      .not("explanation_english", "is", null)
      .range(startFrom, startFrom + batchSize - 1);

    if (fetchError) throw fetchError;

    if (!questions || questions.length === 0) {
      return new Response(
        JSON.stringify({ message: "No questions to translate", processed: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let successCount = 0;
    let errorCount = 0;

    for (const question of questions) {
      try {
        // Call OpenAI API for translation
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              {
                role: "system",
                content: "You are a professional translator specializing in educational content. Translate English explanations to Simplified Chinese and provide accurate Pinyin with tone marks. Preserve LaTeX math notation exactly as-is (e.g., $x^2$, \\frac{1}{3}). Return JSON: {\"chinese\": \"...\", \"pinyin\": \"...\"}",
              },
              {
                role: "user",
                content: `Translate this explanation to Chinese and provide Pinyin:\n\n${question.explanation_english}`,
              },
            ],
            temperature: 0.3,
          }),
        });

        const data = await response.json();
        const content = data.choices[0].message.content;
        const parsed = JSON.parse(content);

        // Update database
        const { error: updateError } = await supabase
          .from("question_bank")
          .update({
            explanation_chinese: parsed.chinese,
            explanation_pinyin: parsed.pinyin,
          })
          .eq("id", question.id);

        if (updateError) {
          console.error(`Error updating question ${question.id}:`, updateError);
          errorCount++;
        } else {
          successCount++;
        }

        // Rate limiting: wait 200ms between requests
        await new Promise((resolve) => setTimeout(resolve, 200));
      } catch (err) {
        console.error(`Error processing question ${question.id}:`, err);
        errorCount++;
      }
    }

    return new Response(
      JSON.stringify({
        message: "Translation batch completed",
        total: questions.length,
        success: successCount,
        errors: errorCount,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Translation error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
```

### Deploy Instructions

1. Save the function:
```bash
# Create the function file
mkdir -p supabase/functions/translate-explanations
# Copy the code above to supabase/functions/translate-explanations/index.ts
```

2. Deploy to Supabase (via tool - already handled automatically)

3. Set the OpenAI API key secret:
```bash
# This needs to be done via Supabase Dashboard
# Go to: Project Settings > Edge Functions > Secrets
# Add: OPENAI_API_KEY = your-openai-api-key
```

4. Call the function:
```javascript
// From your admin panel or script
const response = await fetch(
  `${SUPABASE_URL}/functions/v1/translate-explanations`,
  {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      batchSize: 10,  // Process 10 at a time
      startFrom: 0     // Start from index 0
    })
  }
);
```

---

## Option 2: Using Google Cloud Translation API

### Prerequisites
1. Enable Google Cloud Translation API
2. Get API key from Google Cloud Console
3. Set `GOOGLE_TRANSLATE_API_KEY` in Supabase secrets

### Edge Function: `translate-with-google`

```typescript
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const googleKey = Deno.env.get("GOOGLE_TRANSLATE_API_KEY");

    if (!googleKey) {
      throw new Error("GOOGLE_TRANSLATE_API_KEY not configured");
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const { batchSize = 10, startFrom = 0 } = await req.json();

    const { data: questions, error: fetchError } = await supabase
      .from("question_bank")
      .select("id, explanation_english")
      .is("explanation_chinese", null)
      .not("explanation_english", "is", null)
      .range(startFrom, startFrom + batchSize - 1);

    if (fetchError) throw fetchError;
    if (!questions || questions.length === 0) {
      return new Response(
        JSON.stringify({ message: "No questions to translate", processed: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let successCount = 0;

    for (const question of questions) {
      try {
        // Translate to Chinese
        const translateUrl = `https://translation.googleapis.com/language/translate/v2?key=${googleKey}`;
        const response = await fetch(translateUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            q: question.explanation_english,
            target: "zh-CN",
            format: "text",
          }),
        });

        const data = await response.json();
        const chineseText = data.data.translations[0].translatedText;

        // Note: Google Translate API doesn't provide Pinyin
        // You would need a separate Pinyin conversion service or library
        // For now, we'll set explanation_pinyin to empty and handle it separately

        const { error: updateError } = await supabase
          .from("question_bank")
          .update({
            explanation_chinese: chineseText,
            explanation_pinyin: "", // Requires separate Pinyin service
          })
          .eq("id", question.id);

        if (!updateError) successCount++;

        await new Promise((resolve) => setTimeout(resolve, 100));
      } catch (err) {
        console.error(`Error processing question ${question.id}:`, err);
      }
    }

    return new Response(
      JSON.stringify({
        message: "Translation completed",
        success: successCount,
        note: "Pinyin requires separate processing",
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
```

---

## Option 3: Manual Batch Update via SQL

If you already have translations prepared:

```sql
-- Update individual records
UPDATE question_bank
SET
  explanation_chinese = '因式分解：$(x+2)(x+3) = 0$，所以 $x = -2$ 或 $x = -3$',
  explanation_pinyin = 'yīn shì fēn jiě: $(x+2)(x+3) = 0$, suǒ yǐ $x = -2$ huò $x = -3$'
WHERE external_id = 'CSCA-MATH-0001';

-- Or use batch update with CASE statements
UPDATE question_bank
SET
  explanation_chinese = CASE external_id
    WHEN 'CSCA-MATH-0001' THEN '...'
    WHEN 'CSCA-MATH-0002' THEN '...'
    ELSE explanation_chinese
  END,
  explanation_pinyin = CASE external_id
    WHEN 'CSCA-MATH-0001' THEN '...'
    WHEN 'CSCA-MATH-0002' THEN '...'
    ELSE explanation_pinyin
  END
WHERE external_id IN ('CSCA-MATH-0001', 'CSCA-MATH-0002');
```

---

## Recommended Approach

**Use Option 1 (OpenAI)** because:
1. High-quality educational translations
2. Automatic Pinyin with tone marks
3. Preserves LaTeX notation correctly
4. Single API handles both tasks
5. Cost-effective for batch processing ($0.15 per 1M tokens with gpt-4o-mini)

## Cost Estimation

For 1000 questions with ~100 word explanations:
- OpenAI GPT-4o-mini: ~$0.50 - $2.00
- Google Translate: ~$20 (more expensive, no Pinyin)

## Next Steps

1. Choose your preferred option
2. Get API credentials
3. Deploy the edge function
4. Configure secrets in Supabase Dashboard
5. Run the translation in batches
6. Monitor progress and costs
