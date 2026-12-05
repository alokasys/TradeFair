import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import rs from 'text-readability';
import type { AngleFigure, BarGraphFigure, BoxPlotFigure, CoordinateGridFigure, CubesFigure, Figure, HistogramFigure, LinePlotFigure, NetFigure, NumberLineFigure, PartitionFigure, PictureGraphFigure, PolygonsFigure, Question, RulerFigure, TransversalFigure } from '@cognimesh/shared-types';
import { answerCues, equalValueWrongChoices, explanationMismatches, hintGivesAnswer, itemShapeProblems } from '../lib/content-checks.js';
import { QuestionRepository } from '../modules/session/question.repository.js';
import { FAMILIES, familyCandidates, familyQuestion, familyQuestionId, instantiate, promptKey, skillHasFamilies, type ItemFamily } from './families.js';
import { gridPath } from './math-5-coordinate-grid.js';

const SEEDS = Array.from({ length: 3000 }, (_, i) => (i * 2654435761) >>> 0);

// What each family version makes from seeds 0–499. A mismatch means a seed
// now makes a different question, so questions served before a deploy would
// be graded against new ones after it. Bump that family's version and add a
// line for the new one; never edit an existing line.
const PINNED: Record<string, string> = {
  'math-3-unknown-factor.product@1': '38e315836d59568d',
  'math-3-unknown-factor.missing-factor@1': 'ff19f867f8806188',
  'math-3-unknown-factor.missing-in-division@1': '33618c97bf82b4b9',
  'math-3-unknown-factor.division-fact@1': '1a27f9bb8c1cc018',
  'math-3-unknown-factor.situation-equation@1': 'adeabbc310f181ee',
  'math-3-unknown-factor.reasoning@1': 'de061abb9ea17d2f',
  'math-3-multiplication-meaning.situation-expression@1': '7ebe54cba12baf95',
  'math-3-multiplication-meaning.expression-situation@1': 'f868ddfe6860084e',
  'math-3-multiplication-meaning.representations@1': '0999c41c88f99355',
  'math-3-division-meaning.situation-expression@1': '55d726b3cf1b362a',
  'math-3-division-meaning.expression-situation@1': '3a83098fdeb50fb0',
  'math-3-division-meaning.quotient-meaning@1': '325d8f2057c628a3',
  'math-3-multiply-divide-word-problems.product@1': '41e6e4ec36de0061',
  'math-3-multiply-divide-word-problems.group-size@1': '224eabb3c744fd3b',
  'math-3-multiply-divide-word-problems.group-count@1': '731458fb7ef28a8b',
  'math-3-multiply-divide-word-problems.equation@1': '31214a88615272a0',
  'math-3-properties-multiplication.missing-number@1': '1d0b6396cd32fe6a',
  'math-3-properties-multiplication.same-product@1': 'bbfb2a5230524ad8',
  'math-3-properties-multiplication.break-apart@1': '28e340fc19936f67',
  'math-3-properties-multiplication.who-is-right@1': '959f8ce8db400fca',
  'math-3-two-step-word-problems.solve@1': 'ac0b40276e8d9e90',
  'math-3-two-step-word-problems.equation@1': 'c76f986a59c716a4',
  'math-3-two-step-word-problems.reasonable@1': '1e8beaf764bc06ef',
  'math-3-arithmetic-patterns.continue@1': 'faae5b4c731b8d86',
  'math-3-arithmetic-patterns.table-pattern@1': 'c4604d3edb5a3e6a',
  'math-3-arithmetic-patterns.who-is-right@1': '4c9ef136efba6363',
  'math-3-add-within-1000.compute@1': 'ae36779881e0afe5',
  'math-3-add-within-1000.mistakes@1': 'e22f258b21e82c99',
  'math-3-add-within-1000.check@1': '6c41f46aee1061b1',
  'math-3-subtract-within-1000.compute@1': '742d959608e52139',
  'math-3-subtract-within-1000.mistakes@1': 'a114aa3167ed07bb',
  'math-3-subtract-within-1000.check@1': '8b433625af98f01d',
  'math-3-mass-liquid-volume.estimate@1': '16acfd517bddd384',
  'math-3-mass-liquid-volume.one-step@1': '1d525d7bdfc77b1d',
  'math-3-fractions-number-line.name-point@1': 'f3ade4ae910c4401',
  'math-3-fractions-number-line.find-point@1': '99e16258bf7832d4',
  'math-3-fractions-number-line.jumps@1': '96bebcc1bba3025d',
  'math-3-measure-line-plots.read-ruler@1': '9b1eb02074fdd71d',
  'math-3-measure-line-plots.line-plot@1': '91b6580716133116',
  'math-3-scaled-graphs.read-value@1': '17d14d68028a4a23',
  'math-3-scaled-graphs.compare@1': '719afa8fdcecd031',
  'math-3-scaled-graphs.two-step@1': '45d33a385e8f6520',
  'ela-PK-letters.find-letter@1': 'ec335b23f74ed317',
  'ela-PK-rhymes.rhymes-with@1': 'dd361e37997b5bc4',
  'ela-PK-sounds.same-start@1': 'cc7d07a4db6740c4',
  'math-PK-count.find-group@1': '22a82f96bd8cd965',
  'math-PK-count.how-many@1': '4ca6f37a2335fbfb',
  'math-PK-more-fewer.most@1': '8654a48ffe16f212',
  'math-PK-numbers.find-number@1': '42714054095aeda3',
  'math-PK-patterns.next@1': 'd3498fe945c90545',
  'math-PK-shapes.corners@1': '5f7f035d8ea200d1',
  'math-PK-shapes.find-shape@1': 'b1f92df2465147bf',
  'math-PK-sizes.biggest@1': '8089406da8f256da',
  'science-PK-animals.sounds@1': 'c19aede3035046b4',
  'science-PK-animals.where-they-live@1': 'd81a53c87fd11496',
  'social-studies-PK-feelings.faces@1': 'e91456e679441972',
  'social-studies-PK-feelings.how-would-you-feel@1': 'a0ce2edb1c9496b0',
  'math-3-partition-shapes.halves-check@1': 'cb940dd62c2cb103',
  'math-3-partition-shapes.unit-fraction@1': '5e0f05d73d27da02',
  'math-3-partition-shapes.which-split@1': '12eca33507d4199f',
  'math-3-quadrilaterals.names@1': '0a711a02379a67fa',
  'math-3-quadrilaterals.none-of-these@1': 'dc669aa00dcce0ba',
  'math-3-quadrilaterals.statement@1': '93edf34aab2d4bb9',
  'math-4-compare-fractions.which-is-true@1': '6d2a91b23773debd',
  'math-4-compare-fractions.benchmark@1': '5969c701888702cd',
  'math-4-compare-fractions.greatest@1': 'c6b22a6bb0d5ce6e',
  'math-4-compare-fractions.same-whole@1': '7e6eb0afa91262c2',
  'math-4-tenths-hundredths.equivalent@1': 'c2971fad7abc78cf',
  'math-4-tenths-hundredths.add@1': '6fdbb0531003abfc',
  'math-4-tenths-hundredths.context@1': 'c00dbad8f827f704',
  'math-4-place-value-times-ten.times-ten@1': 'fcd36adf389096a2',
  'math-4-place-value-times-ten.how-many-times@1': 'fecfcc61cb558579',
  'math-4-place-value-times-ten.which-number@1': '675e1649c1ae627d',
  'math-4-place-value-times-ten.divide-places@1': '3bd7ecdae20952a6',
  'math-4-multistep-word-problems.remainder@1': 'd07d693a918c5c55',
  'math-4-multistep-word-problems.solve@1': '4b20345d7da4bfe4',
  'math-4-multistep-word-problems.equation@1': '9bf7d6a35eca4f1c',
  'math-4-line-plots-fractions.difference@1': '0848694b50974843',
  'math-4-line-plots-fractions.end-to-end@1': '98f16b7daf55c595',
  'math-4-line-plots-fractions.longer-than-half@1': 'a7460b04d201fe69',
  'math-4-angles-add.whole@1': 'a561bd714d206398',
  'math-4-angles-add.part@1': '796cabf132e01e27',
  'math-4-angles-add.equation@1': 'c4783cb598683db2',
  'math-4-angles-add.turns@1': 'db2a27bc0c8c0c8e',
  'math-5-powers-of-ten.ten-times-tenth@1': '4c8a69ad44e915f8',
  'math-5-powers-of-ten.move-the-point@1': 'a7f7138969bdc477',
  'math-5-powers-of-ten.zeros@1': 'd3da7e2fcab73c04',
  'math-5-powers-of-ten.exponents@1': '70809e0b568a77af',
  'math-5-decimal-place-value.read-write@1': 'f3ba3e8df02bc3f4',
  'math-5-decimal-place-value.expanded-form@1': 'c9cac71b703032bd',
  'math-5-decimal-place-value.compare@1': '50ad2db0044517f4',
  'math-5-decimal-place-value.round@1': '3b1663af167a2510',
  'math-K-how-many.count@1': '9bc24401321a4492',
  'math-K-how-many.count-out@1': '6e7a3b010197a8dc',
  'math-K-one-more.one-more@1': '3adf8731dd6077f8',
  'math-K-one-more.same-count@1': '66d71262ad4d7a2f',
  'math-K-number-pairs.two-kinds@1': 'b22f4aebc88945c6',
  'math-K-number-pairs.equation@1': '2d0cd33d19625ad5',
  'math-K-number-pairs.another-way@1': '4161800342f8bb2e',
  'math-K-make-ten.ten-frame@1': '8c6d323c13c230be',
  'math-K-make-ten.equation@1': '65a5c6a6c8e41ba3',
  'math-K-teen-numbers.count@1': 'b8f16e347b2814be',
  'math-K-teen-numbers.ten-and-ones@1': 'bcc4c1e5b0c46b19',
  'math-5-multiply-multidigit.product@1': '011d2ff04c333f3f',
  'math-5-multiply-multidigit.partial-products@1': 'e841e0a52daa0209',
  'math-5-multiply-multidigit.word-problem@1': 'a349a844237b8b52',
  'math-5-divide-two-digit.quotient@1': '7034538d94c1a9bc',
  'math-5-divide-two-digit.partial-quotients@1': '5d66e288d5125bcc',
  'math-5-divide-two-digit.remainder@1': '7733549fe7c310c5',
  'math-5-divide-two-digit.word-problem@1': '803e602b9fe7be6a',
  'math-5-decimals-operations.divide@1': 'd9c49e11c5d46006',
  'math-5-fractions-unlike.add-subtract@1': 'e58eae4d2f4343a5',
  'math-5-fractions-unlike.common-denominator@1': '6d929b5eb509de40',
  'math-5-fractions-unlike.mixed-numbers@1': '9abad8beb069abbd',
  'math-5-fraction-word-problems.story@1': '85befc7035c66043',
  'math-5-fraction-word-problems.reasonable@1': '8849f21b32b48c89',
  'math-5-fraction-as-division.which-fraction@1': 'a715ee78d6251070',
  'math-5-fraction-as-division.times-back@1': '316802a2c97a083d',
  'math-5-fraction-as-division.share@1': '45ec61ce3cf3011b',
  'math-5-fraction-as-division.between@1': '761e029f9b036a93',
  'math-5-multiply-scaling.compare-to-factor@1': '76ebad1274ffed23',
  'math-5-multiply-scaling.which-product@1': '6fdc87467f6b14df',
  'math-5-multiply-scaling.times-one@1': '1ab20a97fba9d45a',
  'math-5-fraction-multiply-problems.of-a-group@1': '718e0c285f87e29e',
  'math-5-fraction-multiply-problems.part-of-part@1': 'b1a4ec0d10a13648',
  'math-5-fraction-multiply-problems.mixed-times-whole@1': '5bb14594b4dc016b',
  'math-5-write-expressions.words-to-expression@1': '40379fead43a05f0',
  'math-5-write-expressions.expression-to-words@1': '8f8f089309484f0b',
  'math-5-write-expressions.compare-without-computing@1': '22e290136d522e97',
  'math-5-convert-units.convert@1': 'e9f55c33afa5253a',
  'math-5-convert-units.metric-decimals@1': '71f66753409e4e9e',
  'math-5-convert-units.multi-step@1': '7f483041176aad3c',
  'math-5-line-plots.total@1': 'c0318e6ba523e083',
  'math-5-line-plots.share-equally@1': '055aaddfb7a160c1',
  'math-5-line-plots.one-length@1': '7a1b10435584d1f1',
  'math-5-classify-shapes.which-is-true@1': '914a190eb61041a9',
  'math-5-classify-shapes.inherits@1': '2ec4ad2c84d42d2e',
  'math-5-classify-shapes.hierarchy@1': '23faccb36fcd9132',
  'math-5-fractions-divide.unit-by-whole@1': '8789f65ce8ae4684',
  'math-5-fractions-divide.whole-by-unit@1': 'f34f6c873c1f1d82',
  'math-5-fractions-divide.story@1': 'bca6453e4aa3fc16',
  'math-5-patterns.compare-terms@1': 'bb62ad7c748e5951',
  'math-5-patterns.ordered-pair@1': 'b2ffcb7cd81b7fd0',
  'math-5-patterns.matching-term@1': '5f887a61a38bca1e',
  'math-5-order-operations.brackets@1': '6151d1b035bad856',
  'math-5-order-operations.which-value@1': '94e0f7fbd055beda',
  'math-K-measure.compare@1': 'bc4ba1e11f035e68',
  'math-K-measure.what-to-measure@1': 'a967e99436ece579',
  'math-K-sort-count.how-many-of@1': '75f2c2cd8cb186e0',
  'math-K-sort-count.most-fewest@1': '760e610a1f486deb',
  'math-K-flat-solid.flat-or-solid@1': '30e750d073cce5a2',
  'math-K-flat-solid.solid-name@1': '9c55ef41cc3ea940',
  'math-K-build-shapes.how-many@1': '11d2fd8e52352b86',
  'math-K-build-shapes.which-shape@1': 'dc816c644f4b048c',
  'math-K-compose-shapes.what-shape@1': '22440fc337f50fac',
  'math-K-compose-shapes.how-many@1': 'c8e520e9f8af2eb5',
  'math-5-fractions-multiply.fraction-times-whole@1': 'f5769bbdd346cfd8',
  'math-5-fractions-multiply.split-and-take@1': 'a8b9be941e8f0ec2',
  'math-5-fractions-multiply.area-tiles@1': '01e871749966c401',
  'math-5-fractions-multiply.area-multiply@1': 'bf2259b319a8fb57',
  'math-5-volume-cubes.count-cubes@1': '58497d27059c5f9c',
  'math-5-volume-cubes.layers@1': 'b15df482a724b030',
  'math-5-volume-cubes.two-boxes@1': '8e69e4df2eb80e76',
  'math-5-volume.base-times-height@1': '55d3eec901a3c2b0',
  'math-5-volume.missing-edge@1': '13e8e8973f43af32',
  'math-5-volume.two-parts@1': 'e9f77b66108339c7',
  'math-5-coordinate-grid.read-point@1': '9c3161c8636c6c63',
  'math-5-coordinate-grid.find-point@1': '886f9dc1c6b09996',
  'math-5-coordinate-grid.on-axis@1': '9762ac6278c47969',
  'math-5-coordinate-grid.read-graph@1': '177eb5dd0006d61c',
  'math-5-coordinate-grid.point-meaning@1': '2aa455d2f61b307d',
  'math-5-patterns.graph-compare@1': '4622b7a2fe9e1bfd',
  'math-5-patterns.graph-wrong-point@1': 'b771c8efe92a5de1',
  'math-6-long-division.quotient@1': '9bf51ae8ff47fe00',
  'math-6-long-division.zero-in-quotient@1': 'fff02253d5dddf0e',
  'math-6-long-division.word-problem@1': '90d614d0b0e05256',
  'math-6-decimal-operations.add-subtract@1': '0b7fae6e66ee68d7',
  'math-6-decimal-operations.multiply@1': '117eb2263d8a72fd',
  'math-6-decimal-operations.divide@1': '570b2e900245b1b8',
  'math-6-gcf-lcm.gcf@1': 'a7a7d056f96a761e',
  'math-6-gcf-lcm.lcm@1': '080a1d702028c971',
  'math-6-gcf-lcm.distributive@1': '60eb30cb0a8a7cc6',
  'math-6-gcf-lcm.word-problem@1': '191af246c74499e5',
  'math-6-variable-expressions.words-to-expression@1': 'b0a5129add03b771',
  'math-6-variable-expressions.parts@1': 'e7d6652f7ca5851c',
  'math-6-variable-expressions.evaluate@1': 'f8b6415c288644b9',
  'math-6-variable-expressions.real-world@1': 'f0a75c1768985528',
  'math-6-equivalent-expressions.distribute@1': '70ff190b147bfa72',
  'math-6-equivalent-expressions.factor@1': '10bd42eaebcc1a4d',
  'math-6-equivalent-expressions.like-terms@1': '84bdcac6716a746f',
  'math-6-equivalent-expressions.which-equivalent@1': '96949617eea6c304',
  'math-6-inequalities.write@1': '3c9a267b5d01ba36',
  'math-6-inequalities.solutions@1': '670542194b2159dd',
  'math-6-dependent-variables.which-variable@1': '8c15306abe96d8cb',
  'math-6-dependent-variables.story-equation@1': '5598524d642e9ad4',
  'math-6-dependent-variables.table-equation@1': 'cd0adfc4b737e39b',
  'math-6-dependent-variables.missing-value@1': '01e7ff7b70d612e6',
  'math-6-dependent-variables.graph-equation@1': 'd8bfd049fffe415d',
  'math-6-coordinate-plane.read-point@1': 'd6d9fa7b35e57d89',
  'math-6-coordinate-plane.find-point@1': '8e19a5df54d1f606',
  'math-6-coordinate-plane.distance@1': '249aee9c6a0932f1',
  'math-6-coordinate-plane.map-distance@1': '829ff8e5502cfea6',
  'math-6-polygons-coordinates.side-length@1': '12e286f02d5078d7',
  'math-6-polygons-coordinates.perimeter-area@1': 'c0a8e5b1992fb31a',
  'math-6-polygons-coordinates.fourth-corner@1': '9bb0a335aa1df129',
  'math-6-volume-fractions.unit-fraction-cubes@1': '840094a7b2bb2e3c',
  'math-6-volume-fractions.multiply-edges@1': '280ce2976e0b84e8',
  'math-6-volume-fractions.base-times-height@1': '7bce4a8a8b96e92a',
  'math-6-statistical-questions.which@1': 'cf173b2768ab0cf9',
  'math-6-statistical-questions.select@1': '48d78d2a79c251b5',
  'math-6-statistical-questions.is-it@1': '2bdaff39d30473fb',
  'math-6-statistical-questions.center-or-variation@1': 'd88d714754d3a775',
  'math-6-data-displays.dot-plot@1': 'db0770720aa6f76c',
  'math-6-data-displays.outlier@1': 'f7adcf32ba6a860a',
  'math-6-data-displays.histogram@1': 'a08e7df88fa104c9',
  'math-6-data-displays.box-plot@1': 'b78489075337f360',
  'math-6-data-displays.box-plot-percent@1': 'e4ef70183ac6d1b2',
  'math-6-data-summaries.mean@1': '5150e73369460c19',
  'math-6-data-summaries.median@1': '2889a666a53b2839',
  'math-6-data-summaries.mad@1': 'ad34342be99cf2a5',
  'math-6-data-summaries.iqr@1': '4b5fb1c7023ac6ae',
  'math-6-data-summaries.best-center@1': '9b7673fc6af064bd',
  'math-6-nets-surface-area.which-solid@1': '13064f4d4e199696',
  'math-6-nets-surface-area.surface-area@1': '102796220767453d',
  'math-6-nets-surface-area.box-story@1': '2b1e5976dbb9358e',
  'math-8-transformations.image-point@1': '4548b49901912d9a',
  'math-8-transformations.rule@1': 'e52b803ff2f3d64f',
  'math-8-transformations.what-stays@1': '48ea7512a9578b2c',
  'math-8-congruence-similarity.sequence@1': '7236ecfc9ea07b6b',
  'math-8-congruence-similarity.congruent-or-similar@1': '83862cab5ccd0bd2',
  'math-8-congruence-similarity.scale-factor@1': 'f51e8327f5c44cde',
  'math-8-distance-coordinates.distance@1': '5bab98d72710575c',
  'math-8-distance-coordinates.map@1': '0f840403a1a4d255',
  'math-8-distance-coordinates.estimate@1': '81c2fa7ee347e506',
  'math-1-add-three.story@1': '217f0739095928de',
  'math-1-add-three.which-equation@1': '28fd2714166851f9',
  'math-1-add-properties.turn-around@1': '5380c801865c87c8',
  'math-1-add-properties.make-ten-first@1': 'd79a82bcb6579b44',
  'math-1-subtract-think-add.missing-addend@1': '3837674c973cc410',
  'math-1-subtract-think-add.which-fact@1': '58a7cb7660704d5b',
  'math-1-count-on.count-on@1': 'b2537db068d016bf',
  'math-1-count-on.count-back@1': '19ceab68d6a26466',
  'math-1-count-on.which-count@1': 'b13ded6c1685f3d0',
  'math-1-find-unknown.addition@1': '128e5a604caa36dd',
  'math-1-find-unknown.subtraction@1': 'aa994c7e60f2c64b',
  'math-1-subtract-tens.equation@1': '6708c7a87ed66688',
  'math-1-subtract-tens.tens@1': 'dd9c9079a9fdbf57',
  'math-1-subtract-tens.which-fact@1': 'e8cd19de129957af',
  'math-1-compose-shapes.what-shape@1': '603f6c7b8cc5f16a',
  'math-1-compose-shapes.which-parts@1': '0546e602aa48ec4f',
  'math-1-compose-shapes.how-many-of@1': 'f6c021926a81fc3a',
  'math-2-add-four.add@1': '0fee58c0a8cdfd2a',
  'math-2-add-four.story@1': '83731164cc442f9a',
  'math-2-explain-strategies.tens-and-ones@1': '236317f625af1009',
  'math-2-explain-strategies.why-it-works@1': '4ff371ea4c796189',
  'math-2-explain-strategies.check-subtraction@1': '02d70264c31843bb',
  'math-2-measure-two-units.more-or-fewer@1': '488daae1515c5648',
  'math-2-measure-two-units.which-unit@1': '331419d770c6eff2',
  'math-2-line-plots.how-many-at@1': '6c49b60f54784d1d',
  'math-2-line-plots.total@1': 'e6955f2fc822e706',
  'math-2-line-plots.most-common@1': 'a769f554b4e6428b',
  'math-2-line-plots.how-many-more@1': '32dfe4c488a6e074',
  'math-2-number-line.read-point@1': 'd83611ee7db3f4e4',
  'math-2-number-line.jump@1': 'fd5b8d8859765196',
  'math-2-number-line.distance@1': '87cecf0d20befcaa',
  'math-7-unit-rates-fractions.complex-fraction@1': 'de26b85d78dc35bd',
  'math-7-unit-rates-fractions.compare@1': '7e243b3b328603ac',
  'math-7-unit-rates-fractions.price-per-pound@1': '53ac668102baf647',
  'math-7-rational-word-problems.two-changes@1': '139fe2a5cf9320d8',
  'math-7-rational-word-problems.repeated-change@1': '0b7e1535056126dc',
  'math-7-rational-word-problems.steady-change@1': '929f37ab9bcbd1bb',
  'math-7-multi-step-rational.raise@1': 'aa23a433241081c4',
  'math-7-multi-step-rational.center@1': '1da6c1408889f6e1',
  'math-7-multi-step-rational.estimate@1': '34216dd0ad1cd8a6',
  'math-7-multi-step-rational.mixed-forms@1': '3a355f564cb43b74',
  'math-7-scale-drawings.actual-length@1': '4bb2b037cfceea6d',
  'math-7-scale-drawings.drawing-length@1': '636ef09a9a049b76',
  'math-7-scale-drawings.actual-area@1': 'e8d7c242120589df',
  'math-7-scale-drawings.new-scale@1': 'eafa688dffe71ef4',
  'math-7-area-volume-surface.composite-area@1': '5f54f0e75e6488ce',
  'math-7-area-volume-surface.prism-volume@1': '081bc1e8309fb91e',
  'math-7-area-volume-surface.surface-area@1': '734672df6fc6785c',
  'math-7-construct-triangles.three-sides@1': '1f7c3617b997b80e',
  'math-7-construct-triangles.three-angles@1': '84acfcc30ddc4834',
  'math-7-construct-triangles.third-side@1': 'fb13011b37ee2031',
  'math-7-construct-triangles.which-lengths@1': '0e0843e8c22dce1e',
  'math-7-cross-sections.box@1': '34bfdb959fbdb0b9',
  'math-7-cross-sections.pyramid@1': 'cd72a9c0733f42e0',
  'math-7-angle-relationships.straight-line@1': '7277ed6990096c1c',
  'math-7-angle-relationships.right-angle@1': 'e8c3b3a1a4a61996',
  'math-7-angle-relationships.crossing@1': 'c268b4ac67e06ecd',
  'math-7-angle-relationships.which-equation@1': 'b473605bf5115592',
  'math-7-angle-relationships.solve@1': 'fd6895fd876bf6aa',
  'math-7-sampling.which-sample@1': 'b9b95c619040f2c9',
  'math-7-sampling.why-not@1': '6f1940f024cefe52',
  'math-7-sample-inferences.scale-up@1': 'fd2e408bb932ea8f',
  'math-7-sample-inferences.several-samples@1': 'b9b10b5b8514e49c',
  'math-7-distribution-overlap.how-many-mads@1': '1a84ce497171be28',
  'math-7-distribution-overlap.least-overlap@1': '2e980de172066ad6',
  'math-7-compare-samples.centers@1': '04720900ca727a0b',
  'math-7-compare-samples.spread@1': '9d44c17b1f343430',
  'math-7-relative-frequency.predict@1': '1061e96d24c8aad6',
  'math-7-relative-frequency.from-data@1': '341a09111825faa5',
  'math-7-compound-events.sample-space@1': '4e264fb90d0b98b0',
  'math-7-compound-events.probability@1': 'bbca7831450c07de',
  'math-8-irrational-estimates.between-wholes@1': '116d2f69127304bd',
  'math-8-irrational-estimates.nearest-tenth@1': '365843d2534d9d78',
  'math-8-irrational-estimates.compare@1': 'bd6ee2468b65ee50',
  'math-8-roots.square-equation@1': 'f1952b86f8571acc',
  'math-8-roots.cube-equation@1': '8dbafe469a716179',
  'math-8-roots.evaluate@1': '11642e397ea3dab7',
  'math-8-roots.irrational@1': '14cc852aa05b34e5',
  'math-8-scientific-estimates.single-digit@1': 'c0afcadf842990ed',
  'math-8-scientific-estimates.how-many-times@1': 'fdbbbf17058fcd3c',
  'math-8-scientific-operations.multiply@1': '45ae06b90ec57a58',
  'math-8-scientific-operations.divide@1': '7056f736fc392d60',
  'math-8-scientific-operations.add@1': '0040cacd135bf63b',
  'math-8-scientific-operations.units@1': '05a2ce69edd11058',
  'math-8-scientific-operations.calculator@1': '908806d8020e193e',
  'math-8-linear-functions.which-equation@1': '9b5ca493627a3ecd',
  'math-8-linear-functions.which-points@1': 'b6379bcbafc3253c',
  'math-8-linear-functions.slope-intercept@1': '65cf4a0dc99d35af',
  'math-8-linear-models.two-points@1': 'dd9cf1c15f2e1136',
  'math-8-linear-models.story@1': 'bd71803d9f0b113e',
  'math-8-linear-models.from-table@1': 'c36d9f945b2079ee',
  'math-8-linear-models.meaning@1': '553f107efaa2e726',
  'math-8-cylinders-cones-spheres.cylinder@1': '86233a1d2b3a1ffd',
  'math-8-cylinders-cones-spheres.cone@1': '25c2fe3e4eae931c',
  'math-8-cylinders-cones-spheres.sphere@1': 'c4f2cfa806c34696',
  'math-8-cylinders-cones-spheres.height@1': '60060688b955bbb2',
  'math-8-cylinders-cones-spheres.compare@1': '41179e9fbd3f68d7',
  'math-8-line-of-fit.predict@1': '5fb8bbbcf057b0af',
  'math-8-line-of-fit.meaning@1': 'f459ef40da48cfa9',
  'math-8-line-of-fit.difference@1': 'f8367bb04c51188e',
  'math-8-two-way-tables.complete@1': '5ebb4a5a0bb28181',
  'math-8-two-way-tables.percent@1': '598401f8b3ca840c',
  'math-8-two-way-tables.association@1': '8b17518e3f7e6ae6',
  'math-8-parallel-lines.find-x@1': '08f800bad658484c',
  'math-8-parallel-lines.solve@1': '027ec401774137e5',
  'math-8-triangle-angles.sum@1': '157c94636e95e098',
  'math-8-triangle-angles.exterior@1': '3be0320cd03e943a',
  'math-8-triangle-angles.angle-angle@1': '1fb1d3cee1da0233',
  'math-8-pythagorean-proof.area@1': '20d24e191070bd6c',
  'math-8-pythagorean-proof.converse@1': 'f0b526135dc1b45d',
  'math-8-pythagorean-proof.which-set@1': 'a9e7630a336bdbb3',
  'math-8-slope-triangles.another@1': 'b2ea3101d836995b',
  'math-8-slope-triangles.through-origin@1': 'f8d4922d9139c285',
  'math-8-slope-triangles.intercept@1': '226422cb669175f9',
  'math-8-describe-graphs.which-part@1': 'b9f5fdf804073f51',
  'math-8-describe-graphs.describe@1': '235b74e7e49f4310',
  'math-8-describe-graphs.how-long@1': '5175d5b16bd11a24',
};
// 3.NBT.A.2 works within 1000, and so do the tenths skill's wrong choices that
// add the denominators (4/10 + 35/100 = 39/110). Grade 4's place value goes to
// a million (the NBT limit), and its word problems' wrong equations multiply
// all four numbers. Grade 5's powers of ten stay within a million too, and its
// decimals within 100,000 (99 and 99 thousandths misread as 99,099). Its
// multiplication stays below a million, its division within 4-digit dividends,
// and its decimal division's wrong choices within 1,000, as do its fraction
// shares (107/12) and scaling (8/9 × 136). Its expressions use sums near 50,000,
// too big to work out, and its unit conversions stay within 10,000. Its two-pattern
// terms and bracketed expressions stay within 1,000. Its fraction × whole number
// choices stay within 200 (12/1 × 12), as do its boxes of unit cubes; its
// volume formulas go up to a fish tank's 4,800 cubic inches and a building's
// two parts. Grade 7's price per pound times the weight's denominator reaches
// $168; its rational stories' multiplied-instead choices reach $480; its best
// estimates' ten-times-too-big choices and its scale drawings' multiplied
// choices stay within 5,000; its prisms' forgotten ½ reaches 1,920. Its
// triangles' angles add up to 180, and its angles around a point to 360. Its
// samples scale up to populations of 5,000, with wrong sums near 15,000; its
// chance predictions go up to 1,600 trials; its mean scores and heights reach
// about 210 (a sum shown in place of a mean). Grade 8's cube equations' wrong
// fractions reach 125/2,058, and its very large numbers written out in full
// reach about 10¹¹. Its draining pools start at up to 900 liters; its spheres'
// diameter-for-radius choices reach 18,432π; and its lines of fit predict up
// to about 220 tickets. Its angle choices reach 325° (a given angle taken from
// 360°), and its Pythagorean choices add squares up to 48² + 50² = 4,804.
// Everything else here stays within 100.
const LIMITS: Record<string, number> = {
  'math-7-construct-triangles': 180,
  'math-7-angle-relationships': 360,
  'math-7-sampling': 1500,
  'math-7-sample-inferences': 15_000,
  'math-7-distribution-overlap': 250,
  'math-7-compare-samples': 200,
  'math-7-relative-frequency': 2000,
  'math-7-unit-rates-fractions': 200,
  'math-7-rational-word-problems': 500,
  'math-7-multi-step-rational': 5000,
  'math-7-scale-drawings': 5000,
  'math-7-area-volume-surface': 2000,
  'math-8-irrational-estimates': 200,
  'math-8-roots': 2100,
  'math-8-scientific-estimates': 100_000_000_000,
  'math-8-scientific-operations': 100_000_000_000,
  'math-8-linear-models': 900,
  'math-8-cylinders-cones-spheres': 18_500,
  'math-8-line-of-fit': 220,
  'math-8-parallel-lines': 325,
  'math-8-triangle-angles': 320,
  'math-8-pythagorean-proof': 4900,
  'math-2-add-four': 300,
  'math-2-explain-strategies': 200,
  'math-3-add-within-1000': 1000,
  'math-3-subtract-within-1000': 1000,
  'math-3-mass-liquid-volume': 1000,
  'math-4-tenths-hundredths': 1000,
  'math-4-place-value-times-ten': 1_000_000,
  'math-4-multistep-word-problems': 1_000_000,
  'math-4-angles-add': 360,
  'math-5-powers-of-ten': 1_000_000,
  'math-5-decimal-place-value': 100_000,
  'math-5-multiply-multidigit': 1_000_000,
  'math-5-divide-two-digit': 10_000,
  'math-5-decimals-operations': 1000,
  'math-5-fraction-as-division': 1000,
  'math-5-multiply-scaling': 1000,
  'math-5-write-expressions': 50_000,
  'math-5-convert-units': 10_000,
  'math-5-patterns': 1000,
  'math-5-order-operations': 1000,
  'math-5-fractions-multiply': 200,
  'math-5-volume-cubes': 200,
  'math-5-volume': 10_000,
  'math-6-long-division': 100_000,
  'math-6-decimal-operations': 1_000_000,
  'math-6-gcf-lcm': 200,
  'math-6-variable-expressions': 1000,
  'math-6-equivalent-expressions': 200,
  'math-6-inequalities': 1000,
  'math-6-dependent-variables': 1000,
  'math-6-polygons-coordinates': 300,
  'math-6-volume-fractions': 1000,
  'math-6-data-displays': 200,
  'math-8-transformations': 180,
  'math-8-congruence-similarity': 180,
  'math-8-distance-coordinates': 1000,
};

// Plausible ranges for the objects in mass and volume estimates, written apart from the generator's values.
const RANGES = JSON.parse(readFileSync(new URL('./mass-volume-ranges.json', import.meta.url), 'utf8')) as {
  massGrams: Record<string, [number, number]>;
  capacityLiters: Record<string, [number, number]>;
};
const inRange = (range: [number, number] | undefined, x: number) => {
  if (!range) throw new Error('no range for this object; add it to mass-volume-ranges.json');
  return x >= range[0] && x <= range[1];
};
const lowerFirst = (s: string) => s[0]!.toLowerCase() + s.slice(1);

/** Whether an estimate choice is a fair estimate: inside the object's range, in a unit of the right kind. */
function estimateIsRight(prompt: string, text: string): boolean {
  const massOf = /how much mass does (.+) have\?$/.exec(prompt);
  const waterIn = /how much water does (.+) hold\?$/.exec(prompt);
  const aboutMass = /a mass of about (\d+) (grams?|kilograms?)\?$/.exec(prompt);
  const aboutWater = /holds about (\d+) liters? of water\?$/.exec(prompt);
  const amount = /^(\d+) (grams?|kilograms?|liters?)$/.exec(text);
  if (massOf) return !!amount && !amount[2]!.startsWith('liter') && inRange(RANGES.massGrams[massOf[1]!], Number(amount[1]) * (amount[2]!.startsWith('kilo') ? 1000 : 1));
  if (waterIn) return !!amount && amount[2]!.startsWith('liter') && inRange(RANGES.capacityLiters[waterIn[1]!], Number(amount[1]));
  if (aboutMass) return inRange(RANGES.massGrams[lowerFirst(text)], Number(aboutMass[1]) * (aboutMass[2]!.startsWith('kilo') ? 1000 : 1));
  if (aboutWater) return inRange(RANGES.capacityLiters[lowerFirst(text)], Number(aboutWater[1]));
  throw new Error(`can't read: ${prompt}`);
}
const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));

type Op = '×' | '÷' | '+' | '−';
const apply = (x: number, op: Op, y: number) =>
  op === '×' ? x * y : op === '+' ? x + y : op === '−' ? x - y : y !== 0 && x % y === 0 ? x / y : NaN;

// Solves "x op y = z" or "z = x op y" for its one unknown ("?" or "n") by
// trying every value, so it shares nothing with the generators.
function solve(equation: string): number[] {
  const m = /^(\S+) ([×÷+−]) (\S+) = (\S+)$/.exec(equation) ?? /^(\S+) = (\S+) ([×÷+−]) (\S+)$/.exec(equation);
  if (!m) throw new Error(`not an equation: ${equation}`);
  const [x, op, y, z] = m[2] === '×' || m[2] === '÷' || m[2] === '+' || m[2] === '−' ? [m[1]!, m[2], m[3]!, m[4]!] : [m[2]!, m[3]!, m[4]!, m[1]!];
  const holds = (v: number) => {
    const val = (t: string) => (t === '?' || t === 'n' ? v : Number(t));
    return apply(val(x), op as Op, val(y)) === val(z);
  };
  return Array.from({ length: 1001 }, (_, v) => v).filter(holds);
}

// Compiles an expression with ( ), × ÷ before + −, and "?" or a letter as
// the unknown, tokenizing it once. A division that isn't whole is NaN, as in
// apply().
function compile(expr: string): (unknown: number) => number {
  const tokens = expr.match(/\d+|[?a-z×÷+−()]/g) ?? [];
  if (tokens.join('') !== expr.replace(/\s+/g, '')) throw new Error(`can't read: ${expr}`);
  return (unknown) => {
    let i = 0;
    const atom = (): number => {
      const t = tokens[i++]!;
      if (t === '(') {
        const v = sum();
        if (tokens[i++] !== ')') throw new Error(`can't read: ${expr}`);
        return v;
      }
      return t === '?' || /^[a-z]$/.test(t) ? unknown : Number(t);
    };
    const product = (): number => {
      let v = atom();
      while (tokens[i] === '×' || tokens[i] === '÷') {
        const op = tokens[i++] as Op;
        v = apply(v, op, atom());
      }
      return v;
    };
    const sum = (): number => {
      let v = product();
      while (tokens[i] === '+' || tokens[i] === '−') {
        const op = tokens[i++] as Op;
        v = apply(v, op, product());
      }
      return v;
    };
    const v = sum();
    if (i !== tokens.length) throw new Error(`can't read: ${expr}`);
    return v;
  };
}

const evaluate = (expr: string, unknown = NaN) => compile(expr)(unknown);

/** Every value of "?" from 0 to 1000 that makes "left = right" true. */
function solveExpressions(equation: string): number[] {
  const sides = equation.split(' = ');
  if (sides.length !== 2) throw new Error(`not an equation: ${equation}`);
  const [left, right] = sides.map(compile) as [(v: number) => number, (v: number) => number];
  return Array.from({ length: 1001 }, (_, v) => v).filter((v) => {
    const l = left(v);
    return Number.isFinite(l) && l === right(v);
  });
}

// "A and B want to find X. A says it is the same as Y. B says it is the same as Z. Who is right?"
function claims(prompt: string) {
  const m = /^(\w+) and (\w+) want to find (.+)\. \1 says it is the same as (.+)\. \2 says it is the same as (.+)\. Who is right\?$/.exec(prompt);
  if (!m) throw new Error(`can't read: ${prompt}`);
  const value = evaluate(m[3]!);
  return { first: m[1]!, second: m[2]!, value, firstRight: evaluate(m[4]!) === value, secondRight: evaluate(m[5]!) === value };
}

// Reads a two-step story sentence by sentence, from its words alone.
function twoStepValue(prompt: string): number {
  let v = NaN;
  let perPack = NaN;
  for (const sentence of prompt.split(/(?<=[.?]) /)) {
    const n = (re: RegExp) => re.exec(sentence)?.slice(1).map(Number);
    let m: number[] | undefined;
    if ((m = n(/^\w+ has (\d+) \w+ of (\d+) \w+\.$/))) v = m[0]! * m[1]!;
    else if ((m = n(/^\w+ has \$(\d+)\.$/))) v = m[0]!;
    else if ((m = n(/^\w+ buys (\d+) [a-z ]+ that cost \$(\d+) each\.$/))) v -= m[0]! * m[1]!;
    else if ((m = n(/^\w+ gives (\d+) \w+ to a \w+\.$/))) v -= m[0]!;
    else if ((m = n(/^\w+ finds (\d+) more \w+\.$/))) v += m[0]!;
    else if ((m = n(/^\w+ has (\d+) \w+ and gets (\d+) more\.$/))) v = m[0]! + m[1]!;
    else if ((m = n(/^\w+ puts (?:them|the good ones) equally (?:into|onto) (\d+) \w+\.$/))) v = apply(v, '÷', m[0]!);
    else if ((m = n(/^\w+ picks (\d+) \w+, and (\d+) of them are bad\.$/))) v = m[0]! - m[1]!;
    else if ((m = n(/^One \w+ has (\d+) red \w+ and (\d+) blue \w+\.$/))) perPack = m[0]! + m[1]!;
    else if ((m = n(/^\w+ buys (\d+) \w+\.$/))) v = perPack * m[0]!;
    else if ((m = n(/^\w+ shares (\d+) \w+ equally among (\d+) friends\.$/))) v = apply(m[0]!, '÷', m[1]!);
    else if ((m = n(/^Then the teacher gives each friend (\d+) more \w+\.$/))) v += m[0]!;
    else if (!/\?$/.test(sentence)) throw new Error(`can't read: ${sentence}`);
  }
  return v;
}

// An estimating story's numbers, each with the sign of the change it makes.
function estimateTerms(prompt: string): number[] {
  const [x, y, z] = numbers(prompt) as [number, number, number];
  const story = prompt.split('?')[0]!;
  const signs: [number, number] = /get off and \d+ people get on/.test(story)
    ? [-1, 1]
    : /adds \d+ new books, and then \d+ books are checked out/.test(story)
      ? [1, -1]
      : /sells \d+ muffins in the morning and \d+ muffins in the afternoon/.test(story)
        ? [-1, -1]
        : /collects \d+ cans on Monday, \d+ cans on Tuesday and \d+ cans on Wednesday/.test(story)
          ? [1, 1]
          : (() => {
              throw new Error(`can't read: ${prompt}`);
            })();
  return [x, signs[0] * y, signs[1] * z];
}

// "Find the missing number in the pattern: 3, 7, ?, 15, 19." The step comes
// from two neighbours that are both shown, and must fit every shown number.
function patternAnswer(prompt: string): number {
  const terms = /pattern: (.+)\.$/.exec(prompt)![1]!.split(', ').map((t) => (t === '?' ? NaN : Number(t)));
  const i = terms.findIndex((t) => Number.isNaN(t));
  const j = terms.findIndex((t, k) => k + 1 < terms.length && !Number.isNaN(t) && !Number.isNaN(terms[k + 1]!));
  const step = terms[j + 1]! - terms[j]!;
  const filled = terms.map((t, k) => (k === i ? terms[0]! + k * step : t));
  if (i === 0) throw new Error(`the first number is missing: ${prompt}`);
  for (let k = 1; k < filled.length; k++) expect(filled[k]! - filled[k - 1]!, prompt).toBe(step);
  return filled[i]!;
}

const digitSum = (n: number) => String(n).split('').reduce((sum, d) => sum + Number(d), 0);
const listed = (text: string) => numbers(text);

/** Whether a statement holds for every number from n × 1 to n × 10. */
function rowStatementHolds(n: number, statement: string): boolean {
  const row = Array.from({ length: 10 }, (_, i) => n * (i + 1));
  const ends = /^Every one ends in (.+)\.$/.exec(statement);
  const digits = /^Each one's digits add to (.+)\.$/.exec(statement);
  if (statement === 'Every one is even.') return row.every((x) => x % 2 === 0);
  if (statement === 'Every one is odd.') return row.every((x) => x % 2 === 1);
  if (statement === 'They go odd, even, odd, even.') return row.every((x, i) => x % 2 === (i % 2 === 0 ? 1 : 0));
  if (statement === 'They go even, odd, even, odd.') return row.every((x, i) => x % 2 === (i % 2 === 0 ? 0 : 1));
  if (ends) return row.every((x) => listed(ends[1]!).includes(x % 10));
  if (digits) return row.every((x) => listed(digits[1]!).includes(digitSum(x)));
  throw new Error(`can't read: ${statement}`);
}

/** Whether a claim about whole numbers holds, checked on every number from 1 to 20. */
function claimHolds(claim: string): boolean {
  const upTo20 = Array.from({ length: 20 }, (_, i) => i + 1);
  const evens = upTo20.filter((x) => x % 2 === 0);
  const odds = upTo20.filter((x) => x % 2 === 1);
  const isParity = (p: string) => (x: number) => (p === 'even' ? x % 2 === 0 : x % 2 === 1);
  const pairs = (xs: number[], ys: number[]) => xs.flatMap((x) => ys.map((y) => [x, y] as const));
  let m: RegExpExecArray | null;
  if ((m = /^the sum of (two odd numbers|two even numbers|an odd number and an even number) is always (even|odd)$/.exec(claim))) {
    const [xs, ys] = m[1] === 'two odd numbers' ? [odds, odds] : m[1] === 'two even numbers' ? [evens, evens] : [odds, evens];
    return pairs(xs, ys).every(([x, y]) => isParity(m![2]!)(x + y));
  }
  if ((m = /^(an odd number times an odd number|an even number times any number) is always (even|odd)$/.exec(claim))) {
    const [xs, ys] = m[1] === 'an odd number times an odd number' ? [odds, odds] : [evens, upTo20];
    return pairs(xs, ys).every(([x, y]) => isParity(m![2]!)(x * y));
  }
  if ((m = /^(\d+) times any number is always (even|odd)$/.exec(claim))) return upTo20.every((x) => isParity(m![2]!)(Number(m![1]) * x));
  if ((m = /^(\d+) times any number always ends in (.+)$/.exec(claim))) return upTo20.every((x) => listed(m![2]!).includes((Number(m![1]) * x) % 10));
  throw new Error(`can't read: ${claim}`);
}

// A whole-number line (grade 2): each mark worth \`unit\`, every long mark labelled with its value.
function wholeNumberLineProblems(f: NumberLineFigure, prompt: string) {
  const ticks = f.wholes * f.parts;
  const unit = f.unit!;
  expect(f.labels, prompt).toEqual(Array.from({ length: f.wholes + 1 }, (_, w) => ({ at: w * f.parts, text: String(w * f.parts * unit) })));
  expect(new Set(f.points.map((p) => p.at)).size, prompt).toBe(f.points.length);
  expect(f.description, prompt).toContain(`from 0 to ${ticks * unit}, with a mark for every ${unit} and a number at every ${f.parts * unit}.`);
  for (const p of f.points) {
    expect(Number.isInteger(p.at) && p.at > 0 && p.at < ticks, prompt).toBe(true);
    expect(f.description, prompt).toContain(`Point ${p.name} is ${p.at} ${p.at === 1 ? 'mark' : 'marks'} after 0.`);
  }
}

function numberLineProblems(f: NumberLineFigure, prompt: string) {
  if (f.unit !== undefined) return wholeNumberLineProblems(f, prompt);
  const ticks = f.wholes * f.parts;
  expect([1, 2], prompt).toContain(f.wholes);
  expect([2, 3, 4, 6, 8], prompt).toContain(f.parts);
  expect(f.labels, prompt).toEqual(Array.from({ length: f.wholes + 1 }, (_, w) => ({ at: w * f.parts, text: String(w) })));
  expect(new Set(f.points.map((p) => p.at)).size, prompt).toBe(f.points.length);
  expect(new Set(f.points.map((p) => p.name)).size, prompt).toBe(f.points.length);
  expect(f.description, prompt).toContain(`from 0 to ${f.wholes}, split into ${f.parts} equal parts`);
  for (const p of f.points) {
    expect(Number.isInteger(p.at) && p.at > 0 && p.at < ticks, prompt).toBe(true);
    expect(f.description, prompt).toContain(`Point ${p.name} is ${p.at} ${p.at === 1 ? 'part' : 'parts'} after 0.`);
  }
}

function rulerProblems(f: RulerFigure, prompt: string) {
  expect([2, 4], prompt).toContain(f.parts);
  const { from, to } = f.object;
  expect(Number.isInteger(to) && from === 0 && to > 0 && to <= f.inches * f.parts, prompt).toBe(true);
  const whole = Math.floor(to / f.parts);
  const rest = to % f.parts;
  expect(f.description, prompt).toContain(`from 0 to ${f.inches} inches, marked in ${f.parts === 4 ? 'fourths' : 'halves'} of an inch`);
  expect(f.description, prompt).toContain(`starts at 0 and ends ${rest} ${rest === 1 ? 'mark' : 'marks'} after the ${whole}-inch mark.`);
}

// A length as its value in wholes: "2 3/4" → 2.75, "1/2" → 0.5, "3" → 3.
function lengthValue(text: string): number {
  const m = /^(?:(\d+) )?(?:(\d+)\/(\d+))?$|^(\d+)$/.exec(text);
  if (!m) throw new Error(`can't read: ${text}`);
  if (m[4]) return Number(m[4]);
  return Number(m[1] ?? 0) + (m[2] ? Number(m[2]) / Number(m[3]) : 0);
}

function linePlotProblems(f: LinePlotFigure, prompt: string) {
  const steps = (f.to - f.from) * f.parts;
  expect([1, 2, 4, 8], prompt).toContain(f.parts);
  expect(new Set(f.marks.map((m) => m.at)).size, prompt).toBe(f.marks.length);
  for (const m of f.marks) {
    expect(Number.isInteger(m.at) && m.at >= 0 && m.at <= steps && m.count >= 1, prompt).toBe(true);
  }
  // The description names every stack by its value and unit, with its count of Xs, or of dots on a dot plot.
  const listed = [...f.description.matchAll(/(\d[\d/ ]*?) [a-z]+: (\d+) (Xs?|dots?)\./g)].map((d) => ({
    at: (lengthValue(d[1]!.trim()) - f.from) * f.parts,
    count: Number(d[2]),
    mark: d[3]!.replace(/s$/, ''),
  }));
  expect(listed.map(({ at, count }) => ({ at, count })), prompt).toEqual(f.marks);
  expect(new Set(listed.map((l) => l.mark)), prompt).toEqual(new Set([f.dots ? 'dot' : 'X']));
  if (f.dots) expect(f.parts === 1 && f.description.startsWith('A dot plot'), prompt).toBe(true);
}

// Touching bars over equal whole-number intervals, a whole-number count scale
// with room above the tallest bar, interval labels that fit under their bars
// at 7 units a character, and a description listing every interval's count.
function histogramProblems(f: HistogramFigure, prompt: string) {
  expect(f.counts.length >= 4 && f.counts.length <= 5, prompt).toBe(true);
  for (const c of f.counts) expect(Number.isInteger(c) && c >= 0, prompt).toBe(true);
  expect(f.step, prompt).toBe(1);
  expect(f.top > Math.max(...f.counts) && f.top <= 10, prompt).toBe(true);
  expect(f.label.length > 0 && f.countLabel.length > 0, prompt).toBe(true);
  const labels = f.counts.map((_, i) => `${f.from + i * f.width}–${f.from + (i + 1) * f.width - 1}`);
  for (const l of labels) expect(l.length * 7, prompt).toBeLessThanOrEqual((260 - 46 - 8) / f.counts.length - 4);
  const listed = [...f.description.matchAll(/(\d+) to (\d+): (\d+)\./g)].map((d) => `${d[1]}–${d[2]}: ${d[3]}`);
  expect(listed, prompt).toEqual(labels.map((l, i) => `${l}: ${f.counts[i]}`));
}

// Five values, strictly increasing, each on a numbered mark of the line; at
// most 13 marks; the description says where each part of the plot is drawn.
function boxPlotProblems(f: BoxPlotFigure, prompt: string) {
  expect((f.to - f.from) % f.step, prompt).toBe(0);
  expect((f.to - f.from) / f.step, prompt).toBeLessThanOrEqual(12);
  expect(f.values, prompt).toHaveLength(5);
  for (const [i, v] of f.values.entries()) {
    expect(v >= f.from && v <= f.to && (v - f.from) % f.step === 0, prompt).toBe(true);
    if (i > 0) expect(v, prompt).toBeGreaterThan(f.values[i - 1]!);
  }
  const m = /whisker starts at (\d+)\. The box runs from (\d+) to (\d+), with a line at (\d+)\. The right whisker ends at (\d+)\.$/.exec(f.description);
  expect(m, f.description).not.toBeNull();
  const [min, q1, q3, median, max] = m!.slice(1).map(Number);
  expect([min, q1, median, q3, max], prompt).toEqual(f.values);
  expect(f.label.length, prompt).toBeGreaterThan(0);
}

// Nets. Faces are rectangles with sides along the grid, or triangles; corners
// are whole grid points within 14 squares each way. Faces never overlap, and
// every face shares a whole edge with another, so the net is in one piece.
// The description lists every face, in order, as it is drawn. Then the net
// must fold: see netFolds.
type NetFace = GridPt[];
const isRect = (f: NetFace) => f.length === 4 && f.every((p, i) => p[0] === f[(i + 1) % 4]![0] || p[1] === f[(i + 1) % 4]![1]);
const sizeOf = (f: NetFace) => [Math.max(...f.map((p) => p[0])) - Math.min(...f.map((p) => p[0])), Math.max(...f.map((p) => p[1])) - Math.min(...f.map((p) => p[1]))] as const;
function inside(f: NetFace, x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = f.length - 1; i < f.length; j = i++) {
    const [xi, yi] = f[i]!;
    const [xj, yj] = f[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
const edgesOf = (f: NetFace) => f.map((p, i) => [p, f[(i + 1) % f.length]!] as const);
/** The length two edges share, if they lie along the same line. */
function shared([a, b]: readonly [GridPt, GridPt], [c, d]: readonly [GridPt, GridPt]): number {
  const cross = (o: GridPt, p: GridPt, q: GridPt) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  if (cross(a, b, c) !== 0 || cross(a, b, d) !== 0) return 0;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const t = (p: GridPt) => ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / len;
  const [lo, hi] = [Math.min(t(c), t(d)), Math.max(t(c), t(d))];
  return Math.max(0, Math.min(len, hi) - Math.max(0, lo));
}
const touching = (f: NetFace, g: NetFace) => edgesOf(f).some((e) => edgesOf(g).some((h) => shared(e, h) > 1e-9));

function netProblems(f: NetFigure, prompt: string) {
  const faces = f.faces as NetFace[];
  const all = faces.flat();
  expect(all.every(([x, y]) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x <= 14 && y <= 14), prompt).toBe(true);
  expect(Math.min(...all.map((p) => p[0])) === 0 && Math.min(...all.map((p) => p[1])) === 0, prompt).toBe(true);
  for (const face of faces) expect(isRect(face) || face.length === 3, prompt).toBe(true);
  // Two points in each grid square, off its diagonals, are covered by at most one face.
  const [w, h] = sizeOf(all);
  const overlaps: string[] = [];
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      for (const [dx, dy] of [[0.3, 0.6], [0.6, 0.3]] as const) if (faces.filter((face) => inside(face, x + dx, y + dy)).length > 1) overlaps.push(`${x + dx},${y + dy}`);
    }
  }
  expect(overlaps, prompt).toEqual([]);
  const reached = new Set([0]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const [i, face] of faces.entries()) {
      if (!reached.has(i) && [...reached].some((j) => touching(face, faces[j]!))) reached.add(i), (grew = true);
    }
  }
  expect(reached.size, prompt).toBe(faces.length);
  const listed = [...f.description.matchAll(/a (\d+) by (\d+) (rectangle|square)|a right triangle with legs of (\d+) and (\d+)|a triangle with a base of (\d+) and a height of (\d+)/g)];
  expect(f.description, prompt).toContain(`with ${faces.length} faces: `);
  expect(listed, f.description).toHaveLength(faces.length);
  for (const [i, m] of listed.entries()) {
    const face = faces[i]!;
    const [w, h] = sizeOf(face);
    if (m[1]) expect([isRect(face), Number(m[1]), Number(m[2]), m[3] === 'square'], f.description).toEqual([true, w, h, w === h]);
    else expect(face.length === 3 && polygonArea(face) === (Number(m[4] ?? m[6]) * Number(m[5] ?? m[7])) / 2, f.description).toBe(true);
  }
  netFolds(faces, prompt);
}

/**
 * Whether the net folds into the solid its faces make, by kind:
 * - box: four rectangles in a strip, as tall as each other, two widths in turn; the other two (the ends) on opposite
 *   sides of the strip, each on a strip face as wide as itself, and as tall as the strip's other width;
 * - triangular prism: three rectangles in a strip, as tall as each other; two right triangles on opposite sides, each
 *   with a leg along a strip face as wide as it, and its right angle at the strip edge it shares with the face as wide
 *   as its other leg (the faces at the two ends of the strip meet when it folds);
 * - square pyramid: a square with a triangle on each side, all with their tip over the middle of their side and the
 *   same height, more than half the square's side so they meet above it.
 */
function netFolds(faces: NetFace[], prompt: string) {
  const rects = faces.filter(isRect);
  const tris = faces.filter((face) => face.length === 3);
  if (tris.length === 4) {
    const [sq] = rects as [NetFace];
    const [s] = sizeOf(sq);
    expect(rects.length === 1 && sizeOf(sq)[0] === sizeOf(sq)[1], prompt).toBe(true);
    const heights = tris.map((t) => {
      const base = edgesOf(t).find((e) => edgesOf(sq).some((g) => Math.abs(shared(e, g) - s) < 1e-9))!;
      const tip = t.find((p) => p !== base[0] && p !== base[1])!;
      const mid: GridPt = [(base[0][0] + base[1][0]) / 2, (base[0][1] + base[1][1]) / 2];
      expect(Math.abs(tip[0] - mid[0]) === 0 || Math.abs(tip[1] - mid[1]) === 0, prompt).toBe(true);
      return Math.hypot(tip[0] - mid[0], tip[1] - mid[1]);
    });
    expect(new Set(heights).size === 1 && heights[0]! > s / 2, prompt).toBe(true);
    return;
  }
  // The strip: rectangles of one height in a horizontal row, or of one width in a column.
  const across = (r: NetFace) => sizeOf(r);
  const row = (rs: NetFace[], k: 0 | 1) =>
    rs.filter((r) => rs.filter((q) => Math.min(...q.map((p) => p[1 - k]!)) === Math.min(...r.map((p) => p[1 - k]!)) && across(q)[1 - k] === across(r)[1 - k]).length === (tris.length ? 3 : 4));
  const k: 0 | 1 = row(rects, 0).length ? 0 : 1;
  const strip = row(rects, k).sort((a, b) => Math.min(...a.map((p) => p[k]!)) - Math.min(...b.map((p) => p[k]!)));
  expect(strip.length, prompt).toBe(tris.length ? 3 : 4);
  const widths = strip.map((r) => across(r)[k]);
  for (let i = 1; i < strip.length; i++) expect(touching(strip[i - 1]!, strip[i]!), prompt).toBe(true);
  const ends = tris.length ? tris : rects.filter((r) => !strip.includes(r));
  expect(ends.length, prompt).toBe(2);
  const sides = ends.map((e) => {
    const on = strip.findIndex((r) => touching(r, e));
    expect(on, prompt).toBeGreaterThanOrEqual(0);
    const stripLo = Math.min(...strip[on]!.map((p) => p[1 - k]!));
    return { on, before: Math.min(...e.map((p) => p[1 - k]!)) < stripLo };
  });
  expect(sides[0]!.before, prompt).not.toBe(sides[1]!.before);
  if (!tris.length) {
    expect(widths[0] === widths[2] && widths[1] === widths[3], prompt).toBe(true);
    for (const [i, e] of ends.entries()) expect([across(e)[k], across(e)[1 - k]], prompt).toEqual([widths[sides[i]!.on], widths[(sides[i]!.on + 1) % 4]]);
    return;
  }
  for (const [i, t] of tris.entries()) {
    const on = sides[i]!.on;
    const r = strip[on]!;
    const lo = Math.min(...r.map((p) => p[k]!));
    const along = t.filter((p) => r.some((q) => q[1 - k] === p[1 - k]) && p[k]! >= lo && p[k]! <= lo + widths[on]!);
    expect(along, prompt).toHaveLength(2);
    const corner = along.find((p) => t.some((q) => q !== p && !along.includes(q) && q[k] === p[k]))!;
    const other = Math.abs(t.find((q) => !along.includes(q))![1 - k]! - corner[1 - k]!);
    expect(widths[on]! * other, prompt).toBe(12);
    const next = corner[k] === lo + widths[on]! ? (on + 1) % 3 : (on + 2) % 3;
    expect(widths[next], prompt).toBe(other);
  }
}

// Rays in order within a half turn, or all the way round with `full`; every
// part at least 25° so its label fits, the one across 0° too; known labels
// match the drawing; exactly one unknown ("?", "x" or an expression in x);
// the description names every known measure and the unknown's mark.
function angleProblems(f: AngleFigure, prompt: string) {
  expect(f.rays[0], prompt).toBeGreaterThanOrEqual(0);
  if (f.full) {
    expect(f.rays.at(-1), prompt).toBeLessThan(360);
    expect(f.rays[0]! + 360 - f.rays.at(-1)!, prompt).toBeGreaterThanOrEqual(25);
  } else expect(f.rays.at(-1), prompt).toBeLessThanOrEqual(180);
  for (let i = 1; i < f.rays.length; i++) expect(f.rays[i]! - f.rays[i - 1]!, prompt).toBeGreaterThanOrEqual(25);
  const unknowns = f.arcs.filter((a) => !a.label.endsWith('°'));
  expect(unknowns, prompt).toHaveLength(1);
  expect(unknowns[0]!.label, prompt).toMatch(/^(\?|\d*x( [+−] \d+)?)$/);
  for (const a of f.arcs) {
    expect(a.from < a.to && a.to < f.rays.length, prompt).toBe(true);
    if (a !== unknowns[0]) {
      expect(a.label, prompt).toBe(`${f.rays[a.to]! - f.rays[a.from]!}°`);
      expect(f.description, prompt).toContain(a.label);
    }
  }
  expect(f.description, prompt).toContain(unknowns[0]!.label === '?' ? 'question mark' : `marked ${unknowns[0]!.label}`);
}

/** The straight parts of a graph drawn as an open path, left to right. */
const graphParts = (f: CoordinateGridFigure) => {
  expect(f.path, f.description).toBe(true);
  return f.points.slice(1).map((p, i) => ({ from: f.points[i]!.name!, to: p.name!, rise: p.y - f.points[i]!.y, run: p.x - f.points[i]!.x }));
};

// Above right of a crossing lies between the line pointing right (0°) and the
// transversal going up (slant); below left is its vertical angle.
const transversalMeasure = (f: TransversalFigure, a: TransversalFigure['angles'][number]) => (a.corner === 'above-right' || a.corner === 'below-left' ? f.slant : 180 - f.slant);
const CORNER_WORDS = { 'above-right': 'above it on the right', 'above-left': 'above it on the left', 'below-left': 'below it on the left', 'below-right': 'below it on the right' };
function transversalProblems(f: TransversalFigure, prompt: string) {
  // Never close to perpendicular, so equal and supplementary angles look different.
  expect(Number.isInteger(f.slant) && f.slant >= 30 && f.slant <= 150 && Math.abs(f.slant - 90) >= 15, prompt).toBe(true);
  expect(new Set(f.angles.map((a) => `${a.crossing} ${a.corner}`)).size, prompt).toBe(f.angles.length);
  const unknowns = f.angles.filter((a) => !a.label.endsWith('°'));
  expect(unknowns, prompt).toHaveLength(1);
  expect(unknowns[0]!.label, prompt).toMatch(/^(x|\d+x [+−] \d+)$/);
  for (const a of f.angles) {
    if (a !== unknowns[0]) expect(a.label, prompt).toBe(`${transversalMeasure(f, a)}°`);
    expect(f.description, prompt).toContain(`crosses the ${a.crossing} line, the angle ${CORNER_WORDS[a.corner]} is marked ${a.label}`);
  }
}

/** The unknown angle's measure, from the drawing's rays. */
const unknownAngle = (f: AngleFigure) => {
  const u = f.arcs.find((a) => a.label === '?' || a.label === 'x')!;
  return f.rays[u.to]! - f.rays[u.from]!;
};

function pictureGraphProblems(f: PictureGraphFigure, prompt: string) {
  expect([2, 5, 10], prompt).toContain(f.perSymbol);
  expect(f.description, prompt).toContain(`Each symbol stands for ${f.perSymbol} kids.`);
  for (const row of f.rows) {
    expect(Number.isInteger(row.symbols) && row.symbols >= 1 && row.symbols <= 8, prompt).toBe(true);
    expect(f.description, prompt).toContain(`${row.name}: ${row.symbols} ${row.symbols === 1 ? 'symbol' : 'symbols'}.`);
  }
}

function barGraphProblems(f: BarGraphFigure, prompt: string) {
  expect([2, 5, 10], prompt).toContain(f.step);
  expect(f.top % f.step, prompt).toBe(0);
  expect(f.description, prompt).toContain(`counts by ${f.step}s from 0 to ${f.top}.`);
  for (const b of f.bars) {
    // On a grid line, or exactly halfway between two (never for a scale of 5).
    const onLine = b.value % f.step === 0;
    expect(onLine || (f.step !== 5 && b.value % (f.step / 2) === 0), prompt).toBe(true);
    expect(b.value > 0 && b.value < f.top, prompt).toBe(true);
    expect(f.description, prompt).toContain(
      onLine ? `The ${b.name} bar ends at the ${b.value} line.` : `The ${b.name} bar ends halfway between the ${b.value - f.step / 2} and ${b.value + f.step / 2} lines.`
    );
  }
}

/** How many chose a category, read from a picture graph (symbols times the key) or a bar graph. */
function graphValue(f: PictureGraphFigure | BarGraphFigure, name: string): number {
  if (f.kind === 'picture-graph') return f.rows.find((r) => r.name === name)!.symbols * f.perSymbol;
  return f.bars.find((b) => b.name === name)!.value;
}

/** A line plot's count over a length: the Xs above it, read from the figure. */
const countAt = (f: LinePlotFigure, length: string) => f.marks.find((m) => m.at === (lengthValue(length) - f.from) * f.parts)?.count ?? 0;

// Pre-K judges, from tables written here rather than the generator's.
const pictures = (text: string) => text.match(/\p{Extended_Pictographic}/gu) ?? [];
const firstPicture = (text: string) => pictures(text)[0];
const PK_SHAPES: Record<string, string> = { circle: '🔵', square: '🟥', triangle: '🔺', star: '⭐', heart: '❤', diamond: '🔷' };
const PK_CORNERS: Record<string, number> = { '🔺': 3, '🟥': 4, '🔵': 0 };
// Rough real lengths in centimeters.
const PK_SIZE_CM: Record<string, number> = {
  '🐜': 0.5, '🐞': 0.8, '🫐': 1.2, '🐭': 8, '🍎': 8, '🐣': 7, '🐱': 45, '🐰': 40, '🎒': 40,
  '🐴': 240, '🐄': 250, '🚗': 450, '🐘': 600, '🏠': 1000, '🚌': 1200,
};
// The first sound of a word: its first letter, with a hard c sounding like k.
const firstSound = (word: string) => (word[0] === 'c' ? 'k' : word[0]);
const RHYME_KEY: Record<string, string> = {
  cat: 'at', hat: 'at', bat: 'at', dog: 'og', frog: 'og', log: 'og', bee: 'ee', tree: 'ee', star: 'ar', car: 'ar',
  cake: 'ake', snake: 'ake', bear: 'air', pear: 'air', chair: 'air', moon: 'oon', spoon: 'oon', balloon: 'oon',
  mouse: 'ouse', house: 'ouse', goat: 'oat', boat: 'oat', coat: 'oat', fox: 'ocks', box: 'ocks', socks: 'ocks',
  fish: 'ish', dish: 'ish', clock: 'ock', rock: 'ock',
};
const SAYS: Record<string, string> = {
  moo: '🐄', woof: '🐶', meow: '🐱', oink: '🐷', quack: '🦆', baa: '🐑', neigh: '🐴', roar: '🦁', ribbit: '🐸', hoot: '🦉', buzz: '🐝', hiss: '🐍',
};
const FLIES = ['🐦', '🦋', '🦉', '🐝', '🦅'];
const SWIMS = ['🐟', '🐙', '🐳', '🦈', '🐬'];
const FACES: Record<string, string> = { happy: '😀', sad: '😢', angry: '😠', sleepy: '😴', surprised: '😮', scared: '😨', silly: '😜' };
const STORY_FEELING: Record<string, string> = {
  'You get a present.': 'happy',
  'Your ice cream falls on the floor.': 'sad',
  'It is late and you need to go to bed.': 'sleepy',
  'A friend takes your toy and will not give it back.': 'angry',
  'A big dog barks at you.': 'scared',
  'You play with your best friend.': 'happy',
  'You make a funny face in the mirror.': 'silly',
  'Your friend moves far away.': 'sad',
  'You hear a loud bang.': 'surprised',
  'You stay up very late at a party.': 'sleepy',
};

/** The next picture in a repeating row: the smallest period that fits it. */
function patternNext(row: string[]): string {
  const period = Array.from({ length: row.length - 1 }, (_, p) => p + 1).find((p) => row.every((x, i) => x === row[i % p]))!;
  return row[row.length % period]!;
}

/** Whether a Pre-K choice is right, judged without the answer key. */
function preKChoiceIsRight(id: string, prompt: string, text: string): boolean {
  let m: RegExpExecArray | null;
  switch (id) {
    case 'math-PK-count.how-many':
      return Number(text) === pictures(prompt).length;
    case 'math-PK-count.find-group':
      return pictures(text).length === Number(/has (\d+) /.exec(prompt)![1]);
    case 'math-PK-more-fewer.most': {
      const groups = prompt.split('? ')[1]!.split(' · ').map((g) => ({ e: firstPicture(g)!, n: pictures(g).length }));
      const counts = groups.map((g) => g.n);
      const want = /most\?/.test(prompt) ? Math.max(...counts) : Math.min(...counts);
      expect(counts.filter((c) => c === want), prompt).toHaveLength(1);
      return firstPicture(text) === groups.find((g) => g.n === want)!.e;
    }
    case 'math-PK-shapes.find-shape':
      return firstPicture(text) === PK_SHAPES[/is an? (\w+)\?$/.exec(prompt)![1]!];
    case 'math-PK-shapes.corners':
      return Number(text) === PK_CORNERS[firstPicture(prompt)!];
    case 'math-PK-patterns.next':
      return firstPicture(text) === patternNext(pictures(prompt.split('? ')[1]!.replace('❓', '')));
    case 'math-PK-sizes.biggest': {
      return true; // judged as a set below
    }
    case 'math-PK-numbers.find-number':
      return text === /number (\d+)\.$/.exec(prompt)![1];
    case 'ela-PK-letters.find-letter':
      return text === /letter (\w)\.$/.exec(prompt)![1];
    case 'ela-PK-sounds.same-start': {
      const target = /sound as (\w+)\?/.exec(prompt)![1]!;
      const word = text.split(' ')[1]!;
      return word !== target && firstSound(word) === firstSound(target);
    }
    case 'ela-PK-rhymes.rhymes-with': {
      const target = /rhymes with (\w+)\?/.exec(prompt)![1]!;
      const word = text.split(' ')[1]!;
      expect(RHYME_KEY[word], word).toBeDefined();
      return word !== target && RHYME_KEY[word] === RHYME_KEY[target];
    }
    case 'science-PK-animals.sounds':
      return firstPicture(text) === SAYS[/says "(\w+)"\?$/.exec(prompt)![1]!];
    case 'science-PK-animals.where-they-live':
      return (/fly\?$/.test(prompt) ? FLIES : SWIMS).includes(firstPicture(text)!);
    case 'social-studies-PK-feelings.faces':
      return firstPicture(text) === FACES[/looks (\w+)\?$/.exec(prompt)![1]!];
    case 'social-studies-PK-feelings.how-would-you-feel':
      if ((m = /^(.+\.) How might you feel\?$/.exec(prompt))) return firstPicture(text) === FACES[STORY_FEELING[m[1]!]!];
      throw new Error(`can't read: ${prompt}`);
    default:
      throw new Error(`no Pre-K judge for ${id}`);
  }
}

type GridPt = [number, number];
const sq = (a: GridPt, b: GridPt) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

/** What a polygon is, worked out from its corners alone. */
function classify(points: GridPt[]) {
  const n = points.length;
  const sides = points.map((p, i) => sq(p, points[(i + 1) % n]!));
  const right = points.filter((p, i) => {
    const a = points[(i + n - 1) % n]!;
    const b = points[(i + 1) % n]!;
    return (a[0] - p[0]) * (b[0] - p[0]) + (a[1] - p[1]) * (b[1] - p[1]) === 0;
  }).length;
  const quadrilateral = n === 4;
  const rhombus = quadrilateral && sides.every((s) => s === sides[0]);
  const rectangle = quadrilateral && right === 4;
  return { triangle: n === 3, quadrilateral, rhombus, rectangle, square: rhombus && rectangle, right };
}

// Kindergarten composing: the shape that parts joined edge to edge make. An edge piece two parts
// share is inside; the rest is the outline, and the corners where it turns name the shape.
function outlineOf(parts: GridPt[][]): GridPt[] {
  const same = (a: GridPt, b: GridPt) => a[0] === b[0] && a[1] === b[1];
  const turnOf = (o: GridPt, a: GridPt, b: GridPt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const corners = parts.flat();
  const pieces: [GridPt, GridPt][] = [];
  for (const s of parts) {
    s.forEach((a, i) => {
      const b = s[(i + 1) % s.length]!;
      // Every corner lying on this edge cuts it, so shared stretches line up piece for piece.
      const on = corners.filter((c) => turnOf(a, b, c) === 0 && (c[0] - a[0]) * (c[0] - b[0]) + (c[1] - a[1]) * (c[1] - b[1]) < 0);
      const stops = [a, ...on.sort((p, q) => sq(a, p) - sq(a, q)).filter((c, k, xs) => k === 0 || !same(c, xs[k - 1]!)), b];
      for (let k = 1; k < stops.length; k++) pieces.push([stops[k - 1]!, stops[k]!]);
    });
  }
  const edge = pieces.filter(([a, b]) => pieces.filter(([c, d]) => (same(a, c) && same(b, d)) || (same(a, d) && same(b, c))).length === 1);
  const ring: GridPt[] = [edge[0]![0]];
  let at = edge[0]![1];
  const left = edge.slice(1);
  while (left.length) {
    ring.push(at);
    const i = left.findIndex(([a, b]) => same(a, at) || same(b, at));
    expect(i, 'the outline is one closed loop').toBeGreaterThanOrEqual(0);
    const [a, b] = left.splice(i, 1)[0]!;
    at = same(a, at) ? b : a;
  }
  return ring.filter((p, i) => turnOf(ring[(i + ring.length - 1) % ring.length]!, p, ring[(i + 1) % ring.length]!) !== 0);
}
function shapeName(points: GridPt[]): string {
  const c = classify(points);
  if (c.triangle) return 'triangle';
  if (c.square) return 'square';
  if (c.rectangle) return 'rectangle';
  if (points.length === 4) {
    // Exactly one pair of opposite sides parallel.
    const side = (i: number) => [points[(i + 1) % 4]![0] - points[i]![0], points[(i + 1) % 4]![1] - points[i]![1]] as const;
    const parallel = (i: number) => side(i)[0] * side(i + 2)[1] - side(i)[1] * side(i + 2)[0] === 0;
    if (Number(parallel(0)) + Number(parallel(1)) === 1) return 'trapezoid';
  }
  return points.length === 6 ? 'hexagon' : `${points.length}-sided shape`;
}
const polygonArea = (pts: GridPt[]) => Math.abs(pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % pts.length]![1] - pts[(i + 1) % pts.length]![0] * p[1], 0)) / 2;

function togetherProblems(f: PolygonsFigure, prompt: string) {
  const parts = f.shapes.map((s) => s.points as GridPt[]);
  expect(parts.flat().every(([x, y]) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x <= 8 && y <= 8), prompt).toBe(true);
  const outline = outlineOf(parts);
  // The parts fill the outline exactly: no gaps and no overlaps.
  expect(parts.reduce((sum, p) => sum + polygonArea(p), 0), prompt).toBe(polygonArea(outline));
  // The description says what the parts are, and never names the whole unless the prompt does.
  const whole = shapeName(outline);
  // "Square corners" describes a corner, not the whole shape.
  if (!prompt.includes(whole)) expect(new RegExp(`\\b${whole}\\b(?! corners)`).test(f.description), `${prompt} ${f.description}`).toBe(false);
  const listed = /: (.+)\.$/.exec(f.description);
  if (listed) expect(listed[1]!.split(', '), f.description).toHaveLength(parts.length);
  else expect(f.description.startsWith(`${parts.length} `), f.description).toBe(true);
}

/** Whether a statement about a shape's names holds for it. */
function statementHolds(points: GridPt[], text: string): boolean {
  const c = classify(points);
  switch (text) {
    case 'It is a rectangle and a rhombus.':
      return c.rectangle && c.rhombus;
    case 'It is a rectangle but not a rhombus.':
      return c.rectangle && !c.rhombus;
    case 'It is a rhombus but not a rectangle.':
      return c.rhombus && !c.rectangle;
    case 'It is not a quadrilateral.':
      return !c.quadrilateral;
    case 'It is a square.':
      return c.square;
    default:
      throw new Error(`can't read: ${text}`);
  }
}

type Cells = { cols: number; rows: number; parts: number[] };
const partSizes = (p: Cells) => Array.from({ length: Math.max(...p.parts) + 1 }, (_, k) => p.parts.filter((x) => x === k).length);

/** A part's cells, as a shape that ignores where it sits, how it's turned and which way it faces. */
function shapeOf(p: Cells, part: number): string {
  const cells = p.parts.flatMap((x, i) => (x === part ? [[i % p.cols, Math.floor(i / p.cols)] as GridPt] : []));
  const forms = [0, 1, 2, 3].flatMap((turns) =>
    [false, true].map((flip) => {
      const moved = cells.map(([x, y]) => {
        let [a, b] = flip ? [-x, y] : [x, y];
        for (let t = 0; t < turns; t++) [a, b] = [-b, a];
        return [a, b] as GridPt;
      });
      const minX = Math.min(...moved.map((q) => q[0]));
      const minY = Math.min(...moved.map((q) => q[1]));
      return moved.map(([a, b]) => `${a - minX},${b - minY}`).sort().join(' ');
    })
  );
  return forms.sort()[0]!;
}

function connected(p: Cells, part: number): boolean {
  const cells = new Set(p.parts.flatMap((x, i) => (x === part ? [i] : [])));
  const start = [...cells][0]!;
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    const i = stack.pop()!;
    const [c, r] = [i % p.cols, Math.floor(i / p.cols)];
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const [nc, nr] = [c + dc, r + dr];
      const j = nr * p.cols + nc;
      if (nc >= 0 && nc < p.cols && nr >= 0 && nr < p.rows && cells.has(j) && !seen.has(j)) {
        seen.add(j);
        stack.push(j);
      }
    }
  }
  return seen.size === cells.size;
}

const FRACTION_PARTS: Record<string, number> = { halves: 2, thirds: 3, fourths: 4, sixths: 6, eighths: 8 };

function polygonsProblems(f: PolygonsFigure, prompt: string) {
  for (const s of f.shapes) {
    const pts = s.points as GridPt[];
    expect(pts.every(([x, y]) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x <= 4 && y <= 4), prompt).toBe(true);
    const c = classify(pts);
    // The description says what the marks show: equal sides and right angles.
    const said = s.name ? new RegExp(`Shape ${s.name} has ([^.]+)\\.`).exec(f.description)![1]! : /The shape has ([^.]+)\./.exec(f.description)![1]!;
    expect(said.startsWith(`${pts.length} sides`), prompt).toBe(true);
    if (c.quadrilateral) {
      expect(/all the same length/.test(said) && !/not all the same length/.test(said), `${prompt} ${said}`).toBe(c.rhombus);
      expect(/4 right angles/.test(said), `${prompt} ${said}`).toBe(c.rectangle);
      expect(/no right angles/.test(said), `${prompt} ${said}`).toBe(c.right === 0);
    }
  }
}

function partitionProblems(f: PartitionFigure, prompt: string) {
  for (const s of f.shapes) {
    expect(s.parts.length, prompt).toBe(s.cols * s.rows);
    const sizes = partSizes(s);
    expect(sizes.every((n) => n > 0), prompt).toBe(true);
    for (let k = 0; k < sizes.length; k++) expect(connected(s, k), prompt).toBe(true);
    const listed = sizes.length === 2 ? `${sizes[0]} and ${sizes[1]} squares` : `${sizes.slice(0, -1).join(', ')}, and ${sizes[sizes.length - 1]} squares`;
    expect(f.description, prompt).toContain(`${sizes.length} parts of ${listed}`);
  }
}

// Boxes stand side by side with their fronts lined up, so they share a width, and the description gives every edge.
function cubesProblems(f: CubesFigure, prompt: string) {
  expect([1, 2], prompt).toContain(f.boxes.length);
  const cubes = (n: number, edge: string) => `${n} ${n === 1 ? 'cube' : 'cubes'} ${edge}`;
  for (const b of f.boxes) {
    expect([b.length, b.width, b.height].every(Number.isInteger), prompt).toBe(true);
    expect(b.length >= 1 && b.length <= 6 && b.width >= 1 && b.width <= 4 && b.height >= 1 && b.height <= 5, prompt).toBe(true);
    expect(b.width, prompt).toBe(f.boxes[0]!.width);
    expect(f.description, prompt).toContain(`${cubes(b.length, 'long')}, ${cubes(b.width, 'wide')} and ${cubes(b.height, 'tall')}`);
  }
  if (f.boxes.length === 2) expect(f.boxes[0]!.height, prompt).not.toBe(f.boxes[1]!.height);
}
const cubesIn = (f: CubesFigure) => f.boxes.reduce((s, b) => s + b.length * b.width * b.height, 0);

// Ten squares on each axis. Points sit where gridlines cross, a letter never touches the point one square across and up, and the description gives every axis and point.
// −3 with a real minus sign, as figures write it.
const minusText = (n: number) => (n < 0 ? `−${-n}` : String(n));
// The first quadrant has ten squares on each axis; an axis that starts below 0 has up to twenty. Points sit where gridlines cross,
// a letter never touches the point one square across and up, and the description gives every axis and point.
function coordinateGridProblems(f: CoordinateGridFigure, prompt: string) {
  for (const [name, a] of [['x', f.x], ['y', f.y]] as const) {
    const from = a.from ?? 0;
    expect([1, 2, 3, 4, 5, 10], prompt).toContain(a.step);
    expect(from <= 0 && from % a.step === 0, prompt).toBe(true);
    if (from === 0) expect(a.top, prompt).toBe(10 * a.step);
    else expect((a.top - from) / a.step, prompt).toBeLessThanOrEqual(20);
    expect(f.description, prompt).toMatch(new RegExp(`the ${name}-axis (shows [^,]+ and )?is numbered ${a.step === 1 ? '' : `by ${a.step}s `}from ${minusText(from)} to ${a.top}[,.]`, 'i'));
  }
  // A second, dashed shape (`image`) has its corners named with primes and follows every rule the first does.
  const all = [...f.points, ...(f.image ?? [])];
  expect(new Set(all.map((p) => `${p.x},${p.y}`)).size, prompt).toBe(all.length);
  if (f.polygon) expect(f.points.length, prompt).toBeGreaterThanOrEqual(3);
  if (f.path) expect(!f.polygon && f.points.length >= 2, prompt).toBe(true);
  if (f.image) expect(f.polygon && f.image.length >= 3 && f.image.every((p) => /^[PQRSTW]′$/.test(p.name ?? '')), prompt).toBe(true);
  const names = all.flatMap((p) => (p.name ? [p.name] : []));
  expect(new Set(names).size, prompt).toBe(names.length);
  for (const p of all) {
    const inside = (v: number, a: CoordinateGridFigure['x']) => v >= (a.from ?? 0) && v <= a.top && v % a.step === 0;
    expect(inside(p.x, f.x) && inside(p.y, f.y), prompt).toBe(true);
    expect(f.description, prompt).toContain(`${p.name ? `Point ${p.name}` : 'A point'} lines up with ${minusText(p.x)} on the x-axis and ${minusText(p.y)} on the y-axis.`);
    // With the axes inside the grid, numbers sit just left of the y-axis and just below the x-axis, every other gridline past
    // ten squares, and the axis names sit past the far ends: a point must keep clear of all of them.
    if ((f.x.from ?? 0) < 0 && (f.y.from ?? 0) < 0) {
      const many = Math.max((f.x.top - f.x.from!) / f.x.step, (f.y.top - f.y.from!) / f.y.step) > 10;
      const numberedAt = (v: number, step: number) => v !== 0 && (!many || (v / step) % 2 === 0);
      expect(p.x < f.x.top && p.y < f.y.top, prompt).toBe(true);
      expect(p.x === -f.x.step && (numberedAt(p.y, f.y.step) || p.y === -f.y.step), prompt).toBe(false);
      expect(p.y === -f.y.step && numberedAt(p.x, f.x.step), prompt).toBe(false);
    }
    if (!p.name) continue;
    expect(['P', 'Q', 'R', 'S', 'T', 'W'], prompt).toContain(p.name.replace('′', ''));
    expect(all.some((q) => (q.x - p.x) / f.x.step === 1 && (q.y - p.y) / f.y.step === 1), prompt).toBe(false);
  }
  expect(f.description.match(/ lines up with /g)?.length, prompt).toBe(all.length);
}
const gridPoint = (f: Figure | undefined, name: string) => (f as CoordinateGridFigure).points.find((p) => p.name === name)!;
const pointNamed = (text: string) => /^Point ([A-Z])$/.exec(text)![1]!;

// Whole numbers, reading 3,400 as one number.
const numbers = (text: string) => (text.match(/\d{1,3}(?:,\d{3})+(?!\d)|\d+/g) ?? []).map((t) => Number(t.replace(/,/g, '')));
const withoutCommas = (text: string) => text.replace(/(\d),(?=\d{3}(?!\d))/g, '$1');
const fractionsIn = (text: string) => [...text.matchAll(/(\d+)\/(\d+)/g)].map((m) => [Number(m[1]), Number(m[2])] as [number, number]);
const optionTexts = (q: Question) => ('options' in q ? q.options.map((o) => o.content.text) : []);

// Values a choice from its words alone, so the judge shares nothing with the generator.
function meaningValue(text: string): number {
  if (/^\d+( \+ \d+)+$/.test(text)) return numbers(text).reduce((x, y) => x + y, 0);
  const [x, y] = numbers(text) as [number, number];
  if (/^\d+ × \d+$/.test(text)) return x * y;
  if (/^\d+ \w+ with \d+ \w+ (in|on) each \w+$/.test(text)) return x * y;
  if (/^\d+ \w+ with \d+ \w+ in all$/.test(text)) return y;
  if (/^\d+ \w+ (in|on) one \w+ and \d+ \w+ (in|on) another$/.test(text)) return x + y;
  if (/^\d+ (rows of \d+ dots|jumps of \d+ on a number line)$/.test(text)) return x * y;
  throw new Error(`can't read: ${text}`);
}

function storyValue(text: string): number {
  const [x, y] = numbers(text) as [number, number];
  if (/^\d+ \w+ put equally (into|onto) \d+ \w+$/.test(text) || /^\d+ \w+ put (into|onto) \w+ of \d+$/.test(text)) return x / y;
  if (/^\d+ \w+ with \d+ taken out$/.test(text)) return x - y;
  if (/^\d+ \w+ with \d+ \w+ (in|on) each$/.test(text)) return x * y;
  throw new Error(`can't read: ${text}`);
}

function storyCount(prompt: string, text: string): number {
  const sharing = /puts (\d+) \w+ equally (?:into|onto) (\d+) \w+\./.exec(prompt);
  const grouping = /puts (\d+) \w+ (?:into|onto) \w+, with (\d+) (?:in|on) each \w+\./.exec(prompt);
  const [total, n] = (sharing ?? grouping)!.slice(1).map(Number) as [number, number];
  const containers = sharing ? n : total / n;
  if (/ fills$/.test(text)) return containers;
  if (/ each \w+$/.test(text)) return total / containers;
  if (/ in all$/.test(text)) return total;
  if (/ are left$/.test(text)) return 0; // every one was put away
  throw new Error(`can't read: ${text}`);
}

// Kindergarten judges, from what's on screen: pictures counted, numbers read from the words.
const K_EMPTY = ['🪹', '🫙', '🧺'];
const K_EMPTY_BOX = '⚪';
const withoutPictures = (text: string) => text.replace(/\s*[\p{Extended_Pictographic}\uFE0F·\s]+$/u, '');

// Rough real sizes, written apart from the generator's: grams, centimeters long, centimeters tall, milliliters held.
const K_SIZES: Record<string, Record<string, number>> = {
  weight: { '🪶': 2, '✏': 5, '🍎': 180, '📕': 450, '🐱': 4500, '🧒': 18000, '🐴': 450000, '🐘': 6000000 },
  length: { '📎': 3, '🖍': 8, '✏': 19, '📏': 30, '🐍': 150, '🚌': 1100, '🚂': 3000 },
  height: { '🐌': 3, '🐭': 6, '🐱': 25, '🧒': 105, '🦒': 550, '🏢': 4000 },
  holds: { '🥄': 10, '☕': 300, '🫖': 1200, '🪣': 8000, '🛁': 150000 },
};
const K_CAN_MEASURE: Record<string, string[]> = {
  crayon: ['long', 'heavy'], backpack: ['heavy', 'holds'], tree: ['tall', 'heavy'], snake: ['long', 'heavy'], bucket: ['holds', 'heavy', 'tall'],
  cup: ['holds', 'heavy'], giraffe: ['tall', 'heavy'], ruler: ['long'], pumpkin: ['heavy'], bathtub: ['holds', 'long'],
};
const K_MEASURE_WORDS: Record<string, string> = { 'how long it is': 'long', 'how tall it is': 'tall', 'how heavy it is': 'heavy', 'how much it holds': 'holds' };
const K_KIND: Record<string, string> = {
  apples: '🍎', bananas: '🍌', pears: '🍐', strawberries: '🍓', dogs: '🐶', cats: '🐱', rabbits: '🐰', frogs: '🐸', 'teddy bears': '🧸', balls: '⚽',
  kites: '🪁', 'toy trains': '🚂', triangles: '🔺', squares: '🟦', stars: '⭐', hearts: '❤', cars: '🚗', buses: '🚌', bikes: '🚲', tractors: '🚜',
};
const K_FLAT = ['🟥', '🟦', '🟩', '🔺', '🔷', '🔶'];
const K_SOLID: Record<string, string> = { '⚽': 'sphere', '🏀': 'sphere', '🍊': 'sphere', '🌍': 'sphere', '📦': 'cube', '🎁': 'cube', '🥫': 'cylinder', '🥁': 'cylinder', '🧻': 'cylinder', '🍦': 'cone' };
const K_SIDES: Record<string, number> = { triangle: 3, square: 4, rectangle: 4, hexagon: 6 };

/** The size table a comparison uses: "shorter" can be length or height, whichever has every picture in it. */
function kindergartenSizes(prompt: string, emoji: string[]): Record<string, number> {
  const named = /heavier|lighter/.test(prompt) ? ['weight'] : /longer/.test(prompt) ? ['length'] : /taller/.test(prompt) ? ['height'] : /holds/.test(prompt) ? ['holds'] : ['length', 'height'];
  const fits = named.filter((k) => emoji.every((e) => K_SIZES[k]![e] !== undefined));
  expect(fits, prompt).toHaveLength(1);
  return K_SIZES[fits[0]!]!;
}

/** The shape a child builds from what the prompt says it used. */
function builtShape(prompt: string): string {
  if (/(all the same length|of the same length)/.test(prompt)) return 'square';
  if (/2 long/.test(prompt)) return 'rectangle';
  const sticks = Number(/with (\d+) sticks/.exec(prompt)![1]);
  return Object.keys(K_SIDES).find((k) => K_SIDES[k] === sticks && k !== 'square' && k !== 'rectangle')!;
}

function kindergartenAnswer(id: string, prompt: string, figure?: Figure): number | null {
  const n = numbers(withoutPictures(prompt));
  let m: RegExpExecArray | null;
  switch (id) {
    case 'math-K-how-many.count': {
      const pics = pictures(prompt);
      return pics.length === 1 && K_EMPTY.includes(pics[0]!) ? 0 : pics.length;
    }
    case 'math-K-how-many.count-out':
      return Number(/has (\d+) /.exec(prompt)![1]);
    case 'math-K-one-more.one-more':
      expect(pictures(prompt).length, prompt).toBe(n[0]! + 1);
      return pictures(prompt).length;
    case 'math-K-one-more.same-count':
      return n[0]!;
    case 'math-K-number-pairs.two-kinds': {
      const [total, given] = n as [number, number];
      const [first, second] = prompt.split('? ')[1]!.split(' · ') as [string, string];
      expect([pictures(first).length, pictures(second).length], prompt).toEqual([given, total - given]);
      return total - given;
    }
    case 'math-K-number-pairs.another-way':
      return null;
    case 'math-K-make-ten.ten-frame':
      expect(pictures(prompt), prompt).toHaveLength(10);
      return pictures(prompt).filter((p) => p === K_EMPTY_BOX).length;
    case 'math-K-make-ten.equation':
      if ((m = /has (\d+) .+ to have 10\?/.exec(prompt))) return 10 - Number(m[1]);
      break;
    case 'math-K-teen-numbers.count':
      expect(new Set(pictures(prompt).slice(0, 10)).size, prompt).toBe(1);
      return pictures(prompt).length;
    case 'math-K-teen-numbers.ten-and-ones':
      if ((m = /^Which is the same as (\d+)\?$/.exec(prompt))) return Number(m[1]);
      if ((m = /box of 10 .+ and (\d+) more/.exec(prompt))) return 10 + Number(m[1]);
      break;
    case 'math-K-sort-count.how-many-of':
      return pictures(prompt).filter((p) => p === K_KIND[/How many (.+) are there\?/.exec(prompt)![1]!]).length;
    case 'math-K-build-shapes.how-many':
      return K_SIDES[/builds an? (\w+) with/.exec(prompt)![1]!]!;
    case 'math-K-compose-shapes.how-many': {
      const parts = (figure as PolygonsFigure).shapes.map((sh) => sh.points as GridPt[]);
      const part = /How many (\w+)s are in it\?$/.exec(prompt)![1]!;
      expect(parts.map(shapeName), prompt).toEqual(parts.map(() => part));
      return parts.length;
    }
    case 'math-K-compose-shapes.what-shape':
    case 'math-K-measure.compare':
    case 'math-K-measure.what-to-measure':
    case 'math-K-sort-count.most-fewest':
    case 'math-K-flat-solid.flat-or-solid':
    case 'math-K-flat-solid.solid-name':
    case 'math-K-build-shapes.which-shape':
      return null;
  }
  const found = solve(withoutPictures(prompt));
  expect(found, prompt).toHaveLength(1);
  return found[0]!;
}

function kindergartenChoiceIsRight(id: string, prompt: string, text: string, answer: number, figure?: Figure): boolean {
  switch (id) {
    case 'math-K-how-many.count-out':
      return new Set(pictures(text)).size === 1 && pictures(text).length === answer;
    case 'math-K-number-pairs.another-way': {
      const [a, b, total] = /^(\d+) and (\d+) make (\d+)\./.exec(prompt)!.slice(1).map(Number) as [number, number, number];
      const [p, q] = /^(\d+) and (\d+)$/.exec(text)!.slice(1).map(Number) as [number, number];
      const given = (p === a && q === b) || (p === b && q === a);
      return p + q === total && !given;
    }
    case 'math-K-teen-numbers.ten-and-ones': {
      const sum = /^(\d+) \+ (\d+)$/.exec(text);
      return sum ? Number(sum[1]) + Number(sum[2]) === answer : Number(text) === answer;
    }
    case 'math-K-measure.compare': {
      const ref = pictures(prompt).at(-1)!;
      const sizes = kindergartenSizes(prompt, [ref, firstPicture(text)!]);
      const [mine, theirs] = [sizes[firstPicture(text)!]!, sizes[ref]!];
      const more = /heavier|longer|taller|holds more/.test(prompt);
      const right = more ? mine >= 2 * theirs : 2 * mine <= theirs;
      // A wrong choice is clearly on the other side, never a close call.
      if (!right) expect(more ? 2 * mine <= theirs : mine >= 2 * theirs, `${prompt} → ${text}`).toBe(true);
      return right;
    }
    case 'math-K-measure.what-to-measure': {
      const thing = /^Look at the (\w+)\./.exec(prompt)![1]!;
      return (K_CAN_MEASURE[thing] ?? []).includes(K_MEASURE_WORDS[text] ?? '');
    }
    case 'math-K-sort-count.most-fewest': {
      const shown: string[] = pictures(prompt);
      const count = (e: string) => shown.filter((p) => p === e).length;
      const counts = Object.values(K_KIND).filter((e) => shown.includes(e)).map(count);
      const want = /the most\?/.test(prompt) ? Math.max(...counts) : Math.min(...counts);
      expect(counts.filter((c) => c === want), prompt).toHaveLength(1);
      return count(firstPicture(text)!) === want;
    }
    case 'math-K-flat-solid.flat-or-solid':
      return /solid\?$/.test(prompt) ? K_SOLID[firstPicture(text)!] !== undefined : K_FLAT.includes(firstPicture(text)!);
    case 'math-K-flat-solid.solid-name':
      return K_SOLID[firstPicture(text)!] === /shaped like an? (\w+)\?/.exec(prompt)![1];
    case 'math-K-build-shapes.which-shape':
      return text === builtShape(prompt);
    case 'math-K-compose-shapes.what-shape': {
      const parts = (figure as PolygonsFigure).shapes.map((sh) => sh.points as GridPt[]);
      const named = /^\w+ (\w+)s touch side to side\./.exec(prompt)![1]!;
      if (named !== 'shape') expect(parts.map(shapeName), prompt).toEqual(parts.map(() => named));
      return text === shapeName(outlineOf(parts));
    }
    default:
      return Number(text) === answer;
  }
}

// Grade 1 judges, from the words, the equations and the drawn parts.
const G1_WORD = { a: 1, an: 1, two: 2, three: 3, four: 4 } as Record<string, number>;
/** "two triangles and a square" as a sorted list of kinds. */
const kindsSaid = (text: string) =>
  [...text.matchAll(/\b(a|an|two|three|four) (triangle|square|rectangle|trapezoid)s?\b/g)].flatMap((m) => Array.from({ length: G1_WORD[m[1]!]! }, () => m[2]!)).sort();
// What a kind can also rightly be called: a square is a rectangle, and both are trapezoids by the inclusive definition.
const G1_ALSO: Record<string, string[]> = { square: ['rectangle', 'trapezoid'], rectangle: ['trapezoid'] };
function namesFit(actual: string[], said: string[]): boolean {
  if (actual.length !== said.length) return false;
  const left = [...said];
  // Match the most specific parts first, so a square doesn't use up the only "rectangle".
  for (const a of [...actual].sort((x, y) => (G1_ALSO[y]?.length ?? 0) - (G1_ALSO[x]?.length ?? 0))) {
    const i = left.indexOf(a);
    const j = i >= 0 ? i : left.findIndex((k) => G1_ALSO[a]?.includes(k));
    if (j < 0) return false;
    left.splice(j, 1);
  }
  return true;
}
const partsOf = (figure?: Figure) => (figure as PolygonsFigure).shapes.map((sh) => sh.points as GridPt[]);

function gradeOneAnswer(id: string, prompt: string, figure?: Figure): number | null {
  const n = numbers(prompt);
  let m: RegExpExecArray | null;
  switch (id) {
    case 'math-1-add-three.story':
      return n[0]! + n[1]! + n[2]!;
    case 'math-1-add-properties.turn-around': {
      m = /^(\d+) \+ (\d+) = (\d+)\. What is (\d+) \+ (\d+)\?$/.exec(prompt)!;
      const [a, b, c, d, e] = m.slice(1).map(Number) as [number, number, number, number, number];
      expect([a + b === c, d === b && e === a], prompt).toEqual([true, true]);
      return d + e;
    }
    case 'math-1-subtract-think-add.missing-addend': {
      m = /find (\d+) − (\d+)\. What number makes (\d+) \+ \? = (\d+) true\?$/.exec(prompt)!;
      const [whole, part, part2, whole2] = m.slice(1).map(Number) as [number, number, number, number];
      expect([part2, whole2], prompt).toEqual([part, whole]);
      return whole - part;
    }
    case 'math-1-count-on.count-on':
      m = /add (\d+) \+ (\d+)\./.exec(prompt)!;
      return Number(m[1]) + Number(m[2]);
    case 'math-1-count-on.count-back':
      m = /subtract (\d+) − (\d+)\./.exec(prompt)!;
      return Number(m[1]) - Number(m[2]);
    case 'math-1-subtract-tens.tens':
      m = /(\d+) − (\d+) = \? tens$/.exec(prompt)!;
      return (Number(m[1]) - Number(m[2])) / 10;
    case 'math-1-compose-shapes.how-many-of': {
      const kind = /How many (\w+)s are in it\?$/.exec(prompt)![1]!;
      const names = partsOf(figure).map(shapeName);
      // Never a kind that another part could also be called.
      expect(names.some((k) => G1_ALSO[k]?.includes(kind)), prompt).toBe(false);
      return names.filter((k) => k === kind).length;
    }
    case 'math-1-find-unknown.addition':
    case 'math-1-find-unknown.subtraction':
    case 'math-1-subtract-tens.equation': {
      const found = solve(prompt);
      expect(found, prompt).toHaveLength(1);
      return found[0]!;
    }
    default:
      return null;
  }
}

function gradeOneChoiceIsRight(id: string, prompt: string, text: string, answer: number, figure?: Figure): boolean {
  const n = numbers(prompt);
  switch (id) {
    case 'math-1-add-three.which-equation': {
      const m = /^(\d+) \+ (\d+) \+ (\d+) = \?$/.exec(text);
      return !!m && m.slice(1).map(Number).sort().join() === n.slice(0, 3).sort().join();
    }
    case 'math-1-add-properties.make-ten-first': {
      const [x, y] = text.split(' + ').map(Number) as [number, number];
      return (x === 10 || y === 10) && x + y === n[0]! + n[1]! + n[2]!;
    }
    case 'math-1-subtract-think-add.which-fact':
    case 'math-1-subtract-tens.which-fact': {
      const [whole, part] = /find (\d+) − (\d+)\?$/.exec(prompt)!.slice(1).map(Number) as [number, number];
      const [x, y, z] = /^(\d+) \+ (\d+) = (\d+)$/.exec(text)!.slice(1).map(Number) as [number, number, number];
      expect(x + y, text).toBe(z);
      return z === whole && (x === part || y === part);
    }
    case 'math-1-count-on.which-count': {
      const [start, k] = /add (\d+) \+ (\d+)\./.exec(prompt)!.slice(1).map(Number) as [number, number];
      return numbers(text).join() === Array.from({ length: k }, (_, i) => start + 1 + i).join();
    }
    case 'math-1-compose-shapes.what-shape':
      return text === shapeName(outlineOf(partsOf(figure)));
    case 'math-1-compose-shapes.which-parts': {
      const actual = partsOf(figure).map(shapeName).sort();
      const said = kindsSaid(text);
      const right = said.join() === actual.join();
      // A wrong mix is never also a true way to name the parts.
      if (!right) expect(namesFit(actual, said), `${prompt} → ${text}`).toBe(false);
      return right;
    }
    default:
      return Number(text) === answer;
  }
}

// Grade 2 judges. Unit lengths are rough centimeters written here; only which is longer matters.
const G2_UNIT_CM: Record<string, number> = { 'paper clip': 3, crayon: 8, pencil: 19, cube: 2 };
/** "6 inches: 3 Xs." pairs from a line plot's description, checked against its marks. */
function lengthsPlotted(f: LinePlotFigure): Map<number, number> {
  const said = new Map([...f.description.matchAll(/(\d+) inch(?:es)?: (\d+) Xs?\./g)].map((m) => [Number(m[1]), Number(m[2])] as const));
  expect([...said].map(([len, n]) => ({ at: len - f.from, count: n })), f.description).toEqual(f.marks);
  return said;
}

function gradeTwoAnswer(id: string, prompt: string, figure?: Figure): number | null {
  const n = numbers(prompt);
  let m: RegExpExecArray | null;
  switch (id) {
    case 'math-2-add-four.add':
    case 'math-2-add-four.story':
      return n.reduce((a, b) => a + b, 0);
    case 'math-2-line-plots.how-many-at':
      m = /are (\d+) inch(?:es)? long\?$/.exec(prompt)!;
      return lengthsPlotted(figure as LinePlotFigure).get(Number(m[1])) ?? 0;
    case 'math-2-line-plots.total':
      return [...lengthsPlotted(figure as LinePlotFigure).values()].reduce((a, b) => a + b, 0);
    case 'math-2-line-plots.how-many-more': {
      m = /are (\d+) inch(?:es)? long than (\d+) inch(?:es)? long\?$/.exec(prompt)!;
      const at = lengthsPlotted(figure as LinePlotFigure);
      return (at.get(Number(m[1])) ?? 0) - (at.get(Number(m[2])) ?? 0);
    }
    default:
      return null;
  }
}

function gradeTwoChoiceIsRight(id: string, prompt: string, text: string, answer: number, figure?: Figure): boolean {
  const n = numbers(prompt);
  let m: RegExpExecArray | null;
  switch (id) {
    case 'math-2-explain-strategies.tens-and-ones': {
      // Every step stated must be true arithmetic; the right one ends on the sum.
      for (const [, x, op, y, z] of text.matchAll(/(\d+) ([+−]) (\d+) = (\d+)/g)) expect(apply(Number(x), op as Op, Number(y)), text).toBe(Number(z));
      m = /so (\d+) \+ (\d+) = (\d+)$/.exec(text);
      return !!m && Number(m[3]) === n[0]! + n[1]! && Number(m[1]) % 10 === 0;
    }
    case 'math-2-explain-strategies.why-it-works': {
      const b = n[1]!;
      m = /split (\d+) into (\d+) and (\d+), so all of (\d+) was added\.$/.exec(text);
      return !!m && Number(m[1]) === b && Number(m[2]) + Number(m[3]) === b && Number(m[4]) === b;
    }
    case 'math-2-explain-strategies.check-subtraction': {
      const [c, b, d] = n as [number, number, number];
      expect(c - b, prompt).toBe(d);
      const [x, y, z] = /^(\d+) \+ (\d+) = (\d+)$/.exec(text)!.slice(1).map(Number) as [number, number, number];
      expect(x + y, text).toBe(z);
      return z === c && [x, y].sort().join() === [b, d].sort().join();
    }
    case 'math-2-measure-two-units.more-or-fewer': {
      m = /with (paper clip|crayon|pencil|cube)s and counts \d+\. Then .+ with (paper clip|crayon|pencil|cube)s/.exec(prompt)!;
      const longer = G2_UNIT_CM[m[2]!]! > G2_UNIT_CM[m[1]!]!;
      return longer ? /^Fewer, because each .+ is longer\.$/.test(text) : /^More, because each .+ is shorter\.$/.test(text);
    }
    case 'math-2-measure-two-units.which-unit': {
      const units = [...prompt.matchAll(/(\d+) (paper clip|crayon|pencil|cube)s long/g)].map((x) => ({ n: Number(x[1]), u: x[2]! }));
      // Fewer of a unit across the same thing means a longer unit, and the sizes agree.
      const [fewer, more] = units.sort((a, b) => a.n - b.n) as [{ n: number; u: string }, { n: number; u: string }];
      expect(G2_UNIT_CM[fewer.u]! > G2_UNIT_CM[more.u]!, prompt).toBe(true);
      return text === `a ${fewer.u}`;
    }
    case 'math-2-line-plots.most-common': {
      const at = lengthsPlotted(figure as LinePlotFigure);
      const top = Math.max(...at.values());
      expect([...at.values()].filter((c) => c === top), prompt).toHaveLength(1);
      return at.get(numbers(text)[0]!) === top;
    }
    default:
      return Number(text) === answer;
  }
}

// Grade 6 judges. An expression is read with its own small parser: numbers, single letters, + − × ÷, parentheses,
// a number or letter written next to a letter or "(" to multiply, and exponents ² ³ ⁴ ⁵ on the letter before them.
const POWERS: Record<string, number> = { '²': 2, '³': 3, '⁴': 4, '⁵': 5 };
function algebra(text: string, vars: Record<string, number>): number {
  const tokens = text.replace(/,/g, '').match(/\d+(?:\.\d+)?|[A-Za-z]|[()+−×÷²³⁴⁵]/g) ?? [];
  let i = 0;
  const atom = (): number => {
    const t = tokens[i++]!;
    let v: number;
    if (t === '(') {
      v = sum();
      expect(tokens[i++], text).toBe(')');
    } else if (/^[A-Za-z]$/.test(t)) {
      expect(vars[t], `${text}: ${t}`).toBeDefined();
      v = vars[t]!;
    } else v = Number(t);
    while (tokens[i]! in POWERS) v **= POWERS[tokens[i++]!]!;
    return v;
  };
  const product = (): number => {
    let v = atom();
    for (;;) {
      const t = tokens[i];
      if (t === '×') (i++, (v *= atom()));
      else if (t === '÷') (i++, (v /= atom()));
      else if (t !== undefined && (t === '(' || /^[A-Za-z]$/.test(t))) v *= atom();
      else return v;
    }
  };
  const sum = (): number => {
    let v = product();
    while (tokens[i] === '+' || tokens[i] === '−') v = tokens[i++] === '+' ? v + product() : v - product();
    return v;
  };
  const v = sum();
  expect(i, text).toBe(tokens.length);
  return v;
}
const lettersIn = (...texts: string[]) => [...new Set(texts.flatMap((t) => t.match(/[A-Za-z]/g) ?? []))];
/** Same value for every letter at several values, including fractional ones. */
function sameValues(a: string, b: string): boolean {
  const letters = lettersIn(a, b);
  return [2, 3.5, 7, 11.25].every((t, n) => {
    const vars = Object.fromEntries(letters.map((l, j) => [l, t + j * 1.75 + n]));
    return Math.abs(algebra(a, vars) - algebra(b, vars)) < 1e-9;
  });
}
/** "y = 3x" holds for the pair. */
const holdsFor = (equation: string, vars: Record<string, number>) => {
  const [lhs, rhs] = equation.split(' = ') as [string, string];
  return Math.abs(algebra(lhs, vars) - algebra(rhs, vars)) < 1e-9;
};
/** A decimal as [whole number, places]: "37.4" → [374, 1]. */
const decimalOf = (t: string): [number, number] => {
  const [w, f = ''] = t.replace(/,/g, '').split('.') as [string, string?];
  return [Number(w + f), f.length];
};
/** A signed number written with a real minus: "−4.5" → -4.5. */
const signedNumber = (t: string) => Number(t.replace('−', '-'));
const gcdOf = (a: number, b: number): number => (b === 0 ? a : gcdOf(b, a % b));

function gradeSixAnswer(id: string, prompt: string, figure?: Figure): number | null {
  switch (id) {
    case 'math-6-long-division.quotient': {
      const [n, d] = numbers(prompt) as [number, number];
      expect(n % d, prompt).toBe(0);
      return n / d;
    }
    // The dividend is the number over 1,000; the story says what the remainder means.
    case 'math-6-long-division.word-problem': {
      const ns = numbers(prompt);
      const [n, d] = [Math.max(...ns), Math.min(...ns)];
      if (/left over\?$/.test(prompt)) return n % d;
      if (/How many (trips|buses)/.test(prompt)) return Math.ceil(n / d);
      if (/fill completely\?$|bracelets can/.test(prompt)) return Math.floor(n / d);
      expect(n % d, prompt).toBe(0);
      return n / d;
    }
    case 'math-6-gcf-lcm.gcf': {
      const [a, b] = numbers(prompt) as [number, number];
      return gcdOf(a, b);
    }
    case 'math-6-gcf-lcm.lcm': {
      const [a, b] = numbers(prompt) as [number, number];
      return (a * b) / gcdOf(a, b);
    }
    case 'math-6-gcf-lcm.word-problem': {
      const [a, b] = numbers(prompt) as [number, number];
      return /greatest number/.test(prompt) ? gcdOf(a, b) : (a * b) / gcdOf(a, b);
    }
    case 'math-6-variable-expressions.evaluate': {
      const vars = Object.fromEntries([.../when (.+)\?$/.exec(prompt)![1]!.matchAll(/([A-Za-z]) = (\d+)/g)].map((m) => [m[1]!, Number(m[2])]));
      const expr = /formula [A-Z] = (.+?) gives/.exec(prompt)?.[1] ?? /value of (.+) when /.exec(prompt)![1]!;
      return algebra(expr, vars);
    }
    // The rule is the same multiplier or the same difference for all three known pairs.
    case 'math-6-dependent-variables.missing-value': {
      const [xs, ys] = /x is ([\d, and]+), y is ([\d, and]+) and what/.exec(prompt)!.slice(1).map(numbers) as [number[], number[]];
      const times = ys.every((y, i) => y === (ys[0]! / xs[0]!) * xs[i]!);
      expect(times || ys.every((y, i) => y - xs[i]! === ys[0]! - xs[0]!), prompt).toBe(true);
      return times ? (ys[0]! / xs[0]!) * xs[3]! : xs[3]! + ys[0]! - xs[0]!;
    }
    // Two named points that share a coordinate: how far apart the other coordinates are.
    case 'math-6-coordinate-plane.distance':
    case 'math-6-coordinate-plane.map-distance':
    case 'math-6-polygons-coordinates.side-length': {
      const names = id.endsWith('side-length') ? /side ([A-Z])([A-Z]) of/.exec(prompt)!.slice(1) : [...new Set([...prompt.matchAll(/point ([A-Z])\b/gi)].map((m) => m[1]!))];
      expect(names, prompt).toHaveLength(2);
      const [p, q] = names.map((n) => gridPoint(figure, n)) as [{ x: number; y: number }, { x: number; y: number }];
      expect(p.x === q.x || p.y === q.y, prompt).toBe(true);
      return Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
    }
    case 'math-6-polygons-coordinates.perimeter-area': {
      const f = figure as CoordinateGridFigure;
      expect(f.polygon && f.points.length === 4, prompt).toBe(true);
      const span = (vs: number[]) => Math.max(...vs) - Math.min(...vs);
      const [w, h] = [span(f.points.map((p) => p.x)), span(f.points.map((p) => p.y))];
      return /perimeter|fence/.test(prompt) ? 2 * (w + h) : w * h;
    }
    default:
      return gradeSixStatsAnswer(id, prompt, figure);
  }
}

function gradeSixChoiceIsRight(id: string, prompt: string, text: string, figure?: Figure): boolean {
  switch (id) {
    case 'math-6-long-division.zero-in-quotient': {
      const [n, d] = numbers(prompt) as [number, number];
      return Number(text.replace(/,/g, '')) === n / d;
    }
    // Exact: both sides as whole numbers of a shared smallest place.
    case 'math-6-decimal-operations.add-subtract':
    case 'math-6-decimal-operations.multiply':
    case 'math-6-decimal-operations.divide': {
      const [, a, op, b] = /^([\d,.]+) ([+−×÷]) ([\d,.]+) = \?$/.exec(prompt)!;
      const [[ma, pa], [mb, pb], [mc, pc]] = [decimalOf(a!), decimalOf(b!), decimalOf(text)];
      const p = Math.max(pa, pb, pc) + 4;
      const up = (m: number, q: number) => m * 10 ** (p - q);
      if (op === '+') return up(ma, pa) + up(mb, pb) === up(mc, pc);
      if (op === '−') return up(ma, pa) - up(mb, pb) === up(mc, pc);
      if (op === '×') return ma * mb * 10 ** pc === mc * 10 ** (pa + pb);
      return ma * 10 ** pb * 10 ** pc === mc * mb * 10 ** pa;
    }
    // Worth the sum, written as the greatest common factor times a sum of two numbers with no common factor.
    case 'math-6-gcf-lcm.distributive': {
      const [a, b] = numbers(prompt) as [number, number];
      const m = /^(\d+)\((\d+) \+ (\d+)\)$/.exec(text);
      return !!m && algebra(text, {}) === a + b && Number(m[1]) === gcdOf(a, b) && gcdOf(Number(m[2]), Number(m[3])) === 1;
    }
    case 'math-6-variable-expressions.words-to-expression': {
      const phrase = /"(.+)"/.exec(prompt)![1]!;
      const meanings: [RegExp, (k: number, v: number, m: number) => number][] = [
        [/^(\d+) more than ([a-z])$/, (k, v) => v + k],
        [/^(\d+) less than ([a-z])$/, (k, v) => v - k],
        [/^([a-z]) subtracted from (\d+)$/, (k, v) => k - v],
        [/^the product of (\d+) and ([a-z])$/, (k, v) => k * v],
        [/^([a-z]) divided by (\d+)$/, (k, v) => v / k],
        [/^(\d+) times the sum of ([a-z]) and (\d+)$/, (k, v, m) => k * (v + m)],
        [/^the sum of (\d+) times ([a-z]) and (\d+)$/, (k, v, m) => k * v + m],
      ];
      const [re, f] = meanings.find(([re]) => re.test(phrase))!;
      const parts = re.exec(phrase)!.slice(1);
      const letter = parts.find((p) => /^[a-z]$/.test(p))!;
      const [k, m] = parts.filter((p) => /^\d+$/.test(p)).map(Number) as [number, number?];
      return [3, 7.5, 11].every((v) => Math.abs(algebra(text, { [letter]: v }) - f(k, v, m ?? 0)) < 1e-9);
    }
    case 'math-6-variable-expressions.parts': {
      const coefficient = /coefficient of ([a-z]) in (.+)\?$/.exec(prompt);
      if (coefficient) {
        const termOf = coefficient[2]!.split(/ [+−] /).find((t) => new RegExp(`^\\d*${coefficient[1]}$`).test(t))!;
        return Number(text) === (termOf.length === 1 ? 1 : Number(termOf.slice(0, -1)));
      }
      const terms = /How many terms does (.+) have\?$/.exec(prompt);
      if (terms) return Number(text) === terms[1]!.split(/ [+−] /).length;
      // The operation done last: one outside the parentheses.
      const expr = /describe the expression (.+)\?$/.exec(prompt)![1]!;
      const outside = expr.replace(/\([^)]*\)/g, 'P');
      const last = outside.includes('÷') ? 'quotient' : outside.includes(' + ') ? 'sum' : outside.includes(' − ') ? 'difference' : 'product';
      return text.startsWith(`a ${last} of`);
    }
    // Each story's quantity worked out step by step, then compared with the choice at several values.
    case 'math-6-variable-expressions.real-world': {
      const stories: [RegExp, string, (n: number[], v: number) => number][] = [
        [/cost t dollars each\. \w+ buys (\d+) tickets and pays an? (\d+)-dollar/, 't', ([k, m], v) => k! * v + m!],
        [/charges c dollars a month, plus an? (\d+)-dollar fee to join\. .* for (\d+) months/, 'c', ([m, k], v) => k! * v + m!],
        [/has s stickers, gives (\d+) of them away, and shares the rest equally among (\d+) friends/, 's', ([m, k], v) => (v - m!) / k!],
        [/has (\d+) dollars and saves d dollars every week\. .* after (\d+) weeks/, 'd', ([m, k], v) => m! + k! * v],
        [/^(\d+) friends share the cost of a p-dollar pizza and an? (\d+)-dollar tip/, 'p', ([k, m], v) => (v + m!) / k!],
        [/aunt is (\d+) times as old\. .* age (\d+) years from now/, 'a', ([k, m], v) => k! * v + m!],
      ];
      const [re, letter, f] = stories.find(([re]) => re.test(prompt))!;
      const n = re.exec(prompt)!.slice(1).map(Number);
      return [12, 30, 45.5].every((v) => Math.abs(algebra(text, { [letter]: v }) - f(n, v)) < 1e-9);
    }
    case 'math-6-equivalent-expressions.distribute': {
      const expr = /equals (.+) and has no parentheses\?$/.exec(prompt)![1]!;
      return !text.includes('(') && sameValues(text, expr);
    }
    case 'math-6-equivalent-expressions.factor': {
      const expr = /common factor of (.+)\. Which/.exec(prompt)![1]!;
      // A term's coefficient: the number in front, or 1 for a letter on its own.
      const coefficients = (e: string) => e.split(/ [+−] /).map((t) => Number(/^\d+/.exec(t)?.[0] ?? 1));
      const m = /^(\d+)\((.+)\)$/.exec(text);
      return !!m && sameValues(text, expr) && Number(m[1]) === coefficients(expr).reduce(gcdOf, 0) && coefficients(m[2]!).reduce(gcdOf, 0) === 1;
    }
    // Equivalent, with one term for each kind of letter part.
    case 'math-6-equivalent-expressions.like-terms': {
      const expr = /equivalent to (.+)\?$/.exec(prompt)![1]!;
      const kinds = new Set(expr.split(' + ').map((t) => t.replace(/^\d+/, '')));
      return sameValues(text, expr) && text.split(' + ').length === kinds.size;
    }
    case 'math-6-equivalent-expressions.which-equivalent':
      return sameValues(text, /equivalent to (.+)\? Select/.exec(prompt)![1]!);
    // Read with the letter on the left, whichever way the choice is written.
    case 'math-6-inequalities.write': {
      const dir = /taller than|more than|above/.test(prompt) ? '>' : /less than|younger than|colder than|lighter than/.test(prompt) ? '<' : '';
      expect(dir, prompt).not.toBe('');
      const c = signedNumber(/(−?\d+)/.exec(prompt)![1]!);
      const letter = /shows the [a-z]+ ([A-Za-z])\b/.exec(prompt)![1]!;
      const [, l, sign, r] = /^(\S+) ([<>=]) (\S+)$/.exec(text)!;
      const [v, s, n] = l === letter ? [l, sign, r!] : [r, sign === '<' ? '>' : sign === '>' ? '<' : '=', l!];
      return v === letter && s === dir && signedNumber(n) === c;
    }
    case 'math-6-inequalities.solutions': {
      const [, dir, c] = /solutions of [a-z] ([<>]) (−?\d+)\?/.exec(prompt)!;
      const x = signedNumber(text);
      return dir === '>' ? x > signedNumber(c!) : x < signedNumber(c!);
    }
    // The independent variable is the one counted ("the number of …") or waited for ("after w weeks").
    case 'math-6-dependent-variables.which-variable': {
      const ind = (/after ([A-Za-z]) \w+\./.exec(prompt) ?? /Let ([A-Za-z]) be the number of/.exec(prompt) ?? /and ([A-Za-z]) the number of/.exec(prompt))![1]!;
      const letters = [...prompt.matchAll(/Let ([A-Za-z]) be|and ([A-Za-z]) the|after ([A-Za-z]) \w+\./g)].map((m) => m[1] ?? m[2] ?? m[3]);
      const dep = letters.find((l) => l !== ind)!;
      const chosen = /^([A-Za-z]),/.exec(text)?.[1];
      return chosen === (/dependent variable\?$/.test(prompt) && !/independent/.test(prompt) ? dep : ind);
    }
    // Times for a rate ("each", "every"), plus for a fixed amount more; the equation must give the asked-for letter.
    case 'math-6-dependent-variables.story-equation': {
      const [, dep, ind] = /shows ([A-Za-z]) in terms of ([A-Za-z])\?$/.exec(prompt)!;
      const k = numbers(prompt)[0]!;
      const times = /each|every hour|every minute/.test(prompt);
      const f = (t: number) => (times ? k * t : t + k);
      return text.startsWith(`${dep} = `) && [1, 4, 9].every((t) => holdsFor(text, { [ind!]: t, [dep!]: f(t) }));
    }
    case 'math-6-dependent-variables.table-equation': {
      const [, x, xs, y, ys] = /When ([a-z]) is ([\d, and]+), ([a-z]) is ([\d, and]+)\./.exec(prompt)!;
      const pairs = numbers(xs!).map((v, i) => ({ [x!]: v, [y!]: numbers(ys!)[i]! }));
      return pairs.every((p) => holdsFor(text, p));
    }
    case 'math-6-dependent-variables.graph-equation':
      return (figure as CoordinateGridFigure).points.every((p) => holdsFor(text, { x: p.x, y: p.y }));
    case 'math-6-coordinate-plane.read-point': {
      const p = gridPoint(figure, /point ([A-Z])\?$/.exec(prompt)![1]!);
      const [, x, y] = /^\((−?\d+), (−?\d+)\)$/.exec(text)!;
      return signedNumber(x!) === p.x && signedNumber(y!) === p.y;
    }
    case 'math-6-coordinate-plane.find-point': {
      const [, x, y] = /at \((−?\d+), (−?\d+)\)\?$/.exec(prompt)!;
      const p = gridPoint(figure, pointNamed(text));
      return p.x === signedNumber(x!) && p.y === signedNumber(y!);
    }
    // The corner that completes the rectangle: P + R − Q, with a right angle at Q.
    case 'math-6-polygons-coordinates.fourth-corner': {
      const [p, q, r] = ['P', 'Q', 'R'].map((n) => gridPoint(figure, n)) as [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }];
      expect((p.x === q.x || p.y === q.y) && (r.x === q.x || r.y === q.y) && p.x !== r.x && p.y !== r.y, prompt).toBe(true);
      const [, x, y] = /^\((−?\d+), (−?\d+)\)$/.exec(text)!;
      return signedNumber(x!) === p.x + r.x - q.x && signedNumber(y!) === p.y + r.y - q.y;
    }
    // Small cubes 1/k on an edge, counted from the figure; or the edges, or the base and height, in the prompt multiplied.
    case 'math-6-volume-fractions.unit-fraction-cubes':
    case 'math-6-volume-fractions.multiply-edges':
    case 'math-6-volume-fractions.base-times-height': {
      const [n, d] = leadingFraction(text);
      expect(/ cubic (inch|foot|centimeter)$/.test(text), text).toBe(n <= d);
      if (id.endsWith('cubes')) {
        const k = Number(/cubes that are 1\/(\d+) /.exec(prompt)![1]);
        return sameFraction([n, d], [cubesIn(figure as CubesFigure), k ** 3]);
      }
      const sizes = [...prompt.matchAll(/(\d+ \d+\/\d+|\d+\/\d+|\d+) (?:square )?(?:inch|inches|foot|feet|centimeters?)\b/g)].map((m) => fractionOf(m[1]!));
      expect(sizes, prompt).toHaveLength(id.endsWith('edges') ? 3 : 2);
      return sameFraction([n, d], sizes.reduce(([a, b], [c, e]) => [a * c, b * e], [1, 1]));
    }
    default: {
      const judged = gradeSixStatsChoice(id, prompt, text, figure);
      if (judged === undefined) throw new Error(`no grade-6 choice judge for ${id}; add one`);
      return judged;
    }
  }
}

// Grade 6 statistics judges. Data come from the figure's own numbers or from
// the list in the prompt's first sentence. Quartiles are the medians of the
// two halves, leaving the middle value out of both when the count is odd; an
// outlier is more than 1.5 interquartile ranges beyond the box.
const STATISTICAL = new Set([
  'How many hours of sleep do the students in my class get on a school night?',
  'How tall are the players on our school basketball team?',
  'How many pets do the families on my street have?',
  'How long does it take the students in my class to get to school?',
  'How many books did each student in grade 6 read this summer?',
  'How old are the people at the town pool today?',
  'How much do the apples in this basket weigh?',
  'How many points did our team score in each game this season?',
  'How long do the students in my class spend on homework each night?',
  'What were the high temperatures in our town each day last month?',
  'How many letters are in the first names of the students in my class?',
  'How many brothers and sisters do the students in my grade have?',
  'How long are the songs on my favorite album?',
  'How many students are in each class at my school?',
  'How much do the dogs at the animal shelter weigh?',
  'How far can the students in my class jump in a standing long jump?',
  'How many glasses of water do the students in my class drink each day?',
  'How long can the students in my class hold their breath?',
  'How many seeds are in each apple in this bag?',
  'How many pages are in the books on this shelf?',
  'How many miles does each bus in our town drive in a day?',
  'How long are the movies playing at the theater this week?',
  'How tall are the sunflowers in our school garden?',
  'How many times can each student in my class jump rope without stopping?',
  'What do loaves of bread cost at the stores in our town?',
  'How many goals did each player on the soccer team score this season?',
  'What are the shoe sizes of the students in my class?',
  'How long are the fish that people caught at the lake this summer?',
  'How many raisins are in each small box in this pack of raisins?',
  'How many days did each light bulb in the test last before it burned out?',
  'How fast can the students in my class run 100 meters?',
  'How many minutes do the students in my class spend outside each day?',
  'How much rain fell in our town in each month of last year?',
  'How many hours a week do the teens in our town work at summer jobs?',
]);
const statsMedian = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return (s[Math.floor((s.length - 1) / 2)]! + s[Math.ceil((s.length - 1) / 2)]!) / 2;
};
const statsQuartiles = (xs: number[]): [number, number] => {
  const s = [...xs].sort((a, b) => a - b);
  return [statsMedian(s.slice(0, Math.floor(s.length / 2))), statsMedian(s.slice(Math.ceil(s.length / 2)))];
};
const statsOutliers = (xs: number[]) => {
  const [q1, q3] = statsQuartiles(xs);
  return [...new Set(xs.filter((x) => x < q1 - 1.5 * (q3 - q1) || x > q3 + 1.5 * (q3 - q1)))];
};
const dotData = (f: LinePlotFigure) => f.marks.flatMap((m) => Array.from({ length: m.count }, () => f.from + m.at / f.parts));
const listData = (prompt: string) => numbers(prompt.split('. ')[0]!);

function gradeSixStatsAnswer(id: string, prompt: string, figure?: Figure): number | null {
  const xs = listData(prompt);
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  switch (id) {
    case 'math-6-data-summaries.mean':
      return mean;
    case 'math-6-data-summaries.median':
      return statsMedian(xs);
    case 'math-6-data-summaries.mad':
      return xs.reduce((a, x) => a + Math.abs(x - mean), 0) / xs.length;
    case 'math-6-data-summaries.iqr': {
      const [q1, q3] = statsQuartiles(xs);
      return q3 - q1;
    }
    case 'math-6-data-displays.dot-plot': {
      const data = dotData(figure as LinePlotFigure);
      const k = /at least (\d+)/.exec(prompt);
      if (k) return data.filter((x) => x >= Number(k[1])).length;
      if (/does it show\?$/.test(prompt)) return data.length;
      if (/range/.test(prompt)) return Math.max(...data) - Math.min(...data);
      if (/median/.test(prompt)) return statsMedian(data);
      expect(prompt).toMatch(/most common\?$/);
      const tally = new Map<number, number>();
      for (const x of data) tally.set(x, (tally.get(x) ?? 0) + 1);
      const most = Math.max(...tally.values());
      const modes = [...tally].filter(([, c]) => c === most);
      expect(modes, prompt).toHaveLength(1);
      return modes[0]![0];
    }
    case 'math-6-data-displays.histogram': {
      const f = figure as HistogramFigure;
      const asked = numbers(prompt.slice(prompt.indexOf('. ') + 2));
      const bar = (a: number, b: number) => {
        expect(b - a + 1, prompt).toBe(f.width);
        return f.counts[(a - f.from) / f.width]!;
      };
      if (/How many more/.test(prompt)) return bar(asked[0]!, asked[1]!) - bar(asked[2]!, asked[3]!);
      if (/in all\?$/.test(prompt)) return f.counts.reduce((a, b) => a + b, 0);
      if (asked.length === 1) return f.counts.filter((_, i) => f.from + i * f.width >= asked[0]!).reduce((a, b) => a + b, 0);
      return bar(asked[0]!, asked[1]!);
    }
    case 'math-6-data-displays.box-plot': {
      const [min, q1, median, q3, max] = (figure as BoxPlotFigure).values;
      const asked = /What is the (.+)\?$/.exec(prompt)![1]!;
      return { median, range: max - min, 'interquartile range': q3 - q1, 'lower quartile': q1, 'upper quartile': q3 }[asked]!;
    }
    default:
      return null;
  }
}

function gradeSixStatsChoice(id: string, prompt: string, text: string, figure?: Figure): boolean | undefined {
  switch (id) {
    case 'math-6-statistical-questions.which':
    case 'math-6-statistical-questions.select':
      return STATISTICAL.has(text);
    case 'math-6-statistical-questions.is-it':
      return STATISTICAL.has(/"(.+)"$/.exec(prompt)![1]!) ? /^Yes\. .*vary/.test(text) : /^No\. .*single answer/.test(text);
    case 'math-6-statistical-questions.center-or-variation': {
      const name = /What does the (.+?), \d+ [a-z-]+, tell you\?$/.exec(prompt)![1]!;
      return ['mean', 'median'].includes(name) ? /^A typical /.test(text) : /^How much .* vary$/.test(text);
    }
    case 'math-6-data-displays.outlier': {
      const found = statsOutliers(dotData(figure as LinePlotFigure));
      expect(found, prompt).toHaveLength(1);
      return numbers(text)[0] === found[0];
    }
    case 'math-6-data-displays.box-plot-percent': {
      const values: number[] = (figure as BoxPlotFigure).values;
      const tail = prompt.slice(prompt.indexOf('About what percent'));
      const ns = numbers(tail);
      const [a, b] = /or (more|taller|older)\?$/.test(tail) ? [ns[0]!, values[4]!] : /or (less|fewer|shorter)\?$/.test(tail) ? [values[0]!, ns[0]!] : [ns[0]!, ns[1]!];
      expect(values.includes(a) && values.includes(b), prompt).toBe(true);
      return text === `${25 * (values.indexOf(b) - values.indexOf(a))}%`;
    }
    case 'math-6-data-summaries.best-center': {
      const found = statsOutliers(listData(prompt));
      expect(found, prompt).toHaveLength(1);
      const m = /^The median\. The outlier, (\d+), pulls the mean/.exec(text);
      return !!m && Number(m[1]) === found[0];
    }
    default:
      return undefined;
  }
}

// Grade 2 number lines: a point's value is its mark times the line's unit, read from the figure.
function numberLineTwoAnswer(prompt: string, figure?: Figure): number {
  const f = figure as NumberLineFigure;
  const value = (name: string) => f.points.find((p) => p.name === name)!.at * f.unit!;
  let m: RegExpExecArray | null;
  if ((m = /^What number is at point (\w)\?$/.exec(prompt))) return value(m[1]!);
  if ((m = /^Start at point (\w)\. Jump (forward|back) (\d+)\./.exec(prompt))) return value(m[1]!) + (m[2] === 'forward' ? 1 : -1) * Number(m[3]);
  m = /^How far is it from point (\w) to point (\w)\?$/.exec(prompt)!;
  return Math.abs(value(m[2]!) - value(m[1]!));
}

// Grade 8 geometry judges. Every point comes from the figure's data. A move,
// in words or as a coordinate rule, is applied to the corners and compared
// with the image's corners, P with P′.
const GRADE_EIGHT_GEOMETRY = new Set(['math-8-transformations', 'math-8-congruence-similarity', 'math-8-distance-coordinates']);
type XY = { x: number; y: number };
const allPoints = (f?: Figure) => {
  const g = f as CoordinateGridFigure;
  return [...g.points, ...(g.image ?? [])];
};
const pointAt = (f: Figure | undefined, name: string) => allPoints(f).find((p) => p.name === name)!;
/** One move in words: "a reflection across the x-axis", "rotated 90° clockwise about the origin", "a translation 3 units left and 2 units up". */
function moveInWords(text: string): (p: XY) => XY {
  if (/reflect\w* across the x-axis/.test(text)) return (p) => ({ x: p.x, y: -p.y });
  if (/reflect\w* across the y-axis/.test(text)) return (p) => ({ x: -p.x, y: p.y });
  if (/rotat\w* 90° counterclockwise/.test(text)) return (p) => ({ x: -p.y, y: p.x });
  if (/rotat\w* 90° clockwise/.test(text)) return (p) => ({ x: p.y, y: -p.x });
  if (/rotat\w* 180°/.test(text)) return (p) => ({ x: -p.x, y: -p.y });
  const k = /dilat\w* by a scale factor of (\d+)/.exec(text);
  if (k) return (p) => ({ x: Number(k[1]) * p.x, y: Number(k[1]) * p.y });
  expect(text).toMatch(/translat/);
  const across = /(\d+) units? (left|right)/.exec(text);
  const up = /(\d+) units? (up|down)/.exec(text);
  const dx = across ? Number(across[1]) * (across[2] === 'left' ? -1 : 1) : 0;
  const dy = up ? Number(up[1]) * (up[2] === 'down' ? -1 : 1) : 0;
  return (p) => ({ x: p.x + dx, y: p.y + dy });
}
/** A coordinate rule: "(x, y) → (−y, x)", "(x, y) → (x − 3, y + 2)", "(x, y) → (2x, 2y)". */
function moveByRule(rule: string): (p: XY) => XY {
  const [, a, b] = /^\(x, y\) → \((.+), (.+)\)$/.exec(rule)!;
  const term = (t: string) => {
    const m = /^(−?)(\d*)([xy])(?: ([+−]) (\d+))?$/.exec(t)!;
    return (p: XY) => (m[1] ? -1 : 1) * Number(m[2] || 1) * p[m[3] as 'x' | 'y'] + (m[4] ? (m[4] === '−' ? -1 : 1) * Number(m[5]) : 0);
  };
  const [fx, fy] = [term(a!), term(b!)];
  return (p) => ({ x: fx(p), y: fy(p) });
}
/** Whether f takes every corner of the first shape onto its primed image. */
function mapsOnto(f: (p: XY) => XY, figure?: Figure): boolean {
  const g = figure as CoordinateGridFigure;
  return g.points.every((p) => {
    const q = f(p);
    const img = pointAt(figure, `${p.name}′`);
    return q.x === img.x && q.y === img.y;
  });
}
const sidesOf = (ps: XY[]) => ps.map((p, i) => Math.hypot(ps[(i + 1) % ps.length]!.x - p.x, ps[(i + 1) % ps.length]!.y - p.y)).sort((a, b) => a - b);

function gradeEightGeometryAnswer(id: string, prompt: string, figure?: Figure): number | null {
  switch (id) {
    case 'math-8-congruence-similarity.scale-factor': {
      const g = figure as CoordinateGridFigure;
      const side = /Side ([A-Z])([A-Z]) is \d+ units? long\. How long is side/.exec(prompt);
      if (side) {
        const [p, q] = [pointAt(figure, `${side[1]}′`), pointAt(figure, `${side[2]}′`)];
        return Math.hypot(p.x - q.x, p.y - q.y);
      }
      const ks = g.points.flatMap((p) => {
        const q = pointAt(figure, `${p.name}′`);
        return [q.x / p.x, q.y / p.y];
      });
      expect(new Set(ks).size, prompt).toBe(1);
      return ks[0]!;
    }
    case 'math-8-distance-coordinates.distance':
    case 'math-8-distance-coordinates.map': {
      const [p, q] = (figure as CoordinateGridFigure).points as [XY, XY];
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      return d * Number(/each square is (\d+) meters/.exec(prompt)?.[1] ?? 1);
    }
    default:
      return null;
  }
}

function gradeEightGeometryChoiceIsRight(id: string, prompt: string, text: string, figure?: Figure): boolean {
  switch (id) {
    case 'math-8-transformations.image-point': {
      const [, name] = /coordinates of ([A-Z])′/.exec(prompt)!;
      const q = moveInWords(/ is (.+)\. What are/.exec(prompt)![1]!)(pointAt(figure, name!));
      return text === `(${q.x < 0 ? `−${-q.x}` : q.x}, ${q.y < 0 ? `−${-q.y}` : q.y})`;
    }
    case 'math-8-transformations.rule':
      return mapsOnto(moveByRule(text), figure);
    case 'math-8-transformations.what-stays': {
      const k = Number(/scale factor of (\d+)/.exec(prompt)?.[1] ?? 1);
      if (/is the same length as/.test(text)) return k === 1;
      const times = /is (twice|three times) as long as/.exec(text);
      if (times) return k === (times[1] === 'twice' ? 2 : 3);
      if (/has the same measure as/.test(text)) return true;
      if (/is larger than angle|as large as angle/.test(text)) return false;
      if (/has the same area as/.test(text)) return k === 1;
      if (/has a larger area than/.test(text)) return k > 1;
      if (/is congruent to/.test(text)) return k === 1;
      if (/is similar to/.test(text)) return true;
      expect(text).toMatch(/is in the same place as/);
      return false;
    }
    case 'math-8-congruence-similarity.sequence': {
      const moves = text.split(', then ').map(moveInWords);
      return mapsOnto((p) => moves.reduce((q, m) => m(q), p), figure);
    }
    case 'math-8-congruence-similarity.congruent-or-similar': {
      const g = figure as CoordinateGridFigure;
      const [a, b] = [sidesOf(g.points), sidesOf(g.image!)];
      const congruent = a.every((s, i) => Math.abs(s - b[i]!) < 1e-9);
      const similar = a.every((s, i) => Math.abs(s / b[i]! - a[0]! / b[0]!) < 1e-9);
      if (/can't tell/.test(text)) return false;
      if (/^Congruent$/.test(text)) return congruent;
      if (/^Similar, but not congruent$/.test(text)) return similar && !congruent;
      expect(text).toBe('Neither congruent nor similar');
      return !similar;
    }
    case 'math-8-distance-coordinates.estimate': {
      const [p, q] = (figure as CoordinateGridFigure).points as [XY, XY];
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      const [lo, hi] = numbers(text) as [number, number];
      return hi === lo + 1 && lo < d && d < hi;
    }
    default:
      throw new Error(`no grade-8 geometry choice judge for ${id}; add one`);
  }
}

// Grade 6 nets: the solid from its faces, the surface area from the faces' own areas, and a box's from its sizes.
function netSolid(f?: Figure): string {
  const faces = (f as NetFigure).faces as NetFace[];
  const rects = faces.filter(isRect);
  if (faces.length === 6 && rects.length === 6) return rects.every((r) => sizeOf(r)[0] === sizeOf(r)[1] && sizeOf(r)[0] === sizeOf(rects[0]!)[0]) ? 'cube' : 'rectangular prism';
  if (rects.length === 3 && faces.length === 5) return 'triangular prism';
  expect(rects.length === 1 && faces.length === 5).toBe(true);
  return 'square pyramid';
}
function netsAnswer(id: string, prompt: string, figure?: Figure): number | null {
  if (id.endsWith('.surface-area')) {
    expect(prompt).toContain(`folds into a ${netSolid(figure)}.`);
    return ((figure as NetFigure).faces as NetFace[]).reduce((sum, face) => sum + polygonArea(face), 0);
  }
  if (id.endsWith('.box-story')) {
    const [l, w, h] = numbers(prompt) as [number, number, number];
    return /no top|no lid/.test(prompt) ? l * w + 2 * l * h + 2 * w * h : 2 * (l * w + l * h + w * h);
  }
  return null;
}

/** The answer worked out from the prompt alone; null for a choice between claims, which has no number. */
// Grade 7 judges, from the prompt's words and numbers alone. A quantity is
// signed, may be money, and may be a decimal, a fraction or a mixed number.
function g7Number(text: string): number {
  const t = text.trim().replace(/,/g, '');
  const neg = t.startsWith('−') ? -1 : 1;
  const body = t.replace(/^−/, '').replace(/^\$/, '');
  let m = /^(\d+) (\d+)\/(\d+)$/.exec(body);
  if (m) return neg * (Number(m[1]) + Number(m[2]) / Number(m[3]));
  m = /^(\d+)\/(\d+)$/.exec(body);
  if (m) return (neg * Number(m[1])) / Number(m[2]);
  return /^\d+(\.\d+)?$/.test(body) ? neg * Number(body) : NaN;
}
const g7 = (prompt: string, re: RegExp) => {
  const m = re.exec(prompt);
  expect(m, `${re} in ${prompt}`).not.toBeNull();
  return m!.slice(1).map(g7Number);
};
const QUANTITY = String.raw`(−?\$?[\d,]+(?:\.\d+)?(?: \d+\/\d+)?|\d+\/\d+)`;
const q7 = (template: string) => new RegExp(template.replace(/Q/g, QUANTITY));

/** The exact answer, or null where it isn't one number (an estimate, or a name with a speed). */
function gradeSevenValue(id: string, prompt: string): number | null {
  switch (id) {
    case 'math-7-unit-rates-fractions.complex-fraction': {
      const [amount, time] = g7(prompt, q7('Q (?:mile|of a wall|acre|cup).*? (?:in|for)(?: each)? Q (?:hour|of a batch)'));
      return amount! / time!;
    }
    case 'math-7-unit-rates-fractions.price-per-pound': {
      const [weight, price] = g7(prompt, q7('buys Q pound of [a-z ]+ for Q\\.'));
      return price! / weight!;
    }
    case 'math-7-rational-word-problems.two-changes': {
      const [start, up, down] = /balance/.test(prompt)
        ? g7(prompt, q7('balance is Q\\. \\w+ deposits Q, then pays a bill of Q\\.'))
        : /diver/.test(prompt)
          ? g7(prompt, q7('at Q meters, below sea level\\. The diver rises Q meters, then swims down Q meters'))
          : g7(prompt, q7('was Q°C\\. By noon it had risen Q°C\\. By 9 p\\.m\\. it had fallen Q°C'));
      return start! + up! - down!;
    }
    case 'math-7-rational-word-problems.repeated-change': {
      if (/stock/.test(prompt)) {
        const [rate, n] = g7(prompt, q7('changed by Q each day for Q days'));
        return rate! * n!;
      }
      const [rate, n] = g7(prompt, q7('(?:goes down|drops) Q (?:meters|inches) each (?:minute|day)\\. What is the change in (?:its elevation|the water level) after Q'));
      return -rate! * n!;
    }
    case 'math-7-rational-word-problems.steady-change': {
      if (/savings/.test(prompt)) {
        const [total, n] = g7(prompt, q7('went down by Q over Q weeks'));
        return -total! / n!;
      }
      const [n, total] = g7(prompt, q7('Over Q (?:hours|days), the (?:temperature fell|water level in a pond dropped) Q'));
      return -total! / n!;
    }
    case 'math-7-multi-step-rational.raise': {
      const [pay, percent] = g7(prompt, q7('earns Q an hour and gets a Q% raise'));
      return pay! + (pay! * percent!) / 100;
    }
    case 'math-7-multi-step-rational.center': {
      const [item, space] = g7(prompt, q7('Q inches (?:long|wide) .*? Q inches wide'));
      expect(item!, prompt).toBeLessThan(space!);
      return (space! - item!) / 2;
    }
    case 'math-7-multi-step-rational.mixed-forms': {
      const [start, part, percent] = /trail/.test(prompt)
        ? g7(prompt, q7('trail is Q km long\\. \\w+ hikes Q of it in the morning and Q% of the rest'))
        : g7(prompt, q7('has Q\\. \\w+ spends Q of it on a book, then Q% of what is left'));
      return start! * (1 - part!) * (1 - percent! / 100);
    }
    case 'math-7-scale-drawings.actual-length': {
      const [k, d] = g7(prompt, q7('1 (?:inch|centimeter) stands for Q (?:miles|meters)\\. .*? Q (?:inches|centimeters)'));
      return k! * d!;
    }
    case 'math-7-scale-drawings.drawing-length': {
      const [k, real] = g7(prompt, q7('1 (?:inch stands for|centimeter for every) Q (?:miles|meters)\\. .*? is Q (?:miles|meters) long'));
      return real! / k!;
    }
    case 'math-7-scale-drawings.actual-area': {
      const [a, b, k] = g7(prompt, q7('is Q (?:cm|inches) by Q (?:cm|inches)\\. The scale is 1 (?:cm|inch) to Q'));
      return a! * k! * (b! * k!);
    }
    case 'math-7-scale-drawings.new-scale': {
      const [k1, len, k2] = g7(prompt, q7('1 cm for every Q m, and the [a-z ]+ is Q cm long on it\\. \\w+ redraws it so that 1 cm stands for Q m'));
      return (len! * k1!) / k2!;
    }
    case 'math-7-area-volume-surface.composite-area': {
      if (/triangle/.test(prompt)) {
        const [l, w, base, h] = g7(prompt, q7('rectangle Q m long and Q m wide, with a triangle on one Q m side\\. The triangle.s height is Q m'));
        expect([w, base]).toEqual([base, w]);
        return l! * w! + (base! * h!) / 2;
      }
      const [l, w, a, b] = /window/.test(prompt)
        ? g7(prompt, q7('wall is Q ft wide and Q ft tall\\. It has a window Q ft by Q ft'))
        : g7(prompt, q7('deck is Q ft by Q ft\\. It has a Q ft by Q ft hole'));
      return l! * w! - a! * b!;
    }
    case 'math-7-area-volume-surface.prism-volume': {
      if (/trapezoid/.test(prompt)) {
        const [a, c, h, len] = g7(prompt, q7('parallel sides Q ft and Q ft and a height of Q ft\\. The trough is Q ft long'));
        return ((a! + c!) / 2) * h! * len!;
      }
      const [b, h, len] = g7(prompt, q7('base of Q ft and a height of Q ft\\. The (?:tent|ramp) is Q ft'));
      return ((b! * h!) / 2) * len!;
    }
    case 'math-7-area-volume-surface.surface-area': {
      const [l, w, h] = g7(prompt, q7('Q in long, Q in wide and Q in tall'));
      return 2 * (l! * w! + l! * h! + w! * h!);
    }
    default:
      return null;
  }
}

// Grade 7 angles: the unknown angle from how it's related to the known ones
// (adjacent angles filling a straight or right angle; opposite or neighbouring
// angles where two lines cross), checked against the drawing, then x solved
// from the unknown's label ("x", "3x + 10", "4x − 5").
function angleRelationX(f: AngleFigure): number {
  const known = f.arcs.filter((a) => a.label.endsWith('°'));
  const unknown = f.arcs.find((a) => !a.label.endsWith('°'))!;
  const measure = (label: string) => Number(label.slice(0, -1));
  let value: number;
  if (f.full) {
    expect(known).toHaveLength(1);
    value = Math.abs(unknown.from - known[0]!.from) === 2 ? measure(known[0]!.label) : 180 - measure(known[0]!.label);
  } else {
    const total = /straight angle/.test(f.description) ? 180 : /right angle/.test(f.description) ? 90 : NaN;
    expect(f.rays.at(-1)! - f.rays[0]!, f.description).toBe(total);
    expect(known.length + 1, f.description).toBe(f.rays.length - 1);
    value = total - known.reduce((s, a) => s + measure(a.label), 0);
  }
  expect(f.rays[unknown.to]! - f.rays[unknown.from]!, `${f.description}: drawn to scale`).toBe(value);
  const m = /^(\d*)x(?: ([+−]) (\d+))?$/.exec(unknown.label)!;
  const k = m[1] ? Number(m[1]) : 1;
  const c = m[2] ? (m[2] === '+' ? 1 : -1) * Number(m[3]) : 0;
  return (value - c) / k;
}
/** The x that makes "4x − 5 + 55 = 180" true. */
function solveLinear(equation: string): number {
  const side = (s: string) => {
    let [k, c, sign] = [0, 0, 1];
    for (const t of s.trim().split(' ')) {
      if (t === '+' || t === '−') sign = t === '+' ? 1 : -1;
      else if (t.endsWith('x')) k += sign * (t === 'x' ? 1 : Number(t.slice(0, -1)));
      else c += sign * Number(t);
    }
    return [k, c] as const;
  };
  const [[k1, c1], [k2, c2]] = equation.split(' = ').map(side) as [readonly [number, number], readonly [number, number]];
  return (c2 - c1) / (k1 - k2);
}
const cmLengths = (text: string) => [...text.matchAll(/(\d+) cm/g)].map((m) => Number(m[1]));
const isTriangle = (s: number[]) => {
  const [a, b, c] = [...s].sort((p, q) => p - q) as [number, number, number];
  return a + b > c;
};

// Grade 7 statistics and chance, from the prompt's words: outcomes listed and
// counted, events read from their wording, means and ranges from the data.
const CUBE = [1, 2, 3, 4, 5, 6];
function cubeHits(event: string): number[] {
  let m = /^a (\d) or a (\d)$/.exec(event);
  if (m) return CUBE.filter((o) => o === Number(m![1]) || o === Number(m![2]));
  m = /^a (\d)$/.exec(event);
  if (m) return CUBE.filter((o) => o === Number(m![1]));
  m = /^a number (greater|less) than (\d)$/.exec(event);
  if (m) return CUBE.filter((o) => (m![1] === 'greater' ? o > Number(m![2]) : o < Number(m![2])));
  expect(event).toBe('an even number');
  return CUBE.filter((o) => o % 2 === 0);
}
/** The two stages, in the order the prompt names them, each as its outcomes and how many of them an event hits. */
function stagesOf(prompt: string, events: string[]): { outcomes: number; hits: number }[] {
  const colors = /sections: (.+?)\. (?:What|How)/.exec(prompt)?.[1]!.split(/, | and /) ?? [];
  const found = [
    { at: prompt.indexOf('flips a coin'), outcomes: ['heads', 'tails'] },
    { at: prompt.indexOf('rolls a number cube'), outcomes: CUBE.map(String) },
    { at: prompt.indexOf('spins a spinner'), outcomes: colors },
  ].filter((s) => s.at >= 0).sort((a, b) => a.at - b.at);
  expect(found, prompt).toHaveLength(2);
  return found.map((s, i) => {
    const event = events[i] ?? '';
    const hits = s.outcomes === colors ? colors.filter((c) => event.split(' or ').includes(c)).length : s.outcomes.length === 6 && events.length ? cubeHits(event).length : s.outcomes.filter((o) => o === event).length;
    return { outcomes: s.outcomes.length, hits };
  });
}
const sevenLists = (prompt: string) => /: ([\d, ]+)\. .*?: ([\d, ]+)\./.exec(prompt)!.slice(1).map((s) => s.split(', ').map(Number)) as [number[], number[]];
const avg = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
const spreadOf = (xs: number[]) => Math.max(...xs) - Math.min(...xs);
// The first data list belongs to the seventh-grade book, the fertilizer plants or Room A.
const firstList = (label: string) => /^(seventh-grade book|fertilizer|Room A)$/.test(label);

function gradeSevenStatsValue(id: string, prompt: string): number | null {
  const ns = numbers(prompt);
  switch (id) {
    case 'math-7-sample-inferences.scale-up':
    case 'math-7-relative-frequency.from-data': {
      const [a, b, c] = ns as [number, number, number];
      return id.endsWith('scale-up') ? (b * c) / a : (a * c) / b;
    }
    case 'math-7-relative-frequency.predict': {
      const [, device, trials, event] = /^(.*) ([\d,]+) times\. About how many times would you expect (.+)\?$/.exec(prompt)!.map((x, i) => (i === 2 ? x.replace(/,/g, '') : x)) as [string, string, string, string];
      const spinner = /with (\d+) equal sections, (\d+) of them red/.exec(device);
      const p = spinner ? Number(spinner[2]) / Number(spinner[1]) : /coin/.test(device) ? 1 / 2 : cubeHits(event).length / 6;
      return Number(trials) * p;
    }
    case 'math-7-compound-events.sample-space':
      return /two number cubes/.test(prompt) ? 36 : stagesOf(prompt, []).reduce((s, x) => s * x.outcomes, 1);
    default:
      return null;
  }
}

function gradeSevenStatsChoiceIsRight(id: string, prompt: string, text: string): boolean | null {
  const ns = numbers(prompt);
  switch (id) {
    case 'math-7-sampling.which-sample':
      return /chosen at random from the whole/.test(text);
    case 'math-7-sampling.why-not':
      return / more likely than /.test(text);
    case 'math-7-sample-inferences.several-samples': {
      const [s, ...rest] = ns;
      const p = rest.pop()!;
      const m = /^Between ([\d,]+) and ([\d,]+)$/.exec(text);
      return m !== null && numbers(m[1]!)[0] === (Math.min(...rest) * p) / s! && numbers(m[2]!)[0] === (Math.max(...rest) * p) / s!;
    }
    case 'math-7-distribution-overlap.how-many-mads': {
      const [a, b, mad] = ns as [number, number, number];
      return Math.abs(g7Number(text) - Math.abs(a - b) / mad) < 1e-9;
    }
    case 'math-7-distribution-overlap.least-overlap': {
      const pairs = [...prompt.matchAll(/Pair (\d): means (\d+) and (\d+), each with a mean absolute deviation of (\d+)/g)].map((m) => ({ name: `Pair ${m[1]}`, apart: Math.abs(Number(m[3]) - Number(m[2])) / Number(m[4]) }));
      expect(pairs, prompt).toHaveLength(3);
      return text === pairs.reduce((best, p) => (p.apart > best.apart ? p : best)).name;
    }
    case 'math-7-compare-samples.centers': {
      const [first, second] = sevenLists(prompt);
      const m = /^The mean for the (.+) sample is (\d+) more than for the (.+) sample\.$/.exec(text);
      if (!m) return avg(first) === avg(second);
      const [higher, lower] = firstList(m[1]!) ? [first, second] : [second, first];
      return avg(higher) - avg(lower) === Number(m[2]);
    }
    case 'math-7-compare-samples.spread': {
      const [first, second] = sevenLists(prompt);
      const m = /^The (.+) sample, with a range of (\d+)$/.exec(text)!;
      const [mine, other] = firstList(m[1]!) ? [first, second] : [second, first];
      return spreadOf(mine) > spreadOf(other) && spreadOf(mine) === Number(m[2]);
    }
    case 'math-7-compound-events.probability': {
      let p: number;
      const sum = /two number cubes and adds the numbers\. What is the probability that the sum is (\d+)\?/.exec(prompt);
      if (sum) p = CUBE.flatMap((a) => CUBE.filter((b) => a + b === Number(sum[1]))).length / 36;
      else {
        const events = /probability of (.+)\?$/.exec(prompt)![1]!.split(' and ');
        expect(events, prompt).toHaveLength(2);
        const [x, y] = stagesOf(prompt, events) as [{ outcomes: number; hits: number }, { outcomes: number; hits: number }];
        p = (x.hits * y.hits) / (x.outcomes * y.outcomes);
      }
      return Math.abs(g7Number(text) - p) < 1e-9;
    }
    default: {
      const v = gradeSevenStatsValue(id, prompt);
      return v === null ? null : g7Number(text) === v;
    }
  }
}

function gradeSevenAnswer(id: string, prompt: string, figure?: Figure): number | null {
  if (id.startsWith('math-7-angle-relationships.')) return id.endsWith('which-equation') ? null : angleRelationX(figure as AngleFigure);
  const stats = gradeSevenStatsValue(id, prompt);
  if (stats !== null) return stats;
  const v = gradeSevenValue(id, prompt);
  return v !== null && Number.isInteger(v) && v >= 0 ? v : null;
}

function gradeSevenChoiceIsRight(id: string, prompt: string, text: string, figure?: Figure): boolean {
  const stats = gradeSevenStatsChoiceIsRight(id, prompt, text);
  if (stats !== null) return stats;
  if (id.startsWith('math-7-angle-relationships.')) {
    const x = angleRelationX(figure as AngleFigure);
    expect(Number.isInteger(x), prompt).toBe(true);
    return id.endsWith('which-equation') ? Math.abs(solveLinear(text) - x) < 1e-9 : Number(text) === x;
  }
  if (id === 'math-7-construct-triangles.three-sides') {
    return isTriangle(cmLengths(prompt)) ? /^Exactly one triangle$/.test(text) : /two shorter sides together are not longer than the longest/.test(text);
  }
  if (id === 'math-7-construct-triangles.three-angles') {
    const sum = [...prompt.matchAll(/(\d+)°/g)].reduce((s, m) => s + Number(m[1]), 0);
    return sum === 180 ? /^More than one triangle, all the same shape/.test(text) : /do not add up to 180°/.test(text);
  }
  if (id === 'math-7-construct-triangles.third-side') {
    const [a, b] = cmLengths(prompt) as [number, number];
    const c = cmLengths(text)[0]!;
    return Math.abs(a - b) < c && c < a + b;
  }
  if (id === 'math-7-construct-triangles.which-lengths') return isTriangle(cmLengths(text));
  if (id === 'math-7-cross-sections.box') {
    const [l, w, h] = cmLengths(prompt) as [number, number, number];
    const face = /parallel to its base/.test(prompt) ? [l, w] : /parallel to its front/.test(prompt) ? [l, h] : [w, h];
    const m = /^A rectangle (\d+) cm by (\d+) cm$/.exec(text);
    return m !== null && [Number(m[1]), Number(m[2])].sort().join() === face.sort().join();
  }
  if (id === 'math-7-cross-sections.pyramid') {
    const [l, w, h] = cmLengths(prompt) as [number, number, number];
    if (/halfway up/.test(prompt)) return text === `A rectangle ${l / 2} cm by ${w / 2} cm`;
    const along = Number(/parallel to the (\d+) cm sides/.exec(prompt)![1]);
    return text === `A triangle ${along} cm wide and ${h} cm tall`;
  }
  if (id === 'math-7-unit-rates-fractions.compare') {
    const people = [...prompt.matchAll(/(\w+) \w+ (\d+\/\d+) mile in (\d+\/\d+) hour/g)].map((m) => ({ name: m[1]!, speed: g7Number(m[2]!) / g7Number(m[3]!) }));
    expect(people, prompt).toHaveLength(2);
    const fastest = people[0]!.speed > people[1]!.speed ? people[0]! : people[1]!;
    const [name, value] = text.split(', ') as [string, string];
    return name === fastest.name && Math.abs(g7Number(value) - fastest.speed) < 1e-9;
  }
  if (id === 'math-7-multi-step-rational.estimate') {
    const [a, b] = /costs/.test(prompt) ? g7(prompt, q7('costs Q\\. \\w+ buys Q pounds')) : g7(prompt, q7('of Q × Q\\?'));
    const exact = a! * b!;
    // Right only if close; every other choice must be far off, so no close call decides it.
    const off = Math.abs(g7Number(text) - exact) / exact;
    expect(off <= 0.15 || off >= 0.4, `${prompt} → ${text}`).toBe(true);
    return off <= 0.15;
  }
  const expected = gradeSevenValue(id, prompt);
  if (expected === null) throw new Error(`no grade-7 judge for ${id}; add one`);
  return Math.abs(g7Number(text) - expected) < 1e-9;
}

// Grade 8 judges. A power of 10 is read from its superscripts; a number may
// be plain ("42,000,000", "0.00061"), a fraction, or "3.68 × 10⁵".
const SUPERSCRIPT_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const fromSuperscript = (s: string) => Number([...s].map((c) => (c === '⁻' ? '-' : String(SUPERSCRIPT_DIGITS.indexOf(c)))).join(''));
/** "3.68 × 10⁵" as its coefficient and exponent. */
function sciParts(text: string): { c: number; e: number } | null {
  const m = /^(\d+(?:\.\d+)?) × 10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/.exec(text.trim());
  return m ? { c: Number(m[1]), e: fromSuperscript(m[2]!) } : null;
}
const sciValue = (text: string) => {
  const p = sciParts(text);
  return p ? p.c * 10 ** p.e : g7Number(text.replace(/ cm$/, '').replace(/^x = /, ''));
};
const closeTo = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
const sciIn = (prompt: string) => [...prompt.matchAll(/(\d+(?:\.\d+)?) × 10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g)].map((m) => Number(m[1]) * 10 ** fromSuperscript(m[2]!));
const isPerfect = (n: number, k: number) => Math.round(n ** (1 / k)) ** k === n;
/** "√50", "7.2", "22/3", "π + 4" or "π" as a number. */
function g8Value(text: string): number {
  const root = /^√(\d+)$/.exec(text);
  if (root) return Math.sqrt(Number(root[1]));
  const pi = /^π(?: \+ (\d+))?$/.exec(text);
  if (pi) return Math.PI + Number(pi[1] ?? 0);
  return g7Number(text);
}

function gradeEightValue(id: string, prompt: string): number | null {
  switch (id) {
    case 'math-8-roots.evaluate': {
      const [, a, op, c] = /^What is √(\d+) ([+−]) ∛(\d+)\?$/.exec(prompt)!;
      const [s, t] = [Math.sqrt(Number(a)), Math.cbrt(Number(c))];
      expect(Number.isInteger(s) && Number.isInteger(Math.round(t * 1e9) / 1e9), prompt).toBe(true);
      return op === '+' ? s + Math.round(t) : s - Math.round(t);
    }
    case 'math-8-scientific-estimates.how-many-times': {
      const [a, b] = sciIn(prompt) as [number, number];
      return a / b;
    }
    case 'math-8-scientific-operations.multiply':
    case 'math-8-scientific-operations.divide':
    case 'math-8-scientific-operations.add': {
      const [a, b] = sciIn(prompt) as [number, number];
      return id.endsWith('multiply') ? a * b : id.endsWith('divide') ? a / b : a + b;
    }
    case 'math-8-scientific-operations.units':
      return sciIn(prompt)[0]! * 1000;
    case 'math-8-scientific-operations.calculator': {
      const [, c, sign, e] = /shows (\d+(?:\.\d+)?)E(−?)(\d+)\./.exec(prompt)!;
      return Number(c) * 10 ** ((sign ? -1 : 1) * Number(e));
    }
    default:
      return null;
  }
}

// Whole-number answers that the explanation states as a plain number; the
// operations in scientific notation state theirs in scientific notation.
const G8_PLAIN = new Set(['math-8-roots.evaluate', 'math-8-scientific-estimates.how-many-times', 'math-8-scientific-operations.units', 'math-8-scientific-operations.calculator']);
function gradeEightAnswer(id: string, prompt: string, figure?: Figure): number | null {
  const v = G8_PLAIN.has(id) ? gradeEightValue(id, prompt) : gradeEightDataValue(id, prompt, figure);
  return v !== null && Number.isInteger(v) && v >= 0 ? v : null;
}

/** Evaluates the right side of "y = −2(x − 5)", "x(x + 3)", "12/x", "2x³ − 1" or "200 − 26t" at a value of its one letter. */
function evaluateSide(expression: string, at: number): number {
  const s = expression.replace(/−/g, '-').replace(/\s+/g, '');
  let i = 0;
  const atom = (): number => {
    if (s[i] === '(') {
      i++;
      const v = sum();
      i++;
      return v;
    }
    const digits = /^\d+/.exec(s.slice(i));
    if (digits) {
      i += digits[0].length;
      return Number(digits[0]);
    }
    if (/[a-z]/.test(s[i] ?? '')) {
      i++;
      return at;
    }
    throw new Error(`can't read ${expression}`);
  };
  const power = () => {
    const v = atom();
    if (s[i] === '²') return i++, v ** 2;
    if (s[i] === '³') return i++, v ** 3;
    return v;
  };
  const product = () => {
    let v = power();
    for (;;) {
      if (s[i] === '/') {
        i++;
        v /= power();
      } else if (/[a-z0-9(]/.test(s[i] ?? '')) v *= power();
      else return v;
    }
  };
  function sum(): number {
    let v = s[i] === '-' ? (i++, -product()) : product();
    while (s[i] === '+' || s[i] === '-') v = s[i++] === '+' ? v + product() : v - product();
    return v;
  }
  const v = sum();
  if (i !== s.length) throw new Error(`can't read ${expression}`);
  return v;
}
/** Every "(x, y)" pair in a text. */
const pairsIn = (text: string) => [...text.matchAll(/\((−?\d+), (−?\d+)\)/g)].map((m) => [g7Number(m[1]!), g7Number(m[2]!)] as [number, number]);
/** Points on one line: every neighboring pair has the same rate of change. */
const collinear = (p: [number, number][]) => p.slice(2).every(([x, y], i) => (y - p[i + 1]![1]) * (p[1]![0] - p[0]![0]) === (p[1]![1] - p[0]![1]) * (x - p[i + 1]![0]));
const linearSide = (expression: string) => {
  const v = [1, 2, 3, 4, 5].map((x) => evaluateSide(expression, x));
  return v.slice(2).every((y, i) => closeTo(y - v[i + 1]!, v[1]! - v[0]!));
};
/** Decimals and whole numbers, with their signs: "−2.5" → −2.5. */
const signedDecimals = (text: string) => [...text.replace(/,(?=\d{3})/g, '').matchAll(/−?\d+(?:\.\d+)?/g)].map((m) => g7Number(m[0]));
/** "y = 1.5x + 12" or "y = −3x + 150": the slope in tenths and the intercept. */
function fitLine(prompt: string): { m10: number; b: number } {
  const [, m, b] = /is y = (−?[\d.]+)x \+ (\d+)\./.exec(prompt)!;
  return { m10: Math.round(g7Number(m!) * 10), b: Number(b) };
}
/** "With a curfew: 30 do chores, 20 don't. Without a curfew: 12 do chores, 18 don't." → [30, 20, 12, 18]. */
const tableCells = (prompt: string) => [...prompt.matchAll(/: (\d+) [^,]+, (\d+) don't\./g)].flatMap((m) => [Number(m[1]), Number(m[2])]) as [number, number, number, number];
const VOLUME_PARTS: Record<string, number> = { cylinder: 3, cone: 1, sphere: 2 };

/** Whole-number answers for linear functions, volume and bivariate data, worked out from the prompt. */
function gradeEightDataValue(id: string, prompt: string, figure?: Figure): number | null {
  switch (id) {
    case 'math-8-cylinders-cones-spheres.cylinder':
    case 'math-8-cylinders-cones-spheres.cone': {
      if (/3\.14/.test(prompt)) return null;
      const [, kind, n, h] = /^A (\w+) has a (?:radius|diameter) of (\d+) \w+ and a height of (\d+)/.exec(prompt)!;
      const radius = /diameter/.test(prompt) ? Number(n) / 2 : Number(n);
      return (radius * radius * Number(h)) / (kind === 'cone' ? 3 : 1);
    }
    case 'math-8-cylinders-cones-spheres.sphere': {
      const n = Number(/(?:radius|diameter) of (\d+)/.exec(prompt)![1]);
      const radius = /diameter/.test(prompt) ? n / 2 : n;
      return ((4 / 3) * radius ** 3) / (/half of a sphere/.test(prompt) ? 2 : 1);
    }
    case 'math-8-cylinders-cones-spheres.height': {
      const [, kind, v, radius] = /^A (\w+) has a volume of ([\d,]+)π \S+ and a radius of (\d+)/.exec(prompt)!;
      return ((kind === 'cone' ? 3 : 1) * g7Number(v!)) / Number(radius) ** 2;
    }
    case 'math-8-cylinders-cones-spheres.compare': {
      const [, given, amount] = /The (\w+) holds ([\d,]+)/.exec(prompt)!;
      const asked = /How much does the (\w+) hold\?$/.exec(prompt)![1]!;
      return (g7Number(amount!) * VOLUME_PARTS[asked]!) / VOLUME_PARTS[given!]!;
    }
    case 'math-8-line-of-fit.predict': {
      const { m10, b } = fitLine(prompt);
      const x = numbers(prompt.split('. ').at(-1)!)[0]!;
      return (m10 * x + 10 * b) / 10;
    }
    case 'math-8-line-of-fit.difference': {
      const { m10 } = fitLine(prompt);
      const [k2, k1] = numbers(prompt.split('. ').at(-1)!) as [number, number];
      return (Math.abs(m10) * Math.abs(k2 - k1)) / 10;
    }
    case 'math-8-two-way-tables.complete': {
      const [n, r1, c1, a] = numbers(prompt) as [number, number, number, number];
      const [rowPart, colPart] = /How many students (.+)\?$/.exec(prompt)![1]!.split(' and ') as [string, string];
      const [rowNo, colNo] = [/^(don't|aren't|skip)/.test(rowPart), /^don't/.test(colPart)];
      const [b, c] = [r1 - a, c1 - a];
      return rowNo ? (colNo ? n - r1 - c : c) : colNo ? b : a;
    }
    case 'math-8-parallel-lines.find-x':
    case 'math-8-parallel-lines.solve': {
      const f = figure as TransversalFigure;
      const unknown = f.angles.find((a) => !a.label.endsWith('°'))!;
      const measure = transversalMeasure(f, unknown);
      if (unknown.label === 'x') return measure;
      const [, k, op, c] = /^(\d+)x ([+−]) (\d+)$/.exec(unknown.label)!;
      return (measure - (op === '+' ? 1 : -1) * Number(c)) / Number(k);
    }
    case 'math-8-triangle-angles.sum': {
      const two = /^Two angles of a triangle measure (\d+)° and (\d+)°\. What is the third angle\?$/.exec(prompt);
      if (two) return 180 - Number(two[1]) - Number(two[2]);
      const top = /the angle between the two equal sides is (\d+)°/.exec(prompt);
      if (top) return (180 - Number(top[1])) / 2;
      return 180 - 2 * Number(/two equal angles of (\d+)° each/.exec(prompt)![1]);
    }
    case 'math-8-triangle-angles.exterior': {
      const [first, second] = numbers(prompt) as [number, number];
      return /^An exterior angle/.test(prompt) ? first - second : first + second;
    }
    case 'math-8-pythagorean-proof.area': {
      const [a, b] = numbers(/legs (\d+) and (\d+)/.exec(prompt)![0]) as [number, number];
      const parts = (figure as PolygonsFigure).shapes.map((s) => polygonArea(s.points as GridPt[]));
      // The picture shows what the prompt says: four triangles of ½ab and a square of a² + b² inside a square of side a + b.
      expect(parts, prompt).toEqual([(a * b) / 2, (a * b) / 2, (a * b) / 2, (a * b) / 2, a * a + b * b]);
      return /four triangles\?$/.test(prompt) ? parts.slice(0, 4).reduce((s, x) => s + x, 0) : parts[4]!;
    }
    case 'math-8-describe-graphs.how-long': {
      const level = graphParts(figure as CoordinateGridFigure).filter((p) => p.rise === 0);
      expect(level, prompt).toHaveLength(1);
      return level[0]!.run;
    }
    case 'math-8-slope-triangles.another': {
      const [rise, run, run2] = numbers(prompt) as [number, number, number];
      return (rise / run) * run2;
    }
    case 'math-8-two-way-tables.percent': {
      const cells = tableCells(prompt);
      const asked = /What percent of the students (.+)\?$/.exec(prompt)![1]!;
      const row = /^(without|not in|who skip)/.test(asked) ? 1 : 0;
      const col = /\bdon't [a-z ]+$/.test(asked) ? 1 : 0;
      return (cells[2 * row + col]! * 100) / (cells[2 * row]! + cells[2 * row + 1]!);
    }
    default:
      return null;
  }
}

function gradeEightDataChoiceIsRight(id: string, prompt: string, text: string, figure?: Figure): boolean | null {
  switch (id) {
    case 'math-8-linear-functions.which-equation':
      return linearSide(text.replace(/^y = /, '')) !== /does not/.test(prompt);
    case 'math-8-linear-functions.which-points':
      return collinear(pairsIn(text)) !== /could not/.test(prompt);
    case 'math-8-linear-functions.slope-intercept': {
      const side = /graph of y = (.+) is a straight line/.exec(prompt)![1]!;
      const [, s, i] = /^Slope (−?\d+), y-intercept (−?\d+)$/.exec(text)!;
      const at0 = evaluateSide(side, 0);
      return g7Number(i!) === at0 && g7Number(s!) === evaluateSide(side, 1) - at0;
    }
    case 'math-8-linear-models.two-points': {
      const [[x1, y1], [x2, y2]] = [...prompt.matchAll(/y = (−?\d+) when x = (\d+)/g)].map((m) => [Number(m[2]), g7Number(m[1]!)]) as [[number, number], [number, number]];
      const side = text.replace(/^y = /, '');
      return evaluateSide(side, x1) === y1 && evaluateSide(side, x2) === y2;
    }
    case 'math-8-linear-models.story': {
      const story = prompt.split(' Which equation')[0]!;
      const [start, change] = numbers(story) as [number, number];
      const falling = /drains|burns|each ride costs/.test(story);
      const side = text.split(' = ')[1]!;
      return evaluateSide(side, 0) === start && evaluateSide(side, 1) - evaluateSide(side, 0) === (falling ? -change : change);
    }
    case 'math-8-linear-models.from-table': {
      const [[x0, y0], [x1, y1]] = pairsIn(prompt) as [[number, number], [number, number]];
      const slope = (y1 - y0) / (x1 - x0);
      const [, s, i] = /^Rate of change (−?\d+), initial value (−?\d+)$/.exec(text)!;
      return g7Number(s!) === slope && g7Number(i!) === y0 - slope * x0;
    }
    case 'math-8-linear-models.meaning': {
      const [, m, b] = /= (\d+)[a-z] \+ (\d+) /.exec(prompt)!;
      const asked = /What does the (\d+) tell you\?$/.exec(prompt)![1]!;
      const said = numbers(text);
      return said.length === 1 && said[0] === Number(asked) && (asked === m ? /^Each /.test(text) : asked === b && /at the start/.test(text));
    }
    case 'math-8-line-of-fit.meaning': {
      const { m10, b } = fitLine(prompt);
      const asked = Math.round(g7Number(/What does the (−?[\d.]+) tell you\?$/.exec(prompt)![1]!) * 10);
      const said = signedDecimals(text).filter((v) => v !== 0);
      if (said.length !== 1) return false;
      if (asked === m10) return /^Each /.test(text) && Math.round(said[0]! * 10) === Math.abs(m10) && (m10 > 0 ? /\bmore\b/ : /\b(fewer|less)\b/).test(text);
      return asked === 10 * b && !/^Each /.test(text) && said[0] === b;
    }
    case 'math-8-describe-graphs.which-part': {
      const parts = graphParts(figure as CoordinateGridFigure);
      const [, a, b] = /^From ([A-Z]) to ([A-Z])$/.exec(text)!;
      const chosen = parts.find((p) => p.from === a && p.to === b)!;
      const fits = (p: (typeof parts)[number]) =>
        /stay the same|hover at one height/.test(prompt) ? p.rise === 0 : /coming back|losing|coming down|falling/.test(prompt) ? p.rise < 0 : p.rise / p.run === Math.max(...parts.map((q) => q.rise / q.run));
      expect(parts.filter(fits), prompt).toHaveLength(1);
      return fits(chosen);
    }
    case 'math-8-describe-graphs.describe': {
      const said = [...text.matchAll(/increases|stays the same|decreases/g)].map((m) => m[0]);
      const seen = graphParts(figure as CoordinateGridFigure).map((p) => (p.rise > 0 ? 'increases' : p.rise < 0 ? 'decreases' : 'stays the same'));
      return said.join() === seen.join();
    }
    case 'math-8-describe-graphs.how-long':
      return Number(text) === gradeEightDataValue(id, prompt, figure);
    case 'math-8-triangle-angles.angle-angle': {
      const [a, b, c, d] = numbers(prompt) as [number, number, number, number];
      const one = [a, b, 180 - a - b].sort((x, y) => x - y);
      const other = [c, d, 180 - c - d].sort((x, y) => x - y);
      const similar = one.join() === other.join();
      const said = numbers(text);
      return similar ? text.startsWith('Yes') && said.join() === one.join() : text.startsWith('No') && said.join() === [...one, ...other].join();
    }
    case 'math-8-pythagorean-proof.converse': {
      const [a, b, c] = numbers(prompt).sort((x, y) => x - y) as [number, number, number];
      const right = a * a + b * b === c * c;
      const m = right ? /^Yes: (\d+)² \+ (\d+)² = (\d+), which is (\d+)²\.$/.exec(text) : /^No: (\d+)² \+ (\d+)² = (\d+), but (\d+)² = (\d+)\.$/.exec(text);
      if (!m) return false;
      const [x, y, sum, z] = m.slice(1, 5).map(Number) as [number, number, number, number];
      // The two shorter sides are squared and added, and the longest is the hypotenuse.
      return x === a && y === b && z === c && sum === a * a + b * b && (right || Number(m[5]) === c * c);
    }
    case 'math-8-pythagorean-proof.which-set': {
      const [a, b, c] = numbers(text).sort((x, y) => x - y) as [number, number, number];
      return (a * a + b * b === c * c) !== /does not make/.test(prompt);
    }
    case 'math-8-slope-triangles.through-origin':
    case 'math-8-slope-triangles.intercept': {
      const side = text.replace(/^y = /, '');
      const origin = /through the origin and the point \((\d+), (\d+)\)/.exec(prompt);
      if (origin) return evaluateSide(side, 0) === 0 && closeTo(evaluateSide(side, Number(origin[1])), Number(origin[2]));
      const [, b, rise, run] = /at \(0, (−?\d+)\)\. A slope triangle on the line has a rise of (\d+) and a run of (\d+)/.exec(prompt)!;
      return closeTo(evaluateSide(side, 0), g7Number(b!)) && closeTo(evaluateSide(side, 1) - evaluateSide(side, 0), Number(rise) / Number(run));
    }
    case 'math-8-parallel-lines.find-x':
    case 'math-8-parallel-lines.solve':
    case 'math-8-triangle-angles.sum':
    case 'math-8-triangle-angles.exterior':
    case 'math-8-pythagorean-proof.area':
    case 'math-8-slope-triangles.another':
      return closeTo(signedDecimals(text)[0]!, gradeEightDataValue(id, prompt, figure)!);
    case 'math-8-two-way-tables.association': {
      const [a, b, c, d] = tableCells(prompt);
      const [p1, p2] = [(100 * a) / (a + b), (100 * c) / (c + d)];
      const linked = Math.abs(p1 - p2) >= 20;
      expect(linked || p1 === p2, `${prompt}: a gap under 20 points isn't used`).toBe(true);
      const said = numbers(text);
      return /%/.test(text) && said[0] === p1 && said[1] === p2 && text.startsWith(linked ? 'Yes' : 'No');
    }
    case 'math-8-cylinders-cones-spheres.cylinder':
    case 'math-8-cylinders-cones-spheres.cone': {
      const exact = gradeEightDataValue(id, prompt);
      if (exact !== null) {
        const k = /^([\d,]+)π /.exec(text);
        return k !== null && g7Number(k[1]!) === exact;
      }
      const [, kind, n, h] = /^A (\w+) has a (?:radius|diameter) of (\d+) \w+ and a height of (\d+)/.exec(prompt)!;
      const radius = /diameter/.test(prompt) ? Number(n) / 2 : Number(n);
      return closeTo(signedDecimals(text)[0]!, (3.14 * radius * radius * Number(h)) / (kind === 'cone' ? 3 : 1));
    }
    case 'math-8-cylinders-cones-spheres.sphere': {
      const k = /^([\d,]+)π /.exec(text);
      return k !== null && g7Number(k[1]!) === gradeEightDataValue(id, prompt);
    }
    case 'math-8-cylinders-cones-spheres.height':
    case 'math-8-cylinders-cones-spheres.compare':
    case 'math-8-line-of-fit.predict':
    case 'math-8-line-of-fit.difference':
    case 'math-8-two-way-tables.complete':
    case 'math-8-two-way-tables.percent':
      return closeTo(signedDecimals(text)[0]!, gradeEightDataValue(id, prompt)!);
    default:
      return null;
  }
}

function gradeEightChoiceIsRight(id: string, prompt: string, text: string, figure?: Figure): boolean {
  switch (id) {
    case 'math-8-irrational-estimates.between-wholes': {
      const n = Number(/√(\d+)/.exec(prompt)![1]);
      const [a, b] = numbers(text) as [number, number];
      return b === a + 1 && a * a < n && n < b * b;
    }
    case 'math-8-irrational-estimates.nearest-tenth': {
      const n = Number(/√(\d+)/.exec(prompt)![1]);
      return Math.abs(Number(text) - Math.sqrt(n)) < 0.05;
    }
    case 'math-8-irrational-estimates.compare': {
      const [, which, listed] = /^Which number is the (greatest|least): (.+)\?$/.exec(prompt)!;
      const values = listed!.split(', ').map(g8Value);
      const pick = which === 'greatest' ? Math.max(...values) : Math.min(...values);
      return g8Value(text) === pick;
    }
    case 'math-8-roots.square-equation': {
      const p = g7Number(/x² = (.+)\.$/.exec(prompt)![1]!);
      const m = /^x = (.+) or x = −(.+)$/.exec(text);
      return m !== null && m[1] === m[2] && closeTo(g7Number(m[1]!) ** 2, p);
    }
    case 'math-8-roots.cube-equation': {
      const p = g7Number((/x³ = (.+)\.$/.exec(prompt) ?? /volume of (.+) cubic/.exec(prompt))![1]!);
      return !/ or /.test(text) && closeTo(sciValue(text) ** 3, p);
    }
    case 'math-8-roots.irrational': {
      const sq = /^√(\d+)$/.exec(text);
      const cb = /^∛(\d+)$/.exec(text);
      return sq ? !isPerfect(Number(sq[1]), 2) : cb ? !isPerfect(Number(cb[1]), 3) : false;
    }
    case 'math-8-scientific-estimates.single-digit': {
      const x = g7Number(/estimate of (.+) as a single digit/.exec(prompt)![1]!);
      const k = Math.floor(Math.log10(x) + 1e-12);
      const lead = Math.round(x / 10 ** k);
      const p = sciParts(text)!;
      return Number.isInteger(p.c) && closeTo(p.c * 10 ** p.e, lead * 10 ** k);
    }
    default: {
      const data = gradeEightDataChoiceIsRight(id, prompt, text, figure);
      if (data !== null) return data;
      const v = gradeEightValue(id, prompt);
      if (v === null) throw new Error(`no grade-8 judge for ${id}; add one`);
      // Answers in scientific notation must be written in it: a coefficient from 1 to under 10.
      const p = sciParts(text);
      if (p && (p.c < 1 || p.c >= 10)) return false;
      return closeTo(sciValue(text), v);
    }
  }
}

function independentAnswer(family: ItemFamily, q: Question): number | null {
  const prompt = q.prompt.text;
  switch (family.id) {
    case 'math-3-unknown-factor.product':
    case 'math-3-unknown-factor.missing-factor':
    case 'math-3-unknown-factor.missing-in-division': {
      const solutions = solve(prompt.split('. ')[0]!);
      expect(solutions, prompt).toHaveLength(1);
      return solutions[0]!;
    }
    case 'math-3-unknown-factor.division-fact': {
      const [c, a] = /find (\d+) ÷ (\d+)\?$/.exec(prompt)!.slice(1).map(Number) as [number, number];
      return c / a;
    }
    case 'math-3-unknown-factor.situation-equation': {
      const [total, shown] = numbers(prompt) as [number, number];
      return total / shown;
    }
    case 'math-3-unknown-factor.reasoning': {
      const solutions = solve(/in (.+)\?$/.exec(prompt)![1]!);
      expect(solutions, prompt).toHaveLength(1);
      return solutions[0]!;
    }
    // The total: groups times group size (a number line's 0 is where it starts).
    case 'math-3-multiplication-meaning.situation-expression':
    case 'math-3-multiplication-meaning.expression-situation':
    case 'math-3-multiplication-meaning.representations': {
      const [groups, size] = numbers(prompt).filter((n) => n !== 0) as [number, number];
      return groups * size;
    }
    // The quotient: the story's (or expression's) total over its other number.
    case 'math-3-division-meaning.situation-expression':
    case 'math-3-division-meaning.expression-situation':
    case 'math-3-division-meaning.quotient-meaning': {
      const [total, n] = numbers(prompt) as [number, number];
      return total / n;
    }
    // Word problems: a total asked for "in all" is the product of the two
    // numbers; otherwise the story gives the total first and the answer is
    // that total over the story's other number.
    case 'math-3-multiply-divide-word-problems.product': {
      expect(prompt, prompt).toMatch(/ in all\?$/);
      const [groups, size] = numbers(prompt) as [number, number];
      return groups * size;
    }
    case 'math-3-multiply-divide-word-problems.group-size':
    case 'math-3-multiply-divide-word-problems.group-count':
    case 'math-3-multiply-divide-word-problems.equation': {
      expect(prompt, prompt).not.toMatch(/ in all\?/);
      const [total, n] = numbers(prompt) as [number, number];
      expect(total, prompt).toBeGreaterThan(n);
      return total / n;
    }
    case 'math-3-properties-multiplication.missing-number': {
      const solutions = solveExpressions(prompt.split('. ')[0]!);
      expect(solutions, prompt).toHaveLength(1);
      return solutions[0]!;
    }
    case 'math-3-properties-multiplication.same-product':
      return evaluate(/same product as (.+)\?$/.exec(prompt)![1]!);
    case 'math-3-properties-multiplication.break-apart':
      return evaluate(/equal to (.+)\?$/.exec(prompt)![1]!);
    case 'math-3-properties-multiplication.who-is-right':
      return claims(prompt).value;
    case 'math-3-two-step-word-problems.solve':
    case 'math-3-two-step-word-problems.equation':
      return twoStepValue(prompt);
    // The estimate: each number rounded to the nearest ten (5 rounds up), then the same steps.
    case 'math-3-two-step-word-problems.reasonable':
      return estimateTerms(prompt).reduce((sum, t) => sum + Math.sign(t) * Math.floor((Math.abs(t) + 5) / 10) * 10, 0);
    case 'math-3-arithmetic-patterns.continue':
      return patternAnswer(prompt);
    case 'math-3-arithmetic-patterns.table-pattern':
      return Number(/from (\d+) × 1 to/.exec(prompt)![1]);
    case 'math-3-arithmetic-patterns.who-is-right':
      return null;
    case 'math-3-add-within-1000.compute':
    case 'math-3-add-within-1000.mistakes':
    case 'math-3-subtract-within-1000.compute':
    case 'math-3-subtract-within-1000.mistakes': {
      const solutions = solve(prompt);
      expect(solutions, prompt).toHaveLength(1);
      return solutions[0]!;
    }
    // The true result of the sum or difference being checked.
    case 'math-3-add-within-1000.check':
    case 'math-3-subtract-within-1000.check': {
      const m = /works out (\d+) ([+−]) (\d+) = \d+\./.exec(prompt)!;
      return apply(Number(m[1]), m[2] as Op, Number(m[3]));
    }
    // Line plots, read from the figure's Xs.
    case 'math-3-measure-line-plots.line-plot': {
      const f = q.prompt.figure as LinePlotFigure;
      const at = /are (.+?) inch(?:es)? long\?$/.exec(prompt);
      const more = /are (.+?) inch(?:es)? long than (.+?) inch(?:es)? long\?$/.exec(prompt);
      const longer = /longer than (\d+) inch(?:es)?\?$/.exec(prompt);
      if (more) return countAt(f, more[1]!) - countAt(f, more[2]!);
      if (at) return countAt(f, at[1]!);
      if (longer) return f.marks.filter((m) => f.from + m.at / f.parts > Number(longer[1])).reduce((s, m) => s + m.count, 0);
      if (/in all\?$/.test(prompt)) return f.marks.reduce((s, m) => s + m.count, 0);
      throw new Error(`can't read: ${prompt}`);
    }
    // Graphs: values read from the figure, then the question's comparison.
    case 'math-3-scaled-graphs.read-value':
    case 'math-3-scaled-graphs.compare':
    case 'math-3-scaled-graphs.two-step': {
      const f = q.prompt.figure as PictureGraphFigure | BarGraphFigure;
      const v = (name: string) => graphValue(f, name);
      let m: RegExpExecArray | null;
      if ((m = /How many kids chose (\w+)\?$/.exec(prompt))) return v(m[1]!);
      if ((m = /How many more kids chose (\w+) than (\w+) and (\w+) together\?$/.exec(prompt))) return v(m[1]!) - v(m[2]!) - v(m[3]!);
      if ((m = /How many more kids chose (\w+) or (\w+) than chose (\w+)\?$/.exec(prompt))) return v(m[1]!) + v(m[2]!) - v(m[3]!);
      if ((m = /How many more kids chose (\w+) than (\w+)\?$/.exec(prompt))) return v(m[1]!) - v(m[2]!);
      if ((m = /How many fewer kids chose (\w+) than (\w+)\?$/.exec(prompt))) return v(m[2]!) - v(m[1]!);
      throw new Error(`can't read: ${prompt}`);
    }
    case 'math-3-quadrilaterals.names':
    case 'math-3-quadrilaterals.statement':
    case 'math-3-quadrilaterals.none-of-these':
    case 'math-3-partition-shapes.which-split':
    case 'math-3-partition-shapes.unit-fraction':
    case 'math-3-partition-shapes.halves-check':
    case 'math-3-measure-line-plots.read-ruler':
    case 'math-3-mass-liquid-volume.estimate':
    case 'math-3-fractions-number-line.name-point':
    case 'math-3-fractions-number-line.find-point':
    case 'math-3-fractions-number-line.jumps':
      return null;
    // One step, read from the story's words: sharing equally, equal amounts, what's left, or a total.
    case 'math-3-mass-liquid-volume.one-step': {
      const [x, y] = numbers(prompt) as [number, number];
      if (/ equally /.test(prompt)) return apply(x, '÷', y);
      if (/^Each /.test(prompt)) return x * y;
      if (/ left\?$/.test(prompt)) return x - y;
      if (/ total | more /.test(prompt)) return x + y;
      throw new Error(`can't read: ${prompt}`);
    }
    case 'math-4-compare-fractions.which-is-true':
    case 'math-4-compare-fractions.benchmark':
    case 'math-4-compare-fractions.greatest':
    case 'math-4-compare-fractions.same-whole':
    case 'math-4-tenths-hundredths.context':
    case 'math-4-place-value-times-ten.how-many-times':
    case 'math-4-place-value-times-ten.which-number':
      return null;
    case 'math-4-place-value-times-ten.times-ten':
    case 'math-4-place-value-times-ten.divide-places': {
      const [x, op, y] = /^([\d,]+) ([×÷]) ([\d,]+) = \?$/.exec(prompt)!.slice(1);
      return apply(numbers(x!)[0]!, op as Op, numbers(y!)[0]!);
    }
    // What the remainder means, read from the story's words.
    case 'math-4-multistep-word-problems.remainder': {
      const [n, k] = numbers(prompt) as [number, number];
      if (/ need| must /.test(prompt)) return Math.ceil(n / k);
      if (/ can .+ (fill|make)\?$/.test(prompt)) return Math.floor(n / k);
      if (/left over\?$|not on a team\?$/.test(prompt)) return n % k;
      throw new Error(`can't read: ${prompt}`);
    }
    case 'math-4-multistep-word-problems.solve':
    case 'math-4-multistep-word-problems.equation':
      return multistepValue(prompt);
    // Line plots: lengths read from the plot's marks, in eighths.
    case 'math-4-line-plots-fractions.difference':
      return null;
    case 'math-4-line-plots-fractions.end-to-end': {
      const f = q.prompt.figure as LinePlotFigure;
      const each = lengthValue(/that are (.+?) inch(?:es)? long are put end to end/.exec(prompt)![1]!);
      const stack = f.marks.find((m) => m.at === (each - f.from) * f.parts)!;
      return each * 8 * stack.count;
    }
    case 'math-4-line-plots-fractions.longer-than-half': {
      const f = q.prompt.figure as LinePlotFigure;
      const than = lengthValue(/longer than (.+?) inch(?:es)?\?$/.exec(prompt)![1]!);
      expect(than, prompt).toBe(f.from + 0.5);
      return f.marks.filter((m) => f.from + m.at / f.parts > than).reduce((sum, m) => sum + m.count, 0);
    }
    // Angles: the unknown measured from the drawing's rays.
    case 'math-4-angles-add.whole':
    case 'math-4-angles-add.part':
    case 'math-4-angles-add.equation':
      return unknownAngle(q.prompt.figure as AngleFigure);
    case 'math-4-angles-add.turns': {
      const [a, b] = numbers(prompt) as [number, number];
      if (/ more in the same direction/.test(prompt)) return a + b;
      if (/ in all\. It has turned /.test(prompt)) return a - b;
      throw new Error(`can't read: ${prompt}`);
    }
    // Tenths to hundredths multiplies by 10; hundredths to tenths divides by 10 and must come out whole.
    case 'math-4-tenths-hundredths.equivalent': {
      const n = numbers(prompt)[0]!;
      const toHundredths = /\?\/100$|hundredths are in|= \? hundredths$/.test(prompt);
      if (!toHundredths) expect(n % 10, prompt).toBe(0);
      return toHundredths ? n * 10 : n / 10;
    }
    case 'math-4-tenths-hundredths.add':
      expect(prompt, prompt).toMatch(/ = \?\/100$/);
      return fractionsIn(prompt.replace(/ = \?\/100$/, '')).reduce((sum, [a, b]) => sum + (a * 100) / b, 0);
    case 'math-PK-count.how-many':
      return pictures(prompt).length;
    case 'math-5-powers-of-ten.zeros': {
      const m = /(\d+) × 10([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/.exec(prompt)!;
      const product = Number(m[1]) * 10 ** exponentOf(m[2]!);
      if (/ = \?$/.test(prompt)) return product;
      expect(prompt, prompt).toMatch(/^How many zeros does the product /);
      return /0*$/.exec(String(product))![0].length;
    }
    case 'math-5-multiply-multidigit.product':
    case 'math-5-divide-two-digit.quotient': {
      const [, a, op, b] = /^([\d,]+) ([×÷]) (\d+) = \?$/.exec(prompt)!;
      const [x, y] = [Number(a!.replace(/,/g, '')), Number(b)];
      return op === '×' ? x * y : x / y;
    }
    // Stories multiply equal groups, or split a total into groups or shares.
    case 'math-5-multiply-multidigit.word-problem': {
      const found = numbers(prompt);
      expect(found, prompt).toHaveLength(2);
      return found[0]! * found[1]!;
    }
    case 'math-5-divide-two-digit.word-problem': {
      const found = numbers(prompt);
      expect(found, prompt).toHaveLength(2);
      return Math.max(...found) / Math.min(...found);
    }
    case 'math-5-divide-two-digit.partial-quotients': {
      const [n, d, groups, d2, taken, left, d3, left2] = numbers(prompt) as number[];
      expect([d2, d3, left2], prompt).toEqual([d, d, left]);
      expect([groups! * d!, n! - taken!], prompt).toEqual([taken, left]);
      return left! / d!;
    }
    case 'math-5-multiply-multidigit.partial-products':
    case 'math-5-divide-two-digit.remainder':
    case 'math-5-decimals-operations.divide':
    case 'math-5-fractions-unlike.add-subtract':
    case 'math-5-fractions-unlike.common-denominator':
    case 'math-5-fractions-unlike.mixed-numbers':
    case 'math-5-fraction-word-problems.story':
    case 'math-5-fraction-word-problems.reasonable':
    case 'math-5-fraction-as-division.which-fraction':
    case 'math-5-fraction-as-division.share':
    case 'math-5-fraction-as-division.between':
    case 'math-5-multiply-scaling.compare-to-factor':
    case 'math-5-multiply-scaling.which-product':
    case 'math-5-multiply-scaling.times-one':
    case 'math-5-fraction-multiply-problems.part-of-part':
    case 'math-5-fraction-multiply-problems.mixed-times-whole':
    case 'math-5-write-expressions.words-to-expression':
    case 'math-5-write-expressions.expression-to-words':
    case 'math-5-write-expressions.compare-without-computing':
    case 'math-5-convert-units.metric-decimals':
    case 'math-5-line-plots.total':
    case 'math-5-line-plots.share-equally':
    case 'math-5-line-plots.one-length':
    case 'math-5-classify-shapes.which-is-true':
    case 'math-5-classify-shapes.inherits':
    case 'math-5-classify-shapes.hierarchy':
    case 'math-5-fractions-divide.unit-by-whole':
    case 'math-5-fractions-divide.story':
    case 'math-5-patterns.compare-terms':
    case 'math-5-patterns.ordered-pair':
    case 'math-5-order-operations.which-value':
      return null;
    case 'math-5-fractions-divide.whole-by-unit': {
      const [, n, d] = /^(\d+) ÷ 1\/(\d+) = \?$/.exec(prompt)!;
      return Number(n) * Number(d);
    }
    // The term of B that matches A's: A's term over A's step, times B's step.
    case 'math-5-patterns.matching-term': {
      const [p, q] = [...prompt.matchAll(/adds (\d+)/g)].map((m) => Number(m[1])) as [number, number];
      const a = Number(/a term of Pattern A is (\d+),/.exec(prompt)![1]);
      return (a / p) * q;
    }
    case 'math-5-order-operations.brackets':
      return evaluate(prompt.replace(/ = \?$/, '').replace(/[[{]/g, '(').replace(/[\]}]/g, ')'));
    case 'math-5-convert-units.convert': {
      const [, n, big, small] = /^(\d+) ([a-z]+) = \? ([a-z]+)$/.exec(prompt)!;
      return Number(n) * UNIT_SIZES[pluralUnit(big!)]![small!]!;
    }
    // Change the whole amount to the small unit, then take the part away.
    case 'math-5-convert-units.multi-step': {
      const [, whole, big] = /(\d+) (yards|feet|hours|gallons|pounds|kilograms)\b/.exec(prompt)!;
      const [, part, small] = /(\d+) (feet|inches|minutes|quarts|ounces|grams)\b/.exec(prompt.slice(prompt.indexOf('.') + 1))!;
      expect(prompt, prompt).toContain(`How many ${small} `);
      return Number(whole) * UNIT_SIZES[big!]![small!]! - Number(part);
    }
    // A fraction times its denominator, or the divisor that makes a fraction.
    case 'math-5-fraction-as-division.times-back': {
      const product = /^(\d+)\/(\d+) × (\d+) = \?$/.exec(prompt);
      if (product) return (Number(product[1]) * Number(product[3])) / Number(product[2]);
      const [, a, n, d] = /^(\d+) ÷ \? = (\d+)\/(\d+)$/.exec(prompt)!.map(Number) as [number, number, number, number];
      return (a * d) / n;
    }
    case 'math-5-fraction-multiply-problems.of-a-group': {
      const [[a, b]] = fractionsIn(prompt) as [[number, number]];
      const [total] = numbers(prompt.replace(/\d+\/\d+/g, '')) as [number];
      return (total * a) / b;
    }
    // Volume: the cubes in the drawn boxes, or the formulas on the edges the prompt gives.
    case 'math-5-volume-cubes.count-cubes':
    case 'math-5-volume-cubes.two-boxes':
      expect(prompt, prompt).toMatch(/ packed with (unit|1-centimeter|1-inch) cubes/);
      return cubesIn(q.prompt.figure as CubesFigure);
    case 'math-5-volume.base-times-height': {
      const forward = /has a base with an area of (\d+) square (\w+)\. It is (\d+) \2 tall\. What is its volume, in cubic \2\?$/.exec(prompt);
      if (forward) return Number(forward[1]) * Number(forward[3]);
      const [, v, , base] = /has a volume of ([\d,]+) cubic (\w+)\. Its base has an area of (\d+) square \2\. How tall is it, in \2\?$/.exec(prompt)!;
      return Number(v!.replace(/,/g, '')) / Number(base);
    }
    case 'math-5-volume.missing-edge': {
      const [e1, e2, v] = numbers(prompt) as [number, number, number];
      expect(numbers(prompt), prompt).toHaveLength(3);
      return v / (e1 * e2);
    }
    case 'math-5-volume.two-parts': {
      const e = numbers(prompt);
      expect(e, prompt).toHaveLength(6);
      return e[0]! * e[1]! * e[2]! + e[3]! * e[4]! * e[5]!;
    }
    case 'math-5-fractions-multiply.fraction-times-whole':
    case 'math-5-fractions-multiply.split-and-take':
    case 'math-5-fractions-multiply.area-tiles':
    case 'math-5-fractions-multiply.area-multiply':
    case 'math-5-volume-cubes.layers':
      return null;
    // The one point at the number the prompt gives, on the axis it names: a time on the x-axis, or "after how many" from the y-axis.
    case 'math-5-coordinate-grid.read-graph': {
      const f = q.prompt.figure as CoordinateGridFigure;
      expect(numbers(prompt), prompt).toHaveLength(1);
      const [given] = numbers(prompt) as [number];
      const reverse = /After how many \w+ (was|had)/.test(prompt);
      const at = f.points.filter((p) => (reverse ? p.y : p.x) === given);
      expect(at, prompt).toHaveLength(1);
      return reverse ? at[0]!.x : at[0]!.y;
    }
    case 'math-5-coordinate-grid.read-point':
    case 'math-5-coordinate-grid.find-point':
    case 'math-5-coordinate-grid.on-axis':
    case 'math-5-coordinate-grid.point-meaning':
    case 'math-5-patterns.graph-compare':
    case 'math-5-patterns.graph-wrong-point':
      return null;
    case 'math-5-powers-of-ten.ten-times-tenth':
    case 'math-5-powers-of-ten.move-the-point':
    case 'math-5-powers-of-ten.exponents':
    case 'math-5-decimal-place-value.read-write':
    case 'math-5-decimal-place-value.expanded-form':
    case 'math-5-decimal-place-value.compare':
    case 'math-5-decimal-place-value.round':
      return null;
    default:
      if (family.gradeLevel === 'PK') return null;
      if (family.gradeLevel === 'K') return kindergartenAnswer(family.id, prompt, q.prompt.figure);
      if (family.gradeLevel === '1') return gradeOneAnswer(family.id, prompt, q.prompt.figure);
      if (family.skillId === 'math-2-number-line') return numberLineTwoAnswer(prompt, q.prompt.figure);
      if (family.gradeLevel === '2') return gradeTwoAnswer(family.id, prompt, q.prompt.figure);
      if (family.skillId === 'math-6-nets-surface-area') return netsAnswer(family.id, prompt, q.prompt.figure);
      if (family.gradeLevel === '6') return gradeSixAnswer(family.id, prompt, q.prompt.figure);
      if (family.gradeLevel === '7') return gradeSevenAnswer(family.id, prompt, q.prompt.figure);
      if (GRADE_EIGHT_GEOMETRY.has(family.skillId)) return gradeEightGeometryAnswer(family.id, prompt, q.prompt.figure);
      if (family.gradeLevel === '8') return gradeEightAnswer(family.id, prompt, q.prompt.figure);
      throw new Error(`no independent solver for ${family.id}; add one`);
  }
}

// A grade-4 multistep story's answer, from its words alone.
function multistepValue(prompt: string): number {
  const p = withoutCommas(prompt);
  let m: RegExpExecArray | null;
  const n = (i: number) => Number(m![i]);
  if ((m = /has (\d+) boxes with (\d+) pencils in each box\. It sells (\d+) pencils\./.exec(p))) return n(1) * n(2) - n(3);
  if ((m = /packs (\d+) apples into bags of (\d+)\. It sells (\d+) of the bags\./.exec(p))) {
    expect(n(1) % n(2), p).toBe(0);
    return n(1) / n(2) - n(3);
  }
  if ((m = /cost \$(\d+) each\. A class buys (\d+) tickets and pays with \$(\d+)\./.exec(p))) return n(3) - n(1) * n(2);
  if ((m = /has (\d+) shelves with (\d+) books on each and (\d+) shelves with (\d+) books on each\./.exec(p))) return n(1) * n(2) + n(3) * n(4);
  if ((m = /book has (\d+) pages\. \w+ reads (\d+) pages a day for (\d+) days\./.exec(p))) return n(1) - n(2) * n(3);
  throw new Error(`can't read: ${prompt}`);
}


/** Where a digit sits in a number, counting the ones place as 0. */
const placesOf = (n: number, d: number) => [...String(n)].reverse().flatMap((c, i) => (Number(c) === d ? [i] : []));

// Grade 5 place value. Decimals are compared as whole numbers of
// hundred-thousandths, so no check depends on floating-point equality.
const scaled = (text: string) => Math.round(Number(text.replace(/,/g, '')) * 1e5);
const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const exponentOf = (sup: string) => Number([...sup].map((c) => SUPERSCRIPTS.indexOf(c)).join(''));
/** "7 × 10³", "7 × 30", "10⁴" or "7,000", as a number. */
function powerExpression(text: string): number {
  const factor = (t: string) => {
    const m = /^10([⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/.exec(t);
    return m ? 10 ** exponentOf(m[1]!) : Number(t.replace(/,/g, ''));
  };
  return text.split(' × ').reduce((product, t) => product * factor(t), 1);
}
/** Where each copy of digit d sits in a written decimal, as exponents: 0 for ones, -1 for tenths. */
function exponentsOf(text: string, d: number): number[] {
  const digits = text.replace(/,/g, '');
  const point = digits.includes('.') ? digits.indexOf('.') : digits.length;
  return [...digits].flatMap((c, i) => (c === String(d) ? [i < point ? point - i - 1 : point - i] : []));
}
const SMALL: Record<string, number> = Object.fromEntries(
  ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'].map((w, i) => [w, i])
);
const DECADES: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
/** "six thousand forty-two" → 6042. */
function wholeFromWords(text: string): number {
  let total = 0;
  let part = 0;
  for (const w of text.split(/[\s-]+/)) {
    if (w in SMALL) part += SMALL[w]!;
    else if (w in DECADES) part += DECADES[w]!;
    else if (w === 'hundred') part *= 100;
    else if (w === 'thousand') {
      total += part * 1000;
      part = 0;
    } else throw new Error(`not a number word: ${w} in "${text}"`);
  }
  return total + part;
}
/** "six and forty-two thousandths" → 6.042, in hundred-thousandths. */
function decimalFromWords(text: string): number {
  const [whole, fraction] = text.split(' and ') as [string, string | undefined];
  if (fraction === undefined) return wholeFromWords(whole) * 1e5;
  const m = /^(.+) (tenth|hundredth|thousandth)s?$/.exec(fraction)!;
  const places = { tenth: 1, hundredth: 2, thousandth: 3 }[m[2] as 'tenth' | 'hundredth' | 'thousandth'];
  return wholeFromWords(whole) * 1e5 + wholeFromWords(m[1]!) * 10 ** (5 - places);
}
/** "5 × 10 + 7 × 1 + 4 × (1/10)", in hundred-thousandths. */
const expandedValue = (text: string) =>
  text.split(' + ').reduce((sum, term) => {
    const [, d, whole, denominator] = /^(\d) × (?:(\d[\d,]*)|\(1\/(\d+)\))$/.exec(term)!;
    return sum + Number(d) * (whole ? Number(whole.replace(/,/g, '')) * 1e5 : 1e5 / Number(denominator));
  }, 0);
const placesAfterPoint = (text: string) => (text.includes('.') ? text.split('.')[1]!.length : 0);
/** "3/4", "1 5/12" or "2", with any unit after it, as [numerator, denominator]. */
function fractionOf(text: string): [number, number] {
  const m = /^(\d+)(?: (\d+)\/(\d+)|\/(\d+))?(?: [a-z]+)?$/.exec(text)!;
  if (m[4]) return [Number(m[1]), Number(m[4])];
  if (m[2]) return [Number(m[1]) * Number(m[3]) + Number(m[2]), Number(m[3])];
  return [Number(m[1]), 1];
}
const sameFraction = ([a, b]: [number, number], [c, d]: [number, number]) => a * d === b * c;
const combine = ([a, b]: [number, number], op: string, [c, d]: [number, number]): [number, number] => [op === '+' ? a * d + c * b : a * d - c * b, b * d];
/** The amount at the start of a choice: "3/4 of a pizza", "2 1/2 pounds". */
const leadingFraction = (text: string) => fractionOf(/^\d+(?: \d+\/\d+|\/\d+)?/.exec(text)![0]);
/** "Add 35 and 25, then divide by 4." worked out step by step. */
function stepsValue(words: string): number {
  const [, verb, x, y, then, k] = /^(Add|Subtract|Multiply|Divide) (\d+) (?:and|from|by) (\d+), then (add|subtract|multiply by|divide by) (\d+)\.?$/.exec(words)!;
  const [p, q] = [Number(x), Number(y)];
  // "Subtract 3 from 4" names the smaller number first.
  const first = verb === 'Add' ? p + q : verb === 'Subtract' ? q - p : verb === 'Multiply' ? p * q : p / q;
  const n = Number(k);
  return then === 'add' ? first + n : then === 'subtract' ? first - n : then === 'multiply by' ? first * n : first / n;
}
/** How many of the small unit make one of the big one, written apart from the generator's table. */
const UNIT_SIZES: Record<string, Record<string, number>> = {
  feet: { inches: 12 }, yards: { feet: 3 }, hours: { minutes: 60 }, gallons: { quarts: 4 }, pounds: { ounces: 16 },
  meters: { centimeters: 100 }, kilograms: { grams: 1000 }, kilometers: { meters: 1000 }, liters: { milliliters: 1000 },
};
const pluralUnit = (unit: string) => ({ foot: 'feet', inch: 'inches' } as Record<string, string>)[unit] ?? (unit === 'feet' || unit.endsWith('s') ? unit : `${unit}s`);
/** Which quadrilaterals each one always is, written apart from the generator's tree. */
const ALWAYS_ALSO: Record<string, string[]> = {
  square: ['rectangle', 'rhombus', 'parallelogram', 'quadrilateral'],
  rectangle: ['parallelogram', 'quadrilateral'],
  rhombus: ['parallelogram', 'quadrilateral'],
  parallelogram: ['quadrilateral'],
  quadrilateral: [],
};
/** A line plot's total, in parts of an inch over `parts`: each length times its count. */
const plotTotal = (f: LinePlotFigure): [number, number] => [f.marks.reduce((sum, m) => sum + m.count * (f.from * f.parts + m.at), 0), f.parts];
/** Whether a fraction is less than, equal to or greater than 1. */
const versusOne = ([n, d]: [number, number]) => (n < d ? 'less' : n === d ? 'equal' : 'greater');

/** Whether a choice is right, judged without the answer key. */
function choiceIsRight(family: ItemFamily, q: Question, text: string, answer: number): boolean {
  switch (family.id) {
    case 'math-3-unknown-factor.division-fact': {
      const m = /^(\d+) ([×+]) (\d+) = (\d+)$/.exec(text)!;
      const [, a, op, b, c] = m;
      const [total, divisor] = /find (\d+) ÷ (\d+)\?$/.exec(q.prompt.text)!.slice(1).map(Number);
      return op === '×' && Number(a) === divisor && Number(c) === total && Number(a) * Number(b) === Number(c);
    }
    case 'math-3-unknown-factor.situation-equation':
      return solve(text).includes(answer);
    case 'math-3-unknown-factor.reasoning': {
      const [x, op, y] = text.split(' ') as [string, Op, string];
      return apply(Number(x), op, Number(y)) === answer;
    }
    // Judged by value, so a wrong option equal to the total (the swapped
    // product, say) shows up as an unfair one.
    case 'math-3-multiplication-meaning.situation-expression':
    case 'math-3-multiplication-meaning.expression-situation':
    case 'math-3-multiplication-meaning.representations':
      return meaningValue(text) === answer;
    case 'math-3-division-meaning.situation-expression': {
      const [x, op, y] = text.split(' ') as [string, Op, string];
      return apply(Number(x), op, Number(y)) === answer;
    }
    case 'math-3-division-meaning.expression-situation':
      return storyValue(text) === answer;
    case 'math-3-division-meaning.quotient-meaning':
      return storyCount(q.prompt.text, text) === answer;
    case 'math-3-multiply-divide-word-problems.equation':
      return solve(text).includes(answer);
    // Judged by value, so a wrong option that happens to equal the answer shows up as an unfair one.
    case 'math-3-properties-multiplication.same-product':
    case 'math-3-properties-multiplication.break-apart':
      return evaluate(text) === answer;
    case 'math-3-properties-multiplication.who-is-right': {
      const c = claims(q.prompt.text);
      if (text === 'They are both right.') return c.firstRight && c.secondRight;
      if (text === 'They are both wrong.') return !c.firstRight && !c.secondRight;
      const m = /^(\w+) is right, and (\w+) is not\.$/.exec(text)!;
      const right = (name: string) => (name === c.first ? c.firstRight : c.secondRight);
      return right(m[1]!) && !right(m[2]!);
    }
    // "… = s": the letter alone on the right, so the left side must make the story's answer.
    case 'math-3-two-step-word-problems.equation': {
      const [left, right] = text.split(' = ') as [string, string];
      return /^[a-z]$/.test(right) && evaluate(left) === answer;
    }
    // Reasonable means within 10 of the estimate; a wrong claim must be at
    // least 20 away, so no answer sits in between.
    case 'math-3-two-step-word-problems.reasonable': {
      const claimed = Number(/gets (\d+)\./.exec(q.prompt.text)![1]);
      const gap = Math.abs(claimed - answer);
      if (gap > 10 && gap < 20) throw new Error(`${claimed} is neither close to nor far from ${answer}`);
      const exact = estimateTerms(q.prompt.text).reduce((x, y) => x + y, 0);
      expect(Math.abs(exact - answer), q.prompt.text).toBeLessThanOrEqual(10);
      const m = /^(Yes|No)\. It should be about (\d+)\.$/.exec(text)!;
      return Number(m[2]) === answer && (m[1] === 'Yes') === gap <= 10;
    }
    case 'math-3-arithmetic-patterns.table-pattern':
      return rowStatementHolds(answer, text);
    case 'math-3-arithmetic-patterns.who-is-right': {
      const m = /^(\w+) says (.+)\. (\w+) says (.+)\. Who is right\?$/.exec(q.prompt.text)!;
      const [first, second] = [claimHolds(m[2]!), claimHolds(m[4]!)];
      if (text === 'They are both right.') return first && second;
      if (text === 'They are both wrong.') return !first && !second;
      const v = /^(\w+) is right, and (\w+) is not\.$/.exec(text)!;
      const holds = (name: string) => (name === m[1] ? first : second);
      return holds(v[1]!) && !holds(v[2]!);
    }
    case 'math-3-add-within-1000.mistakes':
    case 'math-3-subtract-within-1000.mistakes':
      return Number(text) === answer;
    // Right only if it does the inverse on the claimed result and the second
    // number, its arithmetic is true, and it says Yes exactly when that gives
    // the first number back.
    case 'math-3-add-within-1000.check':
    case 'math-3-subtract-within-1000.check': {
      const m = /works out (\d+) ([+−]) (\d+) = (\d+)\./.exec(q.prompt.text)!;
      const [first, second, claimed] = [Number(m[1]), Number(m[3]), Number(m[4])];
      const c = /^(Yes|No)\. (\d+) ([+−]) (\d+) = (\d+)\.$/.exec(text)!;
      const [x, y, z] = [Number(c[2]), Number(c[4]), Number(c[5])];
      expect(apply(x, c[3] as Op, y), text).toBe(z);
      return c[3] !== m[2] && x === claimed && y === second && (c[1] === 'Yes') === (z === first);
    }
    case 'math-3-mass-liquid-volume.estimate':
      return estimateIsRight(q.prompt.text, text);
    // Read from the drawn line: a point's place is its mark over the parts in a whole.
    case 'math-3-fractions-number-line.name-point': {
      const line = q.prompt.figure as NumberLineFigure;
      const a = line.points.find((p) => p.name === 'P')!;
      const [n, d] = text.split('/').map(Number) as [number, number];
      return n * line.parts === a.at * d;
    }
    case 'math-3-fractions-number-line.find-point': {
      const line = q.prompt.figure as NumberLineFigure;
      const [n, d] = /at (\d+)\/(\d+)\?$/.exec(q.prompt.text)!.slice(1).map(Number) as [number, number];
      const point = line.points.find((p) => `Point ${p.name}` === text)!;
      return point.at * d === n * line.parts;
    }
    case 'math-3-scaled-graphs.read-value':
      return Number(text) === answer;
    case 'math-3-quadrilaterals.names': {
      const c = classify((q.prompt.figure as PolygonsFigure).shapes[0]!.points as GridPt[]);
      return ({ Quadrilateral: c.quadrilateral, Rhombus: c.rhombus, Rectangle: c.rectangle, Square: c.square, Triangle: c.triangle } as Record<string, boolean>)[text]!;
    }
    case 'math-3-quadrilaterals.statement':
      return statementHolds((q.prompt.figure as PolygonsFigure).shapes[0]!.points as GridPt[], text);
    case 'math-3-quadrilaterals.none-of-these': {
      const shape = (q.prompt.figure as PolygonsFigure).shapes.find((x) => `Shape ${x.name}` === text)!;
      const c = classify(shape.points as GridPt[]);
      return c.quadrilateral && !c.rhombus && !c.rectangle;
    }
    case 'math-3-partition-shapes.which-split': {
      const n = FRACTION_PARTS[/split into (\w+)\?$/.exec(q.prompt.text)![1]!]!;
      const shape = (q.prompt.figure as PartitionFigure).shapes.find((x) => `Shape ${x.name}` === text)!;
      const sizes = partSizes(shape);
      return sizes.length === n && sizes.every((x) => x === sizes[0]);
    }
    case 'math-3-partition-shapes.unit-fraction': {
      const shape = (q.prompt.figure as PartitionFigure).shapes[0]!;
      const shaded = shape.parts.filter((x) => x === shape.shaded).length;
      const [a, b] = text.split('/').map(Number) as [number, number];
      return a * shape.parts.length === shaded * b;
    }
    case 'math-3-partition-shapes.halves-check': {
      const shape = (q.prompt.figure as PartitionFigure).shapes[0]!;
      const [a, b] = partSizes(shape) as [number, number];
      // Equal-area halves here are never the same shape: that's the misconception being tested.
      if (a === b) expect(shapeOf(shape, 0), q.prompt.text).not.toBe(shapeOf(shape, 1));
      return (a === b && text === `Yes. Both parts cover ${a} squares.`) || (a !== b && text === 'No. One part covers more squares.');
    }
    // The object's length on the ruler, in marks, against the choice's length.
    case 'math-3-measure-line-plots.read-ruler': {
      const f = q.prompt.figure as RulerFigure;
      const length = /^(.+) inch(?:es)?$/.exec(text)!;
      return lengthValue(length[1]!) * f.parts === f.object.to - f.object.from;
    }
    case 'math-3-fractions-number-line.jumps': {
      const [b, a] = /split into (\d+) equal parts.* jump (\d+) parts?/.exec(q.prompt.text)!.slice(1).map(Number) as [number, number];
      const [n, d] = text.split('/').map(Number) as [number, number];
      return n * b === a * d;
    }
    // Fractions compared by cross-multiplying, which the generator never does.
    case 'math-4-compare-fractions.which-is-true': {
      const [[a, b], [c, d]] = fractionsIn(q.prompt.text) as [[number, number], [number, number]];
      expect(a !== c && b !== d, q.prompt.text).toBe(true);
      const m = /^(\d+)\/(\d+) ([<>=]) (\d+)\/(\d+)$/.exec(text);
      if (!m) {
        expect(text).toBe("You can't tell, because the denominators are different.");
        return false;
      }
      expect([m[1], m[2], m[4], m[5]].map(Number), text).toEqual([a, b, c, d]);
      const [left, right] = [a * d, c * b];
      return m[3] === '>' ? left > right : m[3] === '<' ? left < right : left === right;
    }
    case 'math-4-compare-fractions.benchmark': {
      const [a, b] = fractionsIn(text)[0]!;
      return /greater/.test(q.prompt.text) ? 2 * a > b : 2 * a < b;
    }
    case 'math-4-compare-fractions.greatest': {
      const all = optionTexts(q).map((t) => fractionsIn(t)[0]!);
      const [a, b] = fractionsIn(text)[0]!;
      const beats = (x: [number, number], y: [number, number]) => (/greatest/.test(q.prompt.text) ? x[0] * y[1] > y[0] * x[1] : x[0] * y[1] < y[0] * x[1]);
      return all.every((f) => (f[0] === a && f[1] === b) || beats([a, b], f));
    }
    // Two wholes of different sizes can't be compared; one shared whole can.
    case 'math-4-compare-fractions.same-whole': {
      const p = q.prompt.text;
      const eaters = [...p.matchAll(/(\w+) ate 1\/(\d+) of (?:a (small|large)|it)/g)].map((m) => ({ name: m[1]!, d: Number(m[2]), whole: m[3] }));
      expect(eaters, p).toHaveLength(2);
      if (eaters[0]!.whole) {
        // The bigger fraction is of the smaller whole, so who ate more really is unknown.
        const small = eaters.find((e) => e.whole === 'small')!;
        expect(small.d, p).toBeLessThan(eaters.find((e) => e.whole === 'large')!.d);
        return /^You can't tell: the \w+ aren't the same size\.$/.test(text);
      }
      const more = eaters.reduce((x, y) => (x.d < y.d ? x : y));
      return text.startsWith(`${more.name}, because`);
    }
    case 'math-4-tenths-hundredths.context': {
      const p = q.prompt.text;
      const coins = /has (\d+) dimes and (\d+) pennies/.exec(p);
      const hundredths = coins ? Number(coins[1]) * 10 + Number(coins[2]) : fractionsIn(p).reduce((sum, [a, b]) => sum + (a * 100) / b, 0);
      const [x, y] = fractionsIn(text)[0]!;
      return x * 100 === hundredths * y;
    }
    // From the digits' places, not their values.
    case 'math-4-place-value-times-ten.how-many-times': {
      const m = /^In ([\d,]+), the first (\d) is worth how many times as much as the second \d\?$/.exec(q.prompt.text)!;
      const at = placesOf(numbers(m[1]!)[0]!, Number(m[2]));
      expect(at, q.prompt.text).toHaveLength(2);
      const times = 10 ** (at[1]! - at[0]!);
      return text === `${times.toLocaleString('en-US')} times`;
    }
    case 'math-4-place-value-times-ten.which-number': {
      const m = /^In which number is the (\d) worth 10 times as much as the \d in ([\d,]+)\?$/.exec(q.prompt.text)!;
      const d = Number(m[1]);
      const given = placesOf(numbers(m[2]!)[0]!, d);
      const here = placesOf(numbers(text)[0]!, d);
      expect([given.length, here.length], q.prompt.text).toEqual([1, 1]);
      return here[0] === given[0]! + 1;
    }
    case 'math-4-multistep-word-problems.remainder':
      return text === String(answer);
    // The plot's extremes, read from its marks, against the choice's length.
    case 'math-4-line-plots-fractions.difference': {
      const f = q.prompt.figure as LinePlotFigure;
      const ats = f.marks.map((m) => m.at);
      return lengthValue(text.replace(/ inch(es)?$/, '')) * f.parts === Math.max(...ats) - Math.min(...ats);
    }
    // Solve each equation for x and compare with the drawing.
    case 'math-4-angles-add.equation': {
      const x = solve(text.replace('x', '?'));
      return x.length === 1 && x[0] === answer;
    }
    case 'math-4-multistep-word-problems.equation': {
      const m = /^(.+) = ([a-z])$/.exec(text)!;
      expect(q.prompt.text, text).toContain(`Which equation finds ${m[2]},`);
      return evaluate(withoutCommas(m[1]!)) === answer;
    }
    case 'math-PK-sizes.biggest': {
      const sizes = optionTexts(q).map((t) => PK_SIZE_CM[firstPicture(t)!]!);
      expect(sizes.every((x) => x !== undefined), q.prompt.text).toBe(true);
      const want = /biggest/.test(q.prompt.text) ? Math.max(...sizes) : Math.min(...sizes);
      // Clearly different: the answer at least twice the next nearest.
      const others = sizes.filter((x) => x !== want);
      expect(/biggest/.test(q.prompt.text) ? want >= 2 * Math.max(...others) : 2 * want <= Math.min(...others), q.prompt.text).toBe(true);
      return PK_SIZE_CM[firstPicture(text)!] === want;
    }
    // The two copies of the digit are 10, 100 or 1,000 times apart, by how many places separate them.
    case 'math-5-powers-of-ten.ten-times-tenth': {
      const m = /^In ([\d,.]+), the (first|second) (\d) is worth (how many times as much as|what fraction of) the (?:first|second) \d\?$/.exec(q.prompt.text)!;
      const [high, low] = exponentsOf(m[1]!, Number(m[3])) as [number, number];
      const ratio = 10 ** (high - low);
      return m[4] === 'what fraction of' ? text === `1/${ratio} of it` : text === `${ratio.toLocaleString('en-US')} times as much`;
    }
    case 'math-5-powers-of-ten.move-the-point': {
      const [, x, op, by] = /^([\d,.]+) ([×÷]) (\S+) = \?$/.exec(q.prompt.text)!;
      const n = powerExpression(by!);
      return op === '×' ? scaled(text) === scaled(x!) * n : scaled(text) * n === scaled(x!);
    }
    case 'math-5-powers-of-ten.exponents': {
      const p = q.prompt.text;
      const tens = /^Which is the same as ((?:10 × )+10)\?$/.exec(p);
      const target = tens ? 10 ** tens[1]!.split(' × ').length : powerExpression(/^(?:What is|Which is the same as) (\S+)(?: written as a whole number)?\?$/.exec(p)![1]!);
      return powerExpression(text) === target;
    }
    case 'math-5-decimal-place-value.read-write': {
      const named = /^A number is read out loud as (.+)\. Which is the number\?$/.exec(q.prompt.text);
      if (named) return scaled(text) === decimalFromWords(named[1]!);
      return decimalFromWords(text) === scaled(/^How do you say (\S+) in words\?$/.exec(q.prompt.text)![1]!);
    }
    case 'math-5-decimal-place-value.expanded-form': {
      const shown = /^Which shows (\S+) in expanded form\?$/.exec(q.prompt.text);
      if (shown) return expandedValue(text) === scaled(shown[1]!);
      return scaled(text) === expandedValue(/^What number is (.+)\?$/.exec(q.prompt.text)![1]!);
    }
    case 'math-5-decimal-place-value.compare': {
      const extreme = /^Which number is the (greatest|least)\?$/.exec(q.prompt.text);
      if (extreme) {
        const values = optionTexts(q).map(scaled);
        return scaled(text) === (extreme[1] === 'greatest' ? Math.max(...values) : Math.min(...values));
      }
      const m = /^(\S+) ([<>=]) (\S+)$/.exec(text);
      if (!m) return false;
      const [a, b] = [scaled(m[1]!), scaled(m[3]!)];
      return m[2] === '<' ? a < b : m[2] === '>' ? a > b : a === b;
    }
    // The rows of the algorithm: the multiplicand times the ones digit, then times the tens digit's value.
    case 'math-5-multiply-multidigit.partial-products': {
      const [a, b] = numbers(q.prompt.text) as [number, number];
      const [first, second] = numbers(text);
      return first === a * (b % 10) && second === a * (b - (b % 10));
    }
    case 'math-5-divide-two-digit.remainder': {
      const [n, d] = numbers(q.prompt.text) as [number, number];
      const [quotient, remainder] = /^(\d+) R (\d+)$/.exec(text)!.slice(1).map(Number) as [number, number];
      return quotient * d + remainder === n && remainder < d;
    }
    case 'math-5-decimals-operations.divide': {
      const [, x, y] = /^([\d.]+) ÷ ([\d.]+) = \?$/.exec(q.prompt.text)!;
      return scaled(text) * scaled(y!) === scaled(x!) * 1e5;
    }
    case 'math-5-fractions-unlike.add-subtract':
    case 'math-5-fractions-unlike.mixed-numbers': {
      const [, x, op, y] = /^(.+) ([+−]) (.+) = \?$/.exec(q.prompt.text)!;
      return sameFraction(fractionOf(text), combine(fractionOf(x!), op!, fractionOf(y!)));
    }
    // Both renamed fractions share a denominator and keep their values.
    case 'math-5-fractions-unlike.common-denominator': {
      const [x, y] = fractionsIn(q.prompt.text) as [[number, number], [number, number]];
      const [rx, ry] = fractionsIn(text) as [[number, number], [number, number]];
      return rx[1] === ry[1] && sameFraction(rx, x) && sameFraction(ry, y);
    }
    // Stories join the two amounts, or take one from the other.
    case 'math-5-fraction-word-problems.story': {
      const [x, y] = fractionsIn(q.prompt.text) as [[number, number], [number, number]];
      const takes = / left\?$| more .+ than /.test(q.prompt.text);
      expect(takes || / in all\?$| together\?$| on both\?$/.test(q.prompt.text), q.prompt.text).toBe(true);
      return sameFraction(fractionOf(text), combine(x, takes ? '−' : '+', y));
    }
    // The reason that works: the claimed sum is less than the larger addend.
    case 'math-5-fraction-word-problems.reasonable': {
      const [x, y, claim] = fractionsIn(q.prompt.text) as [[number, number], [number, number], [number, number]];
      const m = /^(\d+\/\d+) is less than (\d+\/\d+), but \2 plus more must be greater than \2\.$/.exec(text);
      if (!m) return false;
      const bigger = combine(x, '−', y)[0] > 0 ? x : y;
      const less = combine(claim, '−', bigger)[0] < 0;
      return sameFraction(fractionOf(m[1]!), claim) && sameFraction(fractionOf(m[2]!), bigger) && less;
    }
    case 'math-5-fraction-as-division.which-fraction': {
      const [a, b] = numbers(q.prompt.text) as [number, number];
      return sameFraction(fractionOf(text), [a, b]);
    }
    // Each share is the amount over the number of people.
    case 'math-5-fraction-as-division.share': {
      const p = q.prompt.text;
      const m = /^(\d+) friends share (\d+) /.exec(p) ?? /^(\d+) (?:people|campers) share (\d+) /.exec(p);
      const [people, amount] = m ? [Number(m[1]), Number(m[2])] : (/^An? (\d+)-meter rope is cut into (\d+) /.exec(p)!.slice(1).map(Number).reverse() as [number, number]);
      return sameFraction(leadingFraction(text), [amount, people]);
    }
    case 'math-5-fraction-as-division.between': {
      const p = q.prompt.text;
      const m = /^(\d+) people share an? (\d+)-pound/.exec(p);
      const [a, b] = m ? [Number(m[2]), Number(m[1])] : (/^(\d+)\/(\d+) is between/.exec(p)!.slice(1).map(Number) as [number, number]);
      const [lo, hi] = /^Between (\d+) and (\d+)$/.exec(text)!.slice(1).map(Number) as [number, number];
      return hi === lo + 1 && lo * b < a && a < hi * b;
    }
    case 'math-5-multiply-scaling.compare-to-factor': {
      const [, left, right, n] = /^Without multiplying, how does (.+) × (.+) compare with (\d+)\?$/.exec(q.prompt.text)!;
      const factor = left === n ? right! : left!;
      return text === `It is ${{ less: 'less than', equal: 'equal to', greater: 'greater than' }[versusOne(fractionOf(factor))]} ${n}.`;
    }
    case 'math-5-multiply-scaling.which-product': {
      const [, side] = /^Which product is (greater|less) than \d+\?$/.exec(q.prompt.text)!;
      return versusOne(fractionOf(text.split(' × ')[0]!)) === side;
    }
    // Only "equal" is right, and only because k/k really is 1 and the prompt's product holds.
    case 'math-5-multiply-scaling.times-one': {
      const [a, k, c] = fractionsIn(q.prompt.text) as [[number, number], [number, number], [number, number]];
      expect(k[0] === k[1] && c[0] === a[0] * k[0] && c[1] === a[1] * k[1], q.prompt.text).toBe(true);
      return text === `It is equal, because ${k[0]}/${k[1]} = 1.`;
    }
    // A part of a part: multiply.
    case 'math-5-fraction-multiply-problems.part-of-part': {
      const [x, y] = fractionsIn(q.prompt.text) as [[number, number], [number, number]];
      return sameFraction(leadingFraction(text), [x[0] * y[0], x[1] * y[1]]);
    }
    case 'math-5-fraction-multiply-problems.mixed-times-whole': {
      const p = q.prompt.text;
      const m = fractionOf(/(\d+ \d+\/\d+)/.exec(p)![1]!);
      const k = Number(/for (\d+) batches|the trail (\d+) times|are (\d+) showings/.exec(p)!.slice(1).find(Boolean));
      return sameFraction(leadingFraction(text), [m[0] * k, m[1]]);
    }
    // Each expression's value against the words' value, worked out step by step.
    case 'math-5-write-expressions.words-to-expression': {
      const words = /^Which expression means "(.+)"\?$/.exec(q.prompt.text)![1]!;
      return evaluate(text) === stepsValue(words);
    }
    case 'math-5-write-expressions.expression-to-words': {
      const expr = /^Which words describe (.+)\?$/.exec(q.prompt.text)![1]!;
      return stepsValue(text) === evaluate(expr);
    }
    case 'math-5-write-expressions.compare-without-computing': {
      const times = /^Without calculating, how does (\d) × \(([\d,]+) \+ (\d+)\) compare with \2 \+ \3\?$/.exec(q.prompt.text);
      if (times) return text === `It is ${times[1]} times as large.`;
      const [, k] = /^Without calculating, how does \(([\d,]+) \+ (\d+)\) ÷ (\d) compare with \1 \+ \2\?$/.exec(q.prompt.text)!.slice(2);
      return text === `It is 1/${k} as large.`;
    }
    case 'math-5-convert-units.metric-decimals': {
      const [, m, small, big] = /^([\d,]+) ([a-z]+) = how many ([a-z]+)\?$/.exec(q.prompt.text)!;
      const per = UNIT_SIZES[big!]![pluralUnit(small!)]!;
      const [, amount, unit] = /^([\d,.]+) ([a-z]+)$/.exec(text)!;
      return unit === big && scaled(amount!) * per === scaled(m!);
    }
    // Line plots, read from the figure's marks.
    case 'math-5-line-plots.total':
      return / inch(es)?$/.test(text) && sameFraction(leadingFraction(text), plotTotal(q.prompt.figure as LinePlotFigure));
    case 'math-5-line-plots.share-equally': {
      const f = q.prompt.figure as LinePlotFigure;
      const [n, d] = plotTotal(f);
      const glasses = f.marks.reduce((sum, m) => sum + m.count, 0);
      expect(q.prompt.text, q.prompt.text).toContain(` ${glasses} identical glasses`);
      return sameFraction(leadingFraction(text), [n, d * glasses]);
    }
    case 'math-5-line-plots.one-length': {
      const f = q.prompt.figure as LinePlotFigure;
      const [n, d] = fractionOf(/that are (.+?) inch(?:es)? long\?$/.exec(q.prompt.text)![1]!);
      const stack = f.marks.find((m) => (f.from * f.parts + m.at) * d === n * f.parts)!;
      return sameFraction(leadingFraction(text), [n * stack.count, d]);
    }
    // Shapes: "Every A is a B." holds when every A is always a B.
    case 'math-5-classify-shapes.which-is-true': {
      const [, a, b] = /^Every (\w+) is an? (\w+)\.$/.exec(text)!;
      const holds = ALWAYS_ALSO[a!]!.includes(b!);
      return /true\?$/.test(q.prompt.text) ? holds : !holds;
    }
    case 'math-5-classify-shapes.inherits': {
      const all = /^All \w+ have (.+)\. Every (\w+) is an? (\w+)\. Which of these must be true\?$/.exec(q.prompt.text);
      const every = /^Every (\w+) has (.+)\. Each (\w+) is also an? \1\. So which one of these is true\?$/.exec(q.prompt.text);
      const [b, attr, a] = all ? [all[3]!, all[1]!, all[2]!] : [every![1]!, every![2]!, every![3]!];
      expect(ALWAYS_ALSO[a]!.includes(b), q.prompt.text).toBe(true);
      return text === `Every ${a} has ${attr}.`;
    }
    case 'math-5-classify-shapes.hierarchy': {
      const list = text.split(', ');
      const order = /most general to the most specific/.test(q.prompt.text) ? list : [...list].reverse();
      return order.every((s, i) => i === 0 || ALWAYS_ALSO[s]!.includes(order[i - 1]!));
    }
    // A unit fraction shared by a whole number, or how many unit fractions fit in a whole number.
    case 'math-5-fractions-divide.unit-by-whole': {
      const [, d, n] = /^1\/(\d+) ÷ (\d+) = \?$/.exec(q.prompt.text)!.map(Number) as [number, number, number];
      return sameFraction(fractionOf(text), [1, d * n]);
    }
    case 'math-5-fractions-divide.story': {
      const [[, d]] = fractionsIn(q.prompt.text) as [[number, number]];
      const [n] = numbers(q.prompt.text.replace(/\d+\/\d+/g, '')) as [number];
      // "How many" counts the unit fractions that fit; "how much" or "how long" shares one.
      return / ?How many /.test(q.prompt.text)
        ? sameFraction(leadingFraction(text), [n * d, 1])
        : sameFraction(leadingFraction(text), [1, d * n]);
    }
    case 'math-5-patterns.compare-terms': {
      const [stepA, stepB] = [...q.prompt.text.matchAll(/adds (\d+) each time/g)].map((m) => Number(m[1])) as [number, number];
      return /term of Pattern B compare/.test(q.prompt.text) ? text === `It is ${stepB / stepA} times as large.` : text === `It is 1/${stepB / stepA} as large.`;
    }
    case 'math-5-patterns.ordered-pair': {
      const [stepA, stepB] = [...q.prompt.text.matchAll(/adds (\d+)/g)].map((m) => Number(m[1])) as [number, number];
      const n = Number(/the (\d+)(?:st|nd|rd|th) term of Pattern A/.exec(q.prompt.text)![1]);
      return text === `(${(n - 1) * stepA}, ${(n - 1) * stepB})`;
    }
    case 'math-5-order-operations.which-value':
      return evaluate(text) === Number(/has a value of (\d+)\?$/.exec(q.prompt.text)![1]);
    case 'math-5-decimal-place-value.round': {
      const x = scaled(/(\d+\.\d+)/.exec(q.prompt.text)![1]!);
      const places = { 'whole number': 0, tenth: 1, hundredth: 2 }[/nearest (whole number|tenth|hundredth)\b/.exec(q.prompt.text)![1] as 'tenth'];
      const unit = 10 ** (5 - places);
      return placesAfterPoint(text) === places && scaled(text) === Math.floor((x + unit / 2) / unit) * unit;
    }
    case 'math-5-fractions-multiply.fraction-times-whole': {
      const m = /^(\d+)\/(\d+) × (\d+) = \?$/.exec(q.prompt.text) ?? /^(\d+) × (\d+)\/(\d+) = \?$/.exec(q.prompt.text)!;
      const [a, b, n] = q.prompt.text.indexOf('/') < q.prompt.text.indexOf('×') ? [m[1], m[2], m[3]].map(Number) : [m[2], m[3], m[1]].map(Number);
      return sameFraction(fractionOf(text), [a! * n!, b!]);
    }
    // The amount taken is that many of the equal parts the whole is split into; any expression worth that is right.
    case 'math-5-fractions-multiply.split-and-take': {
      const [whole, parts, taken] = numbers(q.prompt.text) as [number, number, number];
      const [, n, d, op, k] = /^(\d+)\/(\d+) ([×+]) (\d+)$/.exec(text)!.map((x, i) => (i === 3 ? x : Number(x))) as [string, number, number, string, number];
      const value: [number, number] = op === '×' ? [n * k, d] : [n + k * d, d];
      return sameFraction(value, [taken * whole, parts]);
    }
    // Shaded squares over the squares that fill the unit square, read from the figure.
    case 'math-5-fractions-multiply.area-tiles': {
      const s = (q.prompt.figure as PartitionFigure).shapes[0]!;
      const shaded = s.parts.filter((p) => p === s.shaded).length;
      const [n, d] = leadingFraction(text);
      return / square units?$/.test(text) && (n <= d) === / square unit$/.test(text) && sameFraction([n, d], [shaded, s.cols * s.rows]);
    }
    case 'math-5-fractions-multiply.area-multiply': {
      const [x, y] = fractionsIn(q.prompt.text) as [[number, number], [number, number]];
      return sameFraction(leadingFraction(text), [x[0] * y[0], x[1] * y[1]]);
    }
    case 'math-5-volume-cubes.layers':
      return evaluate(text) === cubesIn(q.prompt.figure as CubesFigure);
    // Points and coordinates read from the grid's data.
    case 'math-5-coordinate-grid.read-point': {
      const p = gridPoint(q.prompt.figure, /point ([A-Z])\?$/.exec(q.prompt.text)![1]!);
      return text === `(${p.x}, ${p.y})`;
    }
    case 'math-5-coordinate-grid.find-point': {
      const [x, y] = numbers(q.prompt.text) as [number, number];
      const p = gridPoint(q.prompt.figure, pointNamed(text));
      return p.x === x && p.y === y;
    }
    case 'math-5-coordinate-grid.on-axis': {
      const p = gridPoint(q.prompt.figure, pointNamed(text));
      return /on the y-axis\?$/.test(q.prompt.text) ? p.x === 0 && p.y > 0 : p.y === 0 && p.x > 0;
    }
    // Every story says the time first ("After 4 weeks") and the amount second, as the x-axis and y-axis show them.
    case 'math-5-coordinate-grid.point-meaning': {
      expect(text).toMatch(/^After \d+ (weeks?|days?|hours?|minutes?), [\w ]+ \d+ \w+( tall)?\.$/);
      const p = gridPoint(q.prompt.figure, 'P');
      const [x, y] = numbers(text) as [number, number];
      return x === p.x && y === p.y;
    }
    // A comparison is right if it holds for every point, Pattern A's term on the x-axis and Pattern B's on the y-axis.
    case 'math-5-patterns.graph-compare': {
      const f = q.prompt.figure as CoordinateGridFigure;
      expect([f.x.label, f.y.label]).toEqual(['Pattern A', 'Pattern B']);
      const bFirst = /each term of Pattern B compare/.test(q.prompt.text);
      const holds = (term: number, other: number) => {
        const [, n, how] = /^It is (?:1\/)?(\d+) (times as large|as large|more|less)\.$/.exec(text)!;
        const k = Number(n);
        if (how === 'times as large') return term === k * other;
        if (how === 'as large') return term * k === other;
        return term === other + (how === 'more' ? k : -k);
      };
      expect(text.startsWith('It is 1/')).toBe(/ as large\.$/.test(text) && !/times/.test(text));
      return f.points.every((p) => (bFirst ? holds(p.y, p.x) : holds(p.x, p.y)));
    }
    // A point pairs matching terms when both are the same number of steps from 0.
    case 'math-5-patterns.graph-wrong-point': {
      const [stepA, stepB] = [...q.prompt.text.matchAll(/adds (\d+)/g)].map((m) => Number(m[1])) as [number, number];
      const f = q.prompt.figure as CoordinateGridFigure;
      const matches = (p: { x: number; y: number }) => p.x % stepA === 0 && p.y === (p.x / stepA) * stepB;
      expect(f.points.filter((p) => !matches(p)), q.prompt.text).toHaveLength(1);
      return !matches(gridPoint(f, pointNamed(text)));
    }
    default:
      if (family.gradeLevel === 'PK') return preKChoiceIsRight(family.id, q.prompt.text, text);
      if (family.gradeLevel === 'K') return kindergartenChoiceIsRight(family.id, q.prompt.text, text, answer, q.prompt.figure);
      if (family.gradeLevel === '1') return gradeOneChoiceIsRight(family.id, q.prompt.text, text, answer, q.prompt.figure);
      if (family.gradeLevel === '2') return gradeTwoChoiceIsRight(family.id, q.prompt.text, text, answer, q.prompt.figure);
      if (family.skillId === 'math-6-nets-surface-area') return text === `A ${netSolid(q.prompt.figure)}`;
      if (family.gradeLevel === '6') return gradeSixChoiceIsRight(family.id, q.prompt.text, text, q.prompt.figure);
      if (family.gradeLevel === '7') return gradeSevenChoiceIsRight(family.id, q.prompt.text, text, q.prompt.figure);
      if (GRADE_EIGHT_GEOMETRY.has(family.skillId)) return gradeEightGeometryChoiceIsRight(family.id, q.prompt.text, text, q.prompt.figure);
      if (family.gradeLevel === '8') return gradeEightChoiceIsRight(family.id, q.prompt.text, text, q.prompt.figure);
      throw new Error(`no choice judge for ${family.id}; add one`);
  }
}

describe.each(FAMILIES.map((f) => [f.id, f] as const))('family %s', (_, family) => {
  const instances = SEEDS.map((seed) => instantiate(family, seed));

  it('makes exactly what its version pinned', () => {
    const out = Array.from({ length: 500 }, (_, seed) => {
      // Timestamps are when the process started, not part of the question.
      const { createdAt: _c, updatedAt: _u, ...q } = instantiate(family, seed) as unknown as Record<string, unknown>;
      return q;
    });
    const digest = createHash('sha256').update(JSON.stringify(out)).digest('hex').slice(0, 16);
    expect(digest, `${family.id}@${family.version}: bump the version and pin the new one`).toBe(PINNED[`${family.id}@${family.version}`]);
  });

  it('is the same question every time its id is resolved', () => {
    for (const [i, seed] of SEEDS.slice(0, 200).entries()) {
      expect(familyQuestion(familyQuestionId(family, seed))).toEqual(instances[i]);
    }
  });

  it('has the right answer key, worked out independently from the prompt', () => {
    for (const q of instances) {
      const answer = independentAnswer(family, q);
      if (answer !== null) expect(Number.isInteger(answer), q.prompt.text).toBe(true);
      if (q.questionType === 'fill_blank') {
        expect(q.answer.acceptedValues, q.prompt.text).toEqual([String(answer)]);
      } else if ('options' in q) {
        for (const o of q.options) {
          expect(choiceIsRight(family, q, o.content.text, answer ?? NaN), `${q.prompt.text} → ${o.content.text}`).toBe(o.isCorrect);
        }
      }
      if (answer !== null) expect(numbers(q.explanation.text), q.explanation.text).toContain(answer);
    }
  });

  it('passes the same shape, cue and explanation checks as stored questions', () => {
    for (const q of instances) {
      expect(itemShapeProblems(q as unknown as Parameters<typeof itemShapeProblems>[0]), q.prompt.text).toEqual([]);
      expect(answerCues(q), q.prompt.text).toEqual([]);
      expect(equalValueWrongChoices(q), q.prompt.text).toEqual([]);
      expect(explanationMismatches(q.prompt.text, q.explanation.text), q.prompt.text).toEqual([]);
      expect(hintGivesAnswer(q), q.prompt.text).toBeNull();
      if (q.questionType === 'multiple_choice') expect(new Set(optionTexts(q)).size, q.prompt.text).toBe(4);
      if (q.questionType === 'multi_select') expect(new Set(optionTexts(q)).size, q.prompt.text).toBe(5);
    }
  });

  it('draws only what it describes: a valid figure whose description matches it', () => {
    for (const q of instances) {
      const f = q.prompt.figure;
      if (!f) continue;
      if (f.kind === 'number-line') numberLineProblems(f, q.prompt.text);
      else if (f.kind === 'ruler') rulerProblems(f, q.prompt.text);
      else if (f.kind === 'line-plot') linePlotProblems(f, q.prompt.text);
      else if (f.kind === 'picture-graph') pictureGraphProblems(f, q.prompt.text);
      else if (f.kind === 'bar-graph') barGraphProblems(f, q.prompt.text);
      else if (f.kind === 'polygons') (f.together ? togetherProblems : polygonsProblems)(f, q.prompt.text);
      else if (f.kind === 'angle') angleProblems(f, q.prompt.text);
      else if (f.kind === 'cubes') cubesProblems(f, q.prompt.text);
      else if (f.kind === 'coordinate-grid') coordinateGridProblems(f, q.prompt.text);
      else if (f.kind === 'histogram') histogramProblems(f, q.prompt.text);
      else if (f.kind === 'box-plot') boxPlotProblems(f, q.prompt.text);
      else if (f.kind === 'transversal') transversalProblems(f, q.prompt.text);
      else if (f.kind === 'net') netProblems(f, q.prompt.text);
      else partitionProblems(f, q.prompt.text);
    }
  });

  it('keeps every number in the prompt and choices within its skill\'s limit', () => {
    const limit = LIMITS[family.skillId] ?? 100;
    for (const q of instances) {
      for (const text of [q.prompt.text, ...optionTexts(q)]) for (const n of numbers(text)) expect(n, `${q.prompt.text} → ${text}`).toBeLessThanOrEqual(limit);
    }
  });

  it('reads at the grade level db:verify allows (Flesch-Kincaid at most 3 above)', () => {
    for (const q of instances) {
      const words = q.prompt.text.split(/\s+/).filter((w) => /[a-zA-Z]{2,}/.test(w)).length;
      const grade = family.gradeLevel === 'PK' ? -1 : family.gradeLevel === 'K' ? 0 : Number(family.gradeLevel);
      if (words >= 6) expect(rs.fleschKincaidGrade(q.prompt.text), q.prompt.text).toBeLessThanOrEqual(grade + 3);
    }
  });

  it('has a hint that gives a first step, not the answer', () => {
    for (const q of instances) {
      const answer = independentAnswer(family, q);
      const hint = q.hint?.text ?? '';
      expect(hint.length, q.prompt.text).toBeGreaterThan(0);
      if (answer !== null && !numbers(q.prompt.text).includes(answer)) expect(numbers(hint), `${q.prompt.text} → ${hint}`).not.toContain(answer);
    }
  });

  it('varies: many distinct prompts, and the correct option in every position', () => {
    expect(new Set(instances.map(promptKey)).size).toBeGreaterThanOrEqual(50);
    if (instances[0]!.questionType === 'multiple_choice') {
      const positions = new Set(instances.map((q) => ('options' in q ? q.options.findIndex((o) => o.isCorrect) : -1)));
      expect([...positions].sort()).toEqual([0, 1, 2, 3]);
    }
    if (instances[0]!.questionType === 'multi_select') {
      const rights = instances.map((q) => ('options' in q ? q.options.flatMap((o, i) => (o.isCorrect ? [i] : [])) : []));
      expect(new Set(rights.map((r) => r.length)).size, 'how many are right varies').toBeGreaterThan(1);
      expect(new Set(rights.flat()).size, 'every position is sometimes right').toBe(optionTexts(instances[0]!).length);
    }
  });

  it('never sends the answer or the explanation to the browser', () => {
    const dto = new QuestionRepository(null as never, 'a-test-secret-that-is-at-least-32-characters').toDTO(instances[0]!, 'session-1');
    const json = JSON.stringify(dto);
    expect(json).not.toContain('isCorrect');
    expect(json).not.toContain('acceptedValues');
    expect(json).not.toContain('minCorrect');
    expect(json).not.toContain(instances[0]!.explanation.text);
  });

  it('is tagged with standards that exist and a skill that a migration or seed creates', () => {
    const official = new Set(
      (JSON.parse(readFileSync(`${ROOT}content/standards/ccss-math.json`, 'utf8')) as { standards: { code: string }[] }).standards.map((s) => s.code)
    );
    for (const code of family.standards) expect(official.has(code), code).toBe(true);
    const sql = ['migrations', 'seeds']
      .flatMap((dir) => readdirSync(`${ROOT}infra/postgres/${dir}`).map((f) => readFileSync(`${ROOT}infra/postgres/${dir}/${f}`, 'utf8')))
      .join('\n');
    expect(sql).toContain(`('${family.skillId}',`);
  });
});

describe('gridPath', () => {
  it('joins points with an open path that passes the grid checks', () => {
    const axis = { top: 10, step: 1 };
    const f = gridPath('A graph.', axis, axis, [{ x: 0, y: 0, name: 'P' }, { x: 3, y: 4, name: 'Q' }, { x: 6, y: 4, name: 'R' }]);
    expect(f.path).toBe(true);
    expect(f.polygon).toBeUndefined();
    coordinateGridProblems(f, 'gridPath');
  });
});

describe('family ids', () => {
  const family = FAMILIES[0]!;

  it('are unique and use only id-safe characters', () => {
    expect(new Set(FAMILIES.map((f) => f.id)).size).toBe(FAMILIES.length);
    for (const f of FAMILIES) expect(f.id).toMatch(/^[A-Za-z0-9.-]+$/);
  });

  it('resolve to nothing when the version, family or format is wrong', () => {
    const id = familyQuestionId(family, 42);
    expect(familyQuestion(id)).not.toBeNull();
    expect(familyQuestion(id.replace(`_v${family.version}_`, `_v${family.version + 1}_`))).toBeNull();
    expect(familyQuestion(id.replace(family.id, `${family.id}x`))).toBeNull();
    expect(familyQuestion('q_0123456789abcdef')).toBeNull();
    expect(familyQuestion(`${id}0`)).toBeNull();
  });
});

describe('familyCandidates', () => {
  const skillId = 'math-3-unknown-factor';
  const families = FAMILIES.filter((f) => f.skillId === skillId);

  it('offers one fresh question from each of the skill’s families', () => {
    const candidates = familyCandidates(skillId, []);
    expect(candidates.map((q) => q.id.replace(/_v\d+_[0-9a-f]{8}$/, ''))).toEqual(families.map((f) => `f_${f.id}`));
    expect(skillHasFamilies(skillId)).toBe(true);
  });

  it('never repeats a question the session has already had', () => {
    const asked = families.flatMap((f) => SEEDS.slice(0, 40).map((seed) => familyQuestionId(f, seed)));
    const askedKeys = new Set(asked.map((id) => promptKey(familyQuestion(id)!)));
    for (let i = 0; i < 50; i++) {
      for (const q of familyCandidates(skillId, asked)) expect(askedKeys.has(promptKey(q)), q.prompt.text).toBe(false);
    }
  });

  it('offers nothing for a skill without families', () => {
    expect(familyCandidates('math-3-area', [])).toEqual([]);
    expect(skillHasFamilies('math-3-area')).toBe(false);
  });
});
