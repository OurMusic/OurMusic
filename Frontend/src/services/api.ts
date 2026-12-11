import axios, { AxiosError } from "axios";
import type { AuthSession } from "../types/api";

export const SESSION_STORAGE_KEY = "ourmusic:session";
export const UNAUTHORIZED_EVENT = "ourmusic:unauthorized";

interface ValidationProblem {
    title?: string;
    detail?: string;
    errors?: Record<string, string[]>;
}

export class ApiError extends Error {
    status?: number;
    validationErrors?: Record<string, string[]>;

    constructor(
        message: string,
        status?: number,
        validationErrors?: Record<string, string[]>,
    ) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.validationErrors = validationErrors;
    }
}

function readToken() {
    try {
        const value = localStorage.getItem(SESSION_STORAGE_KEY);
        if (!value) return null;
        return (JSON.parse(value) as AuthSession).token ?? null;
    } catch {
        return null;
    }
}

function errorMessage(error: AxiosError<unknown>) {
    if (error.code === "ECONNABORTED") {
        return "A API demorou para responder. Tente novamente.";
    }

    if (!error.response) {
        return "Não foi possível conectar à API. Verifique se o servidor está disponível.";
    }

    const data = error.response.data;

    if (typeof data === "string" && data.trim()) return data;

    if (data && typeof data === "object") {
        const problem = data as ValidationProblem;
        if (problem.detail) return problem.detail;
        if (problem.errors) {
            const primeiro = Object.values(problem.errors).flat()[0];
            if (primeiro) return primeiro;
        }
        if (problem.title) return problem.title;
    }

    return `A solicitação falhou com status ${error.response.status}.`;
}

const URL_API_HTTPS = "https://localhost:7134/api/";
const URL_API_HTTP = "http://localhost:5277/api/";
const URL_API_CONFIGURADA = import.meta.env.VITE_API_URL;

export const axiosInstance = axios.create({
    baseURL: URL_API_CONFIGURADA || URL_API_HTTPS,
    timeout: 15000,
    headers: {
        Accept: "application/json",
    },
});

axiosInstance.interceptors.request.use((config) => {
    const token = readToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

axiosInstance.interceptors.response.use(
    (response) => response,
    async (motivo: AxiosError<unknown>) => {
        const configOriginal = motivo.config as
            | (NonNullable<typeof motivo.config> & { _tentouFallbackLocal?: boolean })
            | undefined;

        if (
            !URL_API_CONFIGURADA &&
            !motivo.response &&
            motivo.code !== "ECONNABORTED" &&
            configOriginal &&
            !configOriginal._tentouFallbackLocal
        ) {
            configOriginal._tentouFallbackLocal = true;
            const baseAtual = configOriginal.baseURL || axiosInstance.defaults.baseURL;
            const novaBase =
                baseAtual === URL_API_HTTPS ? URL_API_HTTP : URL_API_HTTPS;
            axiosInstance.defaults.baseURL = novaBase;
            configOriginal.baseURL = novaBase;
            return axiosInstance.request(configOriginal);
        }

        const status = motivo.response?.status;
        const data = motivo.response?.data as ValidationProblem | undefined;

        if (status === 401 && readToken()) {
            localStorage.removeItem(SESSION_STORAGE_KEY);
            window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
        }

        return Promise.reject(new ApiError(errorMessage(motivo), status, data?.errors));
    },
);

export function getApiErrorMessage(error: unknown) {
    return error instanceof ApiError
        ? error.message
        : "Ocorreu um erro inesperado. Tente novamente.";
}
