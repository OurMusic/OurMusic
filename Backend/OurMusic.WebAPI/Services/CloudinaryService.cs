using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using Microsoft.Extensions.Options;
using OurMusic.WebAPI.Utils;
using System.Text.RegularExpressions;

namespace OurMusic.WebAPI.Services;

public class CloudinaryService(
    IOptions<CloudinarySettings> options,
    ILogger<CloudinaryService> logger) : IImageService
{
    private readonly CloudinarySettings _settings = options.Value;

    private Cloudinary Cliente => new(new Account(
        _settings.CloudName.Trim(),
        _settings.ApiKey.Trim(),
        _settings.ApiSecret.Trim()));

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(_settings.CloudName)
        && !string.IsNullOrWhiteSpace(_settings.ApiKey)
        && !string.IsNullOrWhiteSpace(_settings.ApiSecret);

    public async Task<bool> DeleteImageAsync(string imageUrl)
    {
        if (!IsConfigured
            || !Uri.TryCreate(imageUrl, UriKind.Absolute, out var url)
            || url.Scheme != Uri.UriSchemeHttps
            || !string.Equals(url.Host, "res.cloudinary.com", StringComparison.OrdinalIgnoreCase))
            return false;

        // Só remove imagens enviadas por esta API (pastas ourmusic/musicas|usuarios|generos, nome GUID).
        var match = Regex.Match(url.AbsolutePath,
            $@"^/(?i:{Regex.Escape(_settings.CloudName.Trim())})/image/upload/v[0-9]+/(ourmusic/(?:musicas|usuarios|generos)/[0-9a-fA-F]{{32}})\.[^/]+$");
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

    public async Task<string> UploadImageAsync(IFormFile arquivo, ImageFolder pasta)
    {
        if (!IsConfigured)
            throw new InvalidOperationException("Configure as credenciais do Cloudinary");
        if (arquivo is null || arquivo.Length is <= 0 or > 10 * 1024 * 1024)
            throw new ArgumentException("A imagem deve ter entre 1 byte e 10 MB.", nameof(arquivo));

        var extensao = Path.GetExtension(arquivo.FileName).ToLowerInvariant();
        if (extensao is not (".jpg" or ".jpeg" or ".png" or ".webp" or ".gif"))
            throw new ArgumentException("Use JPG, PNG, WEBP ou GIF.", nameof(arquivo));

        var pastaCloud = pasta switch
        {
            ImageFolder.Musicas => "ourmusic/musicas",
            ImageFolder.Usuarios => "ourmusic/usuarios",
            ImageFolder.Generos => "ourmusic/generos",
            _ => throw new ArgumentOutOfRangeException(nameof(pasta))
        };

        using var buffer = new MemoryStream();
        await arquivo.CopyToAsync(buffer);
        buffer.Position = 0;

        ImageUploadResult resultado;

        try
        {
            resultado = await Cliente.UploadAsync(new ImageUploadParams
            {
                File = new FileDescription(arquivo.FileName, buffer),
                Folder = pastaCloud,
                PublicId = Guid.NewGuid().ToString("N"),
                Overwrite = false
            });
        }
        catch (Exception erro)
        {
            logger.LogError(erro, "Falha de comunicação ao enviar imagem para o Cloudinary ({Pasta}).", pastaCloud);
            throw new HttpRequestException("Falha ao comunicar com o Cloudinary.", erro);
        }

        if (resultado.Error is not null || resultado.SecureUrl is null)
        {
            logger.LogError(
                "Cloudinary recusou o upload ({Pasta}): {Erro}",
                pastaCloud,
                resultado.Error?.Message ?? "SecureUrl ausente");
            throw new HttpRequestException(
                resultado.Error?.Message ?? "O Cloudinary não conseguiu salvar a imagem.");
        }

        return resultado.SecureUrl.ToString();
    }
}
