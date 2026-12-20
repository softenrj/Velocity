// Copyright (c) 2026 Raj
// See LICENSE for details.

import { AIProvider, AIProviderModel, ApiKeys } from "@velocity/database";
import AESGCM from "@velocity/aes-gcm";
import { VelocityError } from "@velocity/error-handler";
import { stringify } from "node:querystring";
import mongoose from "mongoose";

class AI_API_KEY {
    public setApiKey = async (userId: string, provider: AIProvider, key: string) => {
        if (!userId || !provider || !key) {
            throw new Error("Missing required fields");
        }


        const existingApiKey = await ApiKeys.findOne({
            userId,
            provider,
            isRevoked: false
        });

        if (existingApiKey) {
            existingApiKey.isRevoked = true;
            await existingApiKey.save();
        }

        const encryptedKey = AESGCM.encrypt(key);

        const apiKey = await ApiKeys.create({
            userId,
            provider,
            encryptedKey: encryptedKey.encryptedData,
            iv: encryptedKey.iv,
            algorithm: "aes-256-gcm",
            authTag: encryptedKey.authTag,
            isRevoked: false
        });

        return { ...apiKey.toObject(), iv: null, algorithm: null, authTag: null, encryptedKey: null };
    }

    public resolveApiKey = async (userId: string, provider?: AIProvider): Promise<{ provider: AIProvider, key: string }> => {
        // const _api: { provider: AIProvider, key: string } = null;
        if (typeof provider === "undefined" || !provider) {
            // auto select flow
            const apikeys = await ApiKeys.findOne({ userId, isRevoked: false });

            if (!apikeys) {
                throw new VelocityError({ statusCode: 403, message: "Please Add API Key" });
            }

            const key = AESGCM.decrypt(apikeys.iv, apikeys.authTag, apikeys.encryptedKey);
            return { provider: apikeys.provider, key };
        }

        const apiKey = await ApiKeys.findOne({ userId, provider, isRevoked: false });
        if (!apiKey) throw new VelocityError({ statusCode: 400, message: "Envalid Provider or Api Key is Currupted" });

        const key = AESGCM.decrypt(apiKey.iv, apiKey.authTag, apiKey.encryptedKey);

        return { provider, key: key };
    }

    public rotateKey = async (userId: string, provider: AIProvider, key: string) => {
        // const api = await ApiKeys.findOne({ userId, provider, isRevoked: false });

        // if (!api) throw new VelocityError({ statusCode: 403, message: "Envalid Provider or Unable to Access Api key"});
        // api.isRevoked = true;
        // api.save();

        return this.setApiKey(userId, provider, key);
    }

    public getApiKey = async (userId: string, provider: AIProvider) => {
        const api = await ApiKeys.findOne({ userId, provider, isRevoked: false }).lean();

        // if (!api) throw new VelocityError({ statusCode: 403, message: "Envalid Provider or Unable to Access Api key" });
        if (!api) return null;
        const key = AESGCM.decrypt(api.iv, api.authTag, api.encryptedKey);
        return { ...api, iv: null, algorithm: null, authTag: null, encryptedKey: null, key: key };
    }

    public getAllApiKeys = async (userId: string) => {
        const apis = await ApiKeys.find({ userId, isRevoked: false });

        if (!apis) throw new VelocityError({ statusCode: 403, message: "Envalid Provider or Unable to Access Api key" });
        const enrichedKeys = apis.map((api) => ({ ...api, iv: null, algorithm: null, authTag: null, encryptedKey: null, key: AESGCM.decrypt(api.iv, api.authTag, api.encryptedKey) }))
        return enrichedKeys;
    }

    public deleteKey = async (userId: string, provider: AIProvider) => {
        const d = await ApiKeys.findOneAndUpdate({ userId, provider, isRevoked: false }, { isRevoked: true }, { returnDocument: "after" });
        return d;
    }


    public getUserAvailableProvidersApi = async (
        userId: string
    ): Promise<UserAvailableProvider[]> => {
        const availableKeys = await ApiKeys.find(
            { userId, isRevoked: false },
            { _id: 1, provider: 1 }
        ).lean();

        if (availableKeys.length === 0) {
            return [];
        }

        const slugs = Array.from(
            new Set(
                availableKeys
                    .map((k) => k.provider?.trim())
                    .filter((p): p is string => Boolean(p))
            )
        );

        const providers = await AIProviderModel.find(
            { provider: { $in: slugs } }, // change to `slug` if your schema uses `slug`
            { _id: 1, provider: 1, logo_url: 1, title: 1 }
        ).lean();

        const providerMetaBySlug = new Map(
            providers.map((p) => [
                String(p.provider),
                {
                    title: p.title ?? String(p.provider),
                    logo_url: p.logo_url ?? "",
                },
            ])
        );

        return availableKeys.map((keyDoc) => {
            const slug = String(keyDoc.provider);
            const meta = providerMetaBySlug.get(slug);

            return {
                _id: keyDoc._id.toString(),
                provider: slug,
                title: meta?.title ?? slug,
                logo_url: meta?.logo_url ?? "",
            };
        });


    }
}
export interface UserAvailableProvider {
    _id: string;
    provider: string;
    logo_url: string;
    title: string;
}

export const aiApiKeyService = new AI_API_KEY;