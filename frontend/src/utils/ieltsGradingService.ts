import {
  WordLimitRule,
  IeltsSectionMetadata,
  CreateQuestionRequest,
  ExamSkillType,
} from '../types';

// ============================================================================
// 1. TỪ ĐIỂN SỐ ĐẾM, SỐ THỨ TỰ & CHÍNH TẢ ANH-ANH / ANH-MỸ (UK <-> US)
// ============================================================================

const WORD_TO_NUMBER_MAP: Record<string, string> = {
  zero: '0', one: '1', two: '2', three: '3', four: '4',
  five: '5', six: '6', seven: '7', eight: '8', nine: '9',
  ten: '10', eleven: '11', twelve: '12', thirteen: '13', fourteen: '14',
  fifteen: '15', sixteen: '16', seventeen: '17', eighteen: '18', nineteen: '19',
  twenty: '20', thirty: '30', forty: '40', fifty: '50',
  sixty: '60', seventy: '70', eighty: '80', ninety: '90',
  first: '1st', second: '2nd', third: '3rd', fourth: '4th', fifth: '5th',
  sixth: '6th', seventh: '7th', eighth: '8th', ninth: '9th', tenth: '10th',
  eleventh: '11th', twelfth: '12th', twentieth: '20th',
  'twenty-fourth': '24th', 'twenty fourth': '24th',
};

const UK_TO_US_EXACT_MAP: Record<string, string> = {
  colour: 'color', colours: 'colors',
  flavour: 'flavor', flavours: 'flavors',
  humour: 'humor', labour: 'labor',
  neighbour: 'neighbor', neighbours: 'neighbors',
  harbour: 'harbor', behaviour: 'behavior',
  favourite: 'favorite', favourites: 'favorites',
  centre: 'center', centres: 'centers',
  theatre: 'theater', theatres: 'theaters',
  metre: 'meter', metres: 'meters',
  kilometre: 'kilometer', kilometres: 'kilometers',
  litre: 'liter', litres: 'liters',
  fibre: 'fiber', fibres: 'fibers',
  organisation: 'organization', organisations: 'organizations',
  organise: 'organize', organised: 'organized',
  realise: 'realize', realised: 'realized',
  recognise: 'recognize', recognised: 'recognized',
  fertiliser: 'fertilizer', fertilisers: 'fertilizers',
  analyse: 'analyze', paralysed: 'paralyzed',
  travelling: 'traveling', travelled: 'traveled', traveller: 'traveler', travellers: 'travelers',
  cancelling: 'canceling', cancelled: 'canceled',
  counsellor: 'counselor', counsellors: 'counselors',
  jewellery: 'jewelry', marvellous: 'marvelous',
  enrol: 'enroll', enrolment: 'enrollment',
  defence: 'defense', offence: 'offense', licence: 'license', practise: 'practice',
  catalogue: 'catalog', dialogue: 'dialog',
  programme: 'program', programmes: 'programs',
  kilogramme: 'kilogram', kilogrammes: 'kilograms',
  cheque: 'check', cheques: 'checks',
  grey: 'gray', tyre: 'tire', tyres: 'tires',
  plough: 'plow', draught: 'draft',
  aeroplane: 'airplane', aeroplanes: 'airplanes',
  aluminium: 'aluminum',
};

export const WORD_LIMIT_LABELS: Record<WordLimitRule, string> = {
  NONE: 'Không giới hạn số từ',
  ONE_WORD_ONLY: 'ONE WORD ONLY (Chỉ 1 từ duy nhất)',
  ONE_WORD_AND_OR_A_NUMBER: 'ONE WORD AND/OR A NUMBER (Tối đa 1 từ và/hoặc 1 số)',
  NO_MORE_THAN_TWO_WORDS: 'NO MORE THAN TWO WORDS (Không quá 2 từ)',
  NO_MORE_THAN_TWO_WORDS_AND_OR_A_NUMBER: 'NO MORE THAN TWO WORDS AND/OR A NUMBER (Tối đa 2 từ & 1 số)',
  NO_MORE_THAN_THREE_WORDS: 'NO MORE THAN THREE WORDS (Không quá 3 từ)',
  NO_MORE_THAN_THREE_WORDS_AND_OR_A_NUMBER: 'NO MORE THAN THREE WORDS AND/OR A NUMBER (Tối đa 3 từ & 1 số)',
};

// ============================================================================
// 2. KIỂM TRA GIỚI HẠN TỪ (WORD / NUMBER LIMIT VALIDATOR)
// ============================================================================

export function validateWordLimit(
  rawInput: string,
  rule: WordLimitRule | string = 'NONE'
): { valid: boolean; reason: 'WORD_LIMIT_EXCEEDED' | 'NUMBER_NOT_ALLOWED' | null; message: string | null } {
  if (!rule || rule === 'NONE') return { valid: true, reason: null, message: null };

  const cleaned = rawInput
    .trim()
    .replace(/[.,;!?]+$/g, '')
    .replace(/\s+/g, ' ');

  if (!cleaned) return { valid: true, reason: null, message: null };

  const tokens = cleaned.split(' ').filter(Boolean);

  const isNumberToken = (token: string): boolean => {
    const normalized = token.toLowerCase().replace(/^[$£€¥]|[%°]$/g, '');
    if (/^\d+([.,:/-]\d+)*(st|nd|rd|th|am|pm)?$/i.test(normalized)) return true;
    if (WORD_TO_NUMBER_MAP[normalized] !== undefined) return true;
    return false;
  };

  let wordCount = 0;
  let numberCount = 0;

  for (const token of tokens) {
    if (isNumberToken(token)) {
      numberCount += 1;
    } else {
      wordCount += 1;
    }
  }

  if (
    tokens.length === 2 &&
    isNumberToken(tokens[0]) &&
    ['percent', 'per cent'].includes(tokens[1].toLowerCase())
  ) {
    wordCount = 0;
    numberCount = 1;
  }

  const ruleConfig: Record<string, { maxWords: number; allowNumber: boolean }> = {
    ONE_WORD_ONLY: { maxWords: 1, allowNumber: false },
    ONE_WORD_AND_OR_A_NUMBER: { maxWords: 1, allowNumber: true },
    NO_MORE_THAN_TWO_WORDS: { maxWords: 2, allowNumber: false },
    NO_MORE_THAN_TWO_WORDS_AND_OR_A_NUMBER: { maxWords: 2, allowNumber: true },
    NO_MORE_THAN_THREE_WORDS: { maxWords: 3, allowNumber: false },
    NO_MORE_THAN_THREE_WORDS_AND_OR_A_NUMBER: { maxWords: 3, allowNumber: true },
  };

  const config = ruleConfig[rule];
  if (!config) return { valid: true, reason: null, message: null };

  const { maxWords, allowNumber } = config;

  if (!allowNumber && numberCount > 0) {
    return {
      valid: false,
      reason: 'NUMBER_NOT_ALLOWED',
      message: `Quy tắc ${rule.replace(/_/g, ' ')} không cho phép nhập chữ số.`,
    };
  }

  if (allowNumber && wordCount === 0 && numberCount === 1) {
    return { valid: true, reason: null, message: null };
  }

  if (wordCount > maxWords || (allowNumber && numberCount > 1)) {
    return {
      valid: false,
      reason: 'WORD_LIMIT_EXCEEDED',
      message: `Vượt quá giới hạn từ (${wordCount} từ, tối đa ${maxWords} từ).`,
    };
  }

  return { valid: true, reason: null, message: null };
}

// ============================================================================
// 3. MỞ RỘNG NGOẶC ĐƠN TÙY CHỌN & CHUẨN HÓA CHUỖI
// ============================================================================

export function expandOptionalParentheses(pattern: string): string[] {
  const match = pattern.match(/\(([^()]+)\)/);
  if (!match || match.index === undefined) {
    return [pattern.replace(/\s+/g, ' ').trim()];
  }

  const before = pattern.slice(0, match.index);
  const optionalContent = match[1];
  const after = pattern.slice(match.index + match[0].length);

  const withoutOptional = expandOptionalParentheses(`${before} ${after}`);
  const withOptional = expandOptionalParentheses(`${before} ${optionalContent} ${after}`);

  return Array.from(new Set([...withOptional, ...withoutOptional]));
}

export function normalizeCanonicalString(input: string): string {
  let s = input
    .toLowerCase()
    .trim()
    .replace(/['’`]/g, "'")
    .replace(/[–—-]/g, ' ')
    .replace(/%/g, ' percent ')
    .replace(/\bper\s+cent\b/g, 'percent')
    .replace(/(?<!\d)[.,;!?]+|[.,;!?]+(?!\d)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  s = s.replace(
    /\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\s+(one|two|three|four|five|six|seven|eight|nine|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth)\b/g,
    (_, tens, units) => {
      const tensMap: Record<string, number> = {
        twenty: 20, thirty: 30, forty: 40, fifty: 50,
        sixty: 60, seventy: 70, eighty: 80, ninety: 90,
      };
      const unitNumMap: Record<string, string> = {
        one: '1', two: '2', three: '3', four: '4', five: '5',
        six: '6', seven: '7', eight: '8', nine: '9',
        first: '1st', second: '2nd', third: '3rd', fourth: '4th',
        fifth: '5th', sixth: '6th', seventh: '7th', eighth: '8th', ninth: '9th',
      };
      return `${tensMap[tens] / 10}${unitNumMap[units]}`;
    }
  );

  const tokens = s.split(' ').filter(Boolean).map((token) => {
    const numMapped = WORD_TO_NUMBER_MAP[token] ?? token;
    const ordinalStripped = numMapped.replace(/^(\d+)(st|nd|rd|th)$/, '$1');
    return UK_TO_US_EXACT_MAP[ordinalStripped] ?? ordinalStripped;
  });

  return tokens.join(' ');
}

export function isIeltsAnswerMatch(
  studentAnswer: string,
  correctPatternString: string,
  wordLimitRule: WordLimitRule | string = 'NONE'
): { isCorrect: boolean; reason: string | null } {
  const trimmed = (studentAnswer || '').trim();
  if (!trimmed) return { isCorrect: false, reason: 'Chưa trả lời' };

  const limitRes = validateWordLimit(trimmed, wordLimitRule);
  if (!limitRes.valid) {
    return { isCorrect: false, reason: limitRes.message };
  }

  const normStudent = normalizeCanonicalString(trimmed);
  const rawPatterns = (correctPatternString || '')
    .split(/[|;/]/)
    .map((p) => p.trim())
    .filter(Boolean);

  for (const pat of rawPatterns) {
    for (const expanded of expandOptionalParentheses(pat)) {
      if (normalizeCanonicalString(expanded) === normStudent) {
        return { isCorrect: true, reason: null };
      }
    }
  }

  return { isCorrect: false, reason: 'Không khớp đáp án chuẩn' };
}

// ============================================================================
// 4. QUY ĐỔI ĐIỂM THÔ (0-40) SANG BAND SCORE IELTS (1.0 - 9.0)
// ============================================================================

export function convertRawScoreToIeltsBand(
  rawScore: number,
  maxScore = 40,
  skill: ExamSkillType = 'LISTENING'
): number {
  if (maxScore <= 0) return 0;
  // Quy đổi tỷ lệ về thang 40 câu chuẩn IELTS
  const scaled40 = Math.round((rawScore / maxScore) * 40);
  const score = Math.max(0, Math.min(40, scaled40));

  if (skill === 'LISTENING') {
    if (score >= 39) return 9.0;
    if (score >= 37) return 8.5;
    if (score >= 35) return 8.0;
    if (score >= 32) return 7.5;
    if (score >= 30) return 7.0;
    if (score >= 26) return 6.5;
    if (score >= 23) return 6.0;
    if (score >= 18) return 5.5;
    if (score >= 16) return 5.0;
    if (score >= 13) return 4.5;
    if (score >= 10) return 4.0;
    if (score >= 8) return 3.5;
    if (score >= 6) return 3.0;
    if (score >= 4) return 2.5;
    if (score >= 2) return 2.0;
    if (score >= 1) return 1.0;
    return 0.0;
  }

  // READING (Academic)
  if (score >= 39) return 9.0;
  if (score >= 37) return 8.5;
  if (score >= 35) return 8.0;
  if (score >= 33) return 7.5;
  if (score >= 30) return 7.0;
  if (score >= 27) return 6.5;
  if (score >= 23) return 6.0;
  if (score >= 19) return 5.5;
  if (score >= 15) return 5.0;
  if (score >= 13) return 4.5;
  if (score >= 10) return 4.0;
  if (score >= 8) return 3.5;
  if (score >= 6) return 3.0;
  if (score >= 4) return 2.5;
  return score > 0 ? 2.0 : 0.0;
}

export function formatSecondsToMmSs(sec?: number | null): string {
  if (sec === undefined || sec === null || Number.isNaN(sec)) return '00:00';
  const total = Math.max(0, Math.floor(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

// ============================================================================
// 5. KHỞI TẠO CẤU TRÚC SECTION MẶC ĐỊNH THEO KỸ NĂNG & ĐỀ MẪU CAMBRIDGE IELTS
// ============================================================================

export function createDefaultSectionsForSkill(skill: ExamSkillType): IeltsSectionMetadata[] {
  if (skill === 'LISTENING') {
    return [
      {
        sectionOrder: 1,
        title: 'Section 1 (Q1–10)',
        questionRangeMin: 1,
        questionRangeMax: 10,
        audioUrl: 'https://actions.google.com/sounds/v1/ambiences/coffee_shop.ogg',
        audioDurationSec: 180,
        audioTranscript:
          'Interviewer: Excuse me, can I have your name and postcode?\nSadie: Yes, my postcode is DW30 7YZ. I travelled into the city by bus on the 24th of April. I moved here from Canada last month, and the bus stop is right opposite the bank, so I get a 20% discount with my monthly pass.',
        clues: [
          { questionOrderIndex: 0, questionNumber: 1, clueQuote: 'my postcode is DW30 7YZ', timestampSec: 12 },
          { questionOrderIndex: 1, questionNumber: 2, clueQuote: 'bus on the 24th of April', timestampSec: 28 },
          { questionOrderIndex: 2, questionNumber: 3, clueQuote: 'moved here from Canada', timestampSec: 45 },
          { questionOrderIndex: 3, questionNumber: 4, clueQuote: 'right opposite the bank', timestampSec: 64 },
          { questionOrderIndex: 4, questionNumber: 5, clueQuote: 'get a 20% discount', timestampSec: 82 },
        ],
      },
      {
        sectionOrder: 2,
        title: 'Section 2 (Q11–20)',
        questionRangeMin: 11,
        questionRangeMax: 20,
        audioUrl: 'https://actions.google.com/sounds/v1/ambiences/outdoor_suburb.ogg',
        audioDurationSec: 210,
        audioTranscript:
          'Guide: Welcome to the community park orientation. The project was started to transform an unused industrial site. Looking at the park map, just across the footbridge at point A on the north-west corner is the Community Library, while point D on the east side is the Adventure Playground.',
        mapImageUrl: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=900&q=80',
        mapPins: [
          { label: 'A', xPercent: 24, yPercent: 26 },
          { label: 'B', xPercent: 68, yPercent: 25 },
          { label: 'C', xPercent: 35, yPercent: 58 },
          { label: 'D', xPercent: 74, yPercent: 62 },
        ],
        clues: [
          { questionOrderIndex: 10, questionNumber: 11, clueQuote: 'transform an unused industrial site', timestampSec: 18 },
          { questionOrderIndex: 11, questionNumber: 12, clueQuote: 'point A on the north-west corner is the Community Library', timestampSec: 54 },
        ],
      },
      {
        sectionOrder: 3,
        title: 'Section 3 (Q21–30)',
        questionRangeMin: 21,
        questionRangeMax: 30,
        audioUrl: 'https://actions.google.com/sounds/v1/office/keyboard_typing_fast.ogg',
        audioDurationSec: 220,
        audioTranscript:
          'Tutor: Let us review the case studies in your seminar. What did you think of the Herdwick Farm Study, Maya?\nMaya: We could not find enough recent statistics on it, whereas the Urban Rooftop Trial gave the clearest conclusion.',
        sharedOptions: [
          'A. It lacked sufficient recent data',
          'B. The methodology was too complex',
          'C. It contradicted earlier findings',
          'D. It provided the clearest conclusion',
        ],
        clues: [
          { questionOrderIndex: 20, questionNumber: 21, clueQuote: 'could not find enough recent statistics on it', timestampSec: 32 },
        ],
      },
      {
        sectionOrder: 4,
        title: 'Section 4 (Q31–40)',
        questionRangeMin: 31,
        questionRangeMax: 40,
        audioUrl: 'https://actions.google.com/sounds/v1/ambiences/library_ambience.ogg',
        audioDurationSec: 240,
        audioTranscript:
          'Lecturer: Good morning everyone. Today we examine vertical farming in modern cities. Ancient hillside terraces were built to prevent soil erosion, while modern hydroponic glasshouses reduce water use by avoiding evaporation and using optical fibre sensors.',
        clues: [
          { questionOrderIndex: 30, questionNumber: 31, clueQuote: 'built to prevent soil erosion', timestampSec: 25 },
          { questionOrderIndex: 31, questionNumber: 32, clueQuote: 'avoiding evaporation and using optical fibre sensors', timestampSec: 60 },
        ],
      },
    ];
  }

  if (skill === 'READING') {
    return [
      {
        sectionOrder: 1,
        title: 'Passage 1 (Q1–13)',
        questionRangeMin: 1,
        questionRangeMax: 13,
        readingPassage:
          'URBAN VERTICAL FARMING\n\nParagraph A: Over the past two decades, urban agriculture has evolved from community rooftop gardens into multi-storey climate-controlled vertical farms. Historically, ancient civilisations constructed stepped hillside terraces primarily to prevent soil erosion during heavy seasonal rains.\n\nParagraph B: In the late 1990s, experimental glasshouses in Northern Europe began deploying optical fibre sensors to regulate humidity and light wavelength automatically. Unlike conventional open-field agriculture, closed-loop hydroponic trays reduce water consumption by up to 90% by preventing surface evaporation.\n\nParagraph C: Nevertheless, the most significant economic barrier to large-scale vertical farming remains the high cost of electricity required for artificial LED lighting in city centres.',
      },
      {
        sectionOrder: 2,
        title: 'Passage 2 (Q14–26)',
        questionRangeMin: 14,
        questionRangeMax: 26,
        readingPassage:
          'THE PSYCHOLOGY OF SECOND LANGUAGE ACQUISITION\n\nParagraph A: Researchers have long debated why adult learners process grammatical structures differently from young children. Recent neuroimaging studies reveal that immersive contextual interaction activates episodic memory networks far more effectively than rote vocabulary memorisation.\n\nParagraph B: Furthermore, learners who receive immediate corrective feedback during communicative tasks demonstrate 35% higher retention after six months.',
      },
      {
        sectionOrder: 3,
        title: 'Passage 3 (Q27–40)',
        questionRangeMin: 27,
        questionRangeMax: 40,
        readingPassage:
          'RENEWABLE MARINE ENERGY SYSTEMS\n\nParagraph A: Tidal stream generators extract kinetic energy from moving masses of water in narrow coastal straits. Because lunar gravitational cycles are mathematically predictable decades in advance, tidal power offers a reliability advantage over intermittent solar and wind installations.',
      },
    ];
  }

  // WRITING
  return [
    {
      sectionOrder: 1,
      title: 'Writing Task 1 (≥150 words · 20 mins)',
      questionRangeMin: 1,
      questionRangeMax: 1,
      minWordsRequired: 150,
      chartImageUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80',
      readingPassage:
        'The chart below shows the percentage of households using renewable energy sources in four European countries between 2010 and 2025.\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.\nWrite at least 150 words.',
    },
    {
      sectionOrder: 2,
      title: 'Writing Task 2 (≥250 words · 40 mins)',
      questionRangeMin: 2,
      questionRangeMax: 2,
      minWordsRequired: 250,
      readingPassage:
        'Some people believe that university education should focus primarily on practical career skills, while others think universities should provide broad academic knowledge regardless of future employment.\n\nDiscuss both these views and give your own opinion.\nGive reasons for your answer and include any relevant examples from your own knowledge or experience.\nWrite at least 250 words.',
    },
  ];
}

export function generateSampleQuestionsForSkill(
  skill: ExamSkillType,
  sections: IeltsSectionMetadata[]
): CreateQuestionRequest[] {
  if (skill === 'LISTENING') {
    const s1Audio = sections[0]?.audioUrl || '';
    const s2Audio = sections[1]?.audioUrl || '';
    const s3Audio = sections[2]?.audioUrl || '';
    const s4Audio = sections[3]?.audioUrl || '';

    return [
      // Section 1: Form/Note Completion (ONE WORD AND/OR A NUMBER)
      {
        content: '[Note Completion] Postcode of Sadie Jones: ________',
        type: 'FILL_IN_BLANK',
        points: 1,
        orderIndex: 0,
        sectionOrder: 1,
        groupType: 'FORM_NOTE_TABLE_COMPLETION',
        wordLimitRule: 'ONE_WORD_AND_OR_A_NUMBER',
        correctAnswer: 'DW30 7YZ | DW307YZ',
        clueTimestampSec: 12,
        clueQuote: 'my postcode is DW30 7YZ',
        audioFilePath: s1Audio,
      },
      {
        content: '[Note Completion] Date of bus journey: ________ April',
        type: 'FILL_IN_BLANK',
        points: 1,
        orderIndex: 1,
        sectionOrder: 1,
        groupType: 'FORM_NOTE_TABLE_COMPLETION',
        wordLimitRule: 'ONE_WORD_AND_OR_A_NUMBER',
        correctAnswer: '24th | 24 | twenty-fourth',
        clueTimestampSec: 28,
        clueQuote: 'bus on the 24th of April',
        audioFilePath: s1Audio,
      },
      {
        content: '[Note Completion] Bus stop is located right opposite: ________',
        type: 'FILL_IN_BLANK',
        points: 1,
        orderIndex: 2,
        sectionOrder: 1,
        groupType: 'FORM_NOTE_TABLE_COMPLETION',
        wordLimitRule: 'NO_MORE_THAN_TWO_WORDS',
        correctAnswer: '(the) bank',
        clueTimestampSec: 64,
        clueQuote: 'right opposite the bank',
        audioFilePath: s1Audio,
      },
      {
        content: '[Note Completion] Monthly pass discount rate: ________',
        type: 'FILL_IN_BLANK',
        points: 1,
        orderIndex: 3,
        sectionOrder: 1,
        groupType: 'FORM_NOTE_TABLE_COMPLETION',
        wordLimitRule: 'ONE_WORD_AND_OR_A_NUMBER',
        correctAnswer: '20% | 20 percent | twenty percent',
        clueTimestampSec: 82,
        clueQuote: 'get a 20% discount',
        audioFilePath: s1Audio,
      },
      // Section 2: MCQ & Map Labelling
      {
        content: 'Why was the community park project started?',
        type: 'MULTIPLE_CHOICE',
        points: 1,
        orderIndex: 4,
        sectionOrder: 2,
        groupType: 'MCQ_SINGLE',
        wordLimitRule: 'NONE',
        clueTimestampSec: 18,
        clueQuote: 'transform an unused industrial site',
        audioFilePath: s2Audio,
        options: [
          { content: 'A. To provide more sports facilities for schools', isCorrect: false, orderIndex: 0 },
          { content: 'B. To transform an unused industrial site', isCorrect: true, orderIndex: 1 },
          { content: 'C. To attract more tourists to the town centre', isCorrect: false, orderIndex: 2 },
        ],
      },
      {
        content: '[Map Labelling] Community Library (Choose pin A, B, C or D on the map):',
        type: 'FILL_IN_BLANK',
        points: 1,
        orderIndex: 5,
        sectionOrder: 2,
        groupType: 'MAP_PLAN_LABELLING',
        wordLimitRule: 'ONE_WORD_ONLY',
        correctAnswer: 'A',
        clueTimestampSec: 54,
        clueQuote: 'point A on the north-west corner is the Community Library',
        audioFilePath: s2Audio,
      },
      // Section 3: Matching
      {
        content: 'Match each case study with the correct comment from the speakers:',
        type: 'MATCHING',
        points: 2,
        orderIndex: 6,
        sectionOrder: 3,
        groupType: 'MATCHING',
        wordLimitRule: 'NONE',
        clueTimestampSec: 32,
        clueQuote: 'could not find enough recent statistics on it',
        audioFilePath: s3Audio,
        matchingPairs: [
          { leftItem: 'Herdwick Farm Study', rightItem: 'A. It lacked sufficient recent data' },
          { leftItem: 'Urban Rooftop Trial', rightItem: 'D. It provided the clearest conclusion' },
        ],
      },
      // Section 4: Academic Lecture Gap-fill (ONE WORD ONLY)
      {
        content: '[Lecture Notes] Ancient hillside terraces were built to prevent soil ________.',
        type: 'FILL_IN_BLANK',
        points: 1,
        orderIndex: 7,
        sectionOrder: 4,
        groupType: 'FORM_NOTE_TABLE_COMPLETION',
        wordLimitRule: 'ONE_WORD_ONLY',
        correctAnswer: 'erosion',
        clueTimestampSec: 25,
        clueQuote: 'built to prevent soil erosion',
        audioFilePath: s4Audio,
      },
      {
        content: '[Lecture Notes] Glasshouses deployed optical ________ sensors to regulate humidity.',
        type: 'FILL_IN_BLANK',
        points: 1,
        orderIndex: 8,
        sectionOrder: 4,
        groupType: 'FORM_NOTE_TABLE_COMPLETION',
        wordLimitRule: 'ONE_WORD_ONLY',
        correctAnswer: 'fibre | fiber',
        clueTimestampSec: 60,
        clueQuote: 'using optical fibre sensors',
        audioFilePath: s4Audio,
      },
    ];
  }

  if (skill === 'READING') {
    return [
      {
        content: '[TRUE / FALSE / NOT GIVEN] Ancient civilisations built hillside terraces mainly to prevent soil erosion.',
        type: 'MULTIPLE_CHOICE',
        points: 1,
        orderIndex: 0,
        sectionOrder: 1,
        groupType: 'TRUE_FALSE_NOT_GIVEN',
        wordLimitRule: 'NONE',
        options: [
          { content: 'TRUE', isCorrect: true, orderIndex: 0 },
          { content: 'FALSE', isCorrect: false, orderIndex: 1 },
          { content: 'NOT GIVEN', isCorrect: false, orderIndex: 2 },
        ],
      },
      {
        content: '[Summary Completion - ONE WORD ONLY] Closed-loop hydroponic systems save water by preventing surface ________.',
        type: 'FILL_IN_BLANK',
        points: 1,
        orderIndex: 1,
        sectionOrder: 1,
        groupType: 'FORM_NOTE_TABLE_COMPLETION',
        wordLimitRule: 'ONE_WORD_ONLY',
        correctAnswer: 'evaporation',
      },
      {
        content: 'According to Passage 2, what activates episodic memory networks most effectively?',
        type: 'MULTIPLE_CHOICE',
        points: 1,
        orderIndex: 2,
        sectionOrder: 2,
        groupType: 'MCQ_SINGLE',
        wordLimitRule: 'NONE',
        options: [
          { content: 'A. Rote vocabulary memorisation', isCorrect: false, orderIndex: 0 },
          { content: 'B. Immersive contextual interaction', isCorrect: true, orderIndex: 1 },
          { content: 'C. Silent grammar translation', isCorrect: false, orderIndex: 2 },
        ],
      },
      {
        content: '[Passage 3 - ONE WORD ONLY] Tidal power is highly predictable because it depends on ________ gravitational cycles.',
        type: 'FILL_IN_BLANK',
        points: 1,
        orderIndex: 3,
        sectionOrder: 3,
        groupType: 'FORM_NOTE_TABLE_COMPLETION',
        wordLimitRule: 'ONE_WORD_ONLY',
        correctAnswer: 'lunar',
      },
    ];
  }

  // WRITING
  return [
    {
      content: 'Writing Task 1: Summarise the renewable energy household chart in at least 150 words.',
      type: 'ESSAY',
      points: 3,
      orderIndex: 0,
      sectionOrder: 1,
      groupType: 'WRITING_TASK',
      wordLimitRule: 'NONE',
    },
    {
      content: 'Writing Task 2: Discuss both views on practical career skills vs broad academic knowledge at university (at least 250 words).',
      type: 'ESSAY',
      points: 6,
      orderIndex: 1,
      sectionOrder: 2,
      groupType: 'WRITING_TASK',
      wordLimitRule: 'NONE',
    },
  ];
}
