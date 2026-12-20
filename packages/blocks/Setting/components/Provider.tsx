"use client"

import React, { useState, useEffect, useMemo } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
    ApiResponse, getApi, postApi, patchApi, deleteApi,
    VELOCITY_API_PROVIDER, VELOCITY_API_PROVIDER_KEY,
    VELOCITY_API_PROVIDER_ADD_KEY, VELOCITY_API_PROVIDER_REVOKE_KEY, VELOCITY_API_PROVIDER_ROTATE,
} from "@velocity/axios"
import {
    ArrowLeft, ExternalLink, AlertCircle, RefreshCw, Check, X,
    KeyRound, Trash2, Ban, Plus, Pencil, Eye, EyeOff, ShieldCheck, Loader2,
} from "lucide-react"
import { IAIProvider, IApiKey } from "../../types/ai-api"

const FEATURES: Array<{ key: keyof IAIProvider["features"]; label: string }> = [
    { key: "streaming", label: "Streaming" },
    { key: "functionCalling", label: "Function Calling" },
    { key: "vision", label: "Vision" },
    { key: "embeddings", label: "Embeddings" },
]

/** Guards against {}, [], or non-key payloads being treated as an IApiKey. */
function normalizeApiKey(raw: unknown): IApiKey | null {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null
    const record = raw as Record<string, unknown>
    const candidate = (record.data && typeof record.data === "object" ? record.data : record) as Record<string, unknown>

    const hasIdentity =
        typeof candidate.id === "string" ||
        typeof candidate._id === "string" ||
        typeof candidate.keyPrefix === "string" ||
        typeof candidate.maskedKey === "string" ||
        typeof candidate.provider === "string" ||
        typeof candidate.isRevoked === "boolean"

    if (!hasIdentity) return null
    return candidate as unknown as IApiKey
}

export default function Provider({ providerId, onBack }: { providerId: string; onBack?: () => void }) {
    const qc = useQueryClient()
    const [apiKey, setApiKey] = useState("")
    const [showKey, setShowKey] = useState(false)
    const [mode, setMode] = useState<"closed" | "add" | "edit">("closed")
    const [confirmDelete, setConfirmDelete] = useState(false)
    const [revokeAction, setRevokeAction] = useState<"revoke" | "remove" | null>(null)
    const [actionError, setActionError] = useState<string | null>(null)

    const { data, isLoading, isError, refetch } = useQuery({
        queryKey: ["provider", providerId],
        enabled: Boolean(providerId),
        queryFn: async () => {
            const res = await getApi<ApiResponse<IAIProvider>>({ url: `${VELOCITY_API_PROVIDER}/${providerId}` })
            if (!res?.success || !res.data) throw new Error(res?.message || "Failed to fetch provider")
            return res.data
        },
    })

    const providerSlug = data?.provider
    const keysQueryKey = useMemo(
        () => ["provider-keys", providerId, providerSlug ?? ""] as const,
        [providerId, providerSlug]
    )

    const {
        data: keyData,
        isLoading: keysLoading,
        isError: keysError,
        refetch: refetchKeys,
    } = useQuery({
        queryKey: keysQueryKey,
        enabled: Boolean(providerSlug),
        staleTime: 0,
        queryFn: async () => {
            const res = await getApi<ApiResponse<IApiKey | null>>({
                url: `${VELOCITY_API_PROVIDER_KEY}/${encodeURIComponent(providerSlug!)}`,
            })
            if (!res?.success) {
                throw new Error(res?.message || "Failed to load API key")
            }
            return normalizeApiKey(res.data)
        },
    })

    const resetKeyUi = () => {
        setConfirmDelete(false)
        setRevokeAction(null)
        setMode("closed")
        setApiKey("")
        setShowKey(false)
    }

    useEffect(() => {
        resetKeyUi()
        setActionError(null)
    }, [providerId])

    useEffect(() => {
        if (mode !== "edit") setApiKey("")
    }, [mode])

    const syncKeysQuery = async (nextValue?: IApiKey | null) => {
        if (nextValue !== undefined) {
            qc.setQueryData(keysQueryKey, nextValue)
        }
        await qc.invalidateQueries({ queryKey: keysQueryKey, exact: true })
        await refetchKeys()
    }

    const saveKey = useMutation({
        mutationFn: async () => {
            if (!providerSlug) throw new Error("Missing provider")
            const trimmed = apiKey.trim()
            if (!trimmed) throw new Error("API key is required")
            if (!/^[\x21-\x7E]+$/.test(trimmed)) {
                throw new Error("API key must contain only printable ASCII characters")
            }

            const encodedKey = btoa(trimmed)
                .replace(/\+/g, "-")
                .replace(/\//g, "_")
                .replace(/=+$/, "")
            const res = mode === "edit"
                ? await patchApi<ApiResponse<IApiKey>>({
                    url: `${VELOCITY_API_PROVIDER_ROTATE}/${encodedKey}`,
                    values: { provider: providerSlug },
                })
                : await postApi<ApiResponse<IApiKey>>({
                    url: `${VELOCITY_API_PROVIDER_ADD_KEY}/${encodedKey}`,
                    values: { provider: providerSlug },
                })

            if (!res?.success) throw new Error(res?.message || "Failed to save API key")
            return normalizeApiKey(res.data)
        },
        onSuccess: async (savedKey) => {
            setActionError(null)
            resetKeyUi()
            // Fallback object if backend returns { success: true, data: {} } on create/rotate
            const optimisticKey: IApiKey = savedKey ?? ({
                provider: providerSlug,
                isRevoked: false,
            } as IApiKey)
            await syncKeysQuery(optimisticKey)
        },
        onError: (e: Error) => setActionError(e.message),
    })

    const revokeOrRemoveKey = useMutation({
        mutationFn: async (intent: "revoke" | "remove") => {
            if (!providerSlug) throw new Error("Missing provider")
            setRevokeAction(intent)
            const res = await deleteApi<ApiResponse<null>>({
                url: `${VELOCITY_API_PROVIDER_REVOKE_KEY}/${encodeURIComponent(providerSlug)}`,
            })
            if (!res?.success) throw new Error(res?.message || `Failed to ${intent} API key`)
            return intent
        },
        onSuccess: async (intent) => {
            setActionError(null)
            resetKeyUi()
            const nextState: IApiKey | null =
                intent === "remove"
                    ? null
                    : keyData
                        ? { ...keyData, isRevoked: true }
                        : null
            await syncKeysQuery(nextState)
        },
        onError: (e: Error) => {
            setRevokeAction(null)
            setActionError(e.message)
        },
    })

    if (isLoading) {
        return (
            <div className="mt-5 space-y-4">
                <div className="h-7 w-28 animate-pulse rounded-md bg-muted/50" />
                <div className="h-36 animate-pulse rounded-xl border bg-muted/20" />
                <div className="h-52 animate-pulse rounded-xl border bg-muted/20" />
            </div>
        )
    }

    if (isError || !data) {
        return (
            <div className="mt-5 flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/20 bg-destructive/5 px-6 py-10 text-center">
                <div className="flex size-10 items-center justify-center rounded-full bg-destructive/10">
                    <AlertCircle className="size-5 text-destructive" />
                </div>
                <div className="space-y-1">
                    <p className="text-sm font-semibold">Unable to load provider</p>
                    <p className="text-xs text-muted-foreground">Verify your connection and try again.</p>
                </div>
                <button
                    type="button"
                    onClick={() => refetch()}
                    className="inline-flex items-center gap-1.5 rounded-md border bg-background px-3 py-1.5 text-xs font-medium shadow-xs transition-colors hover:bg-muted"
                >
                    <RefreshCw size={12} /> Try again
                </button>
            </div>
        )
    }

    const hasKey = Boolean(keyData)
    const revoked = Boolean(keyData?.isRevoked)

    return (
        <div className="mt-5 space-y-5">
            {onBack && (
                <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                    <ArrowLeft size={14} /> Back to Providers
                </button>
            )}

            <div className="overflow-hidden rounded-md border bg-card">
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3.5">
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-sm border bg-background p-2 shadow-xs">
                            <img
                                src={data.logo_url}
                                alt={data.name}
                                onError={(e) => { e.currentTarget.style.display = "none" }}
                                className="size-full object-contain"
                            />
                        </div>
                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="truncate text-base font-semibold tracking-tight">{data.name}</h2>
                                <span className="text-xs text-muted-foreground">{data.title}</span>
                                <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                                    {data.category}
                                </span>
                                {data.isOfficial && (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/5 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                                        <ShieldCheck size={10} /> Official
                                    </span>
                                )}
                                <span className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium">
                                    <span className={`size-1.5 rounded-full ${data.isActive ? "bg-emerald-500" : "bg-muted-foreground/40"}`} />
                                    {data.isActive ? "Active" : "Inactive"}
                                </span>
                            </div>
                            <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">{data.description}</p>
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        {data.doc_url && (
                            <a
                                href={data.doc_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-sm border bg-background px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-muted"
                            >
                                Docs <ExternalLink size={12} className="text-muted-foreground" />
                            </a>
                        )}
                        {data.profile && (
                            <a
                                href={data.profile}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-sm border bg-background px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-muted"
                            >
                                Console <ExternalLink size={12} className="text-muted-foreground" />
                            </a>
                        )}
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t bg-muted/20 px-5 py-3">
                    <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Capabilities</span>
                    {FEATURES.map(({ key, label }) => {
                        const on = Boolean(data.features?.[key])
                        return (
                            <span
                                key={key}
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${on
                                    ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                    : "border-transparent bg-muted/60 text-muted-foreground/60"
                                    }`}
                            >
                                {on ? <Check size={11} /> : <X size={11} />}
                                {label}
                            </span>
                        )
                    })}
                </div>
            </div>

            <div className="overflow-hidden rounded-xl border bg-card">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
                    <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold tracking-tight">API Key</h3>
                            {!keysLoading && !keysError && (
                                <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                    {hasKey ? (revoked ? "Revoked" : "Configured") : "Not set"}
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            One key per provider. Modify, revoke, or remove it anytime.
                        </p>
                    </div>
                    {!hasKey && !keysLoading && (
                        <button
                            type="button"
                            onClick={() => {
                                setActionError(null)
                                setConfirmDelete(false)
                                setMode((m) => (m === "add" ? "closed" : "add"))
                            }}
                            className="inline-flex items-center gap-1.5 cursor-pointer rounded-sm bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
                        >
                            {mode === "add" ? <X size={13} /> : <Plus size={13} />}
                            {mode === "add" ? "Cancel" : "Add API Key"}
                        </button>
                    )}
                </div>

                {actionError && (
                    <div className="flex items-center justify-between gap-2 border-b border-destructive/20 bg-destructive/5 px-5 py-2.5 text-xs text-destructive">
                        <span className="flex items-center gap-1.5">
                            <AlertCircle size={13} /> {actionError}
                        </span>
                        <button type="button" onClick={() => setActionError(null)} className="hover:opacity-70">
                            <X size={13} />
                        </button>
                    </div>
                )}

                {mode !== "closed" && (
                    <form
                        onSubmit={(e) => {
                            e.preventDefault()
                            if (apiKey.trim()) saveKey.mutate()
                        }}
                        className="border-b bg-muted/20 p-5"
                    >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                            <div className="flex-1 space-y-1.5">
                                <label className="text-[11px] font-medium text-muted-foreground">
                                    {mode === "edit" ? "New Secret Key" : "Secret Key"}
                                </label>
                                <div className="relative">
                                    <input
                                        type={showKey ? "text" : "password"}
                                        value={apiKey}
                                        onChange={(e) => setApiKey(e.target.value)}
                                        placeholder={mode === "edit" ? "Enter replacement API key" : "Paste your API key"}
                                        required
                                        className="w-full rounded-md border bg-background py-2 pl-3 pr-9 font-mono text-xs outline-none transition-colors focus:border-primary"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowKey((v) => !v)}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                    >
                                        {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                                    </button>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="submit"
                                    disabled={saveKey.isPending || !apiKey.trim()}
                                    className="inline-flex cursor-pointer h-[34px] items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
                                >
                                    {saveKey.isPending && <Loader2 size={13} className="animate-spin" />}
                                    {mode === "edit" ? "Update Key" : "Save Key"}
                                </button>
                                <button
                                    type="button"
                                    onClick={resetKeyUi}
                                    className="inline-flex h-[34px] cursor-pointer items-center rounded-md border bg-background px-3 text-xs font-medium hover:bg-muted"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </form>
                )}

                {keysLoading ? (
                    <div className="flex items-center justify-between px-5 py-4">
                        <div className="h-3 w-44 animate-pulse rounded bg-muted/70" />
                        <div className="h-7 w-28 animate-pulse rounded-md bg-muted/60" />
                    </div>
                ) : keysError ? (
                    <div className="flex items-center justify-between px-5 py-4 text-xs text-destructive">
                        <span>Failed to load API key status.</span>
                        <button
                            type="button"
                            onClick={() => refetchKeys()}
                            className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-foreground hover:bg-muted"
                        >
                            <RefreshCw size={11} /> Retry
                        </button>
                    </div>
                ) : !hasKey ? (
                    <div className="flex flex-col items-center justify-center gap-2 px-5 py-12 text-center">
                        <div className="flex size-10 items-center justify-center rounded-full border bg-muted/40">
                            <KeyRound size={17} className="text-muted-foreground" />
                        </div>
                        <p className="text-sm font-medium">No API key configured</p>
                        <p className="max-w-xs text-xs text-muted-foreground">
                            Add an API key to authenticate requests and enable {data.title} in your workspace.
                        </p>
                    </div>
                ) : (
                    <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                        <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium ${revoked
                                ? "bg-destructive/10 text-destructive"
                                : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                }`}
                        >
                            <span className={`size-1.5 rounded-full ${revoked ? "bg-destructive" : "bg-emerald-500"}`} />
                            {revoked ? "Revoked" : "Active"}
                        </span>

                        <div className="flex items-center gap-1.5">
                            {confirmDelete ? (
                                <>
                                    <button
                                        type="button"
                                        disabled={revokeOrRemoveKey.isPending}
                                        onClick={() => revokeOrRemoveKey.mutate("remove")}
                                        className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-destructive px-2.5 py-1 text-[11px] font-medium text-destructive-foreground hover:opacity-90 disabled:opacity-50"
                                    >
                                        {revokeOrRemoveKey.isPending && revokeAction === "remove" ? (
                                            <Loader2 size={11} className="animate-spin" />
                                        ) : (
                                            "Confirm"
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setConfirmDelete(false)}
                                        className="rounded-md border px-2 cursor-pointer py-1 text-[11px] font-medium hover:bg-muted"
                                    >
                                        Cancel
                                    </button>
                                </>
                            ) : (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setActionError(null)
                                            setConfirmDelete(false)
                                            setMode((m) => (m === "edit" ? "closed" : "edit"))
                                        }}
                                        className="inline-flex items-center cursor-pointer gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors hover:bg-muted"
                                    >
                                        <Pencil size={11} /> Modify
                                    </button>
                                    {!revoked && (
                                        <button
                                            type="button"
                                            disabled={revokeOrRemoveKey.isPending}
                                            onClick={() => revokeOrRemoveKey.mutate("revoke")}
                                            className="inline-flex items-center cursor-pointer gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors hover:bg-muted disabled:opacity-50"
                                        >
                                            {revokeOrRemoveKey.isPending && revokeAction === "revoke" ? (
                                                <Loader2 size={11} className="animate-spin" />
                                            ) : (
                                                <Ban size={11} />
                                            )}
                                            Revoke
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMode("closed")
                                            setConfirmDelete(true)
                                        }}
                                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-transparent px-2.5 py-1 text-[11px] font-medium text-destructive transition-colors hover:border-destructive/20 hover:bg-destructive/10"
                                    >
                                        <Trash2 size={11} /> Remove
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}