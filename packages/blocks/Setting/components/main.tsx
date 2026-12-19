
"use client"

import React from "react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@velocity/ui"
import { ChevronRight, KeyRound, UserRound, Workflow } from "lucide-react"
import ApiInegration from "./ApiInegration"
import Provider from "./Provider"

const tabLabels: Record<string, string> = {
    profile: "Profile",
    "api-integration": "API Integration",
    mcp: "MCP",
}

function Main({ children }: { children: React.ReactNode }) {
    const [activeTab, setActiveTab] = React.useState("profile")
    const [providerTab, setProviderTab] = React.useState(false)
    const [providerId, setProviderId] = React.useState<string | null>(null);

    const handleTabChange = (value: string) => {
        setActiveTab(value)
        setProviderTab(false)
    }

    const handleBreadcrumb = () => {
        setActiveTab("api-integration")
        setProviderTab(false)
    }

    const handleConfigure = (providerId: string) => {
        setProviderId(providerId);
        setProviderTab(true);
    }

    return (
        <Dialog>
            <DialogTrigger>{children}</DialogTrigger>

            <DialogContent
                showCloseButton={false}
                className="thin-scrollbar flex w-[calc(100%-2rem)] flex-col overflow-hidden sm:max-w-3xl max-h-[calc(100dvh-2rem)]"
            >
                <div className="shrink-0 space-y-1">
                    <DialogTitle className="flex items-center gap-2">
                        Settings
                        <ChevronRight size={14} className="text-muted-foreground" />

                        <button
                            type="button"
                            onClick={handleBreadcrumb}
                            disabled={!providerTab}
                            className="rounded-md cursor-pointer border border-primary/20 bg-primary/10 px-2 py-1 text-xs font-medium text-primary disabled:cursor-default"
                        >
                            {tabLabels[activeTab]}
                        </button>

                        {providerTab && (
                            <>
                                <ChevronRight size={14} className="text-muted-foreground" />
                                <span className="text-xs font-medium">
                                    Provider Configuration
                                </span>
                            </>
                        )}
                    </DialogTitle>

                    <DialogDescription>
                        Manage your account, API providers and external integrations.
                    </DialogDescription>
                </div>

                <Tabs
                    value={activeTab}
                    onValueChange={handleTabChange}
                    className="mt-4 flex min-h-0 flex-1 flex-col overflow-hidden"
                >
                    <TabsList variant="line" className="w-full shrink-0 justify-start">
                        <TabsTrigger value="profile" className="gap-2">
                            <UserRound size={15} /> Profile
                        </TabsTrigger>

                        <TabsTrigger value="api-integration" className="gap-2">
                            <KeyRound size={15} /> API Integration
                        </TabsTrigger>

                        <TabsTrigger value="mcp" className="gap-2">
                            <Workflow size={15} /> MCP
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent
                        value="api-integration"
                        className="mt-3 min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain pr-1"
                    >
                        {providerTab ? (
                            <Provider providerId={providerId || ""} />
                        ) : (
                            <ApiInegration onConfigure={handleConfigure} />
                        )}
                    </TabsContent>
                </Tabs>
            </DialogContent>
        </Dialog>
    )
}

export default Main
