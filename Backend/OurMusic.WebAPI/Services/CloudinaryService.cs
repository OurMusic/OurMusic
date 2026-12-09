using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using Microsoft.Extensions.Options;
using OurMusic.WebAPI.Utils;
using System.Text.RegularExpressions;

namespace OurMusic.WebAPI.Services;

public class CloudinaryService(
    IOptions<CloudinarySettings> options,
    ILogger<CloudinaryService> logger,
    IWebHostEnvironment env,
    IHttpContextAccessor httpContextAccessor) : IImageService
{
    private readonly CloudinarySettings _settings = options.Value;

    private Cloudinary Cliente => new(new Account(_settings.CloudName, _settings.ApiKey, _settings.ApiSecret));

    private bool CloudinaryConfigurado =>
        !string.IsNullOrWhiteSpace(_settings.CloudName)
        && !string.IsNullOrWhiteSpace(_settings.ApiKey)
        && !string.IsNullOrWhiteSpace(_settings.ApiSecret);

    public bool IsConfigured => true;

    public async Task<bool> DeleteImageAsync(string imageUrl)
    {
        if (!Uri.TryCreate(imageUrl, UriKind.Absolute, out var url))
            return false;

        if (CloudinaryConfigurado
            && url.Scheme == Uri.UriSchemeHttps
            && string.Equals(url.Host, "res.cloudinary.com", StringComparison.OrdinalIgnoreCase))
        {
            // Só remove imagens enviadas por esta API (pastas ourmusic/musicas|usuarios|generos, nome GUID).
            var match = Regex.Match(url.AbsolutePath,
                $@"^/(?i:{Regex.Escape(_settings.CloudName)})/image/upload/v[0-9]+/(ourmusic/(?:musicas|usuarios|generos)/[0-9a-fA-F]{{32}})\.[^/]+$");
            if (!match.Success) return false;

            var publicId = match.Groups[1].Value;

            try
            {
                return (await Cliente.DestroyAsync(
                    new DeletionParams(publicId) { Invalidate = true }
                    )).Result == "ok";
            }
            catch (Exception erro)
            {
                logger.LogWarning(erro, "Não foi possível remover a imagem {PublicId}.", publicId);
                return false;
            }
        }

        var localMatch = Regex.Match(url.AbsolutePath,
            @"^/uploads/(musicas|usuarios|generos)/([0-9a-fA-F]{32}\.(?:jpg|jpeg|png|webp|gif))$",
            RegexOptions.IgnoreCase);
        if (!localMatch.Success) return false;

        var caminhoLocal = Path.Combine(
            env.ContentRootPath,
            "wwwroot",
            "uploads",
            localMatch.Groups[1].Value.ToLowerInvariant(),
            localMatch.Groups[2].Value);

        if (!File.Exists(caminhoLocal)) return false;

        try
        {
            File.Delete(caminhoLocal);
            return true;
        }
        catch (Exception erro)
        {
            logger.LogWarning(erro, "Não foi possível remover a imagem local {Caminho}.", caminhoLocal);
            return false;
        }
    }

    public async Task<string> UploadImageAsync(IFormFile arquivo, ImageFolder pasta)
    {
        if (arquivo is null || arquivo.Length is <= 0 or > 10 * 1024 * 1024)
            throw new ArgumentException("A imagem deve ter entre 1 byte e 10 MB.", nameof(arquivo));

        var extensao = Path.GetExtension(arquivo.FileName).ToLowerInvariant();
        if (extensao is not (".jpg" or ".jpeg" or ".png" or ".webp" or ".gif"))
            throw new ArgumentException("Use JPG, PNG, WEBP ou GIF.", nameof(arquivo));

        var subpasta = pasta switch
        {
            ImageFolder.Musicas => "musicas",
            ImageFolder.Usuarios => "usuarios",
            ImageFolder.Generos => "generos",
            _ => throw new ArgumentOutOfRangeException(nameof(pasta))
        };
        var pastaCloud = $"ourmusic/{subpasta}";

        using var buffer = new MemoryStream();
        await arquivo.CopyToAsync(buffer);

        if (CloudinaryConfigurado)
        {
            try
            {
                buffer.Position = 0;
                var resultado = await Cliente.UploadAsync(new ImageUploadParams
                {
                    File = new FileDescription(arquivo.FileName, buffer),
                    Folder = pastaCloud,
                    PublicId = Guid.NewGuid().ToString("N"),
                    Overwrite = false
                });

                if (resultado.Error is null && resultado.SecureUrl is not null)
                    return resultado.SecureUrl.ToString();

                logger.LogWarning(
                    "Upload no Cloudinary indisponível ({Motivo}). Usando armazenamento local /uploads/{Subpasta}.",
                    resultado.Error?.Message ?? "erro desconhecido",
                    subpasta);
            }
            catch (Exception erro)
            {
                logger.LogWarning(
                    erro,
                    "Falha ao enviar ao Cloudinary; usando armazenamento local /uploads/{Subpasta}.",
                    subpasta);
            }
        }

        var nomeArquivo = $"{Guid.NewGuid():N}{extensao}";
        var dirDestino = Path.Combine(env.ContentRootPath, "wwwroot", "uploads", subpasta);
        Directory.CreateDirectory(dirDestino);
        await File.WriteAllBytesAsync(Path.Combine(dirDestino, nomeArquivo), buffer.ToArray());

        var req = httpContextAccessor.HttpContext?.Request;
        var baseUrl = req is not null ? $"{req.Scheme}://{req.Host}" : "http://localhost:5277";
        return $"{baseUrl}/uploads/{subpasta}/{nomeArquivo}";
    }
}
