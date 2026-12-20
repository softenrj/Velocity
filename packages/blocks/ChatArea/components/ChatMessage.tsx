// Copyright (c) 2026 Raj
// See LICENSE for details.

"use client";

import React from "react";
import { Markdown } from "@pierre/words/react";
import { createHighlightsPlugin } from "@pierre/words/highlights";
import { oneDarkPro, pierreLight } from "@pierre/highlights/themes";
import { Copy, Check, RotateCcw, ThumbsUp, ThumbsDown, AlertCircle } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { AITextLoading } from "@velocity/ui";
import "@pierre/words/styles.css";
import "./velocity-markdown.css";

type OrbState =
    | "breathing"
    | "composing"
    | "connecting"
    | "listening"
    | "searching"
    | "shaping"
    | "solving"
    | "weaving"
    | "working";

const highlightsPlugin = createHighlightsPlugin({
    themes: { light: pierreLight, dark: oneDarkPro },
});

export interface IChatTurn {
    id: string;
    role: "user" | "assistant";
    prompt?: string;
    thought: string;
    answer: string;
    status: "streaming" | "done" | "error";
    error?: string;
}

interface IChatMessageProps {
    _chatId: string;
    messages?: IChatTurn[];
    isStreaming?: boolean;
    onRegenerate?: (message: IChatTurn) => void;
    onFeedback?: (messageId: string, vote: "up" | "down") => void;
}

export type chatProcessState = "THINKING" | "STREAMING" | "DONE" | "ERROR" | "IDLE" | (string & {});

export const SAMPLE_AI_RESPONSE = `# Streaming Markdown Test`;

function ChatMessage({
    messages = [],
    isStreaming = false,
    onRegenerate,
    onFeedback,
}: IChatMessageProps) {
    const [copiedId, setCopiedId] = React.useState<string | null>(null);
    const [votes, setVotes] = React.useState<Record<string, "up" | "down">>({});
    const copyTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

    React.useEffect(() => {
        return () => {
            if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
        };
    }, []);

    const handleCopy = async (id: string, text: string) => {
        const content = text || SAMPLE_AI_RESPONSE;
        try {
            await navigator.clipboard.writeText(content);
            setCopiedId(id);
            if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
            copyTimeoutRef.current = setTimeout(() => setCopiedId(null), 2000);
        } catch {
            // Clipboard permission denied or unavailable
        }
    };

    const handleVote = (id: string, vote: "up" | "down") => {
        setVotes((prev) => ({
            ...prev,
            [id]: prev[id] === vote ? undefined as unknown as "up" : vote,
        }));
        onFeedback?.(id, vote);
    };

    if (messages.length === 0) {
        return null;
    }

    return (
        <div className="flex flex-col gap-6">
            {messages.map((msg) => {
                const activeStream = msg.status === "streaming" || isStreaming;
                const displayText = msg.answer;
                const hasText = displayText.trim().length > 0;

                const orbState: OrbState =
                    msg.status === "error"
                        ? "breathing"
                        : msg.status === "streaming"
                            ? msg.thought && !hasText
                                ? "searching"
                                : "solving"
                            : "breathing";

                const statusLabel =
                    msg.status === "error"
                        ? "error..."
                        : msg.status === "streaming"
                            ? msg.thought && !hasText
                                ? "thinking..."
                                : "streaming..."
                            : "done";

                return (
                    <div key={msg.id} className="flex flex-col gap-3">
                        {msg.prompt && (
                            <div className="self-end max-w-[85%] rounded-2xl bg-zinc-100 dark:bg-zinc-800/80 px-4 py-2.5 text-sm text-zinc-900 dark:text-zinc-100">
                                {msg.prompt}
                            </div>
                        )}

                        <div className="flex items-center gap-3">
                            <ThinkingOrb
                                state={orbState}
                                size={20}
                                theme="dark"
                                className="!text-black"
                            />
                            <AITextLoading
                                text={statusLabel}
                                className="!text-black/70 text-[8pt] font-semibold"
                            />
                        </div>

                        {msg.thought && (
                            <details
                                open={msg.status === "streaming" && !hasText}
                                className="rounded-lg border border-zinc-200/70 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 px-3 py-2 text-xs text-zinc-600 dark:text-zinc-400"
                            >
                                <summary className="cursor-pointer font-medium select-none">
                                    Thought summary
                                </summary>
                                <p className="mt-1.5 whitespace-pre-wrap leading-relaxed">
                                    {msg.thought}
                                </p>
                            </details>
                        )}

                        <div className="flex-1 min-w-0 space-y-2">
                            {hasText ? (
                                <div className="velocity-prose">
                                    {msg.status === "streaming" ? (
                                        <div className="whitespace-pre-wrap break-words leading-relaxed">
                                            {displayText}
                                        </div>
                                    ) : (
                                        <Markdown math plugins={{ code: highlightsPlugin }}>
                                            {displayText}
                                        </Markdown>
                                    )}
                                </div>
                            ) : msg.status === "error" ? (
                                <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                                    <AlertCircle className="h-4 w-4 shrink-0" />
                                    <span>{msg.error || "Failed to stream response."}</span>
                                </div>
                            ) : null}

                            {hasText && (
                                <div className="flex items-center gap-1 pt-1 text-zinc-400">
                                    <button
                                        type="button"
                                        onClick={() => handleCopy(msg.id, displayText)}
                                        title="Copy response"
                                        className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
                                    >
                                        {copiedId === msg.id ? (
                                            <Check className="h-4 w-4 text-emerald-500" />
                                        ) : (
                                            <Copy className="h-4 w-4" />
                                        )}
                                    </button>

                                    {onRegenerate && (
                                        <button
                                            type="button"
                                            onClick={() => onRegenerate(msg)}
                                            disabled={activeStream}
                                            title="Regenerate"
                                            className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors disabled:opacity-40"
                                        >
                                            <RotateCcw className="h-4 w-4" />
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => handleVote(msg.id, "up")}
                                        title="Good response"
                                        className={`p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors ${votes[msg.id] === "up"
                                            ? "text-emerald-600 dark:text-emerald-400"
                                            : "hover:text-zinc-700 dark:hover:text-zinc-200"
                                            }`}
                                    >
                                        <ThumbsUp className="h-4 w-4" />
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleVote(msg.id, "down")}
                                        title="Bad response"
                                        className={`p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors ${votes[msg.id] === "down"
                                            ? "text-rose-600 dark:text-rose-400"
                                            : "hover:text-zinc-700 dark:hover:text-zinc-200"
                                            }`}
                                    >
                                        <ThumbsDown className="h-4 w-4" />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

export default ChatMessage;