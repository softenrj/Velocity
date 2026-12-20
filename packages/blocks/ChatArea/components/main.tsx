// Copyright (c) 2026 Raj
// See LICENSE for details.

"use client";

import React from "react";
import ChatBox from "./ChatBox";
import { motion } from "motion/react";
import ChatMessage from "./ChatMessage";
import { useChatContext } from "@velocity/contexts";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { ChatServices } from "../service/chat";
import { Asterisk } from "lucide-react";
import { ApiResponse, getApi, VELOCITY_API_BASE_URL, VELOCITY_CHAT_STREAM, VELOCITY_CHAT_STREAM_VALIDATE } from "@velocity/axios";

export interface StreamedMessage {
  id: string;
  role: "user" | "assistant";
  prompt?: string;
  thought: string;
  answer: string;
  status: "streaming" | "done" | "error";
  error?: string;
}

function parseSseData(raw: string): { delta?: string; accumulated?: string; message?: string } {
  try {
    return JSON.parse(raw);
  } catch {
    return { delta: raw };
  }
}

function Main({ chatId }: { chatId?: string }) {
  const { chatBegin, setChatId, setRepositorie, repositorie, setChatBegin } = useChatContext();
  const [messages, setMessages] = React.useState<StreamedMessage[]>([]);
  const [activeJobId, setActiveJobId] = React.useState<string | null>(null);
  const [isStreaming, setIsStreaming] = React.useState(false);
  const eventSourceRef = React.useRef<EventSource | null>(null);
  const router = useRouter();
  const hasStartedChat = chatBegin || Boolean(chatId || repositorie?._id) || messages.length > 0;

  const { mutate: mutateChat, data } = useMutation({
    mutationKey: ["chat", chatId],
    mutationFn: ({ prompt: currentPrompt, provider }: { prompt: string; provider: string }) =>
      ChatServices.chat(currentPrompt, provider, chatId || repositorie?._id),
    onSuccess: (resData, variables) => {
      if (!resData) return;

      if (resData.repositorie) {
        setRepositorie(resData.repositorie);
        setChatId(resData.repositorie._id);
        if (chatId !== resData.repositorie._id) {
          router.replace(`/chat/${resData.repositorie._id}`);
        }
      }

      if (resData.jobId) {
        const jobId = resData.jobId;
        setChatBegin(true);
        setActiveJobId(jobId);
        setMessages((prev) => [
          ...prev,
          {
            id: jobId,
            role: "assistant",
            prompt: variables.prompt,
            thought: "",
            answer: "",
            status: "streaming",
          },
        ]);
      }
    },
  });

  const sendChat = (prompt: string, provider: string) => {
    if (!prompt.trim() || isStreaming) return;
    mutateChat({ prompt, provider });
  };

  React.useEffect(() => {
    if (chatId) setChatId(chatId);
  }, [chatId, setChatId]);

  React.useEffect(() => {
    if (!activeJobId) return;

    let cancelled = false;

    const closeStream = () => {
      eventSourceRef.current?.close();
      eventSourceRef.current = null;
      setIsStreaming(false);
    };

    const startStream = async () => {
      closeStream();
      setIsStreaming(true);

      try {
        const isValid = await getApi<ApiResponse<void>>({
          url: VELOCITY_CHAT_STREAM_VALIDATE + `/${encodeURIComponent(activeJobId)}?key=chatv1:generated`,
        });

        if (cancelled || !isValid?.success) {
          setIsStreaming(false);
          return;
        }

        const url = VELOCITY_API_BASE_URL + `${VELOCITY_CHAT_STREAM}/${encodeURIComponent(activeJobId)}?key=chatv1:generated`;
        const es = new EventSource(url, { withCredentials: true });
        eventSourceRef.current = es;

        const updateMessage = (updater: (msg: StreamedMessage) => StreamedMessage) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === activeJobId ? updater(m) : m))
          );
        };

        es.addEventListener("thought", (event: MessageEvent) => {
          if (cancelled) return;
          const payload = parseSseData(event.data);
          updateMessage((m) => ({
            ...m,
            thought: payload.accumulated ?? m.thought + (payload.delta ?? ""),
          }));
        });

        es.addEventListener("answer", (event: MessageEvent) => {
          if (cancelled) return;
          const payload = parseSseData(event.data);
          updateMessage((m) => ({
            ...m,
            answer: payload.accumulated ?? m.answer + (payload.delta ?? ""),
          }));
        });

        es.addEventListener("done", () => {
          if (cancelled) return;
          updateMessage((m) => ({ ...m, status: "done" }));
          closeStream();
        });

        es.addEventListener("error", (event: MessageEvent) => {
          if (cancelled) return;
          const payload = event.data ? parseSseData(event.data) : {};
          updateMessage((m) => ({
            ...m,
            status: "error",
            error: payload.message || "Stream connection interrupted",
          }));
          closeStream();
        });
      } catch {
        if (!cancelled) {
          setIsStreaming(false);
        }
      }
    };

    void startStream();

    return () => {
      cancelled = true;
      closeStream();
    };
  }, [activeJobId]);

  return (
    <div className="flex flex-col h-full relative overflow-hidden w-full flex-1 font-lora">
      {hasStartedChat && (
        <div
          className="flex hide-sb flex-col overflow-auto absolute z-1 left-[20%] right-[20%] top-[5%] py-8 h-[76%] pr-2 space-y-6 [mask-image:linear-gradient(to_bottom,transparent_0%,black_6%,black_94%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_bottom,transparent_0%,black_6%,black_94%,transparent_100%)]"
        >
          <ChatMessage
            _chatId={chatId || repositorie?._id || ""}
            messages={messages}
            isStreaming={isStreaming}
            onRegenerate={(msg) => {
              if (msg.prompt) {
                sendChat(msg.prompt, "auto");
              }
            }}
          />
        </div>
      )}

      <ChatBox sendChat={sendChat} chatBegin={!hasStartedChat} />

      <span className="whitespace-nowrap w-fit mx-auto text-gray-400 font-lora text-[12px] my-2">
        @copyright {new Date().getFullYear()}
      </span>

      <motion.div
        animate={{
          rotate: isStreaming ? [0, 360] : 0,
        }}
        transition={
          isStreaming
            ? { duration: 1.5, repeat: Infinity, ease: "easeInOut" }
            : { duration: 0.2 }
        }
        className="absolute right-5 bottom-5 z-2"
      >
        <Asterisk size={30} />
      </motion.div>
    </div>
  );
}

export default Main;