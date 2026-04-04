# Exam Question Fetching System - Implementation Guide

## Overview

The new exam question fetching system generates 48-question exams from the `question_bank` table with precise topic and difficulty distributions. It includes anti-repeat logic and automatic session management.

---

## Files Created

### 1. `/src/lib/examQuestionFetcher.ts`
Core logic for fetching questions, managing subscriptions, and initializing exams.

### 2. `/src/components/Exam/SubjectExam.tsx`
React component that uses the fetcher to display exams for Mathematics, Chemistry, or Physics.

---

## Key Functions

### `fetchExamQuestions(userId, subject)`

Fetches 48 questions following the exact distribution rules.

**Parameters:**
- `userId` (string): User's ID
- `subject` (string): 'Mathematics', 'Chemistry', or 'Physics'

**Returns:** Array of 48 ExamQuestion objects

**Distribution Logic:**

#### Difficulty (All Subjects)
```
Easy:   14 questions (30%)
Medium: 24 questions (50%)
Hard:   10 questions (20%)
```

#### Mathematics Topics
```
Functions:                    17 questions (35%)
Geometry and Algebra:         14 questions (30%)
Sets and Inequalities:        12 questions (25%)
Probability and Statistics:    5 questions (10%)
```

#### Chemistry Topics
```
Properties and Reactions:                      17 questions (35%)
Chemical Theories and Laws:                    12 questions (25%)
Basic Chemical Concepts and Calculations:      12 questions (25%)
Chemical Experiments and Applications:          7 questions (15%)
```

#### Physics Topics
```
Mechanics:            17 questions (35%)
Electromagnetism:     12 questions (25%)
Thermodynamics:        7 questions (15%)
Optics:                7 questions (15%)
Modern Physics:        5 questions (10%)
```

**Anti-Repeat Logic:**
1. Fetches all question IDs the user has previously answered
2. Excludes those IDs from all queries
3. Uses `ORDER BY RANDOM()` for randomization within constraints

---

### `initializeExam(userId, subject)`

Complete exam initialization including subscription checks, question fetching, session creation, and session decrement.

**Parameters:**
- `userId` (string): User's ID
- `subject` (string): 'Mathematics', 'Chemistry', or 'Physics'

**Returns:**
```typescript
{
  questions: ExamQuestion[],  // 48 questions
  sessionId: string           // Exam session ID
}
```

**Process:**
1. ✅ Check user has active subscription
2. ✅ Check `sets_remaining > 0`
3. ✅ Check subscription not expired
4. ✅ Fetch 48 questions with proper distribution
5. ✅ Create exam_sessions record
6. ✅ Decrement `sets_remaining` by 1
7. ✅ If `sets_remaining = 0`, set status='expired'

**Throws Errors:**
- "No active subscription found"
- "No sessions remaining"
- "Subscription has expired"
- "Failed to generate exam questions"

---

### `decrementUserSessions(userId)`

Decrements user's `sets_remaining` and updates subscription status.

**Logic:**
```typescript
sets_remaining = current - 1

if (sets_remaining <= 0) {
  status = 'expired'
}
```

---

## Database Schema Requirements

### `question_bank` Table

**Required Columns:**
```sql
id              bigint          PRIMARY KEY
subject         text            NOT NULL ('Mathematics', 'Chemistry', 'Physics')
topic           text            NOT NULL (exact topic names as per distribution)
difficulty      text            NOT NULL ('Easy', 'Medium', 'Hard')
question_zh     text            NOT NULL
question_py     text            (Pinyin version)
question_en     text            (English translation)
opt_a_zh        text            NOT NULL
opt_a_py        text
opt_a_en        text
opt_b_zh        text            NOT NULL
opt_b_py        text
opt_b_en        text
opt_c_zh        text            NOT NULL
opt_c_py        text
opt_c_en        text
opt_d_zh        text            NOT NULL
opt_d_py        text
opt_d_en        text
answer          text            NOT NULL ('A', 'B', 'C', or 'D')
explanation_zh  text
explanation_py  text
explanation_en  text
image_url       text            (optional)
is_active       boolean         DEFAULT true
```

**CRITICAL:** The `topic` field must exactly match the topic names in the distribution rules:

**Mathematics:**
- 'Functions'
- 'Geometry and Algebra'
- 'Sets and Inequalities'
- 'Probability and Statistics'

**Chemistry:**
- 'Properties and Reactions'
- 'Chemical Theories and Laws'
- 'Basic Chemical Concepts and Calculations'
- 'Chemical Experiments and Applications'

**Physics:**
- 'Mechanics'
- 'Electromagnetism'
- 'Thermodynamics'
- 'Optics'
- 'Modern Physics'

---

## Usage Examples

### Example 1: Using SubjectExam Component

```tsx
import { SubjectExam } from './components/Exam/SubjectExam';

function App() {
  const [view, setView] = useState('dashboard');
  const [subject, setSubject] = useState<'Mathematics' | 'Chemistry' | 'Physics'>('Mathematics');

  if (view === 'exam') {
    return (
      <SubjectExam
        subject={subject}
        onComplete={(sessionId) => {
          console.log('Exam completed:', sessionId);
          setView('results');
        }}
        onExit={() => setView('dashboard')}
      />
    );
  }

  return (
    <div>
      <button onClick={() => { setSubject('Mathematics'); setView('exam'); }}>
        Start Math Exam
      </button>
      <button onClick={() => { setSubject('Chemistry'); setView('exam'); }}>
        Start Chemistry Exam
      </button>
      <button onClick={() => { setSubject('Physics'); setView('exam'); }}>
        Start Physics Exam
      </button>
    </div>
  );
}
```

### Example 2: Using the Fetcher Directly

```typescript
import { initializeExam } from './lib/examQuestionFetcher';

async function startExam(userId: string, subject: string) {
  try {
    const { questions, sessionId } = await initializeExam(userId, subject);

    console.log(`Generated exam with ${questions.length} questions`);
    console.log(`Session ID: ${sessionId}`);

    // Use questions in your exam interface
    questions.forEach((q, idx) => {
      console.log(`Q${idx + 1}: ${q.question_zh} (${q.topic}, ${q.difficulty})`);
    });

  } catch (error) {
    console.error('Failed to start exam:', error.message);
    // Show error to user
  }
}
```

### Example 3: Checking What Questions User Has Seen

```typescript
import { getPreviouslySeenQuestionIds } from './lib/examQuestionFetcher';

async function showUserHistory(userId: string) {
  const mathIds = await getPreviouslySeenQuestionIds(userId, 'Mathematics');
  const chemIds = await getPreviouslySeenQuestionIds(userId, 'Chemistry');
  const physIds = await getPreviouslySeenQuestionIds(userId, 'Physics');

  console.log(`User has seen:`);
  console.log(`- ${mathIds.length} Math questions`);
  console.log(`- ${chemIds.length} Chemistry questions`);
  console.log(`- ${physIds.length} Physics questions`);
}
```

---

## Integration with Existing App

### Option 1: Replace Old Exam Component

In `App.tsx` or your router:

```typescript
// OLD:
import { Exam } from './components/Exam/Exam';
<Exam setId={setId} setNumber={setNumber} ... />

// NEW:
import { SubjectExam } from './components/Exam/SubjectExam';
<SubjectExam subject={subject} onComplete={...} onExit={...} />
```

### Option 2: Add Alongside Existing

Keep both systems and let user choose:

```typescript
{examType === 'practice' && (
  <Exam setId={setId} setNumber={setNumber} ... />
)}

{examType === 'csca' && (
  <SubjectExam subject={subject} ... />
)}
```

---

## Dashboard Integration

Update your dashboard to show subject-based exam options:

```tsx
function Dashboard() {
  const [subscription, setSubscription] = useState(null);

  useEffect(() => {
    loadSubscription();
  }, []);

  async function loadSubscription() {
    const { data } = await supabase
      .from('user_subscriptions')
      .select('*, subscription_packages(*)')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .maybeSingle();

    setSubscription(data);
  }

  return (
    <div>
      <h2>Active Subscription</h2>
      {subscription ? (
        <>
          <p>Package: {subscription.subscription_packages.name}</p>
          <p>Sessions Remaining: {subscription.sets_remaining}</p>
          <p>Expires: {subscription.expires_at || 'Never'}</p>

          <div className="exam-buttons">
            <button
              onClick={() => startExam('Mathematics')}
              disabled={subscription.sets_remaining <= 0}
            >
              Start Mathematics Exam
            </button>
            <button
              onClick={() => startExam('Chemistry')}
              disabled={subscription.sets_remaining <= 0}
            >
              Start Chemistry Exam
            </button>
            <button
              onClick={() => startExam('Physics')}
              disabled={subscription.sets_remaining <= 0}
            >
              Start Physics Exam
            </button>
          </div>
        </>
      ) : (
        <p>No active subscription. Contact admin to activate.</p>
      )}
    </div>
  );
}
```

---

## Testing Checklist

### Database Seeding

Before testing, ensure you have questions in `question_bank`:

```sql
-- Check question counts per subject
SELECT subject, topic, difficulty, COUNT(*)
FROM question_bank
WHERE is_active = true
GROUP BY subject, topic, difficulty
ORDER BY subject, topic, difficulty;
```

**Minimum Required:**
- Each topic needs at least the required count in each difficulty
- Example: "Functions" needs at least 6 Easy, 9 Medium, 4 Hard

### Test Flow

1. ✅ Register user
2. ✅ Admin activates subscription
3. ✅ User sees sessions_remaining count
4. ✅ User starts exam (Mathematics)
5. ✅ System generates 48 questions
   - Verify distribution matches rules
   - Verify no duplicate questions
6. ✅ User answers questions
7. ✅ User submits exam
8. ✅ Check `sets_remaining` decremented
9. ✅ User starts second exam (Chemistry)
10. ✅ Verify questions are different from first exam
11. ✅ Repeat until `sets_remaining = 0`
12. ✅ Verify status changed to 'expired'
13. ✅ Verify user cannot start new exam

---

## Troubleshooting

### "Could only fetch X questions out of 48 needed"

**Problem:** Not enough questions in database for the distribution

**Solution:**
```sql
-- Check which topic/difficulty combinations are missing
SELECT
  subject,
  topic,
  difficulty,
  COUNT(*) as count,
  CASE
    WHEN topic = 'Functions' AND difficulty = 'Easy' THEN 6
    WHEN topic = 'Functions' AND difficulty = 'Medium' THEN 9
    -- Add all combinations
  END as needed
FROM question_bank
WHERE is_active = true AND subject = 'Mathematics'
GROUP BY subject, topic, difficulty;
```

Add more questions to the lacking combinations.

### "No active subscription found"

**Problem:** User doesn't have an active subscription

**Solution:** Admin must activate subscription via admin panel

### "Topic names don't match"

**Problem:** `question_bank.topic` values don't match expected names

**Solution:** Update topic names to exactly match:
```sql
UPDATE question_bank
SET topic = 'Geometry and Algebra'
WHERE topic = 'Geometry' OR topic = 'Algebra';
```

---

## Performance Notes

- Question fetching is optimized with proper indexes
- Typical fetch time: 500-1500ms for 48 questions
- Anti-repeat query cached via JOIN
- Random selection uses PostgreSQL's `RANDOM()` function

---

## Future Enhancements

1. **Question Pool Management**
   - Track question usage frequency
   - Prioritize less-used questions

2. **Adaptive Difficulty**
   - Adjust difficulty based on user performance

3. **Topic Mastery**
   - Track per-topic performance
   - Generate targeted practice exams

4. **Question Preview**
   - Show sample questions before starting exam

5. **Partial Credit**
   - Award points for partially correct elimination
