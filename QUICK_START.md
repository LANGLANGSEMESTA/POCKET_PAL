# Quick Start - Exam Question Fetching

## What Was Added

### New Files
1. **`/src/lib/examQuestionFetcher.ts`** - Core fetching logic
2. **`/src/components/Exam/SubjectExam.tsx`** - New exam component
3. **`EXAM_FETCHING_GUIDE.md`** - Full documentation

### Key Function

```typescript
import { initializeExam } from './lib/examQuestionFetcher';

const { questions, sessionId } = await initializeExam(userId, subject);
// Returns 48 questions + auto decrements subscription
```

---

## How It Works

### 1. User Starts Exam
```typescript
<SubjectExam
  subject="Mathematics"
  onComplete={(sessionId) => showResults(sessionId)}
  onExit={() => goToDashboard()}
/>
```

### 2. System Automatically:
- ✅ Checks user has active subscription
- ✅ Checks `sets_remaining > 0`
- ✅ Fetches 48 questions with exact distribution:
  - **Easy:** 14 questions (30%)
  - **Medium:** 24 questions (50%)
  - **Hard:** 10 questions (20%)
- ✅ Distributes by topic per subject (e.g., Functions 35%, Geometry 30%, etc.)
- ✅ Excludes previously seen questions
- ✅ Creates exam session
- ✅ Decrements `sets_remaining` by 1
- ✅ Sets status='expired' if `sets_remaining = 0`

### 3. User Completes Exam
- Answers saved to `user_answers`
- Wrong answers added to `mistake_library`
- Score calculated
- Session marked completed

---

## Required Database Setup

### 1. Question Bank Structure

Your `question_bank` table **must** have these exact topic names:

**Mathematics:**
- Functions
- Geometry and Algebra
- Sets and Inequalities
- Probability and Statistics

**Chemistry:**
- Properties and Reactions
- Chemical Theories and Laws
- Basic Chemical Concepts and Calculations
- Chemical Experiments and Applications

**Physics:**
- Mechanics
- Electromagnetism
- Thermodynamics
- Optics
- Modern Physics

### 2. Sample Question Insert

```sql
INSERT INTO question_bank (
  subject, topic, difficulty,
  question_zh, question_py, question_en,
  opt_a_zh, opt_a_py, opt_a_en,
  opt_b_zh, opt_b_py, opt_b_en,
  opt_c_zh, opt_c_py, opt_c_en,
  opt_d_zh, opt_d_py, opt_d_en,
  answer, explanation_zh, explanation_en
) VALUES (
  'Mathematics', 'Functions', 'Easy',
  '如果 f(x) = 2x + 3，那么 f(5) = ?',
  'Rúguǒ f(x) = 2x + 3, nàme f(5) = ?',
  'If f(x) = 2x + 3, then f(5) = ?',
  '8', 'bā', '8',
  '10', 'shí', '10',
  '13', 'shísān', '13',
  '15', 'shíwǔ', '15',
  'C',
  'f(5) = 2(5) + 3 = 10 + 3 = 13',
  'f(5) = 2(5) + 3 = 10 + 3 = 13'
);
```

---

## Integration Example

### Replace Old Exam Flow

**Before:**
```typescript
// Old way using question_sets
<Exam setId={setId} setNumber={setNumber} ... />
```

**After:**
```typescript
// New way using question_bank
<SubjectExam subject="Mathematics" onComplete={...} onExit={...} />
```

### In Your App.tsx

```typescript
import { SubjectExam } from './components/Exam/SubjectExam';

function App() {
  const [currentView, setCurrentView] = useState('dashboard');
  const [examSubject, setExamSubject] = useState<'Mathematics' | 'Chemistry' | 'Physics'>('Mathematics');

  if (currentView === 'exam') {
    return (
      <SubjectExam
        subject={examSubject}
        onComplete={(sessionId) => {
          setCurrentView('results');
          setResultSessionId(sessionId);
        }}
        onExit={() => setCurrentView('dashboard')}
      />
    );
  }

  // ... rest of app
}
```

### In Your Dashboard

```tsx
function Dashboard() {
  const startExam = (subject: 'Mathematics' | 'Chemistry' | 'Physics') => {
    setExamSubject(subject);
    setCurrentView('exam');
  };

  return (
    <div>
      <button onClick={() => startExam('Mathematics')}>
        Start Math Exam
      </button>
      <button onClick={() => startExam('Chemistry')}>
        Start Chemistry Exam
      </button>
      <button onClick={() => startExam('Physics')}>
        Start Physics Exam
      </button>
    </div>
  );
}
```

---

## Testing

### 1. Verify Questions Exist

```sql
-- Check you have enough questions per topic/difficulty
SELECT subject, topic, difficulty, COUNT(*)
FROM question_bank
WHERE is_active = true
GROUP BY subject, topic, difficulty
ORDER BY subject, topic, difficulty;
```

### 2. Test Exam Generation

```typescript
import { fetchExamQuestions } from './lib/examQuestionFetcher';

const questions = await fetchExamQuestions(userId, 'Mathematics');
console.log(`Generated ${questions.length} questions`);

// Check distribution
const byTopic = questions.reduce((acc, q) => {
  acc[q.topic] = (acc[q.topic] || 0) + 1;
  return acc;
}, {});
console.log('By topic:', byTopic);

const byDifficulty = questions.reduce((acc, q) => {
  acc[q.difficulty] = (acc[q.difficulty] || 0) + 1;
  return acc;
}, {});
console.log('By difficulty:', byDifficulty);
```

### 3. Test Anti-Repeat

```typescript
// User takes first exam
const exam1 = await initializeExam(userId, 'Mathematics');
console.log('Exam 1 question IDs:', exam1.questions.map(q => q.id));

// Complete exam...

// User takes second exam
const exam2 = await initializeExam(userId, 'Mathematics');
console.log('Exam 2 question IDs:', exam2.questions.map(q => q.id));

// Verify no overlap
const ids1 = new Set(exam1.questions.map(q => q.id));
const ids2 = new Set(exam2.questions.map(q => q.id));
const overlap = [...ids1].filter(id => ids2.has(id));
console.log('Overlap:', overlap.length); // Should be 0
```

---

## Common Issues

### Issue: "Could only fetch X questions out of 48"

**Cause:** Not enough questions in database

**Fix:** Add more questions to the lacking topic/difficulty combinations

```sql
-- Check what's missing
SELECT
  topic,
  difficulty,
  COUNT(*) as current_count
FROM question_bank
WHERE subject = 'Mathematics' AND is_active = true
GROUP BY topic, difficulty;
```

### Issue: "No active subscription found"

**Cause:** User doesn't have subscription

**Fix:** Admin must activate subscription

### Issue: "Topic names don't match"

**Cause:** Database uses different topic names

**Fix:** Update to exact names:
```sql
UPDATE question_bank
SET topic = 'Geometry and Algebra'
WHERE topic IN ('Geometry', 'Algebra');
```

---

## Next Steps

1. ✅ Seed `question_bank` with real CSCA questions
2. ✅ Ensure topic names match exactly
3. ✅ Test exam generation for all 3 subjects
4. ✅ Integrate `SubjectExam` into your app
5. ✅ Update dashboard to use subject-based exams
6. ✅ Test full flow: Start → Answer → Submit → Results

---

## Full Documentation

For complete details, see:
- **`EXAM_FETCHING_GUIDE.md`** - Full implementation guide
- **`SETUP_GUIDE.md`** - Original platform setup
- **`IMPLEMENTATION_STATUS.md`** - Project status
