-- Seed: Grade 2 Math Skill Tree
-- Covers CCSS Grade 2 Math domains: OA, NBT, MD, G
-- This is the MVP curriculum. ~40 skills covering core Grade 2 standards.

INSERT INTO skills (id, subject, grade_level, name, description, ccss_standards, prerequisite_skill_ids, position_in_tree, estimated_minutes)
VALUES

-- ─── Operations and Algebraic Thinking (OA) ───────────────────
('math-2-add-within-20',
 'math', '2',
 'Add within 20',
 'Add two numbers with sums up to 20 using strategies such as making ten and decomposing.',
 ARRAY['CCSS.MATH.CONTENT.2.OA.B.2'],
 ARRAY[]::TEXT[], 1, 15),

('math-2-subtract-within-20',
 'math', '2',
 'Subtract within 20',
 'Subtract numbers within 20 fluently using mental strategies.',
 ARRAY['CCSS.MATH.CONTENT.2.OA.B.2'],
 ARRAY['math-2-add-within-20'], 2, 15),

('math-2-add-within-100',
 'math', '2',
 'Add within 100',
 'Add up to four two-digit numbers using place value understanding.',
 ARRAY['CCSS.MATH.CONTENT.2.OA.A.1', 'CCSS.MATH.CONTENT.2.NBT.B.5'],
 ARRAY['math-2-add-within-20'], 3, 20),

('math-2-subtract-within-100',
 'math', '2',
 'Subtract within 100',
 'Subtract two-digit numbers using strategies based on place value.',
 ARRAY['CCSS.MATH.CONTENT.2.OA.A.1', 'CCSS.MATH.CONTENT.2.NBT.B.5'],
 ARRAY['math-2-subtract-within-20', 'math-2-add-within-100'], 4, 20),

('math-2-even-odd',
 'math', '2',
 'Even and odd numbers',
 'Determine whether a group of objects has an odd or even number. Write equations for even numbers.',
 ARRAY['CCSS.MATH.CONTENT.2.OA.C.3'],
 ARRAY['math-2-add-within-20'], 5, 10),

('math-2-arrays',
 'math', '2',
 'Arrays and repeated addition',
 'Use arrays to represent equal groups and write repeated addition equations.',
 ARRAY['CCSS.MATH.CONTENT.2.OA.C.4'],
 ARRAY['math-2-add-within-100'], 6, 15),

-- ─── Number and Operations in Base Ten (NBT) ─────────────────
('math-2-place-value-100s',
 'math', '2',
 'Understand hundreds',
 'Understand that 100 can be thought of as a bundle of ten tens — called a hundred.',
 ARRAY['CCSS.MATH.CONTENT.2.NBT.A.1'],
 ARRAY['math-2-add-within-100'], 7, 15),

('math-2-count-to-1000',
 'math', '2',
 'Count within 1000',
 'Count within 1000; skip-count by 5s, 10s, and 100s.',
 ARRAY['CCSS.MATH.CONTENT.2.NBT.A.2'],
 ARRAY['math-2-place-value-100s'], 8, 15),

('math-2-read-write-numbers-1000',
 'math', '2',
 'Read and write numbers to 1000',
 'Read and write numbers to 1000 using base-ten numerals, number names, and expanded form.',
 ARRAY['CCSS.MATH.CONTENT.2.NBT.A.3'],
 ARRAY['math-2-count-to-1000'], 9, 15),

('math-2-compare-3-digit',
 'math', '2',
 'Compare three-digit numbers',
 'Compare two three-digit numbers using >, =, and < symbols based on place value.',
 ARRAY['CCSS.MATH.CONTENT.2.NBT.A.4'],
 ARRAY['math-2-read-write-numbers-1000'], 10, 10),

('math-2-add-within-1000',
 'math', '2',
 'Add within 1000',
 'Add up to three-digit numbers using concrete models, drawings, and place value strategies.',
 ARRAY['CCSS.MATH.CONTENT.2.NBT.B.7'],
 ARRAY['math-2-add-within-100', 'math-2-place-value-100s'], 11, 20),

('math-2-subtract-within-1000',
 'math', '2',
 'Subtract within 1000',
 'Subtract three-digit numbers using concrete models, drawings, and place value strategies.',
 ARRAY['CCSS.MATH.CONTENT.2.NBT.B.7'],
 ARRAY['math-2-subtract-within-100', 'math-2-add-within-1000'], 12, 20),

('math-2-mental-math-10-100',
 'math', '2',
 'Mental addition and subtraction of 10 and 100',
 'Mentally add or subtract 10 or 100 from a given number 100–900.',
 ARRAY['CCSS.MATH.CONTENT.2.NBT.B.8'],
 ARRAY['math-2-place-value-100s'], 13, 10),

-- ─── Measurement and Data (MD) ────────────────────────────────
('math-2-measure-length',
 'math', '2',
 'Measure length in standard units',
 'Measure the length of an object using standard units (inches, feet, cm, m).',
 ARRAY['CCSS.MATH.CONTENT.2.MD.A.1'],
 ARRAY['math-2-add-within-100'], 14, 15),

('math-2-compare-lengths',
 'math', '2',
 'Compare and estimate lengths',
 'Estimate lengths using units of inches, feet, centimeters, and meters. Compare lengths.',
 ARRAY['CCSS.MATH.CONTENT.2.MD.A.3', 'CCSS.MATH.CONTENT.2.MD.A.4'],
 ARRAY['math-2-measure-length'], 15, 10),

('math-2-word-problems-length',
 'math', '2',
 'Word problems with lengths',
 'Use addition and subtraction within 100 to solve word problems involving lengths.',
 ARRAY['CCSS.MATH.CONTENT.2.MD.B.5'],
 ARRAY['math-2-compare-lengths', 'math-2-subtract-within-100'], 16, 15),

('math-2-tell-time',
 'math', '2',
 'Tell and write time',
 'Tell and write time from analog and digital clocks to the nearest five minutes.',
 ARRAY['CCSS.MATH.CONTENT.2.MD.C.7'],
 ARRAY['math-2-count-to-1000'], 17, 15),

('math-2-money',
 'math', '2',
 'Solve problems with money',
 'Solve word problems involving dollar bills, quarters, dimes, nickels, and pennies.',
 ARRAY['CCSS.MATH.CONTENT.2.MD.C.8'],
 ARRAY['math-2-add-within-100'], 18, 15),

('math-2-picture-graphs',
 'math', '2',
 'Read picture graphs and bar graphs',
 'Draw a picture graph and a bar graph to represent data with up to 4 categories.',
 ARRAY['CCSS.MATH.CONTENT.2.MD.D.10'],
 ARRAY['math-2-add-within-20'], 19, 15),

-- ─── Geometry (G) ─────────────────────────────────────────────
('math-2-2d-shapes',
 'math', '2',
 'Recognize and draw 2D shapes',
 'Recognize and draw shapes with specified attributes (triangles, quadrilaterals, pentagons, hexagons).',
 ARRAY['CCSS.MATH.CONTENT.2.G.A.1'],
 ARRAY[]::TEXT[], 20, 10),

('math-2-partition-rectangles',
 'math', '2',
 'Partition rectangles',
 'Partition a rectangle into rows and columns of same-size squares and count them.',
 ARRAY['CCSS.MATH.CONTENT.2.G.A.2'],
 ARRAY['math-2-arrays', 'math-2-2d-shapes'], 21, 10),

('math-2-halves-thirds-fourths',
 'math', '2',
 'Equal shares: halves, thirds, fourths',
 'Partition circles and rectangles into two, three, or four equal shares.',
 ARRAY['CCSS.MATH.CONTENT.2.G.A.3'],
 ARRAY['math-2-2d-shapes'], 22, 10);


-- ─── Badges seed ──────────────────────────────────────────────
INSERT INTO badges (id, name, description, icon_url, trigger_type, trigger_value)
VALUES
('first_skill_mastered',  'First Star!',       'Mastered your very first skill.',           '/badges/first-star.svg',    'skill_mastered',     1),
('five_skills_mastered',  'High Five!',         'Mastered 5 skills.',                        '/badges/high-five.svg',     'skill_mastered',     5),
('streak_3',              '3-Day Streak',       'Practiced 3 days in a row.',                '/badges/streak-3.svg',      'streak_days',        3),
('streak_7',              'Week Warrior',       'Practiced every day for a week!',           '/badges/streak-7.svg',      'streak_days',        7),
('xp_100',                'XP Collector',       'Earned 100 total XP.',                      '/badges/xp-100.svg',        'xp_milestone',       100),
('xp_500',                'XP Champion',        'Earned 500 total XP.',                      '/badges/xp-500.svg',        'xp_milestone',       500),
('math_grade2_complete',  'Grade 2 Math Hero!', 'Mastered all Grade 2 Math skills!',         '/badges/math-hero-2.svg',   'grade_complete',     1),
('sessions_10',           '10 Sessions',        'Completed 10 practice sessions.',           '/badges/sessions-10.svg',   'sessions_completed', 10);
