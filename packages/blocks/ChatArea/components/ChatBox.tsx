// Copyright (c) 2026 Raj
// See LICENSE for details.

"use client";

import { useQuery } from '@tanstack/react-query';
import { ApiResponse, getApi, VELOCITY_USER_API_PROVIDERS } from '@velocity/axios';
import { useChatContext } from '@velocity/contexts';
import { Field, FieldLabel, FieldDescription, Textarea, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@velocity/ui';
import { ArrowUp, Asterisk, Bug, Plus } from 'lucide-react';
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from 'react';

interface IUserProvider {
  _id: string;
  provider: string;
  logo_url?: string;
  title?: string;
}

function normalizeProviders(raw: unknown): IUserProvider[] {
  const list: unknown[] = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object" && Array.isArray((raw as Record<string, unknown>).providers)
      ? ((raw as Record<string, unknown>).providers as unknown[])
      : raw && typeof raw === "object" && "provider" in raw
        ? [raw]
        : [];

  const seen = new Set<string>();
  const normalized: IUserProvider[] = [];

  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const provider = typeof record.provider === "string" ? record.provider.trim() : "";
    if (!provider || seen.has(provider)) continue;
    seen.add(provider);

    const title =
      typeof record.title === "string" && record.title.trim().length > 0
        ? record.title.trim()
        : provider;

    normalized.push({
      _id: typeof record._id === "string" ? record._id : provider,
      provider,
      title,
      logo_url: typeof record.logo_url === "string" ? record.logo_url : undefined,
    });
  }

  return normalized;
}

function ChatBox({
  sendChat,
  chatBegin,
}: {
  sendChat: (prompt: string, provider: string) => void;
  chatBegin: boolean;
}) {
  const { setPrompt } = useChatContext();
  const [value, setValue] = useState<string>("");
  const [selectedProvider, setSelectedProvider] = useState<string>("");
  const [focused, setFocused] = useState(true);
  const userPickedRef = useRef(false);

  const { data } = useQuery({
    queryKey: ['api-provider-user'],
    queryFn: async () => {
      const res = await getApi<ApiResponse<IUserProvider[] | { providers?: IUserProvider[] } | null>>({
        url: VELOCITY_USER_API_PROVIDERS,
      });

      if (!res?.success) return [];
      return normalizeProviders(res.data);
    },
  });

  const providers = useMemo(() => data ?? [], [data]);

  useEffect(() => {
    if (providers.length === 0) {
      setSelectedProvider("");
      userPickedRef.current = false;
      return;
    }

    if (providers.length === 1) {
      setSelectedProvider(providers[0].provider);
      return;
    }

    const currentStillExists =
      selectedProvider === "auto" ||
      providers.some((p) => p.provider === selectedProvider);

    if (!currentStillExists || !userPickedRef.current) {
      setSelectedProvider("auto");
    }
  }, [providers, selectedProvider]);

  const handleSelectChange = (nextValue: string | null) => {
    userPickedRef.current = true;
    setSelectedProvider(nextValue ?? "");
  };

  const handleSubmit = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setPrompt(trimmed);
    sendChat(trimmed, selectedProvider);
    setValue("");
  };

  const activeProviderLabel =
    selectedProvider === "auto"
      ? "Auto"
      : providers.find((p) => p.provider === selectedProvider)?.title;

  return (
    <section className="flex h-full w-full flex-col items-center justify-center">
      <AnimatePresence>
        {chatBegin && (
          <motion.div
            initial={{ opacity: 1, y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              y: -12,
              scale: 0.96,
              filter: "blur(12px)",
            }}
            transition={{
              duration: 0.5,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute top-[30%] group flex cursor-pointer items-start justify-center"
          >
            <Asterisk
              size={30}
              className="transition-transform duration-300 ease-out group-hover:rotate-90"
            />

            <p className="font-lora text-5xl">
              Velocity
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        layout
        animate={{
          y: !chatBegin ? "calc(40vh - 20px)" : "0px",
        }}
        transition={{
          duration: 0.7,
          ease: [0.22, 1, 0.36, 1],
        }}
        className={`relative z-10 mx-auto w-full transition-all duration-500 ease-out ${chatBegin
          ? "max-w-xs sm:max-w-md md:max-w-xl lg:max-w-2xl"
          : "max-w-sm sm:max-w-lg md:max-w-xl lg:max-w-2xl"
          }`}
      >
        <AnimatePresence>
          {chatBegin && (
            <motion.div
              initial={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0, filter: "blur(8px)" }}
              transition={{
                duration: 0.35,
                ease: "easeOut",
              }}
              className="overflow-hidden mb-2 px-1"
            >
              <FieldLabel htmlFor="textarea-message" className="text-sm font-medium sm:text-base">
                Agents
              </FieldLabel>

              <FieldDescription className="text-xs text-neutral-500 sm:text-sm">
                Ready to cook!
              </FieldDescription>
            </motion.div>
          )}
        </AnimatePresence>

        <Field>
          <motion.div
            layout
            data-active={focused}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            className="ai-border rounded-2xl border group border-black/10 bg-secbg p-2 sm:p-3 shadow-xs overflow-visible"
          >
            <Textarea
              id="textarea-message"
              placeholder="Type your Ticket here."
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              value={value}
              className="w-full max-h-36 sm:max-h-48 min-h-[44px] resize-none border-none bg-transparent! text-base sm:text-sm thin-scrollbar focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
            />

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-2 w-full">
                <button
                  type="button"
                  aria-label="Add attachment"
                  className="flex h-8 w-8 sm:h-7 sm:w-7 items-center justify-center rounded-full bg-[#ECECED] transition-colors hover:bg-[#e0e0e1] active:scale-95"
                >
                  <Plus size={18} className="text-black/70" />
                </button>

                {providers.length > 0 && (
                  <Select
                    value={selectedProvider || undefined}
                    onValueChange={handleSelectChange}
                  >
                    <SelectTrigger className="w-full max-w-44">
                      <SelectValue placeholder="Provider">
                        {activeProviderLabel}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="z-50">
                      {providers.length > 1 && (
                        <SelectItem value="auto">Auto</SelectItem>
                      )}
                      {providers.map((item) => (
                        <SelectItem key={item._id} value={item.provider}>
                          <span className="flex items-center gap-2">
                            {item.logo_url && (
                              <img
                                src={item.logo_url}
                                alt={item.title}
                                className="h-3.5 w-3.5 shrink-0 object-contain"
                                onError={(e) => {
                                  e.currentTarget.style.display = "none";
                                }}
                              />
                            )}
                            <span className="truncate">{item.title}</span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              <button
                type="button"
                aria-label="Send message"
                onClick={handleSubmit}
                className="flex h-8 w-8 sm:h-7 sm:w-7 items-center justify-center rounded-full bg-black transition-transform hover:scale-105 active:scale-95"
              >
                <ArrowUp size={18} className="text-white/90" />
              </button>
            </div>
          </motion.div>
        </Field>
      </motion.div>

      <AnimatePresence>
        {chatBegin && (
          <motion.div
            initial={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 10, filter: "blur(10px)" }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="absolute top-[60%] flex w-[50%] flex-col py-4 items-start gap-1"
          >
            {suggestions.map((suggestion) => (
              <Suggestion
                key={suggestion}
                text={suggestion}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default ChatBox;

const suggestions = [
  "Test user dashboard and Give me Report",
  "Check authentication flow and find bugs",
  "Review API response handling",
];

function Suggestion({ text }: { text: string }) {
  return (
    <button
      type="button"
      className="group flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left transition-all duration-150 hover:bg-black/[0.035] active:scale-[0.99]"
    >
      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-black/[0.04]">
        <Bug
          size={13}
          className="text-black/40 transition-colors group-hover:text-black/80"
        />
      </div>

      <span className="font-lora text-[12px] text-black/50 transition-colors group-hover:text-black/80">
        {text}
      </span>
    </button>
  );
}