-- Seed: Expanded Curriculum — All Subjects, All Grade Levels
-- Covers Math (K,1,3,4,5), ELA (K,1,2,3,4,5), Science (K,1,2,3,4,5), Social Studies (K,1,2,3,4,5)
-- Grade 2 Math is already covered in S1__grade2_math_skills.sql
-- All inserts use ON CONFLICT (id) DO NOTHING for idempotency.

-- ══════════════════════════════════════════════════════════════════
-- MATH
-- ══════════════════════════════════════════════════════════════════

-- ─── MATH — Grade K ──────────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-K-count-to-10',
 'math', 'K',
 'Count to 10',
 'Count to 10 by ones, recognizing number names and the count sequence.',
 ARRAY['CCSS.MATH.CONTENT.K.CC.A.1'],
 ARRAY[]::TEXT[], 1, 10),

('math-K-count-to-20',
 'math', 'K',
 'Count to 20',
 'Count forward to 20 beginning from any number less than 20.',
 ARRAY['CCSS.MATH.CONTENT.K.CC.A.2'],
 ARRAY['math-K-count-to-10'], 2, 10),

('math-K-compare-numbers',
 'math', 'K',
 'Compare numbers within 10',
 'Identify whether the number of objects in one group is greater than, less than, or equal to another group.',
 ARRAY['CCSS.MATH.CONTENT.K.CC.C.6', 'CCSS.MATH.CONTENT.K.CC.C.7'],
 ARRAY['math-K-count-to-10'], 3, 10),

('math-K-add-within-5',
 'math', 'K',
 'Add within 5',
 'Represent addition with objects, fingers, mental images, and equations within 5.',
 ARRAY['CCSS.MATH.CONTENT.K.OA.A.1', 'CCSS.MATH.CONTENT.K.OA.A.2', 'CCSS.MATH.CONTENT.K.OA.A.5'],
 ARRAY['math-K-count-to-10'], 4, 10),

('math-K-subtract-within-5',
 'math', 'K',
 'Subtract within 5',
 'Represent subtraction with objects, fingers, mental images, and equations within 5.',
 ARRAY['CCSS.MATH.CONTENT.K.OA.A.1', 'CCSS.MATH.CONTENT.K.OA.A.2', 'CCSS.MATH.CONTENT.K.OA.A.5'],
 ARRAY['math-K-add-within-5'], 5, 10),

('math-K-shapes-2d',
 'math', 'K',
 'Identify 2D shapes',
 'Correctly name and describe two-dimensional shapes (squares, circles, triangles, rectangles, hexagons).',
 ARRAY['CCSS.MATH.CONTENT.K.G.A.2', 'CCSS.MATH.CONTENT.K.G.B.4'],
 ARRAY[]::TEXT[], 6, 10),

('math-K-positional-words',
 'math', 'K',
 'Positional words',
 'Describe the position of objects using above, below, beside, in front of, behind, and next to.',
 ARRAY['CCSS.MATH.CONTENT.K.G.A.1'],
 ARRAY['math-K-shapes-2d'], 7, 10)

ON CONFLICT (id) DO NOTHING;

-- ─── MATH — Grade 1 ──────────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-1-add-within-10',
 'math', '1',
 'Add within 10',
 'Use strategies such as counting on, making ten, and decomposing to add within 10.',
 ARRAY['CCSS.MATH.CONTENT.1.OA.C.6'],
 ARRAY[]::TEXT[], 1, 15),

('math-1-subtract-within-10',
 'math', '1',
 'Subtract within 10',
 'Subtract within 10, understanding subtraction as an unknown-addend problem.',
 ARRAY['CCSS.MATH.CONTENT.1.OA.C.6'],
 ARRAY['math-1-add-within-10'], 2, 15),

('math-1-add-within-20',
 'math', '1',
 'Add within 20',
 'Add within 20, demonstrating fluency for addition within 10.',
 ARRAY['CCSS.MATH.CONTENT.1.OA.C.6'],
 ARRAY['math-1-add-within-10'], 3, 15),

('math-1-subtract-within-20',
 'math', '1',
 'Subtract within 20',
 'Subtract within 20, demonstrating fluency for subtraction within 10.',
 ARRAY['CCSS.MATH.CONTENT.1.OA.C.6'],
 ARRAY['math-1-subtract-within-10', 'math-1-add-within-20'], 4, 15),

('math-1-place-value-tens',
 'math', '1',
 'Place value: tens and ones',
 'Understand that the two digits of a two-digit number represent amounts of tens and ones.',
 ARRAY['CCSS.MATH.CONTENT.1.NBT.B.2'],
 ARRAY['math-1-add-within-20'], 5, 15),

('math-1-compare-2digit',
 'math', '1',
 'Compare two-digit numbers',
 'Compare two two-digit numbers based on meanings of the tens and ones digits using >, =, and < symbols.',
 ARRAY['CCSS.MATH.CONTENT.1.NBT.B.3'],
 ARRAY['math-1-place-value-tens'], 6, 10),

('math-1-mental-add-10',
 'math', '1',
 'Mentally add 10 to a number',
 'Mentally find 10 more or 10 less than any two-digit number without counting.',
 ARRAY['CCSS.MATH.CONTENT.1.NBT.C.5'],
 ARRAY['math-1-place-value-tens'], 7, 10),

('math-1-tell-time-hour',
 'math', '1',
 'Tell time to the hour and half-hour',
 'Tell and write time in hours and half-hours using both analog and digital clocks.',
 ARRAY['CCSS.MATH.CONTENT.1.MD.B.3'],
 ARRAY[]::TEXT[], 8, 15),

('math-1-coins-values',
 'math', '1',
 'Identify coin values',
 'Identify pennies, nickels, dimes, and quarters and know their values — an early, non-CCSS introduction ahead of the formal money standard at Grade 2 (2.MD.C.8).',
 ARRAY[]::TEXT[],
 ARRAY['math-1-add-within-20'], 9, 15),

('math-1-shapes-2d-3d',
 'math', '1',
 'Identify 2D and 3D shapes',
 'Distinguish between defining attributes (e.g. triangles are closed and three-sided) and non-defining attributes (e.g. color, orientation) of 2D and 3D shapes.',
 ARRAY['CCSS.MATH.CONTENT.1.G.A.1'],
 ARRAY[]::TEXT[], 10, 10),

('math-1-partition-shapes',
 'math', '1',
 'Partition shapes into halves and quarters',
 'Partition circles and rectangles into two and four equal shares; describe the shares using the words halves, fourths, and quarters.',
 ARRAY['CCSS.MATH.CONTENT.1.G.A.3'],
 ARRAY['math-1-shapes-2d-3d'], 11, 10),

('math-1-measure-length',
 'math', '1',
 'Measure and compare lengths',
 'Order three objects by length and indirectly compare their lengths; express the length of an object as a whole number of same-size length units laid end to end.',
 ARRAY['CCSS.MATH.CONTENT.1.MD.A.1', 'CCSS.MATH.CONTENT.1.MD.A.2'],
 ARRAY[]::TEXT[], 12, 15),

('math-1-represent-data',
 'math', '1',
 'Organize and interpret data',
 'Organize, represent, and interpret data with up to three categories; ask and answer questions about the total number of data points and how many are in each category.',
 ARRAY['CCSS.MATH.CONTENT.1.MD.C.4'],
 ARRAY[]::TEXT[], 13, 15),

('math-1-count-to-120',
 'math', '1',
 'Count to 120',
 'Count to 120, starting at any number; read and write numerals and represent a number of objects with a written numeral.',
 ARRAY['CCSS.MATH.CONTENT.1.NBT.A.1'],
 ARRAY[]::TEXT[], 14, 10),

('math-1-add-within-100',
 'math', '1',
 'Add within 100',
 'Add a two-digit number and a one-digit number, and add two two-digit numbers, using concrete models and strategies based on place value.',
 ARRAY['CCSS.MATH.CONTENT.1.NBT.C.4'],
 ARRAY['math-1-place-value-tens'], 15, 15),

('math-1-word-problems',
 'math', '1',
 'Addition and subtraction word problems',
 'Use addition and subtraction within 20 to solve word problems involving adding to, taking from, putting together, taking apart, and comparing, with unknowns in all positions.',
 ARRAY['CCSS.MATH.CONTENT.1.OA.A.1'],
 ARRAY['math-1-add-within-20', 'math-1-subtract-within-20'], 16, 15),

('math-1-equal-sign',
 'math', '1',
 'Understand the equal sign',
 'Determine if equations involving addition and subtraction are true or false; understand the equal sign as meaning "the same amount as," not just "the answer comes next."',
 ARRAY['CCSS.MATH.CONTENT.1.OA.D.7'],
 ARRAY['math-1-add-within-20'], 17, 10)

ON CONFLICT (id) DO NOTHING;

-- ─── MATH — Grade 3 ──────────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-3-multiply-facts',
 'math', '3',
 'Multiplication facts (0–10)',
 'Know from memory all products of two one-digit numbers.',
 ARRAY['CCSS.MATH.CONTENT.3.OA.C.7'],
 ARRAY[]::TEXT[], 1, 20),

('math-3-divide-facts',
 'math', '3',
 'Division facts (related to multiplication)',
 'Know from memory all quotients of two one-digit numbers by applying the relationship between multiplication and division.',
 ARRAY['CCSS.MATH.CONTENT.3.OA.C.7'],
 ARRAY['math-3-multiply-facts'], 2, 20),

('math-3-fractions-unit',
 'math', '3',
 'Understand unit fractions',
 'Understand a fraction 1/b as the quantity formed by 1 part when a whole is partitioned into b equal parts.',
 ARRAY['CCSS.MATH.CONTENT.3.NF.A.1'],
 ARRAY[]::TEXT[], 3, 15),

('math-3-fractions-compare',
 'math', '3',
 'Compare fractions with same numerator or denominator',
 'Compare two fractions with the same numerator or the same denominator using >, =, and < symbols.',
 ARRAY['CCSS.MATH.CONTENT.3.NF.A.3'],
 ARRAY['math-3-fractions-unit'], 4, 15),

('math-3-area',
 'math', '3',
 'Understand area',
 'Measure areas by counting unit squares and relate area to multiplication and addition.',
 ARRAY['CCSS.MATH.CONTENT.3.MD.C.5', 'CCSS.MATH.CONTENT.3.MD.C.6', 'CCSS.MATH.CONTENT.3.MD.C.7'],
 ARRAY['math-3-multiply-facts'], 5, 15),

('math-3-perimeter',
 'math', '3',
 'Find perimeter of shapes',
 'Solve real-world and mathematical problems involving perimeters of polygons.',
 ARRAY['CCSS.MATH.CONTENT.3.MD.D.8'],
 ARRAY['math-3-area'], 6, 15),

('math-3-round-numbers',
 'math', '3',
 'Round to nearest 10 and 100',
 'Use place value understanding to round whole numbers to the nearest 10 or 100.',
 ARRAY['CCSS.MATH.CONTENT.3.NBT.A.1'],
 ARRAY[]::TEXT[], 7, 10),

('math-3-multiply-multiples-10',
 'math', '3',
 'Multiply one-digit numbers by multiples of 10',
 'Multiply one-digit whole numbers by multiples of 10 (6 × 70, 8 × 40) using place value strategies.',
 ARRAY['CCSS.MATH.CONTENT.3.NBT.A.3'],
 ARRAY['math-3-multiply-facts', 'math-3-round-numbers'], 8, 15),

('math-3-tell-time-minute',
 'math', '3',
 'Tell time to the nearest minute',
 'Tell and write time to the nearest minute and measure time intervals in minutes.',
 ARRAY['CCSS.MATH.CONTENT.3.MD.A.1'],
 ARRAY[]::TEXT[], 9, 10)

ON CONFLICT (id) DO NOTHING;

-- ─── MATH — Grade 4 ──────────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-4-multiply-multidigit',
 'math', '4',
 'Multiply multi-digit numbers',
 'Multiply a whole number of up to four digits by a one-digit whole number and multiply two two-digit numbers.',
 ARRAY['CCSS.MATH.CONTENT.4.NBT.B.5'],
 ARRAY[]::TEXT[], 1, 20),

('math-4-divide-multidigit',
 'math', '4',
 'Divide multi-digit numbers',
 'Find whole-number quotients and remainders with up to four-digit dividends and one-digit divisors.',
 ARRAY['CCSS.MATH.CONTENT.4.NBT.B.6'],
 ARRAY['math-4-multiply-multidigit'], 2, 20),

('math-4-fractions-equivalent',
 'math', '4',
 'Generate equivalent fractions',
 'Explain why a fraction a/b is equivalent to a fraction (n×a)/(n×b) using visual models.',
 ARRAY['CCSS.MATH.CONTENT.4.NF.A.1'],
 ARRAY[]::TEXT[], 3, 15),

('math-4-fractions-add-sub',
 'math', '4',
 'Add and subtract fractions with like denominators',
 'Understand addition and subtraction of fractions as joining and separating parts referring to the same whole.',
 ARRAY['CCSS.MATH.CONTENT.4.NF.B.3'],
 ARRAY['math-4-fractions-equivalent'], 4, 15),

('math-4-decimals-intro',
 'math', '4',
 'Understand decimals to hundredths',
 'Express a fraction with denominator 10 or 100 as a decimal, and compare decimal fractions.',
 ARRAY['CCSS.MATH.CONTENT.4.NF.C.6', 'CCSS.MATH.CONTENT.4.NF.C.7'],
 ARRAY['math-4-fractions-equivalent'], 5, 15),

('math-4-angles',
 'math', '4',
 'Measure and draw angles',
 'Recognize angles as geometric shapes and measure angles in whole-number degrees using a protractor.',
 ARRAY['CCSS.MATH.CONTENT.4.MD.C.5', 'CCSS.MATH.CONTENT.4.MD.C.6'],
 ARRAY[]::TEXT[], 6, 15),

('math-4-factors-multiples',
 'math', '4',
 'Factors and multiples',
 'Find all factor pairs for a whole number in the range 1–100; determine if a number is prime or composite.',
 ARRAY['CCSS.MATH.CONTENT.4.OA.B.4'],
 ARRAY['math-4-multiply-multidigit'], 7, 15),

('math-4-lines-shapes',
 'math', '4',
 'Lines, angles, and shapes',
 'Draw and identify points, lines, line segments, rays, angles, and perpendicular and parallel lines.',
 ARRAY['CCSS.MATH.CONTENT.4.G.A.1', 'CCSS.MATH.CONTENT.4.G.A.2'],
 ARRAY['math-4-angles'], 8, 10),

('math-4-round-compare',
 'math', '4',
 'Round and compare multi-digit numbers',
 'Use place value understanding to round multi-digit whole numbers to any place, and compare two multi-digit numbers using >, =, and < symbols.',
 ARRAY['CCSS.MATH.CONTENT.4.NBT.A.2', 'CCSS.MATH.CONTENT.4.NBT.A.3'],
 ARRAY[]::TEXT[], 9, 15),

('math-4-area-perimeter',
 'math', '4',
 'Area and perimeter',
 'Apply the area and perimeter formulas for rectangles in real-world and mathematical problems.',
 ARRAY['CCSS.MATH.CONTENT.4.MD.A.3'],
 ARRAY['math-4-multiply-multidigit'], 10, 15),

('math-4-patterns',
 'math', '4',
 'Number and shape patterns',
 'Generate a number or shape pattern that follows a given rule; identify features of the pattern not explicit in the rule itself.',
 ARRAY['CCSS.MATH.CONTENT.4.OA.C.5'],
 ARRAY[]::TEXT[], 11, 15),

('math-4-measurement-units',
 'math', '4',
 'Convert measurement units',
 'Know relative sizes of measurement units within a system (ft/in, kg/g, hr/min) and convert among them within a single system of measurement.',
 ARRAY['CCSS.MATH.CONTENT.4.MD.A.1', 'CCSS.MATH.CONTENT.4.MD.A.2'],
 ARRAY[]::TEXT[], 12, 15),

('math-4-add-subtract-multidigit',
 'math', '4',
 'Add and subtract multi-digit numbers',
 'Fluently add and subtract multi-digit whole numbers using the standard algorithm.',
 ARRAY['CCSS.MATH.CONTENT.4.NBT.B.4'],
 ARRAY[]::TEXT[], 13, 15),

('math-4-multiplicative-comparison',
 'math', '4',
 'Multiplicative comparison word problems',
 'Interpret and solve multiplicative comparison word problems (e.g. "3 times as many"), distinguishing them from additive comparison.',
 ARRAY['CCSS.MATH.CONTENT.4.OA.A.1', 'CCSS.MATH.CONTENT.4.OA.A.2'],
 ARRAY['math-4-multiply-multidigit'], 14, 15),

('math-4-fractions-multiply-whole',
 'math', '4',
 'Multiply a fraction by a whole number',
 'Understand a fraction a/b as a multiple of 1/b, and use this to multiply a fraction by a whole number.',
 ARRAY['CCSS.MATH.CONTENT.4.NF.B.4'],
 ARRAY['math-4-fractions-equivalent'], 15, 15),

('math-4-symmetry',
 'math', '4',
 'Line symmetry',
 'Recognize a line of symmetry for a two-dimensional figure as a line across which the figure can be folded so both halves match exactly; identify lines of symmetry.',
 ARRAY['CCSS.MATH.CONTENT.4.G.A.3'],
 ARRAY['math-4-lines-shapes'], 16, 10)

ON CONFLICT (id) DO NOTHING;

-- ─── MATH — Grade 5 ──────────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('math-5-fractions-multiply',
 'math', '5',
 'Multiply fractions',
 'Apply and extend understanding of multiplication to multiply a fraction or whole number by a fraction.',
 ARRAY['CCSS.MATH.CONTENT.5.NF.B.4'],
 ARRAY[]::TEXT[], 1, 20),

('math-5-fractions-divide',
 'math', '5',
 'Divide fractions',
 'Apply and extend understanding of division to divide unit fractions by whole numbers and whole numbers by unit fractions.',
 ARRAY['CCSS.MATH.CONTENT.5.NF.B.7'],
 ARRAY['math-5-fractions-multiply'], 2, 20),

('math-5-decimals-operations',
 'math', '5',
 'Operations with decimals',
 'Add, subtract, multiply, and divide decimals to hundredths using concrete models or drawings and place value strategies.',
 ARRAY['CCSS.MATH.CONTENT.5.NBT.B.7'],
 ARRAY[]::TEXT[], 3, 20),

('math-5-volume',
 'math', '5',
 'Understand and measure volume',
 'Find the volume of a box with length × width × height or with the area of its base × height, find a missing edge, and add the volumes of two boxes.',
 ARRAY['CCSS.MATH.CONTENT.5.MD.C.3', 'CCSS.MATH.CONTENT.5.MD.C.4', 'CCSS.MATH.CONTENT.5.MD.C.5'],
 ARRAY[]::TEXT[], 4, 15),

('math-5-coordinate-plane',
 'math', '5',
 'Graph on the coordinate plane',
 'Use a pair of perpendicular number lines (axes) to define a coordinate system and graph points in the first quadrant.',
 ARRAY['CCSS.MATH.CONTENT.5.G.A.1', 'CCSS.MATH.CONTENT.5.G.A.2'],
 ARRAY[]::TEXT[], 5, 15),

('math-5-patterns',
 'math', '5',
 'Patterns and relationships',
 'Generate two numerical patterns using two given rules and identify relationships between corresponding terms.',
 ARRAY['CCSS.MATH.CONTENT.5.OA.B.3'],
 ARRAY['math-5-coordinate-plane'], 6, 15),

('math-5-order-operations',
 'math', '5',
 'Order of operations',
 'Use parentheses, brackets, or braces in numerical expressions and evaluate expressions with these symbols.',
 ARRAY['CCSS.MATH.CONTENT.5.OA.A.1'],
 ARRAY['math-5-decimals-operations'], 7, 15)

ON CONFLICT (id) DO NOTHING;


-- ══════════════════════════════════════════════════════════════════
-- ELA
-- ══════════════════════════════════════════════════════════════════

-- ─── ELA — Grade K ───────────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-K-letter-recognition',
 'ela', 'K',
 'Recognize uppercase and lowercase letters',
 'Recognize and name all upper- and lowercase letters of the alphabet.',
 ARRAY['CCSS.ELA-LITERACY.RF.K.1.D'],
 ARRAY[]::TEXT[], 1, 15),

('ela-K-phonemic-awareness',
 'ela', 'K',
 'Phonemic awareness',
 'Demonstrate understanding of spoken words, syllables, and sounds (phonemes).',
 ARRAY['CCSS.ELA-LITERACY.RF.K.2'],
 ARRAY['ela-K-letter-recognition'], 2, 15),

('ela-K-sight-words',
 'ela', 'K',
 'Kindergarten sight words',
 'Read common high-frequency words by sight (e.g., the, of, to, you, she, my, is, are, do, does).',
 ARRAY['CCSS.ELA-LITERACY.RF.K.3.C'],
 ARRAY['ela-K-letter-recognition'], 3, 15),

('ela-K-rhyming',
 'ela', 'K',
 'Recognize and produce rhyming words',
 'Recognize and produce rhyming words as part of phonological awareness.',
 ARRAY['CCSS.ELA-LITERACY.RF.K.2.A'],
 ARRAY['ela-K-phonemic-awareness'], 4, 10),

('ela-K-print-concepts',
 'ela', 'K',
 'Basic print concepts',
 'Demonstrate understanding of the organization and basic features of print including left-to-right directionality.',
 ARRAY['CCSS.ELA-LITERACY.RF.K.1'],
 ARRAY[]::TEXT[], 5, 10)

ON CONFLICT (id) DO NOTHING;

-- ─── ELA — Grade 1 ───────────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-1-phonics-short-vowels',
 'ela', '1',
 'Phonics: short vowel sounds',
 'Decode regularly spelled one-syllable words with short vowel sounds.',
 ARRAY['CCSS.ELA-LITERACY.RF.1.3.B'],
 ARRAY[]::TEXT[], 1, 15),

('ela-1-phonics-long-vowels',
 'ela', '1',
 'Phonics: long vowel sounds',
 'Decode regularly spelled one-syllable words with long vowel sounds, including silent-e patterns.',
 ARRAY['CCSS.ELA-LITERACY.RF.1.3.C'],
 ARRAY['ela-1-phonics-short-vowels'], 2, 15),

('ela-1-sight-words',
 'ela', '1',
 'Grade 1 sight words',
 'Read with sufficient accuracy and fluency to support comprehension; read grade-level high-frequency words.',
 ARRAY['CCSS.ELA-LITERACY.RF.1.3.G'],
 ARRAY[]::TEXT[], 3, 15),

('ela-1-main-idea',
 'ela', '1',
 'Identify main topic and key details',
 'Identify the main topic and retell key details of a text.',
 ARRAY['CCSS.ELA-LITERACY.RI.1.2'],
 ARRAY[]::TEXT[], 4, 15),

('ela-1-sentence-structure',
 'ela', '1',
 'Sentence structure basics',
 'Produce and expand complete simple and compound declarative, interrogative, imperative, and exclamatory sentences.',
 ARRAY['CCSS.ELA-LITERACY.L.1.1.J'],
 ARRAY[]::TEXT[], 5, 15),

('ela-1-capitalization',
 'ela', '1',
 'Capitalization rules',
 'Capitalize dates and names of people and use end punctuation for sentences.',
 ARRAY['CCSS.ELA-LITERACY.L.1.2.A', 'CCSS.ELA-LITERACY.L.1.2.B'],
 ARRAY['ela-1-sentence-structure'], 6, 10)

ON CONFLICT (id) DO NOTHING;

-- ─── ELA — Grade 2 ───────────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-2-compound-words',
 'ela', '2',
 'Compound words',
 'Determine the meaning of compound words using knowledge of the component words.',
 ARRAY['CCSS.ELA-LITERACY.L.2.4.D'],
 ARRAY[]::TEXT[], 1, 10),

('ela-2-prefixes-suffixes',
 'ela', '2',
 'Prefixes and suffixes',
 'Determine the meaning of new words by using knowledge of common prefixes (un-, re-, pre-) and suffixes (-ful, -less, -tion).',
 ARRAY['CCSS.ELA-LITERACY.L.2.4.B'],
 ARRAY['ela-2-compound-words'], 2, 15),

('ela-2-reading-details',
 'ela', '2',
 'Ask and answer questions about key details',
 'Ask and answer such questions as who, what, where, when, why, and how to demonstrate understanding of details in a text.',
 ARRAY['CCSS.ELA-LITERACY.RL.2.1', 'CCSS.ELA-LITERACY.RI.2.1'],
 ARRAY[]::TEXT[], 3, 15),

('ela-2-parts-of-speech',
 'ela', '2',
 'Nouns, verbs, and adjectives',
 'Use collective nouns, irregular plural nouns, reflexive pronouns, and adjectives in reading and writing.',
 ARRAY['CCSS.ELA-LITERACY.L.2.1.A', 'CCSS.ELA-LITERACY.L.2.1.B'],
 ARRAY[]::TEXT[], 4, 15),

('ela-2-punctuation',
 'ela', '2',
 'Punctuation: commas and apostrophes',
 'Use commas in greetings and closings of letters and apostrophes to form contractions and possessives.',
 ARRAY['CCSS.ELA-LITERACY.L.2.2.B', 'CCSS.ELA-LITERACY.L.2.2.C'],
 ARRAY['ela-2-parts-of-speech'], 5, 10),

('ela-2-context-clues',
 'ela', '2',
 'Use context clues to determine word meaning',
 'Use sentence-level context as a clue to the meaning of a word or phrase.',
 ARRAY['CCSS.ELA-LITERACY.L.2.4.A'],
 ARRAY['ela-2-reading-details'], 6, 15)

ON CONFLICT (id) DO NOTHING;

-- ─── ELA — Grade 3 ───────────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-3-context-clues-adv',
 'ela', '3',
 'Context clues (advanced)',
 'Determine the meaning of general academic and domain-specific words in a text relevant to Grade 3.',
 ARRAY['CCSS.ELA-LITERACY.L.3.4', 'CCSS.ELA-LITERACY.L.3.4.A'],
 ARRAY[]::TEXT[], 1, 15),

('ela-3-figurative-language',
 'ela', '3',
 'Figurative language',
 'Distinguish literal from nonliteral language and recognize similes and metaphors in context.',
 ARRAY['CCSS.ELA-LITERACY.L.3.5', 'CCSS.ELA-LITERACY.L.3.5.A'],
 ARRAY['ela-3-context-clues-adv'], 2, 15),

('ela-3-main-idea-details',
 'ela', '3',
 'Main idea and supporting details',
 'Determine the main idea of a text; recount the key details and explain how they support the main idea.',
 ARRAY['CCSS.ELA-LITERACY.RI.3.2'],
 ARRAY[]::TEXT[], 3, 15),

('ela-3-parts-of-speech-adv',
 'ela', '3',
 'Parts of speech (advanced)',
 'Form and use regular and irregular verbs, adjectives, and adverbs; understand their functions in sentences.',
 ARRAY['CCSS.ELA-LITERACY.L.3.1.E', 'CCSS.ELA-LITERACY.L.3.1.G'],
 ARRAY[]::TEXT[], 4, 15),

('ela-3-writing-paragraphs',
 'ela', '3',
 'Write opinion and informative paragraphs',
 'Write opinion pieces and informative/explanatory texts that include an introductory statement, supporting facts, and a concluding statement.',
 ARRAY['CCSS.ELA-LITERACY.W.3.1', 'CCSS.ELA-LITERACY.W.3.2'],
 ARRAY['ela-3-main-idea-details', 'ela-3-parts-of-speech-adv'], 5, 20),

('ela-3-text-connections',
 'ela', '3',
 'Compare and connect texts',
 'Compare and contrast the most important points and key details presented in two texts on the same topic.',
 ARRAY['CCSS.ELA-LITERACY.RI.3.9'],
 ARRAY['ela-3-main-idea-details'], 6, 15)

ON CONFLICT (id) DO NOTHING;

-- ─── ELA — Grade 4 ───────────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-4-text-structure',
 'ela', '4',
 'Identify text structure',
 'Describe the overall structure of events, ideas, or information in a text (chronology, comparison, cause/effect, problem/solution).',
 ARRAY['CCSS.ELA-LITERACY.RI.4.5'],
 ARRAY[]::TEXT[], 1, 15),

('ela-4-point-of-view',
 'ela', '4',
 'Author point of view and purpose',
 'Compare and contrast a firsthand and secondhand account of the same event; identify the author''s point of view.',
 ARRAY['CCSS.ELA-LITERACY.RI.4.6', 'CCSS.ELA-LITERACY.RL.4.6'],
 ARRAY[]::TEXT[], 2, 15),

('ela-4-vocabulary-roots',
 'ela', '4',
 'Greek and Latin roots',
 'Use knowledge of Greek and Latin roots (e.g., tele-, graph-, scrib-) to determine the meaning of unknown words.',
 ARRAY['CCSS.ELA-LITERACY.L.4.4.B'],
 ARRAY[]::TEXT[], 3, 15),

('ela-4-literary-elements',
 'ela', '4',
 'Literary elements: theme and character',
 'Determine a theme of a story, drama, or poem; describe how characters respond or change as the story unfolds.',
 ARRAY['CCSS.ELA-LITERACY.RL.4.2', 'CCSS.ELA-LITERACY.RL.4.3'],
 ARRAY[]::TEXT[], 4, 15),

('ela-4-informational-text',
 'ela', '4',
 'Informational text features',
 'Interpret information presented visually, orally, or quantitatively (charts, graphs, diagrams) and explain how it contributes to the text.',
 ARRAY['CCSS.ELA-LITERACY.RI.4.7'],
 ARRAY['ela-4-text-structure'], 5, 15),

('ela-4-compare-texts',
 'ela', '4',
 'Compare multiple texts',
 'Integrate information from two texts on the same topic to write or speak about the subject knowledgeably.',
 ARRAY['CCSS.ELA-LITERACY.RI.4.9'],
 ARRAY['ela-4-informational-text'], 6, 15)

ON CONFLICT (id) DO NOTHING;

-- ─── ELA — Grade 5 ───────────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ela-5-theme',
 'ela', '5',
 'Determine theme of a story',
 'Determine a theme of a story, drama, or poem from details in the text; summarize the text.',
 ARRAY['CCSS.ELA-LITERACY.RL.5.2'],
 ARRAY[]::TEXT[], 1, 15),

('ela-5-inference',
 'ela', '5',
 'Make inferences and cite evidence',
 'Quote accurately from a text and explain what the text says explicitly and what is inferred.',
 ARRAY['CCSS.ELA-LITERACY.RL.5.1', 'CCSS.ELA-LITERACY.RI.5.1'],
 ARRAY['ela-5-theme'], 2, 15),

('ela-5-compare-contrast',
 'ela', '5',
 'Compare and contrast literary elements',
 'Compare and contrast stories in the same genre on their approaches to similar themes and topics.',
 ARRAY['CCSS.ELA-LITERACY.RL.5.9'],
 ARRAY['ela-5-theme'], 3, 15),

('ela-5-author-purpose',
 'ela', '5',
 'Analyze author''s purpose and craft',
 'Explain how an author uses reasons and evidence to support particular points in a text.',
 ARRAY['CCSS.ELA-LITERACY.RI.5.8'],
 ARRAY['ela-5-inference'], 4, 15),

('ela-5-vocabulary-advanced',
 'ela', '5',
 'Advanced vocabulary strategies',
 'Determine the meaning of unfamiliar words using context clues, Greek/Latin affixes and roots, and reference materials.',
 ARRAY['CCSS.ELA-LITERACY.L.5.4'],
 ARRAY[]::TEXT[], 5, 15),

('ela-5-evidence-claims',
 'ela', '5',
 'Write with evidence and claims',
 'Write opinion pieces on topics supporting a point of view with logically ordered reasons and evidence.',
 ARRAY['CCSS.ELA-LITERACY.W.5.1'],
 ARRAY['ela-5-author-purpose', 'ela-5-vocabulary-advanced'], 6, 20)

ON CONFLICT (id) DO NOTHING;


-- ══════════════════════════════════════════════════════════════════
-- SCIENCE
-- ══════════════════════════════════════════════════════════════════

-- ─── SCIENCE — Grade K ───────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('sci-K-living-nonliving',
 'science', 'K',
 'Living vs. non-living things',
 'Distinguish between living and non-living things using observable characteristics such as growth and response to environment.',
 ARRAY['NGSS.K-LS1-1'],
 ARRAY[]::TEXT[], 1, 15),

('sci-K-seasons',
 'science', 'K',
 'Seasons and weather changes',
 'Observe and describe how weather and daylight patterns change across the four seasons.',
 ARRAY['NGSS.K-ESS2-1'],
 ARRAY[]::TEXT[], 2, 15),

('sci-K-plant-parts',
 'science', 'K',
 'Parts of a plant',
 'Identify and describe the basic parts of a plant (root, stem, leaf, flower) and their functions.',
 ARRAY['NGSS.K-LS1-1'],
 ARRAY['sci-K-living-nonliving'], 3, 15),

('sci-K-five-senses',
 'science', 'K',
 'The five senses',
 'Use the five senses (sight, hearing, smell, taste, touch) to observe and describe the world.',
 ARRAY[]::TEXT[],
 ARRAY[]::TEXT[], 4, 10),

('sci-K-weather-basic',
 'science', 'K',
 'Basic weather observation',
 'Observe and record basic weather conditions including sunny, cloudy, rainy, snowy, and windy.',
 ARRAY['NGSS.K-ESS2-1'],
 ARRAY['sci-K-seasons'], 5, 10)

ON CONFLICT (id) DO NOTHING;

-- ─── SCIENCE — Grade 1 ───────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('sci-1-animal-needs',
 'science', '1',
 'What animals need to survive',
 'Understand that all animals need food, water, shelter, and air to live and grow.',
 ARRAY['NGSS.1-LS1-1'],
 ARRAY[]::TEXT[], 1, 15),

('sci-1-plant-growth',
 'science', '1',
 'What plants need to grow',
 'Understand that plants need sunlight, water, air, and nutrients to grow and survive.',
 ARRAY['NGSS.1-LS1-1'],
 ARRAY[]::TEXT[], 2, 15),

('sci-1-weather-patterns',
 'science', '1',
 'Weather patterns over time',
 'Use data to identify and describe patterns in local weather across seasons.',
 ARRAY['NGSS.1-ESS1-2'],
 ARRAY[]::TEXT[], 3, 15),

('sci-1-pushes-pulls',
 'science', '1',
 'Pushes and pulls',
 'Investigate the effects of pushes and pulls on the speed and direction of an object.',
 ARRAY['NGSS.K-PS2-1', 'NGSS.K-PS2-2'],
 ARRAY[]::TEXT[], 4, 15),

('sci-1-sun-moon',
 'science', '1',
 'Sun, moon, and stars',
 'Observe, describe, and predict patterns of the sun, moon, and stars as seen from Earth.',
 ARRAY['NGSS.1-ESS1-1', 'NGSS.1-ESS1-2'],
 ARRAY[]::TEXT[], 5, 15)

ON CONFLICT (id) DO NOTHING;

-- ─── SCIENCE — Grade 2 ───────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('sci-2-habitats',
 'science', '2',
 'Animal habitats',
 'Explain how animals depend on their habitat for the things they need (food, water, shelter, air).',
 ARRAY['NGSS.2-LS4-1'],
 ARRAY[]::TEXT[], 1, 15),

('sci-2-states-of-matter',
 'science', '2',
 'States of matter',
 'Identify and describe solids, liquids, and gases and explore how matter can change from one state to another.',
 ARRAY['NGSS.2-PS1-1', 'NGSS.2-PS1-4'],
 ARRAY[]::TEXT[], 2, 15),

('sci-2-landforms',
 'science', '2',
 'Landforms and bodies of water',
 'Identify major landforms (mountains, valleys, plains, hills) and bodies of water (oceans, lakes, rivers).',
 ARRAY['NGSS.2-ESS2-2'],
 ARRAY[]::TEXT[], 3, 15),

('sci-2-life-cycles',
 'science', '2',
 'Life cycles of plants and animals',
 'Describe the life cycle of plants and common animals such as butterflies, frogs, and chickens.',
 ARRAY['NGSS.2-LS2-1'],
 ARRAY[]::TEXT[], 4, 15),

('sci-2-light-sound',
 'science', '2',
 'Light and sound',
 'Investigate how objects can be seen only when illuminated, and how sound is produced by vibrating objects.',
 ARRAY['NGSS.1-PS4-1', 'NGSS.1-PS4-2'],
 ARRAY['sci-2-states-of-matter'], 5, 15)

ON CONFLICT (id) DO NOTHING;

-- ─── SCIENCE — Grade 3 ───────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('sci-3-ecosystems',
 'science', '3',
 'Ecosystems and environments',
 'Describe how environmental changes affect an organism''s ability to survive and how organisms interact with their environment.',
 ARRAY['NGSS.3-LS4-3', 'NGSS.3-LS4-4'],
 ARRAY[]::TEXT[], 1, 20),

('sci-3-food-chains',
 'science', '3',
 'Food chains and food webs',
 'Construct an argument that animals can survive only in environments that meet their needs, using food chains to show energy flow.',
 ARRAY['NGSS.3-LS2-1'],
 ARRAY['sci-3-ecosystems'], 2, 15),

('sci-3-forces-motion',
 'science', '3',
 'Forces and motion',
 'Plan and conduct investigations to examine how balanced and unbalanced forces affect an object''s motion.',
 ARRAY['NGSS.3-PS2-1', 'NGSS.3-PS2-2'],
 ARRAY[]::TEXT[], 3, 15),

('sci-3-earth-changes',
 'science', '3',
 'Earth''s surface changes',
 'Represent data in tables and graphical displays to describe typical weather conditions expected during a particular season; describe how Earth''s surface can change.',
 ARRAY['NGSS.3-ESS2-1', 'NGSS.3-ESS3-1'],
 ARRAY[]::TEXT[], 4, 15),

('sci-3-life-cycles-adv',
 'science', '3',
 'Life cycles and inherited traits',
 'Analyze and interpret data to provide evidence that plants and animals have traits inherited from parents and variation within a species.',
 ARRAY['NGSS.3-LS3-1', 'NGSS.3-LS3-2'],
 ARRAY[]::TEXT[], 5, 15)

ON CONFLICT (id) DO NOTHING;

-- ─── SCIENCE — Grade 4 ───────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('sci-4-energy-forms',
 'science', '4',
 'Forms of energy',
 'Describe the relationship between the speed of an object and the energy of that object; identify forms of energy including light, heat, sound, and kinetic.',
 ARRAY['NGSS.4-PS3-1', 'NGSS.4-PS3-2'],
 ARRAY[]::TEXT[], 1, 20),

('sci-4-electricity-basics',
 'science', '4',
 'Electricity and circuits',
 'Construct and test a simple series circuit and describe how electricity can be converted to other forms of energy.',
 ARRAY['NGSS.4-PS3-2', 'NGSS.4-PS3-4'],
 ARRAY['sci-4-energy-forms'], 2, 20),

('sci-4-rocks-minerals',
 'science', '4',
 'Rocks and minerals',
 'Identify and classify rocks and minerals by their physical properties; describe how rocks are formed.',
 ARRAY['NGSS.4-ESS1-1', 'NGSS.4-ESS2-2'],
 ARRAY[]::TEXT[], 3, 15),

('sci-4-animal-adaptations',
 'science', '4',
 'Animal adaptations',
 'Describe how structural and behavioral adaptations allow animals to survive and thrive in their habitat.',
 ARRAY['NGSS.4-LS1-1', 'NGSS.4-LS1-2'],
 ARRAY[]::TEXT[], 4, 15),

('sci-4-earth-moon-sun',
 'science', '4',
 'Earth, moon, and sun relationships',
 'Identify the patterns of movement of the sun, moon, and stars; explain how the tilt of Earth''s axis affects seasons.',
 ARRAY['NGSS.4-ESS1-1'],
 ARRAY[]::TEXT[], 5, 15)

ON CONFLICT (id) DO NOTHING;

-- ─── SCIENCE — Grade 5 ───────────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('sci-5-matter-properties',
 'science', '5',
 'Properties of matter',
 'Measure and graph quantities to provide evidence that matter is conserved regardless of the type of change it undergoes.',
 ARRAY['NGSS.5-PS1-2', 'NGSS.5-PS1-4'],
 ARRAY[]::TEXT[], 1, 20),

('sci-5-mixtures-solutions',
 'science', '5',
 'Mixtures and solutions',
 'Develop a model to describe that matter is made of particles too small to be seen; investigate mixtures and solutions.',
 ARRAY['NGSS.5-PS1-1', 'NGSS.5-PS1-3'],
 ARRAY['sci-5-matter-properties'], 2, 20),

('sci-5-solar-system',
 'science', '5',
 'The solar system',
 'Represent data in graphical displays to reveal patterns of daily changes in length and direction of shadows and phases of the moon; describe the solar system.',
 ARRAY['NGSS.5-ESS1-1', 'NGSS.5-ESS1-2'],
 ARRAY[]::TEXT[], 3, 20),

('sci-5-human-body-systems',
 'science', '5',
 'Human body systems',
 'Support an argument that the body systems interact to support the functions of the human body.',
 ARRAY['NGSS.5-LS1-1'],
 ARRAY[]::TEXT[], 4, 20),

('sci-5-ecosystems-adv',
 'science', '5',
 'Ecosystems and food webs (advanced)',
 'Develop a model to describe the movement of matter among producers, consumers, decomposers, and the environment.',
 ARRAY['NGSS.5-LS2-1'],
 ARRAY['sci-5-matter-properties'], 5, 20)

ON CONFLICT (id) DO NOTHING;


-- ══════════════════════════════════════════════════════════════════
-- SOCIAL STUDIES
-- ══════════════════════════════════════════════════════════════════

-- ─── SOCIAL STUDIES — Grade K ────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ss-K-self-family',
 'social_studies', 'K',
 'Self, family, and community',
 'Understand personal identity and describe the roles of family members and their connections to community.',
 ARRAY['NCSS.I.a', 'NCSS.IV.b'],
 ARRAY[]::TEXT[], 1, 15),

('ss-K-rules-responsibilities',
 'social_studies', 'K',
 'Rules and responsibilities',
 'Explain why rules exist, identify classroom and school rules, and describe civic responsibilities.',
 ARRAY['NCSS.VI.a'],
 ARRAY['ss-K-self-family'], 2, 10),

('ss-K-maps-globes-basic',
 'social_studies', 'K',
 'Intro to maps and globes',
 'Identify and use basic features of maps and globes (land, water, compass rose, key/legend).',
 ARRAY['NCSS.III.a'],
 ARRAY[]::TEXT[], 3, 15),

('ss-K-holidays-traditions',
 'social_studies', 'K',
 'Holidays and cultural traditions',
 'Recognize and describe common national and cultural holidays and family traditions.',
 ARRAY['NCSS.I.b', 'NCSS.II.b'],
 ARRAY['ss-K-self-family'], 4, 10)

ON CONFLICT (id) DO NOTHING;

-- ─── SOCIAL STUDIES — Grade 1 ────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ss-1-community-helpers',
 'social_studies', '1',
 'Community helpers and their roles',
 'Identify community helpers (firefighters, police officers, teachers, doctors) and explain how they help people.',
 ARRAY['NCSS.IV.a'],
 ARRAY[]::TEXT[], 1, 15),

('ss-1-neighborhoods',
 'social_studies', '1',
 'Neighborhoods and communities',
 'Compare urban, suburban, and rural communities; describe the characteristics of each type of neighborhood.',
 ARRAY['NCSS.III.b'],
 ARRAY['ss-1-community-helpers'], 2, 15),

('ss-1-basic-geography',
 'social_studies', '1',
 'Basic geography concepts',
 'Locate continents and oceans on a map or globe; distinguish between cardinal directions.',
 ARRAY['NCSS.III.a'],
 ARRAY[]::TEXT[], 3, 15),

('ss-1-past-present',
 'social_studies', '1',
 'Past and present',
 'Understand the difference between past and present; compare how daily life has changed over time.',
 ARRAY['NCSS.II.a'],
 ARRAY[]::TEXT[], 4, 15)

ON CONFLICT (id) DO NOTHING;

-- ─── SOCIAL STUDIES — Grade 2 ────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ss-2-government-basics',
 'social_studies', '2',
 'Introduction to government',
 'Understand the basic structure of local, state, and national government and the roles of elected leaders.',
 ARRAY['NCSS.VI.b'],
 ARRAY[]::TEXT[], 1, 15),

('ss-2-historical-figures',
 'social_studies', '2',
 'Important historical figures',
 'Identify contributions of important historical figures such as Abraham Lincoln, George Washington, and Harriet Tubman.',
 ARRAY['NCSS.II.b'],
 ARRAY[]::TEXT[], 2, 15),

('ss-2-world-cultures',
 'social_studies', '2',
 'World cultures and traditions',
 'Compare customs, celebrations, and traditions from different cultures around the world.',
 ARRAY['NCSS.I.c'],
 ARRAY[]::TEXT[], 3, 15),

('ss-2-map-skills',
 'social_studies', '2',
 'Map reading skills',
 'Read and interpret simple maps using a map key, compass rose, and grid coordinates.',
 ARRAY['NCSS.III.a', 'NCSS.III.c'],
 ARRAY[]::TEXT[], 4, 15)

ON CONFLICT (id) DO NOTHING;

-- ─── SOCIAL STUDIES — Grade 3 ────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ss-3-economics-basics',
 'social_studies', '3',
 'Basic economics: goods and services',
 'Distinguish between goods and services; explain concepts of producers, consumers, scarcity, and trade.',
 ARRAY['NCSS.VII.a'],
 ARRAY[]::TEXT[], 1, 15),

('ss-3-state-geography',
 'social_studies', '3',
 'State and regional geography',
 'Identify geographic regions of the United States; describe physical and human characteristics of states.',
 ARRAY['NCSS.III.b'],
 ARRAY[]::TEXT[], 2, 15),

('ss-3-native-americans',
 'social_studies', '3',
 'Native American cultures',
 'Describe the culture, traditions, and contributions of major Native American groups in different geographic regions.',
 ARRAY['NCSS.I.b', 'NCSS.II.a'],
 ARRAY[]::TEXT[], 3, 15),

('ss-3-communities-change',
 'social_studies', '3',
 'How communities change over time',
 'Describe how communities have changed over time and identify factors that cause communities to grow and change.',
 ARRAY['NCSS.II.c'],
 ARRAY['ss-3-native-americans'], 4, 15)

ON CONFLICT (id) DO NOTHING;

-- ─── SOCIAL STUDIES — Grade 4 ────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ss-4-us-regions',
 'social_studies', '4',
 'Regions of the United States',
 'Identify and describe the five regions of the United States: Northeast, Southeast, Midwest, Southwest, and West.',
 ARRAY['NCSS.III.b'],
 ARRAY[]::TEXT[], 1, 15),

('ss-4-colonial-america',
 'social_studies', '4',
 'Colonial America',
 'Describe life in the American colonies; explain the reasons European settlers came to the New World.',
 ARRAY['NCSS.II.b'],
 ARRAY[]::TEXT[], 2, 20),

('ss-4-supply-demand',
 'social_studies', '4',
 'Supply and demand',
 'Explain the basic concepts of supply, demand, and price; describe how these factors affect economic decisions.',
 ARRAY['NCSS.VII.b'],
 ARRAY[]::TEXT[], 3, 15),

('ss-4-state-history',
 'social_studies', '4',
 'State history and government',
 'Describe the history, key events, and structure of state government; identify important state symbols.',
 ARRAY['NCSS.II.b', 'NCSS.VI.a'],
 ARRAY['ss-4-colonial-america'], 4, 20)

ON CONFLICT (id) DO NOTHING;

-- ─── SOCIAL STUDIES — Grade 5 ────────────────────────────────────
INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES
('ss-5-american-revolution',
 'social_studies', '5',
 'The American Revolution',
 'Describe the causes, key events, and important figures of the American Revolution; explain the significance of the Declaration of Independence.',
 ARRAY['NCSS.II.b'],
 ARRAY[]::TEXT[], 1, 20),

('ss-5-us-constitution',
 'social_studies', '5',
 'The U.S. Constitution',
 'Explain the structure and principles of the U.S. Constitution including branches of government, the Bill of Rights, and checks and balances.',
 ARRAY['NCSS.VI.a', 'NCSS.VI.b'],
 ARRAY['ss-5-american-revolution'], 2, 20),

('ss-5-civil-war-basics',
 'social_studies', '5',
 'The Civil War',
 'Identify the major causes of the Civil War, key battles, important leaders, and the war''s impact on the nation.',
 ARRAY['NCSS.II.c'],
 ARRAY['ss-5-us-constitution'], 3, 20),

('ss-5-world-geography',
 'social_studies', '5',
 'World geography',
 'Locate and describe the continents, major countries, physical features, and cultural characteristics of the world.',
 ARRAY['NCSS.III.a', 'NCSS.III.c'],
 ARRAY[]::TEXT[], 4, 15),

('ss-5-immigration',
 'social_studies', '5',
 'Immigration and cultural diversity',
 'Describe patterns of immigration to the United States; explain how immigration contributes to cultural diversity.',
 ARRAY['NCSS.I.c', 'NCSS.II.d'],
 ARRAY['ss-5-civil-war-basics'], 5, 15)

ON CONFLICT (id) DO NOTHING;


-- ══════════════════════════════════════════════════════════════════
-- NEW BADGES
-- ══════════════════════════════════════════════════════════════════
INSERT INTO badges (id, name, description, icon_url, trigger_type, trigger_value) VALUES
('ela_complete_grade2',     'Word Wizard Grade 2!',     'Mastered all Grade 2 ELA skills!',           '/badges/ela-hero-2.svg',      'grade_complete',     1),
('science_complete_grade2', 'Science Star Grade 2!',    'Mastered all Grade 2 Science skills!',        '/badges/science-hero-2.svg',  'grade_complete',     1),
('math_complete_grade3',    'Grade 3 Math Champion!',   'Mastered all Grade 3 Math skills!',           '/badges/math-hero-3.svg',     'grade_complete',     1),
('streak_30',               'Month Marathoner',         'Practiced every day for 30 days!',            '/badges/streak-30.svg',       'streak_days',        30),
('xp_1000',                 'XP Legend',                'Earned 1000 total XP.',                       '/badges/xp-1000.svg',         'xp_milestone',       1000),
('sessions_50',             '50 Sessions',              'Completed 50 practice sessions.',             '/badges/sessions-50.svg',     'sessions_completed', 50)
ON CONFLICT (id) DO NOTHING;
