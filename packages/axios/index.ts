// Copyright (c) 2026 Raj
// See LICENSE for details.

import { BASE_API_URL } from "./src/defaultApi";

export { deleteApi, getApi, patchApi, postApi } from "./src/common";
export type { ApiResponse } from "./src/common";

export const VELOCITY_API_BASE_URL: string = BASE_API_URL

// auth
export const LOGIN: string = "/user/auth/login"
export const REGISTER: string = "/user/auth/register"
export const REFRESH: string = "/user/auth/refresh"
export const USER: string = "/user/auth/me"

// chat
export const VELOCITY_CHAT: string = "/chatv1/chat"
export const VELOCITY_REPOSITORIES: string = "/chatv1/repositories"
export const VELOCITY_CHAT_WITH_ID: string = "/chatv1/repositories"
export const VELOCITY_CHAT_STREAM_VALIDATE: string = "/chatv1/chat/stream/validate"
export const VELOCITY_CHAT_STREAM: string = "/chatv1/chat/stream"
export const VELOCITY_API_PROVIDERS: string = "/chatv1/api-providers"
export const VELOCITY_API_PROVIDER: string = "/chatv1/api-provider"
export const VELOCITY_API_PROVIDER_KEY: string = "/chatv1/api-keys"
export const VELOCITY_API_PROVIDER_ROTATE: string = "/chatv1/api-key/rotate"
export const VELOCITY_API_PROVIDER_ADD_KEY: string = "/chatv1/api-key"
export const VELOCITY_API_PROVIDER_REVOKE_KEY: string = "/chatv1/api-keys"
export const VELOCITY_USER_API_PROVIDERS: string = "/chatv1/available/apis"