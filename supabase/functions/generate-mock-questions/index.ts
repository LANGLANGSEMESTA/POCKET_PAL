import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey"
};

const TOTAL_QUESTIONS = 48;
const DIFFICULTY_TARGETS = { Easy: 14, Medium: 24, Hard: 10 };

const TOPIC_DISTRIBUTIONS: Record<string, { topic: string }[]> = {
  Mathematics: [
    { topic: 'Functions' },
    { topic: 'Geometry and Algebra' },
    { topic: 'Sets and Inequalities' },
    { topic: 'Probability and Statistics' },
  ],
  Chemistry: [
    { topic: 'Properties and Reactions' },
    { topic: 'Chemical Theories and Laws' },
    { topic: 'Basic Chemical Concepts and Calculations' },
    { topic: 'Chemical Experiments and Applications' },
  ],
  Physics: [
    { topic: 'Mechanics' },
    { topic: 'Electromagnetism' },
    { topic: 'Thermodynamics' },
    { topic: 'Optics' },
    { topic: 'Modern Physics' },
  ],
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: cors });
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { subject, language_mode } = await req.json();

    if (!subject || !language_mode)
      throw new Error("subject dan language_mode wajib diisi");

    if (!TOPIC_DISTRIBUTIONS[subject])
      throw new Error("Subject tidak valid: " + subject);

    // Cek apakah soal baku sudah ada
    const { data: existing } = await supabase
      .from("mock_exam_question_sets")
      .select("id, question_ids")
      .eq("subject", subject)
      .eq("language_mode", language_mode)
      .maybeSingle();

    if (existing) {
      return new Response(
        JSON.stringify({ message: "Soal baku sudah ada", id: existing.id, total: existing.question_ids.length }),
        { status: 200, headers: { ...cors, "Content-Type": "application/json" } }
      );
    }

    const topics = TOPIC_DISTRIBUTIONS[subject];

    // Ambil semua soal per difficulty langsung dari subject
    // tanpa batasi per topic — biar pool difficulty penuh
    const poolByDifficulty: Record<string, { id: number; topic: string }[]> = {
      Easy: [], Medium: [], Hard: []
    };

    for (const { topic } of topics) {
      for (const difficulty of ['Easy', 'Medium', 'Hard']) {
        let query = supabase
          .from("question_bank")
          .select("id, topic, difficulty")
          .eq("subject", subject)
          .eq("topic", topic)
          .eq("difficulty", difficulty)
          .eq("is_active", true);

        if (language_mode === "EN") {
          query = query.not("question_en", "is", null);
        }

        const { data } = await query.limit(500);

        if (data && data.length > 0) {
          poolByDifficulty[difficulty].push(...data);
        }
      }
    }

    // Shuffle masing-masing pool
    for (const diff of Object.keys(poolByDifficulty)) {
      poolByDifficulty[diff] = poolByDifficulty[diff].sort(() => Math.random() - 0.5);
    }

    // Ambil sesuai target difficulty 14:24:10
    const finalQuestions: { id: number; difficulty: string }[] = [];
    const usedIds = new Set<number>();

    for (const [difficulty, target] of Object.entries(DIFFICULTY_TARGETS)) {
      const pool = poolByDifficulty[difficulty] || [];
      let taken = 0;
      for (const q of pool) {
        if (taken >= target) break;
        if (usedIds.has(q.id)) continue;
        finalQuestions.push(q);
        usedIds.add(q.id);
        taken++;
      }
      console.log(`${subject} ${language_mode} ${difficulty}: dapat ${taken} dari target ${target}`);
    }

    if (finalQuestions.length === 0)
      throw new Error("Tidak ada soal yang bisa di-generate");

    // Shuffle final
    const shuffled = finalQuestions.sort(() => Math.random() - 0.5);
    const finalIds = shuffled.slice(0, TOTAL_QUESTIONS).map(q => q.id);

    // Simpan ke mock_exam_question_sets
    const { data: inserted, error: insertError } = await supabase
      .from("mock_exam_question_sets")
      .insert({ subject, language_mode, question_ids: finalIds })
      .select("id")
      .single();

    if (insertError) throw insertError;

    const easyCount = shuffled.filter(q => q.difficulty === 'Easy').length;
    const mediumCount = shuffled.filter(q => q.difficulty === 'Medium').length;
    const hardCount = shuffled.filter(q => q.difficulty === 'Hard').length;

    return new Response(
      JSON.stringify({
        success: true,
        message: `Soal baku ${subject} ${language_mode} berhasil dibuat`,
        id: inserted.id,
        total: finalIds.length,
        distribution: { Easy: easyCount, Medium: mediumCount, Hard: hardCount }
      }),
      { status: 200, headers: { ...cors, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...cors, "Content-Type": "application/json" } }
    );
  }
});