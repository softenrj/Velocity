// Copyright (c) 2026 Raj
// See LICENSE for details.
import { Response } from "express";
import * as crypto from "node:crypto";

export enum SSE_EVENT_KEYS {
    CHAT = "chatv1:generated"
}

class SSE_MANAGER {
    private liveEvent: Map<string, Response> = new Map();
    private autorizeUser: Map<string, string> = new Map();
    private pendingEvents: Map<string, Array<{ event: string; data: string }>> = new Map();
    private completedJobs: Set<string> = new Set();

    private writeEvent = (client: Response, event: string, data: string) => {
        if (client.destroyed || client.writableEnded) return false;

        client.write(`event: ${event}\ndata: ${data}\n\n`);
        (client as Response & { flush?: () => void }).flush?.();
        return true;
    }

    public createJobId = () => {
        const randomId = crypto.randomBytes(16).toString("hex");
        return randomId;
    }

    public addUser = (jobId: string, res: Response) => {
        this.liveEvent.set(jobId, res);

        const pending = this.pendingEvents.get(jobId) ?? [];
        for (const queuedEvent of pending) {
            if (!this.writeEvent(res, queuedEvent.event, queuedEvent.data)) break;
        }
        this.pendingEvents.delete(jobId);

        if (this.completedJobs.has(jobId)) {
            res.end();
            this.removeUser(jobId);
        }
    }

    public removeUser = (jobId: string) => {
        this.liveEvent.delete(jobId);
        this.autorizeUser.delete(jobId);
        this.pendingEvents.delete(jobId);
        this.completedJobs.delete(jobId);
    }

    public getUserJobId = (jobId: string, key: SSE_EVENT_KEYS): string | undefined => {
        const compositeKey = jobId;
        return this.autorizeUser.get(compositeKey);
    }

    public setAuthUser = (userId: string, key: SSE_EVENT_KEYS, jobId: string) => {
        const compositeKey = jobId;
        this.autorizeUser.set(compositeKey, key);
    }


    public isAuthUser = (jobId: string, key: SSE_EVENT_KEYS): boolean => {
        const compositeKey = jobId;
        return this.autorizeUser.has(compositeKey);
    }

    public sendEvent = (jobId: string, event: string, data: Record<string, unknown>) => {
        const client = this.liveEvent.get(jobId);
        const serializedData = JSON.stringify(data);

        if (!client || !this.writeEvent(client, event, serializedData)) {
            const pending = this.pendingEvents.get(jobId) ?? [];
            pending.push({ event, data: serializedData });
            this.pendingEvents.set(jobId, pending);
        }
    }

    public completeJob = (jobId: string, event: string, data: Record<string, unknown>) => {
        const client = this.liveEvent.get(jobId);
        const serializedData = JSON.stringify(data);

        if (client && this.writeEvent(client, event, serializedData)) {
            client.end();
            this.removeUser(jobId);
            return;
        }

        const pending = this.pendingEvents.get(jobId) ?? [];
        pending.push({ event, data: serializedData });
        this.pendingEvents.set(jobId, pending);
        this.completedJobs.add(jobId);
    }
}

export default new SSE_MANAGER();