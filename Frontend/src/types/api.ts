export type TipoUsuario = "Admin" | "Usuario";

export interface Genero {
    idGenero: number;
    nome: string;
    imagemCapa?: string | null;
}

export interface GeneroPayload {
    nome: string;
    imagemCapa?: string | null;
    arquivoImagem?: File | null;
    removerImagem?: boolean;
}

export interface Usuario {
    idUsuario: number;
    nome: string;
    email: string;
    tipoUsuario: TipoUsuario;
    ativo: boolean;
    imagemPerfil?: string | null;
}

export interface UsuarioPayload {
    nome: string;
    email: string;
    senha: string;
    tipoUsuario: TipoUsuario;
    imagemPerfil?: string | null;
    arquivoImagem?: File | null;
}

export interface UsuarioAtualizacaoPayload {
    nome: string;
    email: string;
    senha?: string;
    tipoUsuario?: TipoUsuario;
    ativo?: boolean;
    imagemPerfil?: string | null;
    arquivoImagem?: File | null;
    removerImagem?: boolean;
}

export interface MusicaResumo {
    idMusica: number;
    titulo: string;
    artista: string;
    dataLancamento: string;
    duracao: number;
    imagemCapa?: string | null;
    urlMusica?: string | null;
    idUsuario?: number;
    generos: Genero[];
}

export interface Musica extends MusicaResumo {
    letra?: string | null;
    comentario?: string | null;
    comentarios?: Comentario[];
}

export interface MusicaPaginadaResponse {
    items: MusicaResumo[];
    total: number;
    pagina: number;
    tamanhoPagina: number;
}

export interface MusicaFiltroParams {
    pagina?: number;
    tamanhoPagina?: number;
    busca?: string;
    idGenero?: number | null;
    idUsuario?: number | null;
}

export interface MusicaPayload {
    titulo: string;
    artista: string;
    letra?: string | null;
    dataLancamento: string;
    duracao: number;
    comentario?: string | null;
    urlMusica?: string | null;
    imagemCapa?: string | null;
    arquivoImagem?: File | null;
    removerImagem?: boolean;
    idGeneros: number[];
}

export interface LoginPayload {
    email: string;
    senha: string;
}

export interface SolicitarRedefinicaoPayload {
    email: string;
}

export interface SolicitarRedefinicaoResponse {
    mensagem: string;
    expiraEmMinutos: number;
    codigoDesenvolvimento?: string | null;
}

export interface RedefinirSenhaPayload {
    email: string;
    codigo: string;
    novaSenha: string;
}

export interface LoginResponse {
    token: string;
    expiracaoUtc: string;
    usuario: Usuario;
}

export interface AuthSession extends LoginResponse {
    usuario: Usuario;
}

export interface Comentario {
    idComentario: number;
    texto: string;
    dataComentario: string;
    idMusica: number;
    idUsuario: number;
    nomeUsuario?: string | null;
    imagemPerfilUsuario?: string | null;
}
