// Copyright (c) 2026 Raj
// See LICENSE for details.


import mongoose, { Schema } from 'mongoose';

export interface IAIProvider {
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

const AIProviderSchema = new Schema<IAIProvider>({
    provider: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    doc_url: { type: String, required: true },
    profile: { type: String, required: true },
    logo_url: { type: String },
    website_url: { type: String },
    active: { type: Boolean },
    category: { type: String, enum: ['llm', 'embedding', 'image', 'audio', 'other'], default: 'llm' },
    features: {
        streaming: { type: Boolean, default: true },
        functionCalling: { type: Boolean, default: false },
        vision: { type: Boolean, default: false },
        embeddings: { type: Boolean, default: false },
    },
    isActive: { type: Boolean, default: true },
    isOfficial: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
}, { timestamps: true, versionKey: false });

AIProviderSchema.index({ isActive: 1, sortOrder: 1 });

export const AIProviderModel = mongoose.model<IAIProvider>('AIProvider', AIProviderSchema);

