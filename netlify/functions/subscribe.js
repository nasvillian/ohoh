const KoreanLunarCalendar = require("korean-lunar-calendar");

/*
 * 천간
 * 양: 갑·병·무·경·임
 * 음: 을·정·기·신·계
 */
const STEMS = [
  { ko: "갑", hanja: "甲", element: "목", polarity: "yang" },
  { ko: "을", hanja: "乙", element: "목", polarity: "yin" },
  { ko: "병", hanja: "丙", element: "화", polarity: "yang" },
  { ko: "정", hanja: "丁", element: "화", polarity: "yin" },
  { ko: "무", hanja: "戊", element: "토", polarity: "yang" },
  { ko: "기", hanja: "己", element: "토", polarity: "yin" },
  { ko: "경", hanja: "庚", element: "금", polarity: "yang" },
  { ko: "신", hanja: "辛", element: "금", polarity: "yin" },
  { ko: "임", hanja: "壬", element: "수", polarity: "yang" },
  { ko: "계", hanja: "癸", element: "수", polarity: "yin" }
];

/*
 * 지지
 */
const BRANCHES = [
  { ko: "자", hanja: "子", element: "수", polarity: "yang" },
  { ko: "축", hanja: "丑", element: "토", polarity: "yin" },
  { ko: "인", hanja: "寅", element: "목", polarity: "yang" },
  { ko: "묘", hanja: "卯", element: "목", polarity: "yin" },
  { ko: "진", hanja: "辰", element: "토", polarity: "yang" },
  { ko: "사", hanja: "巳", element: "화", polarity: "yin" },
  { ko: "오", hanja: "午", element: "화", polarity: "yang" },
  { ko: "미", hanja: "未", element: "토", polarity: "yin" },
  { ko: "신", hanja: "申", element: "금", polarity: "yang" },
  { ko: "유", hanja: "酉", element: "금", polarity: "yin" },
  { ko: "술", hanja: "戌", element: "토", polarity: "yang" },
  { ko: "해", hanja: "亥", element: "수", polarity: "yin" }
];

const ELEMENT_META = {
  목: {
    name: "목(木)",
    color: "초록색",
    emoji: "🌿",
    chakra: "심장 차크라",
    chakraColor: "초록색",
    feminineKeyword: "성장과 돌봄",
    ritual: "초록 식물을 바라보며 가슴을 열고 3분간 천천히 호흡해 보세요."
  },

  화: {
    name: "화(火)",
    color: "붉은색",
    emoji: "🔥",
    chakra: "태양신경총 차크라",
    chakraColor: "노란색·붉은색",
    feminineKeyword: "생명력과 표현",
    ritual: "작은 촛불을 켜고 오늘 느낀 감정을 한 문장으로 표현해 보세요."
  },

  토: {
    name: "토(土)",
    color: "노란색",
    emoji: "🌾",
    chakra: "뿌리 차크라",
    chakraColor: "붉은색·브라운",
    feminineKeyword: "수용과 안정",
    ritual: "두 발을 바닥에 편안히 두고 발바닥의 감각을 3분간 느껴보세요."
  },

  금: {
    name: "금(金)",
    color: "화이트·골드",
    emoji: "💎",
    chakra: "목 차크라",
    chakraColor: "화이트·블루·골드",
    feminineKeyword: "명료함과 경계",
    ritual: "조용한 공간을 정리한 뒤 오늘 놓아주고 싶은 것을 한 줄 써보세요."
  },

  수: {
    name: "수(水)",
    color: "검은색·보라색",
    emoji: "🌊",
    chakra: "제3의 눈 차크라",
    chakraColor: "남색·보라색",
    feminineKeyword: "직관과 깊이",
    ritual: "잔잔한 물소리를 들으며 떠오르는 감정을 판단하지 않고 바라보세요."
  }
};

const ELEMENT_ORDER = ["목", "화", "토", "금", "수"];

function jsonResponse(statusCode, headers, data) {
  return {
    statusCode,
    headers,
    body: JSON.stringify(data)
  };
}

function parseDate(dateString) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(
    String(dateString || "")
  );

  if (!match) {
    throw new Error("생년월일 형식이 올바르지 않습니다.");
  }

  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3])
  };
}

function cleanGapja(text) {
  return String(text || "")
    .replace(/년|월|일/g, "")
    .trim();
}

function parseGapjaPair(gapjaText) {
  const cleaned = cleanGapja(gapjaText);

  const stemCharacter = cleaned.charAt(0);
  const branchCharacter = cleaned.charAt(1);

  const stemIndex = STEMS.findIndex(function (stem) {
    return (
      stem.ko === stemCharacter ||
      stem.hanja === stemCharacter
    );
  });

  const branchIndex = BRANCHES.findIndex(function (branch) {
    return (
      branch.ko === branchCharacter ||
      branch.hanja === branchCharacter
    );
  });

  if (stemIndex < 0 || branchIndex < 0) {
    throw new Error(
      "간지 분석에 실패했습니다: " + gapjaText
    );
  }

  return {
    stemIndex,
    branchIndex,
    stem: STEMS[stemIndex],
    branch: BRANCHES[branchIndex],
    label:
      STEMS[stemIndex].hanja +
      BRANCHES[branchIndex].hanja
  };
}

function getHourBranchIndex(birthTime) {
  if (
    birthTime === undefined ||
    birthTime === null ||
    birthTime === "" ||
    birthTime === "unknown"
  ) {
    return null;
  }

  const value = Number(birthTime);

  if (
    !Number.isInteger(value) ||
    value < 0 ||
    value > 11
  ) {
    throw new Error("태어난 시간 값이 올바르지 않습니다.");
  }

  return value;
}

function calculateHourPillar(
  dayStemIndex,
  hourBranchIndex
) {
  /*
   * 오서둔법
   * 갑·기일 → 갑자시
   * 을·경일 → 병자시
   * 병·신일 → 무자시
   * 정·임일 → 경자시
   * 무·계일 → 임자시
   */
  const firstStemByGroup = [0, 2, 4, 6, 8];

  const groupIndex = dayStemIndex % 5;

  const firstHourStem =
    firstStemByGroup[groupIndex];

  const hourStemIndex =
    (firstHourStem + hourBranchIndex) % 10;

  return {
    stemIndex: hourStemIndex,
    branchIndex: hourBranchIndex,
    stem: STEMS[hourStemIndex],
    branch: BRANCHES[hourBranchIndex],
    label:
      STEMS[hourStemIndex].hanja +
      BRANCHES[hourBranchIndex].hanja
  };
}

function calculateElementScore(pillars) {
  const score = {
    목: 0,
    화: 0,
    토: 0,
    금: 0,
    수: 0
  };

  pillars.forEach(function (pillar) {
    if (!pillar) return;

    score[pillar.stem.element] += 1;
    score[pillar.branch.element] += 1;
  });

  return score;
}

function calculateYinYang(pillars) {
  let yin = 0;
  let yang = 0;

  pillars.forEach(function (pillar) {
    if (!pillar) return;

    if (pillar.stem.polarity === "yin") {
      yin += 1;
    } else {
      yang += 1;
    }

    if (pillar.branch.polarity === "yin") {
      yin += 1;
    } else {
      yang += 1;
    }
  });

  const total = yin + yang || 1;

  const femininePercent =
    Math.round((yin / total) * 100);

  const expressionPercent =
    100 - femininePercent;

  let balanceMessage;

  if (femininePercent >= 65) {
    balanceMessage =
      "당신은 느끼고 받아들이며 내면에서 깊게 숙성하는 힘이 비교적 강합니다.";
  } else if (femininePercent <= 35) {
    balanceMessage =
      "당신은 결정하고 행동하며 세상 밖으로 에너지를 표현하는 힘이 비교적 강합니다.";
  } else {
    balanceMessage =
      "당신은 받아들이는 힘과 행동하는 힘을 비교적 균형 있게 사용합니다.";
  }

  return {
    yin,
    yang,
    femininePercent,
    expressionPercent,
    balanceMessage
  };
}

function chooseRepresentativeElement(
  score,
  dayElement
) {
  let highest = -1;
  let candidates = [];

  ELEMENT_ORDER.forEach(function (element) {
    if (score[element] > highest) {
      highest = score[element];
      candidates = [element];
    } else if (score[element] === highest) {
      candidates.push(element);
    }
  });

  /*
   * 동점이라면 사주의 중심인 일간 오행을 우선합니다.
   */
  if (candidates.includes(dayElement)) {
    return dayElement;
  }

  return candidates[0];
}

function buildSaju(input) {
  const birthDate = input.birth_date;

  const calendarType =
    input.calendar_type === "lunar"
      ? "lunar"
      : "solar";

  const lunarLeapMonth =
    input.lunar_leap_month === true;

  const birthTime =
    input.birth_time || "unknown";

  const inputDate = parseDate(birthDate);

  const calendar =
    new KoreanLunarCalendar();

  let isValid;

  if (calendarType === "lunar") {
    isValid = calendar.setLunarDate(
      inputDate.year,
      inputDate.month,
      inputDate.day,
      lunarLeapMonth
    );
  } else {
    isValid = calendar.setSolarDate(
      inputDate.year,
      inputDate.month,
      inputDate.day
    );
  }

  if (!isValid) {
    throw new Error(
      calendarType === "lunar"
        ? "입력한 음력 날짜 또는 윤달 정보가 올바르지 않습니다."
        : "입력한 양력 날짜가 올바르지 않거나 지원 범위를 벗어났습니다."
    );
  }

  const solarDate =
    calendar.getSolarCalendar();

  const lunarDate =
    calendar.getLunarCalendar();

  const gapja =
    calendar.getKoreanGapja();

  const yearPillar =
    parseGapjaPair(gapja.year);

  const monthPillar =
    parseGapjaPair(gapja.month);

  const dayPillar =
    parseGapjaPair(gapja.day);

  const hourBranchIndex =
    getHourBranchIndex(birthTime);

  const hourPillar =
    hourBranchIndex === null
      ? null
      : calculateHourPillar(
          dayPillar.stemIndex,
          hourBranchIndex
        );

  const pillars = [
    yearPillar,
    monthPillar,
    dayPillar,
    hourPillar
  ].filter(Boolean);

  const elementScore =
    calculateElementScore(pillars);

  const yinYang =
    calculateYinYang(pillars);

  const representativeElement =
    chooseRepresentativeElement(
      elementScore,
      dayPillar.stem.element
    );

  const result =
    ELEMENT_META[representativeElement];

  return {
    solarDate,
    lunarDate,
    gapja,

    yearPillar,
    monthPillar,
    dayPillar,
    hourPillar,

    dayMaster: {
      stem: dayPillar.stem.hanja,
      korean: dayPillar.stem.ko,
      element: dayPillar.stem.element,
      polarity: dayPillar.stem.polarity
    },

    elementScore,
    yinYang,

    representativeElement,
    result
  };
}

function createPublicResult(saju) {
  return {
    success: true,

    ohaeng: saju.result.name,
    ohaeng_color: saju.result.color,
    emoji: saju.result.emoji,

    chakra: saju.result.chakra,
    chakra_color: saju.result.chakraColor,

    feminine_keyword:
      saju.result.feminineKeyword,

    ritual:
      saju.result.ritual,

    feminine_energy:
      saju.yinYang.femininePercent,

    expression_energy:
      saju.yinYang.expressionPercent,

    energy_message:
      saju.yinYang.balanceMessage,

    day_master: saju.dayMaster,

    element_score: saju.elementScore,

    pillars: {
      year: saju.yearPillar.label,
      month: saju.monthPillar.label,
      day: saju.dayPillar.label,
      hour: saju.hourPillar
        ? saju.hourPillar.label
        : null
    },

    solar_date: saju.solarDate,
    lunar_date: saju.lunarDate
  };
}

async function subscribeToStibee(data, saju) {
  const STIBEE_API_KEY =
    process.env.STIBEE_API_KEY;

  const STIBEE_LIST_ID =
    process.env.STIBEE_LIST_ID || "506510";

  if (!STIBEE_API_KEY) {
    throw new Error(
      "Netlify 환경변수 STIBEE_API_KEY가 설정되지 않았습니다."
    );
  }

  const response = await fetch(
    "https://api.stibee.com/v1/lists/" +
      STIBEE_LIST_ID +
      "/subscribers",
    {
      method: "POST",

      headers: {
        AccessToken: STIBEE_API_KEY,
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        eventOccurredBy: "MANUAL",

        subscribers: [
          {
            email: data.email.trim(),
            name: data.name.trim(),

            /*
             * 현재 스티비에서 이미 사용 중인
             * 사용자 정의 필드 두 개만 보냅니다.
             */
            ohaeng: saju.result.name,
            ohaeng_color: saju.result.color
          }
        ]
      })
    }
  );

  const responseText =
    await response.text();

  let result = {};

  try {
    result = responseText
      ? JSON.parse(responseText)
      : {};
  } catch (error) {
    result = {
      raw: responseText
    };
  }

  if (!response.ok) {
    const message =
      result.message ||
      result.Code ||
      result.code ||
      "스티비 구독자 저장 중 오류가 발생했습니다.";

    throw new Error(message);
  }

  return result;
}

exports.handler = async function (event) {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers":
      "Content-Type",
    "Access-Control-Allow-Methods":
      "POST, OPTIONS",
    "Content-Type":
      "application/json; charset=utf-8"
  };

  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers,
      body: ""
    };
  }

  if (event.httpMethod !== "POST") {
    return jsonResponse(
      405,
      headers,
      {
        success: false,
        message:
          "POST 요청만 허용됩니다."
      }
    );
  }

  try {
    const data = JSON.parse(
      event.body || "{}"
    );

    const action =
      data.action || "analyze";

    if (!data.name || !data.name.trim()) {
      return jsonResponse(
        400,
        headers,
        {
          success: false,
          message:
            "이름을 입력해 주세요."
        }
      );
    }

    if (!data.birth_date) {
      return jsonResponse(
        400,
        headers,
        {
          success: false,
          message:
            "생년월일을 입력해 주세요."
        }
      );
    }

    /*
     * 분석 단계
     * 이메일과 개인정보 동의 없이
     * 사주 결과만 계산해서 돌려줍니다.
     */
    if (action === "analyze") {
      const saju = buildSaju(data);

      return jsonResponse(
        200,
        headers,
        createPublicResult(saju)
      );
    }

    /*
     * 이메일 구독 단계
     */
    if (action === "subscribe") {
      if (!data.email || !data.email.trim()) {
        return jsonResponse(
          400,
          headers,
          {
            success: false,
            message:
              "이메일 주소를 입력해 주세요."
          }
        );
      }

      if (data.privacy_consent !== true) {
        return jsonResponse(
          400,
          headers,
          {
            success: false,
            message:
              "개인정보 수집 및 이용 동의가 필요합니다."
          }
        );
      }

      const saju = buildSaju(data);

      const stibeeResult =
        await subscribeToStibee(
          data,
          saju
        );

      return jsonResponse(
        200,
        headers,
        {
          ...createPublicResult(saju),

          subscribed: true,

          marketing_consent:
            data.marketing_consent === true,

          consent_date:
            data.consent_date ||
            new Date().toISOString(),

          stibee: stibeeResult
        }
      );
    }

    return jsonResponse(
      400,
      headers,
      {
        success: false,
        message:
          "올바르지 않은 요청입니다."
      }
    );
  } catch (error) {
    console.error(
      "subscribe 함수 오류:",
      error
    );

    return jsonResponse(
      500,
      headers,
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "서버 처리 중 오류가 발생했습니다."
      }
    );
  }
};