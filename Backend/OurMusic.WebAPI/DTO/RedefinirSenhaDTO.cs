using System.ComponentModel.DataAnnotations;

namespace OurMusic.WebAPI.DTO;

public class SolicitarRedefinicaoSenhaDTO
{
    [Required(ErrorMessage = "O e-mail é obrigatório.")]
    [EmailAddress(ErrorMessage = "Informe um e-mail válido.")]
    public string Email { get; set; } = string.Empty;
}

public class ConfirmarRedefinicaoSenhaDTO
{
    [Required(ErrorMessage = "O e-mail é obrigatório.")]
    [EmailAddress(ErrorMessage = "Informe um e-mail válido.")]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "O código de verificação é obrigatório.")]
    [RegularExpression(@"^\d{6}$", ErrorMessage = "Informe o código de 6 dígitos.")]
    public string Codigo { get; set; } = string.Empty;

    [Required(ErrorMessage = "A nova senha é obrigatória.")]
    [MinLength(8, ErrorMessage = "A nova senha deve ter no mínimo 8 caracteres.")]
    public string NovaSenha { get; set; } = string.Empty;
}
