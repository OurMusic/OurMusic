using System.ComponentModel.DataAnnotations;

namespace OurMusic.WebAPI.DTO;

public class GeneroDTO
{
    [Required(ErrorMessage = "O nome do gênero é obrigatório.")]
    [StringLength(50, ErrorMessage = "O nome do gênero deve ter no máximo 50 caracteres.")]
    public string Nome { get; set; } = string.Empty;

    /// <summary>URL externa da capa do gênero.</summary>
    public string? ImagemCapa { get; set; }

    /// <summary>Arquivo de imagem da capa do gênero (JPG, PNG, WEBP ou GIF, até 10 MB).</summary>
    public IFormFile? ArquivoImagem { get; set; }

    /// <summary>Quando true, remove a imagem atual do gênero.</summary>
    public bool RemoverImagem { get; set; }
}
