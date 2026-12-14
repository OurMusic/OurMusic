import { axiosInstance } from "./api";
import type {
    Comentario,
    Genero,
    GeneroPayload,
    LoginPayload,
    LoginResponse,
    Musica,
    MusicaFiltroParams,
    MusicaPaginadaResponse,
    MusicaPayload,
    RedefinirSenhaPayload,
    SolicitarRedefinicaoPayload,
    SolicitarRedefinicaoResponse,
    Usuario,
    UsuarioAtualizacaoPayload,
    UsuarioPayload,
} from "../types/api";

function musicaFormData(payload: MusicaPayload) {
    const formData = new FormData();
    formData.append("Titulo", payload.titulo);
    formData.append("Artista", payload.artista);
    formData.append("DataLancamento", payload.dataLancamento);
    formData.append("Duracao", String(payload.duracao));

    if (payload.letra !== undefined && payload.letra !== null) {
        formData.append("Letra", payload.letra);
    }

    if (payload.comentario !== undefined && payload.comentario !== null) {
        formData.append("Comentario", payload.comentario);
    }

    if (payload.urlMusica && payload.urlMusica.trim()) {
        formData.append("UrlMusica", payload.urlMusica.trim());
    }

    if (payload.arquivoImagem) {
        formData.append("ArquivoImagem", payload.arquivoImagem);
    } else if (payload.removerImagem) {
        formData.append("RemoverImagem", "true");
    } else if (payload.imagemCapa && payload.imagemCapa.trim()) {
        formData.append("ImagemCapa", payload.imagemCapa.trim());
    }

    payload.idGeneros.forEach((idGenero) => {
        formData.append("IdGeneros", String(idGenero));
    });

    return formData;
}

function progressoUpload(onProgress?: (porcentagem: number) => void) {
    return {
        onUploadProgress: (progress: { loaded: number; total?: number }) => {
            if (progress.total && onProgress) {
                onProgress(Math.round((progress.loaded * 100) / progress.total));
            }
        },
    };
}

export const authService = {
    async login(payload: LoginPayload) {
        const { data } = await axiosInstance.post<LoginResponse>("Login", payload);
        return data;
    },

    async sair() {
        await axiosInstance.post("Login/Sair");
    },

    async solicitarRedefinicao(payload: SolicitarRedefinicaoPayload) {
        const { data } = await axiosInstance.post<SolicitarRedefinicaoResponse>(
            "Login/SolicitarRedefinicao",
            payload,
        );
        return data;
    },

    async redefinirSenha(payload: RedefinirSenhaPayload) {
        const { data } = await axiosInstance.post<{ mensagem: string }>(
            "Login/RedefinirSenha",
            payload,
        );
        return data;
    },
};

export const musicaService = {
    async listar(params: MusicaFiltroParams = {}) {
        const query: Record<string, string | number> = {
            pagina: params.pagina ?? 1,
            tamanhoPagina: params.tamanhoPagina ?? 10,
        };
        if (params.busca && params.busca.trim()) {
            query.busca = params.busca.trim();
        }
        if (params.idGenero) {
            query.idGenero = params.idGenero;
        }
        if (params.idUsuario) {
            query.idUsuario = params.idUsuario;
        }
        const { data } = await axiosInstance.get<MusicaPaginadaResponse>("Musica", {
            params: query,
        });
        return data;
    },

    async buscar(id: number | string) {
        const { data } = await axiosInstance.get<Musica>(`Musica/${id}`);
        return data;
    },

    async cadastrar(payload: MusicaPayload, onProgress?: (porcentagem: number) => void) {
        const { data } = await axiosInstance.post<Musica>(
            "Musica",
            musicaFormData(payload),
            progressoUpload(onProgress),
        );
        return data;
    },

    async atualizar(
        id: number | string,
        payload: MusicaPayload,
        onProgress?: (porcentagem: number) => void,
    ) {
        await axiosInstance.put(
            `Musica/${id}`,
            musicaFormData(payload),
            progressoUpload(onProgress),
        );
    },

    async excluir(id: number | string) {
        await axiosInstance.delete(`Musica/${id}`);
    },
};

function generoFormData(payload: GeneroPayload) {
    const formData = new FormData();
    formData.append("Nome", payload.nome);

    if (payload.arquivoImagem) {
        formData.append("ArquivoImagem", payload.arquivoImagem);
    } else if (payload.removerImagem) {
        formData.append("RemoverImagem", "true");
    } else if (payload.imagemCapa && payload.imagemCapa.trim()) {
        formData.append("ImagemCapa", payload.imagemCapa.trim());
    }

    return formData;
}

function usuarioFormData(payload: UsuarioPayload | UsuarioAtualizacaoPayload) {
    const formData = new FormData();
    formData.append("Nome", payload.nome);
    formData.append("Email", payload.email);

    if (payload.senha && payload.senha.trim()) {
        formData.append("Senha", payload.senha);
    }
    if (payload.tipoUsuario) {
        formData.append("TipoUsuario", payload.tipoUsuario);
    }
    if ("ativo" in payload && payload.ativo !== undefined) {
        formData.append("Ativo", String(payload.ativo));
    }

    if (payload.arquivoImagem) {
        formData.append("ArquivoImagem", payload.arquivoImagem);
    } else if ("removerImagem" in payload && payload.removerImagem) {
        formData.append("RemoverImagem", "true");
    } else if (payload.imagemPerfil && payload.imagemPerfil.trim()) {
        formData.append("ImagemPerfil", payload.imagemPerfil.trim());
    }

    return formData;
}

export const generoService = {
    async listar() {
        const { data } = await axiosInstance.get<Genero[]>("Genero");
        return data;
    },

    async buscar(id: number | string) {
        const { data } = await axiosInstance.get<Genero>(`Genero/${id}`);
        return data;
    },

    async cadastrar(payload: GeneroPayload, onProgress?: (porcentagem: number) => void) {
        const { data } = await axiosInstance.post<Genero>(
            "Genero",
            generoFormData(payload),
            progressoUpload(onProgress),
        );
        return data;
    },

    async atualizar(
        id: number | string,
        payload: GeneroPayload,
        onProgress?: (porcentagem: number) => void,
    ) {
        await axiosInstance.put(
            `Genero/${id}`,
            generoFormData(payload),
            progressoUpload(onProgress),
        );
    },

    async excluir(id: number | string) {
        await axiosInstance.delete(`Genero/${id}`);
    },
};

export const usuarioService = {
    async listar() {
        const { data } = await axiosInstance.get<Usuario[]>("Usuario");
        return data;
    },

    async buscar(id: number | string) {
        const { data } = await axiosInstance.get<Usuario>(`Usuario/${id}`);
        return data;
    },

    async cadastrar(payload: UsuarioPayload, onProgress?: (porcentagem: number) => void) {
        const { data } = await axiosInstance.post<Usuario>(
            "Usuario",
            usuarioFormData(payload),
            progressoUpload(onProgress),
        );
        return data;
    },

    async atualizar(
        id: number | string,
        payload: UsuarioAtualizacaoPayload,
        onProgress?: (porcentagem: number) => void,
    ) {
        await axiosInstance.put(
            `Usuario/${id}`,
            usuarioFormData(payload),
            progressoUpload(onProgress),
        );
    },

    async desativar(id: number | string) {
        await axiosInstance.delete(`Usuario/${id}`);
    },
};

export const comentarioService = {
    async listarPorMusica(idMusica: number | string) {
        const { data } = await axiosInstance.get<Comentario[]>(`Comentario/Musica/${idMusica}`);
        return data;
    },

    async cadastrar(idMusica: number, texto: string) {
        const { data } = await axiosInstance.post<Comentario>("Comentario", { idMusica, texto });
        return data;
    },

    async atualizar(idComentario: number, texto: string) {
        await axiosInstance.put(`Comentario/${idComentario}`, { texto });
    },
};
