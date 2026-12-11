using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using OurMusic.WebAPI.DTO;
using OurMusic.WebAPI.Interfaces;
using OurMusic.WebAPI.Models;
using OurMusic.WebAPI.Services;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace OurMusic.WebAPI.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class UsuarioController : ControllerBase
{
    private readonly IUsuarioRepository _usuarioRepository;
    private readonly IImageService _imageService;

    public UsuarioController(IUsuarioRepository usuarioRepository, IImageService imageService)
    {
        _usuarioRepository = usuarioRepository;
        _imageService = imageService;
    }

    /// <summary>
    /// RF12 - Lista os usuários cadastrados (somente administrador - RN03).
    /// </summary>
    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Listar()
    {
        var usuarios = await _usuarioRepository.Listar();
        return Ok(usuarios.Select(UsuarioRespostaDTO.Converter));
    }

    /// <summary>
    /// Consulta um usuário. Administradores consultam qualquer um; os demais, apenas o próprio perfil.
    /// </summary>
    [HttpGet("{id:int}")]
    public async Task<IActionResult> BuscarPorId(int id)
    {
        if (!PodeAcessar(id)) return Forbid();
        var usuario = await _usuarioRepository.BuscarPorId(id);
        return usuario is null ? NotFound("Usuário não encontrado.") : Ok(UsuarioRespostaDTO.Converter(usuario));
    }

    /// <summary>
    /// RF13 - Cadastra um novo usuário (somente administrador). Não existe cadastro público.
    /// </summary>
    [HttpPost]
    [Authorize(Roles = "Admin")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(11 * 1024 * 1024)]
    public async Task<IActionResult> Cadastrar([FromForm] UsuarioDTO dto)
    {
        if (dto.ArquivoImagem is not null && !_imageService.IsConfigured)
            return Problem("Configure as credenciais do Cloudinary para enviar imagens.", statusCode: 503);

        string? novaUrl = null;
        try
        {
            if (dto.ArquivoImagem is not null)
                novaUrl = await _imageService.UploadImageAsync(dto.ArquivoImagem, ImageFolder.Usuarios);
        }
        catch (ArgumentException erro) { return BadRequest(erro.Message); }
        catch (HttpRequestException erro) { return Problem($"Falha ao enviar a foto de perfil ao Cloudinary: {erro.Message}", statusCode: 502); }

        var imagem = string.IsNullOrWhiteSpace(dto.ImagemPerfil) ? null : dto.ImagemPerfil.Trim();

        var usuario = new Usuario
        {
            Nome = dto.Nome.Trim(),
            Email = dto.Email.Trim(),
            Senha = dto.Senha,
            TipoUsuario = dto.TipoUsuario,
            ImagemPerfil = novaUrl ?? imagem,
            Ativo = true
        };

        try
        {
            await _usuarioRepository.Cadastrar(usuario);
        }
        catch (DbUpdateException erro)
            when (erro.GetBaseException() is SqlException { Number: 2601 or 2627 })
        {
            if (novaUrl is not null) await _imageService.DeleteImageAsync(novaUrl);
            return Conflict("Já existe um usuário com esse e-mail.");
        }
        catch
        {
            if (novaUrl is not null) await _imageService.DeleteImageAsync(novaUrl);
            throw;
        }

        return CreatedAtAction(nameof(BuscarPorId), new { id = usuario.IdUsuario }, UsuarioRespostaDTO.Converter(usuario));
    }

    /// <summary>
    /// RF07/RF14 - Edita um usuário. O usuário comum edita somente o próprio perfil (RN09);
    /// apenas administradores alteram TipoUsuario e Ativo.
    /// </summary>
    [HttpPut("{id:int}")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(11 * 1024 * 1024)]
    public async Task<IActionResult> Atualizar(int id, [FromForm] UsuarioAtualizacaoDTO dto)
    {
        if (!PodeAcessar(id)) return Forbid();
        var atual = await _usuarioRepository.BuscarPorId(id);
        if (atual is null) return NotFound("Usuário não encontrado.");

        var tipoUsuario = dto.TipoUsuario ?? atual.TipoUsuario;
        var ativo = dto.Ativo ?? atual.Ativo;

        if (!User.IsInRole("Admin") && (tipoUsuario != atual.TipoUsuario || ativo != atual.Ativo))
            return Forbid();

        if (id == UsuarioLogadoId() && (tipoUsuario != atual.TipoUsuario || !ativo))
            return BadRequest("Você não pode alterar o próprio perfil de acesso nem desativar a própria conta.");

        if (dto.ArquivoImagem is not null && !_imageService.IsConfigured)
            return Problem("Configure as credenciais do Cloudinary para enviar imagens.", statusCode: 503);

        string? novaUrl = null;
        try
        {
            if (dto.ArquivoImagem is not null)
                novaUrl = await _imageService.UploadImageAsync(dto.ArquivoImagem, ImageFolder.Usuarios);
        }
        catch (ArgumentException erro) { return BadRequest(erro.Message); }
        catch (HttpRequestException erro) { return Problem($"Falha ao enviar a foto de perfil ao Cloudinary: {erro.Message}", statusCode: 502); }

        var imagem = novaUrl ?? (dto.RemoverImagem
            ? null
            : (string.IsNullOrWhiteSpace(dto.ImagemPerfil) ? atual.ImagemPerfil : dto.ImagemPerfil.Trim()));

        try
        {
            await _usuarioRepository.Atualizar(id, new Usuario
            {
                Nome = dto.Nome.Trim(),
                Email = dto.Email.Trim(),
                Senha = dto.Senha ?? string.Empty,
                TipoUsuario = tipoUsuario,
                ImagemPerfil = imagem,
                Ativo = ativo
            });
        }
        catch (DbUpdateException erro)
            when (erro.GetBaseException() is SqlException { Number: 2601 or 2627 })
        {
            if (novaUrl is not null) await _imageService.DeleteImageAsync(novaUrl);
            return Conflict("Já existe um usuário com esse e-mail.");
        }
        catch
        {
            if (novaUrl is not null) await _imageService.DeleteImageAsync(novaUrl);
            throw;
        }

        if (!string.IsNullOrWhiteSpace(atual.ImagemPerfil) && atual.ImagemPerfil != imagem)
            await _imageService.DeleteImageAsync(atual.ImagemPerfil);

        return NoContent();
    }

    /// <summary>
    /// RF15 - Desativa um usuário (somente administrador). A exclusão é lógica: o registro é mantido
    /// com Ativo = false e o usuário deixa de acessar o sistema (RN04).
    /// </summary>
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Desativar(int id)
    {
        if (id == UsuarioLogadoId())
            return BadRequest("Você não pode desativar a própria conta.");

        if (await _usuarioRepository.BuscarPorId(id) is null) return NotFound("Usuário não encontrado.");

        await _usuarioRepository.Desativar(id);
        return NoContent();
    }

    private int? UsuarioLogadoId() =>
        int.TryParse(User.FindFirstValue(JwtRegisteredClaimNames.Sub), out var usuarioId) ? usuarioId : null;

    private bool PodeAcessar(int id) => User.IsInRole("Admin") || UsuarioLogadoId() == id;
}
