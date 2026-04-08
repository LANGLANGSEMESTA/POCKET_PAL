const handleSubmit = async (autoSubmit = false) => {
    if (!sessionId || !user) return;

    if (timerRef.current) clearInterval(timerRef.current);

    // 1. Simpan waktu untuk soal terakhir yang sedang aktif
    if (questionId) {
      const timeSpent = getElapsedTime();
      saveQuestionTime(questionId, timeSpent);
    }

    try {
      setLoading(true); // Tampilkan loading saat proses simpan
      let correctCount = 0;

      // 2. Mapping data jawaban ke format tabel user_answers (Bulk Prepare)
      const answerRows = questions.map((question) => {
        const qId = question.id.toString();
        const selectedOption = answers[qId];
        const isCorrect = selectedOption === question.answer;
        const timeSpent = questionTimes[qId] || 0;

        if (isCorrect) correctCount++;

        return {
          session_id: sessionId,
          user_id: user.id,
          question_id: question.id,
          selected_answer: selectedOption || null, // Sesuai kolom di DB Anda
          is_correct: isCorrect,
          was_marked_for_review: markedForReview.has(qId),
          time_spent_sec: timeSpent,
        };
      });

      // 3. Bulk Insert - Kirim semua 48 jawaban dalam satu request
      const { error: answersError } = await supabase
        .from('user_answers')
        .insert(answerRows);

      if (answersError) {
        console.error('Error saving answers:', answersError);
        throw new Error('Gagal menyimpan detail jawaban.');
      }

      // 4. Update Mistake Library (Hanya untuk soal yang salah)
      const wrongAnswers = answerRows.filter(a => !a.is_correct && a.selected_answer);
      if (wrongAnswers.length > 0) {
        // Melakukan update secara batch/background
        for (const wa of wrongAnswers) {
          const { data: existing } = await supabase
            .from('mistake_library')
            .select('times_incorrect')
            .eq('user_id', user.id)
            .eq('question_id', wa.question_id)
            .maybeSingle();

          if (existing) {
            await supabase.from('mistake_library').update({
              times_incorrect: existing.times_incorrect + 1,
              last_attempted: new Date().toISOString(),
            }).eq('user_id', user.id).eq('question_id', wa.question_id);
          } else {
            await supabase.from('mistake_library').insert({
              user_id: user.id,
              question_id: wa.question_id,
              times_incorrect: 1,
              last_attempted: new Date().toISOString(),
            });
          }
        }
      }

      // 5. Update Final Score di tabel exam_sessions
      const scorePercentage = (correctCount / questions.length) * 100;
      const predictedScore = scorePercentage * 100;

      const { data: tokenData } = await supabase.rpc('generate_share_token');
      const shareToken = tokenData || generateClientSideToken();

      const { error: sessionUpdateError } = await supabase
        .from('exam_sessions')
        .update({
          submitted_at: new Date().toISOString(),
          correct_answers: correctCount,
          score_percentage: scorePercentage,
          predicted_csca_score: predictedScore,
          completed: true,
          was_auto_submitted: autoSubmit,
          tab_switch_count: tabSwitchCount,
          share_token: shareToken,
        })
        .eq('id', sessionId);

      if (sessionUpdateError) throw sessionUpdateError;

      // 6. Selesai
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }

      onComplete(sessionId);

    } catch (err: any) {
      console.error('Submit Error:', err);
      alert('Maaf, terjadi kesalahan saat menyimpan hasil: ' + err.message);
    } finally {
      setLoading(false);
    }
  };