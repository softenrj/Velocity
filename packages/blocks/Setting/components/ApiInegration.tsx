
"use client"

import React from "react"
import { useQuery } from "@tanstack/react-query"
import {
    ApiResponse,
    getApi,
    VELOCITY_API_PROVIDERS,
} from "@velocity/axios"
import {
    Info,
    ExternalLink,
    Settings2,
    AlertCircle,
    RefreshCw,
} from "lucide-react"
import { IAIProvider } from "../../types/ai-api"

function ApiIntegration({ onConfigure }: { onConfigure: (providerId: string) => void }) {
    const { data, isLoading, isError, refetch,
    } = useQuery({
        queryKey: ["api-int"],
        queryFn: async () => {
            const res = await getApi<ApiResponse<IAIProvider[]>>({
                url: VELOCITY_API_PROVIDERS,
            })

            if (!res?.success) {
                throw new Error("Failed to fetch providers")
            }

            return res.data
        },
    })

    const handleConfigure = (providerId: string) => {
        if (providerId) onConfigure(providerId);
    };

    return (
        <div className="mt-5 space-y-5">

            <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3">
                <Info
                    size={18}
                    className="mt-0.5 shrink-0 text-muted-foreground"
                />

                <div className="min-w-0 space-y-1">
                    <p className="text-sm font-medium">
                        API Key Management
                    </p>

                    <p className="text-xs leading-relaxed text-muted-foreground">
                        Add, remove, or revoke API keys for your supported
                        providers. Your keys are used to authenticate
                        external API requests.
                    </p>
                </div>
            </div>

            <div className="space-y-3">

                {/* Heading */}
                <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                        <h3 className="text-sm font-semibold">
                            Available Providers
                        </h3>

                        <p className="mt-0.5 text-xs text-muted-foreground">
                            Select a provider to manage its integration.
                        </p>
                    </div>

                    {!isLoading && !isError && (
                        <span className="shrink-0 rounded-md bg-muted px-2 py-1 text-[11px] font-medium text-muted-foreground">
                            {data?.length ?? 0} Providers
                        </span>
                    )}
                </div>


                {isLoading && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <div
                                key={index}
                                className="h-[130px] animate-pulse rounded-lg border bg-muted/30 p-3"
                            >
                                <div className="flex items-center gap-2">
                                    <div className="size-9 rounded-lg bg-muted" />
                                    <div className="space-y-2">
                                        <div className="h-3 w-20 rounded bg-muted" />
                                        <div className="h-2 w-14 rounded bg-muted" />
                                    </div>
                                </div>

                                <div className="mt-4 h-2 w-full rounded bg-muted" />
                                <div className="mt-2 h-2 w-3/4 rounded bg-muted" />
                            </div>
                        ))}
                    </div>
                )}

                {isError && (
                    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-destructive/20 p-6 text-center">
                        <AlertCircle className="size-5 text-destructive" />

                        <p className="text-sm font-medium">
                            Unable to load providers
                        </p>

                        <p className="text-xs text-muted-foreground">
                            Something went wrong while fetching AI providers.
                        </p>

                        <button
                            type="button"
                            onClick={() => refetch()}
                            className="mt-1 flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted"
                        >
                            <RefreshCw size={12} />
                            Try again
                        </button>
                    </div>
                )}

                {!isLoading && !isError && !data?.length && (
                    <div className="rounded-lg border p-6 text-center">
                        <p className="text-sm font-medium">
                            No providers available
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                            No AI providers are currently configured.
                        </p>
                    </div>
                )}

                {!isLoading && !isError && !!data?.length && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                        {data
                            .slice()
                            .sort((a, b) => a.sortOrder - b.sortOrder)
                            .map((provider) => (
                                <div
                                    key={provider._id}
                                    className="
                                        group min-w-0 overflow-hidden
                                        rounded-lg border bg-card p-3
                                        transition-all duration-200
                                        hover:border-primary/40
                                        hover:bg-muted/20
                                    "
                                >
                                    {/* Header */}
                                    <div className="flex min-w-0 items-center gap-2.5">
                                        <div className="
                                            flex size-9 shrink-0 items-center
                                            justify-center rounded-lg
                                            border bg-background p-1.5
                                        ">
                                            <img
                                                src={provider.logo_url}
                                                alt=""
                                                loading="lazy"
                                                onError={(e) => {
                                                    e.currentTarget.style.display = "none"
                                                }}
                                                className="size-full object-contain"
                                            />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-semibold">
                                                {provider.name}
                                            </p>

                                            <p className="truncate text-xs text-muted-foreground">
                                                {provider.title}
                                            </p>
                                        </div>

                                        <span className="
                                            shrink-0 rounded-md bg-muted
                                            px-1.5 py-0.5 text-[9px]
                                            font-medium uppercase
                                            tracking-wide text-muted-foreground
                                        ">
                                            {provider.category}
                                        </span>
                                    </div>

                                    {/* Description */}
                                    <p className="
                                        mt-3 h-8 overflow-hidden
                                        text-xs leading-4 text-muted-foreground
                                        [display:-webkit-box]
                                        [-webkit-box-orient:vertical]
                                        [-webkit-line-clamp:2]
                                    ">
                                        {provider.description}
                                    </p>

                                    {/* Footer */}
                                    <div className="
                                        mt-3 flex min-w-0 items-center
                                        justify-between gap-2 border-t pt-2
                                    ">
                                        <a
                                            href={provider.doc_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="
                                                flex min-w-0 items-center gap-1
                                                truncate text-[11px]
                                                text-muted-foreground
                                                transition-colors
                                                hover:text-foreground
                                            "
                                        >
                                            Documentation
                                            <ExternalLink
                                                size={11}
                                                className="shrink-0"
                                            />
                                        </a>

                                        <button
                                            type="button"
                                            onClick={() => handleConfigure(provider._id)}
                                            className="
                                                flex shrink-0 items-center gap-1.5
                                                rounded-md px-2 py-1
                                                text-xs font-medium
                                                transition-colors
                                                hover:bg-muted
                                            "
                                        >
                                            <Settings2 size={13} />
                                            Configure
                                        </button>
                                    </div>
                                </div>
                            ))}
                    </div>
                )}
            </div>
        </div>
    )
}

export default ApiIntegration
