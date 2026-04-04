-- Sample Questions for Testing Exam Distribution
-- Insert these into question_bank table to test the exam fetching system

-- ============================================================================
-- MATHEMATICS - Functions (Need: 17 total | Easy: 6, Medium: 9, Hard: 4)
-- ============================================================================

-- Easy Functions (6 needed)
INSERT INTO question_bank (subject, topic, difficulty, question_zh, question_py, question_en, opt_a_zh, opt_a_py, opt_a_en, opt_b_zh, opt_b_py, opt_b_en, opt_c_zh, opt_c_py, opt_c_en, opt_d_zh, opt_d_py, opt_d_en, answer, explanation_zh, explanation_en) VALUES
('Mathematics', 'Functions', 'Easy', '如果 f(x) = 2x + 3，那么 f(5) = ?', 'Rúguǒ f(x) = 2x + 3, nàme f(5) = ?', 'If f(x) = 2x + 3, then f(5) = ?', '8', 'bā', '8', '10', 'shí', '10', '13', 'shísān', '13', '15', 'shíwǔ', '15', 'C', 'f(5) = 2(5) + 3 = 10 + 3 = 13', 'f(5) = 2(5) + 3 = 10 + 3 = 13'),
('Mathematics', 'Functions', 'Easy', '函数 f(x) = x² 在 x = 3 时的值是多少？', 'Hánshù f(x) = x² zài x = 3 shí de zhí shì duōshǎo?', 'What is the value of f(x) = x² when x = 3?', '6', 'liù', '6', '9', 'jiǔ', '9', '12', 'shí\'èr', '12', '15', 'shíwǔ', '15', 'B', 'f(3) = 3² = 9', 'f(3) = 3² = 9'),
('Mathematics', 'Functions', 'Easy', '如果 g(x) = 3x - 1，那么 g(0) = ?', 'Rúguǒ g(x) = 3x - 1, nàme g(0) = ?', 'If g(x) = 3x - 1, then g(0) = ?', '-1', 'fù yī', '-1', '0', 'líng', '0', '1', 'yī', '1', '3', 'sān', '3', 'A', 'g(0) = 3(0) - 1 = -1', 'g(0) = 3(0) - 1 = -1');

-- Medium Functions (9 needed)
INSERT INTO question_bank (subject, topic, difficulty, question_zh, question_py, question_en, opt_a_zh, opt_a_py, opt_a_en, opt_b_zh, opt_b_py, opt_b_en, opt_c_zh, opt_c_py, opt_c_en, opt_d_zh, opt_d_py, opt_d_en, answer, explanation_zh, explanation_en) VALUES
('Mathematics', 'Functions', 'Medium', '如果 f(x) = x² - 4x + 3，那么 f(2) = ?', 'Rúguǒ f(x) = x² - 4x + 3, nàme f(2) = ?', 'If f(x) = x² - 4x + 3, then f(2) = ?', '-1', 'fù yī', '-1', '0', 'líng', '0', '1', 'yī', '1', '3', 'sān', '3', 'A', 'f(2) = 2² - 4(2) + 3 = 4 - 8 + 3 = -1', 'f(2) = 2² - 4(2) + 3 = 4 - 8 + 3 = -1'),
('Mathematics', 'Functions', 'Medium', '函数 f(x) = 2x + 1 和 g(x) = x - 3 的复合函数 f(g(x)) = ?', 'Hánshù f(x) = 2x + 1 hé g(x) = x - 3 de fùhé hánshù f(g(x)) = ?', 'What is f(g(x)) if f(x) = 2x + 1 and g(x) = x - 3?', '2x - 5', '2x - 5', '2x - 5', '2x - 6', '2x - 6', '2x - 6', '2x + 7', '2x + 7', '2x + 7', 'x - 2', 'x - 2', 'x - 2', 'A', 'f(g(x)) = f(x-3) = 2(x-3) + 1 = 2x - 6 + 1 = 2x - 5', 'f(g(x)) = f(x-3) = 2(x-3) + 1 = 2x - 6 + 1 = 2x - 5');

-- Hard Functions (4 needed)
INSERT INTO question_bank (subject, topic, difficulty, question_zh, question_py, question_en, opt_a_zh, opt_a_py, opt_a_en, opt_b_zh, opt_b_py, opt_b_en, opt_c_zh, opt_c_py, opt_c_en, opt_d_zh, opt_d_py, opt_d_en, answer, explanation_zh, explanation_en) VALUES
('Mathematics', 'Functions', 'Hard', '如果 f(f(x)) = 4x + 9 且 f(x) = ax + b，那么 a + b = ?', 'Rúguǒ f(f(x)) = 4x + 9 qiě f(x) = ax + b, nàme a + b = ?', 'If f(f(x)) = 4x + 9 and f(x) = ax + b, then a + b = ?', '3', 'sān', '3', '5', 'wǔ', '5', '7', 'qī', '7', '9', 'jiǔ', '9', 'B', '由 f(f(x)) = a(ax+b)+b = a²x + ab + b = 4x + 9，得 a² = 4, ab+b = 9。解得 a = 2, b = 3，所以 a+b = 5', 'From f(f(x)) = a(ax+b)+b = a²x + ab + b = 4x + 9, we get a² = 4, ab+b = 9. Solving: a = 2, b = 3, so a+b = 5');

-- ============================================================================
-- MATHEMATICS - Geometry and Algebra (Need: 14 total | Easy: 4, Medium: 7, Hard: 3)
-- ============================================================================

-- Easy Geometry and Algebra (4 needed)
INSERT INTO question_bank (subject, topic, difficulty, question_zh, question_py, question_en, opt_a_zh, opt_a_py, opt_a_en, opt_b_zh, opt_b_py, opt_b_en, opt_c_zh, opt_c_py, opt_c_en, opt_d_zh, opt_d_py, opt_d_en, answer, explanation_zh, explanation_en) VALUES
('Mathematics', 'Geometry and Algebra', 'Easy', '一个正方形的边长是 5cm，它的面积是多少？', 'Yīgè zhèngfāngxíng de biāncháng shì 5cm, tā de miànjī shì duōshǎo?', 'What is the area of a square with side length 5cm?', '10 cm²', '10 cm²', '10 cm²', '20 cm²', '20 cm²', '20 cm²', '25 cm²', '25 cm²', '25 cm²', '30 cm²', '30 cm²', '30 cm²', 'C', '面积 = 边长² = 5² = 25 cm²', 'Area = side² = 5² = 25 cm²');

-- Medium Geometry and Algebra (7 needed)
INSERT INTO question_bank (subject, topic, difficulty, question_zh, question_py, question_en, opt_a_zh, opt_a_py, opt_a_en, opt_b_zh, opt_b_py, opt_b_en, opt_c_zh, opt_c_py, opt_c_en, opt_d_zh, opt_d_py, opt_d_en, answer, explanation_zh, explanation_en) VALUES
('Mathematics', 'Geometry and Algebra', 'Medium', '一个圆的半径是 7cm，它的周长是多少？(使用 π ≈ 22/7)', 'Yīgè yuán de bànjìng shì 7cm, tā de zhōucháng shì duōshǎo? (shǐyòng π ≈ 22/7)', 'What is the circumference of a circle with radius 7cm? (Use π ≈ 22/7)', '22 cm', '22 cm', '22 cm', '44 cm', '44 cm', '44 cm', '66 cm', '66 cm', '66 cm', '88 cm', '88 cm', '88 cm', 'B', '周长 = 2πr = 2 × (22/7) × 7 = 44 cm', 'Circumference = 2πr = 2 × (22/7) × 7 = 44 cm');

-- Hard Geometry and Algebra (3 needed)
INSERT INTO question_bank (subject, topic, difficulty, question_zh, question_py, question_en, opt_a_zh, opt_a_py, opt_a_en, opt_b_zh, opt_b_py, opt_b_en, opt_c_zh, opt_c_py, opt_c_en, opt_d_zh, opt_d_py, opt_d_en, answer, explanation_zh, explanation_en) VALUES
('Mathematics', 'Geometry and Algebra', 'Hard', '在三角形ABC中，AB = 6, BC = 8, AC = 10。这个三角形的面积是多少？', 'Zài sānjiǎoxíng ABC zhōng, AB = 6, BC = 8, AC = 10. Zhège sānjiǎoxíng de miànjī shì duōshǎo?', 'In triangle ABC, AB = 6, BC = 8, AC = 10. What is the area of this triangle?', '24', 'èrshísì', '24', '30', 'sānshí', '30', '40', 'sìshí', '40', '48', 'sìshíbā', '48', 'A', '6² + 8² = 36 + 64 = 100 = 10²，是直角三角形。面积 = (6 × 8) / 2 = 24', '6² + 8² = 36 + 64 = 100 = 10², it is a right triangle. Area = (6 × 8) / 2 = 24');

-- ============================================================================
-- CHEMISTRY - Properties and Reactions (Need: 17 total | Easy: 6, Medium: 9, Hard: 4)
-- ============================================================================

-- Easy Properties and Reactions (6 needed)
INSERT INTO question_bank (subject, topic, difficulty, question_zh, question_py, question_en, opt_a_zh, opt_a_py, opt_a_en, opt_b_zh, opt_b_py, opt_b_en, opt_c_zh, opt_c_py, opt_c_en, opt_d_zh, opt_d_py, opt_d_en, answer, explanation_zh, explanation_en) VALUES
('Chemistry', 'Properties and Reactions', 'Easy', '水的化学式是什么？', 'Shuǐ de huàxué shì shì shénme?', 'What is the chemical formula of water?', 'H₂O', 'H₂O', 'H₂O', 'H₂O₂', 'H₂O₂', 'H₂O₂', 'HO', 'HO', 'HO', 'H₃O', 'H₃O', 'H₃O', 'A', '水是由两个氢原子和一个氧原子组成，化学式为 H₂O', 'Water consists of two hydrogen atoms and one oxygen atom, chemical formula H₂O');

-- Medium Properties and Reactions (9 needed)
INSERT INTO question_bank (subject, topic, difficulty, question_zh, question_py, question_en, opt_a_zh, opt_a_py, opt_a_en, opt_b_zh, opt_b_py, opt_b_en, opt_c_zh, opt_c_py, opt_c_en, opt_d_zh, opt_d_py, opt_d_en, answer, explanation_zh, explanation_en) VALUES
('Chemistry', 'Properties and Reactions', 'Medium', '下列哪个是放热反应？', 'Xiàliè nǎge shì fàngré fǎnyìng?', 'Which of the following is an exothermic reaction?', '光合作用', 'Guānghé zuòyòng', 'Photosynthesis', '燃烧', 'Ránshāo', 'Combustion', '电解水', 'Diànjiě shuǐ', 'Electrolysis of water', '蒸发', 'Zhēngfā', 'Evaporation', 'B', '燃烧是典型的放热反应，释放热量和光', 'Combustion is a typical exothermic reaction, releasing heat and light');

-- Hard Properties and Reactions (4 needed)
INSERT INTO question_bank (subject, topic, difficulty, question_zh, question_py, question_en, opt_a_zh, opt_a_py, opt_a_en, opt_b_zh, opt_b_py, opt_b_en, opt_c_zh, opt_c_py, opt_c_en, opt_d_zh, opt_d_py, opt_d_en, answer, explanation_zh, explanation_en) VALUES
('Chemistry', 'Properties and Reactions', 'Hard', '在标准状态下，1摩尔理想气体的体积约为多少升？', 'Zài biāozhǔn zhuàngtài xià, 1 mó'ěr lǐxiǎng qìtǐ de tǐjī yuē wèi duōshǎo shēng?', 'Under standard conditions, what is the volume of 1 mole of ideal gas in liters?', '11.2 L', '11.2 L', '11.2 L', '22.4 L', '22.4 L', '22.4 L', '33.6 L', '33.6 L', '33.6 L', '44.8 L', '44.8 L', '44.8 L', 'B', '标准状态下（0°C，101.325 kPa），1摩尔理想气体的体积为 22.4 L', 'Under standard conditions (0°C, 101.325 kPa), 1 mole of ideal gas has a volume of 22.4 L');

-- ============================================================================
-- PHYSICS - Mechanics (Need: 17 total | Easy: 6, Medium: 9, Hard: 4)
-- ============================================================================

-- Easy Mechanics (6 needed)
INSERT INTO question_bank (subject, topic, difficulty, question_zh, question_py, question_en, opt_a_zh, opt_a_py, opt_a_en, opt_b_zh, opt_b_py, opt_b_en, opt_c_zh, opt_c_py, opt_c_en, opt_d_zh, opt_d_py, opt_d_en, answer, explanation_zh, explanation_en) VALUES
('Physics', 'Mechanics', 'Easy', '速度的单位是什么？', 'Sùdù de dānwèi shì shénme?', 'What is the unit of velocity?', 'm/s', 'm/s', 'm/s', 'm', 'm', 'm', 's', 's', 's', 'm²', 'm²', 'm²', 'A', '速度 = 距离 / 时间，单位是米每秒 (m/s)', 'Velocity = distance / time, unit is meters per second (m/s)');

-- Medium Mechanics (9 needed)
INSERT INTO question_bank (subject, topic, difficulty, question_zh, question_py, question_en, opt_a_zh, opt_a_py, opt_a_en, opt_b_zh, opt_b_py, opt_b_en, opt_c_zh, opt_c_py, opt_c_en, opt_d_zh, opt_d_py, opt_d_en, answer, explanation_zh, explanation_en) VALUES
('Physics', 'Mechanics', 'Medium', '一个物体从静止开始以 2 m/s² 的加速度运动，5秒后它的速度是多少？', 'Yīgè wùtǐ cóng jìngzhǐ kāishǐ yǐ 2 m/s² de jiāsùdù yùndòng, 5 miǎo hòu tā de sùdù shì duōshǎo?', 'An object starts from rest with acceleration 2 m/s². What is its velocity after 5 seconds?', '5 m/s', '5 m/s', '5 m/s', '10 m/s', '10 m/s', '10 m/s', '15 m/s', '15 m/s', '15 m/s', '20 m/s', '20 m/s', '20 m/s', 'B', 'v = u + at = 0 + 2(5) = 10 m/s', 'v = u + at = 0 + 2(5) = 10 m/s');

-- Hard Mechanics (4 needed)
INSERT INTO question_bank (subject, topic, difficulty, question_zh, question_py, question_en, opt_a_zh, opt_a_py, opt_a_en, opt_b_zh, opt_b_py, opt_b_en, opt_c_zh, opt_c_py, opt_c_en, opt_d_zh, opt_d_py, opt_d_en, answer, explanation_zh, explanation_en) VALUES
('Physics', 'Mechanics', 'Hard', '一个质量为 2kg 的物体在水平面上受到 10N 的力，摩擦系数为 0.2，它的加速度是多少？(g = 10 m/s²)', 'Yīgè zhìliàng wèi 2kg de wùtǐ zài shuǐpíng miàn shàng shòudào 10N de lì, mócā xìshù wèi 0.2, tā de jiāsùdù shì duōshǎo? (g = 10 m/s²)', 'A 2kg object on a horizontal surface is subjected to a 10N force. The friction coefficient is 0.2. What is its acceleration? (g = 10 m/s²)', '1 m/s²', '1 m/s²', '1 m/s²', '2 m/s²', '2 m/s²', '2 m/s²', '3 m/s²', '3 m/s²', '3 m/s²', '5 m/s²', '5 m/s²', '5 m/s²', 'C', '摩擦力 f = μmg = 0.2 × 2 × 10 = 4N；净力 F_net = 10 - 4 = 6N；加速度 a = F_net/m = 6/2 = 3 m/s²', 'Friction f = μmg = 0.2 × 2 × 10 = 4N; Net force F_net = 10 - 4 = 6N; Acceleration a = F_net/m = 6/2 = 3 m/s²');

-- ============================================================================
-- NOTE: This is just a SAMPLE. You need to add MORE questions to meet the
-- minimum requirements for each topic/difficulty combination!
--
-- For a complete exam (48 questions), you need to populate ALL topics with
-- sufficient questions in each difficulty level.
--
-- Refer to EXAM_FETCHING_GUIDE.md for full distribution requirements.
-- ============================================================================
