
import { GoogleGenAI, Type } from "@google/genai";
import { Opinion, SessionSummary } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeOpinions = async (topic: string, opinions: Opinion[]): Promise<SessionSummary> => {
  const model = "gemini-3-flash-preview";

  const prompt = `
    あなたは、子供たちが大好きな、優しくて賢い小学校の先生です。
    授業のグループワークで出た生徒たちの意見を、黒板にまとめるように分かりやすく整理してください。

    【ターゲット】: 小学生（難しい言葉は使わない。漢字は簡単なものだけ、またはひらがなにする。）
    【トーン】: 優しく、ポジティブで、語りかけるような口調（「〜だね」「〜だよ」「すごいね！」など）

    【授業のテーマ】: ${topic}

    【みんなの意見】:
    ${opinions.map(o => `[${o.groupId}はん] ${o.content}`).join('\n')}

    以下のJSON形式で分析結果を出力してください:
    
    1. overview: 
       クラス全体でどんな意見が出たか、優しく語りかけるような「まとめの言葉」（150文字程度）。
       みんなが頑張って話し合ったことを褒めつつ、全体のおおまかな流れを説明してください。

    2. categories: 
       似ている意見を3〜4つのグループに「なかまわけ」してください。
       - title: 子供がパッと見てわかる楽しい見出し（例：「○○というアイデア」「〜について」）
       - description: そのグループにはどんな意見が集まったか、先生からのコメント風に優しく説明
       - opinions: そのカテゴリに含まれる意見を、子供の言葉で短く分かりやすく要約してリスト化

    3. keyTakeaways: 
       今回の話し合いで見つかった「すごい発見」や「大切なこと」を3つ〜4つ。
       箇条書きで、「〜ということがわかったね」「〜はナイスアイデア！」のように、子供たちの気付きを促す言葉で。
  `;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overview: { type: Type.STRING },
          categories: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                opinions: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["title", "description", "opinions"]
            }
          },
          keyTakeaways: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["overview", "categories", "keyTakeaways"]
      }
    }
  });

  return JSON.parse(response.text) as SessionSummary;
};

export const transcribeImage = async (base64Image: string): Promise<string> => {
  const model = "gemini-3-flash-preview";
  
  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        inlineData: {
          mimeType: "image/jpeg",
          data: base64Image.split(',')[1] // remove data:image/jpeg;base64,
        }
      },
      { text: "この画像に含まれているテキストや手書きの意見をすべて書き出してください。子供の字でも頑張って読み取ってください。箇条書きではなく、一つの文章として繋げても構いません。" }
    ]
  });

  return response.text || "";
};
