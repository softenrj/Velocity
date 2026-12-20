// Copyright (c) 2026 Raj
// See LICENSE for details.

import { GoogleGenAI } from "@google/genai";
import { sseManager } from "@velocity/sse";

class GOOGLE_ENGINE {
    private key: string;

    constructor(key: string) {
        this.key = key;
    }

    public getStreamResponse = async (
        jobId: string,
        prompt: string
    ): Promise<void> => {
        const client = new GoogleGenAI({ apiKey: this.key });
        let thoughts = "";
        let answer = "";

        try {
            sseManager.sendEvent(jobId, "status", { state: "started" });

            const stream = await client.models.generateContentStream({
                model: "gemini-3.1-flash-lite",
                contents: prompt,
                config: {
                    thinkingConfig: {
                        includeThoughts: true,
                    },
                },
            });

            for await (const chunk of stream) {
                const parts = chunk.candidates?.[0]?.content?.parts ?? [];
                for (const part of parts) {
                    const deltaText = part.text ?? "";
                    if (!deltaText) continue;

                    if (part.thought) {
                        if (!thoughts) console.log("Thinking...");
                        process.stdout.write(deltaText);
                        thoughts += deltaText;
                        sseManager.sendEvent(jobId, "thought", {
                            delta: deltaText,
                            accumulated: thoughts,
                        });
                    } else {
                        if (!answer) console.log("\nAnswer:");
                        process.stdout.write(deltaText);
                        answer += deltaText;
                        sseManager.sendEvent(jobId, "answer", {
                            delta: deltaText,
                            accumulated: answer,
                        });
                    }
                }
            }

            sseManager.completeJob(jobId, "done", { thoughts, answer });
        } catch (err) {
            const message = err instanceof Error ? err.message : "Stream failed";
            sseManager.completeJob(jobId, "error", { message });
            console.error(err);
        }
    };
}

export default GOOGLE_ENGINE;