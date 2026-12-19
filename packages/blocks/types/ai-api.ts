
export interface IAIProvider {
    _id: string;
    provider: string;
    name: string;
    title: string;
    description: string;
    doc_url: string;
    profile: string;
    logo_url?: string;
    website_url?: string;
    active: boolean;
    category: 'llm' | 'embedding' | 'image' | 'audio' | 'other';
    // models: {
    //     id: string;
    //     name: string;
    //     description?: string;
    //     context_length?: number;
    //     capabilities: string[];
    //     isDefault: boolean;
    // }[];
    features: {
        streaming: boolean;
        functionCalling: boolean;
        vision: boolean;
        embeddings: boolean;
    };
    isActive: boolean;
    isOfficial: boolean;
    sortOrder: number;
    createdAt: Date;
    updatedAt: Date;
}

export enum AIProvider {
    GOOGLE = "google",
    LOCALLLM = "local-llm",

    // OPENAI = "openai",
    // ANTRHOPIC = "anthropic",
    // COHERE = "cohere",
}


export interface IApiKey {
    userId: string;
    provider: AIProvider;
    encryptedKey: string;
    isRevoked: boolean;
    algorithm: string;
    iv: string;
    authTag: string;
    createdAt: string;
    updatedAt: string;
}