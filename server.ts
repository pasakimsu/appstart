import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialized Google Gen AI client
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("GEMINI_API_KEY is not configured. Please set the API key in Settings > Secrets.");
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// API: Calculate reasonable condolence / congratulations money (적정 부조금 계산)
app.post("/api/gemini/advisor", async (req, res) => {
  try {
    const { eventType, relationship, attendance, mealOption, customContext } = req.body;
    
    // Fallback response in case API key is missing, to maintain a delightful UX for testing
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === "MY_GEMINI_API_KEY") {
      // Mock graceful Korean helper response if key is absent
      return res.json({
        recommendedAmount: 100000,
        rangeMin: 70000,
        rangeMax: 150000,
        reasoning: "API 키가 바인딩되지 않아 기본 가이드만 제시됩니다. 일반적인 직장 동료/지인의 식사 참석 시 10만 원이 적절하며, 불참 시에는 5만 원이 일반적입니다.",
        etiquetteTip: "축의금은 대개 홀수 단위(3, 5, 7, 10-대표적 홀수 취급)로 맞춰 주는 것이 한국의 전통 관습입니다.",
        funVerdict: "가장 클래식하고 서운하지 않을 10만원의 선택!"
      });
    }

    const ai = getAiClient();

    const eventNames: Record<string, string> = {
      wedding: "결혼식 (축의금)",
      funeral: "장례식 (조의금)",
      birthday: "돌잔치 (축하금)",
      sixty: "환갑/칠순 잔치 (축하금)",
      other: "기타 경조사"
    };

    const relationNames: Record<string, string> = {
      family: "가족/형제자매",
      relative: "가까운 친척",
      best_friend: "절친한 친구 (소꿉친구, 베프)",
      friend: "보통 친구 (일반 친구)",
      colleague: "직장 동료 / 상사 / 인사용 동료",
      acquaintance: "단순 지인 / 가끔 연락하는 사이",
      other: "기타 관계"
    };

    const attendanceNames: Record<string, string> = {
      attend: "직접 참석",
      absent: "불참 (송금만 함)"
    };

    const mealOptionNames: Record<string, string> = {
      none: "생략 (식사 안 함 / 답례품만 수령)",
      eat: "동반자 없이 단독 식사",
      with_guest: "가족 또는 동반자와 함께 식사"
    };

    const eventStr = eventNames[eventType] || eventType;
    const relationStr = relationNames[relationship] || relationship;
    const attendStr = attendanceNames[attendance] || attendance;
    const mealStr = mealOptionNames[mealOption] || mealOption;

    const prompt = `
      한국의 현대 경조사 문화(특히 2026-2027년 고물가 시대 기준)를 반영하여 적정 부조금(축의금 또는 조의금)을 추천해 주세요.
      
      [조건]
      - 경조사 종류: ${eventStr}
      - 관계: ${relationStr}
      - 참석 여부: ${attendStr}
      - 식사 여부: ${mealStr}
      - 추가 상황/설명: ${customContext || "없음"}
      
      [요구사항]
      1. recommendedAmount: 기부할 가장 적절한 추천 금액을 한국 원화(KRW) 정수형태로 반환해 주세요. (예: 50000, 100000, 150000, 200000, 300000, 500000 등)
      2. rangeMin/rangeMax: 고민해볼 만한 최소~최대 범위 금액을 정수로 입력해 주세요. (예: 50000 ~ 100000)
      3. reasoning: 고물가, 뷔페 식대(인당 5~8만원 선 수준), 관계 강도를 종합 검토하여 이 금액을 추천하는 이유를 한국어로 조목조목 세련되고 위트 있게 설명해 주세요.
      4. etiquetteTip: 해당 경조사에 지켜야 할 전통 관습, 봉투 작성 팁, 전달 타이밍 등 센스 있는 에티켓 팁을 한국어로 1줄 작성해 주세요.
      5. funVerdict: 상황에 맞는 재미있고 직관적인 '한 줄 평' 또는 '별점 한마디'를 한국어로 제시해 주세요.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendedAmount: { type: Type.INTEGER, description: "가장 추천하는 금액 (예: 100000)" },
            rangeMin: { type: Type.INTEGER, description: "최소 범위 금액 (예: 50000)" },
            rangeMax: { type: Type.INTEGER, description: "최대 범위 금액 (예: 150000)" },
            reasoning: { type: Type.STRING, description: "추천 금액에 대한 현실적이고 디테일한 이유" },
            etiquetteTip: { type: Type.STRING, description: "경조사 관련 실속 있는 매너/에티켓 한 줄 꿀팁" },
            funVerdict: { type: Type.STRING, description: "위트 있는 상황 요약 한 줄 판결" },
          },
          required: ["recommendedAmount", "rangeMin", "rangeMax", "reasoning", "etiquetteTip", "funVerdict"],
        },
      },
    });

    const data = JSON.parse(response.text?.trim() || "{}");
    res.json(data);
  } catch (error: any) {
    console.error("Advisor generation error:", error);
    res.status(500).json({ error: error.message || "서버 통신 중 알 수 없는 오류가 발생했습니다." });
  }
});

// API: Generate highly targeted messages (경조사 감사/위로/축하 메시지 생성)
app.post("/api/gemini/message", async (req, res) => {
  try {
    const { eventType, relationship, tone, extraInfo } = req.body;

    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === "MY_GEMINI_API_KEY") {
      return res.json({
        suggestions: [
          {
            title: "기본 축하 문구",
            content: "결혼을 진심으로 축하드립니다. 두 분의 소중한 시작이 언제나 기쁨과 행복으로 가득 차기를 진심으로 기원합니다."
          },
          {
            title: "기본 캐주얼 문구",
            content: "행복한 날, 함께해서 너무나 기뻐요! 앞으로 꽃길만 걷고 세상에서 제일 행복한 부부가 되길 바란다! 축하해!"
          }
        ]
      });
    }

    const ai = getAiClient();

    const prompt = `
      다음 조건에 맞는 세련되고 진정성 있는 한국어 경조사 메시지를 3가지 버전으로 만들어 주세요.
      
      [조건]
      - 경조사 유형: ${eventType} (wedding: 결혼식, funeral: 장례식/상가, birthday: 돌잔치, sixty: 환갑/칠순, other: 기타)
      - 상대방과의 관계: ${relationship} (가족, 친척, 친한 친구, 직장 동료, 지인 등)
      - 말투/무드: ${tone} (polite: 정중하고 클래식함, friendly: 다정하고 감정선 가득함, witty_quick: 위트 있고 짧은 카톡 메시지 맞춤형)
      - 추가 상황/정보: ${extraInfo || "없음"}

      [요구사항]
      - 각 메시지 버전은 즉시 복사해서 사용할 수 있도록 이름을 대입할 자리는 [이름] 혹은 적절한 템플릿 형태로 깔끔하게 표시해 주세요.
      - 감정선이 풍부하고 지나치게 뻔하지 않으면서도 수취인의 마음을 울리는 고품격 메시지를 제공해 주세요.
      - 3개 버전의 리스트를 반환해 주세요.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: "추천 메시지 분위기 또는 용도 (예: 카톡 발송용, 봉투 문구용)" },
                  content: { type: Type.STRING, description: "진정성 있는 전체 메시지 내용" },
                },
                required: ["title", "content"],
              },
            },
          },
          required: ["suggestions"],
        },
      },
    });

    const data = JSON.parse(response.text?.trim() || "{}");
    res.json(data);
  } catch (error: any) {
    console.error("Message generation error:", error);
    res.status(500).json({ error: error.message || "메시지 생성 중 오류가 발생했습니다." });
  }
});

// Setup Vite Dev Server / Static Files
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Bojogum Server] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
