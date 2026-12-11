using OurMusic.WebAPI.Models;

namespace OurMusic.WebAPI.DTO;

public record UsuarioRespostaDTO(
    int IdUsuario,
    string Nome,
    string Email,
    string TipoUsuario,
    bool Ativo,
    string? ImagemPerfil)
{
    public static UsuarioRespostaDTO Converter(Usuario usuario) => new(
        usuario.IdUsuario,
        usuario.Nome,
        usuario.Email,
        usuario.TipoUsuario,
        usuario.Ativo,
        usuario.ImagemPerfil);
}
