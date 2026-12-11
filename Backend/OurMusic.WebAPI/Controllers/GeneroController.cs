using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using OurMusic.WebAPI.DTO;
using OurMusic.WebAPI.Interfaces;
using OurMusic.WebAPI.Models;
using OurMusic.WebAPI.Services;

namespace OurMusic.WebAPI.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class GeneroController : ControllerBase
{
    private readonly IGeneroRepository _generoRepository;
    private readonly IImageService _imageService;

    public GeneroController(IGeneroRepository generoRepository, IImageService imageService)
    {
        _generoRepository = generoRepository;
        _imageService = imageService;
    }

    /// <summary>
    /// Lista todos os gêneros em ordem de nome (acesso público).
    /// </summary>
    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> Listar() =>
        Ok((await _generoRepository.Listar()).Select(GeneroRespostaDTO.Converter));

    [HttpGet("{id:int}")]
    [AllowAnonymous]
    public async Task<IActionResult> BuscarPorId(int id)
    {
        var genero = await _generoRepository.BuscarPorId(id);
        return genero is null ? NotFound("Gênero não encontrado.") : Ok(GeneroRespostaDTO.Converter(genero));
    }

    /// <summary>
    /// RF11 - Cadastra um gênero (somente administrador). Nomes duplicados não são permitidos (RN11).
    /// </summary>
    [HttpPost]
    [Authorize(Roles = "Admin")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(11 * 1024 * 1024)]
    public async Task<IActionResult> Cadastrar([FromForm] GeneroDTO dto)
    {
        if (dto.ArquivoImagem is not null && !_imageService.IsConfigured)
            return Problem("Configure as credenciais do Cloudinary para enviar imagens.", statusCode: 503);

        string? novaUrl = null;
        try
        {
            if (dto.ArquivoImagem is not null)
                novaUrl = await _imageService.UploadImageAsync(dto.ArquivoImagem, ImageFolder.Generos);
        }
        catch (ArgumentException erro) { return BadRequest(erro.Message); }
        catch (HttpRequestException erro) { return Problem($"Falha ao enviar a capa do gênero ao Cloudinary: {erro.Message}", statusCode: 502); }

        var imagem = string.IsNullOrWhiteSpace(dto.ImagemCapa) ? null : dto.ImagemCapa.Trim();
        var genero = new Genero { Nome = dto.Nome.Trim(), ImagemCapa = novaUrl ?? imagem };

        try
        {
            await _generoRepository.Cadastrar(genero);
        }
        catch (DbUpdateException erro)
            when (erro.GetBaseException() is SqlException { Number: 2601 or 2627 })
        {
            if (novaUrl is not null) await _imageService.DeleteImageAsync(novaUrl);
            return Conflict("Já existe um gênero com esse nome.");
        }
        catch
        {
            if (novaUrl is not null) await _imageService.DeleteImageAsync(novaUrl);
            throw;
        }

        return CreatedAtAction(nameof(BuscarPorId), new { id = genero.IdGenero }, GeneroRespostaDTO.Converter(genero));
    }

    /// <summary>
    /// RF11 - Edita um gênero (somente administrador).
    /// </summary>
    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(11 * 1024 * 1024)]
    public async Task<IActionResult> Atualizar(int id, [FromForm] GeneroDTO dto)
    {
        var atual = await _generoRepository.BuscarPorId(id);
        if (atual is null) return NotFound("Gênero não encontrado.");

        if (dto.ArquivoImagem is not null && !_imageService.IsConfigured)
            return Problem("Configure as credenciais do Cloudinary para enviar imagens.", statusCode: 503);

        string? novaUrl = null;
        try
        {
            if (dto.ArquivoImagem is not null)
                novaUrl = await _imageService.UploadImageAsync(dto.ArquivoImagem, ImageFolder.Generos);
        }
        catch (ArgumentException erro) { return BadRequest(erro.Message); }
        catch (HttpRequestException erro) { return Problem($"Falha ao enviar a capa do gênero ao Cloudinary: {erro.Message}", statusCode: 502); }

        var imagem = novaUrl ?? (dto.RemoverImagem
            ? null
            : (string.IsNullOrWhiteSpace(dto.ImagemCapa) ? atual.ImagemCapa : dto.ImagemCapa.Trim()));

        try
        {
            await _generoRepository.Atualizar(id, new Genero { Nome = dto.Nome.Trim(), ImagemCapa = imagem });
        }
        catch (DbUpdateException erro)
            when (erro.GetBaseException() is SqlException { Number: 2601 or 2627 })
        {
            if (novaUrl is not null) await _imageService.DeleteImageAsync(novaUrl);
            return Conflict("Já existe um gênero com esse nome.");
        }
        catch
        {
            if (novaUrl is not null) await _imageService.DeleteImageAsync(novaUrl);
            throw;
        }

        if (!string.IsNullOrWhiteSpace(atual.ImagemCapa) && atual.ImagemCapa != imagem)
            await _imageService.DeleteImageAsync(atual.ImagemCapa);

        return NoContent();
    }

    /// <summary>
    /// Exclui um gênero (somente administrador). Gêneros associados a músicas não podem ser excluídos (RN05).
    /// </summary>
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Excluir(int id)
    {
        var genero = await _generoRepository.BuscarPorId(id);
        if (genero is null) return NotFound("Gênero não encontrado.");

        try
        {
            await _generoRepository.Excluir(id);
        }
        catch (DbUpdateException erro)
            when (erro.GetBaseException() is SqlException { Number: 547 })
        {
            return Conflict("Não é possível excluir um gênero associado a músicas.");
        }

        if (!string.IsNullOrWhiteSpace(genero.ImagemCapa))
            await _imageService.DeleteImageAsync(genero.ImagemCapa);

        return NoContent();
    }
}
