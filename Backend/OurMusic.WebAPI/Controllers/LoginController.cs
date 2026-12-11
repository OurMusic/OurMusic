using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using OurMusic.WebAPI.DTO;
using OurMusic.WebAPI.Interfaces;
using OurMusic.WebAPI.Services;
using OurMusic.WebAPI.Utils;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace OurMusic.WebAPI.Controllers;

[Route("api/[controller]")]
[ApiController]
public class LoginController : ControllerBase
{
    private readonly IUsuarioRepository _usuarioRepository;
    private readonly JwtSettings _jwtSettings;
    private readonly ITokenRevocationService _tokenRevocation;
    private readonly IPasswordResetService _passwordReset;
    private readonly IWebHostEnvironment _env;

    public LoginController(
        IUsuarioRepository usuarioRepository,
        JwtSettings jwtSettings,
        ITokenRevocationService tokenRevocation,
        IPasswordResetService passwordReset,
        IWebHostEnvironment env)
    {
        _usuarioRepository = usuarioRepository;
        _jwtSettings = jwtSettings;
        _tokenRevocation = tokenRevocation;
        _passwordReset = passwordReset;
        _env = env;
    }

    /// <summary>
    /// RF01 - Autentica o usuário por e-mail e senha e devolve o token JWT.
    /// Usuários desativados não acessam o sistema (RN04).
    /// </summary>
    [HttpPost]
    [AllowAnonymous]
    public async Task<IActionResult> Entrar([FromBody] LoginDTO dto)
    {
        var usuario = await _usuarioRepository.BuscarPorEmailESenha(dto.Email.Trim(), dto.Senha);
        if (usuario is null) return Unauthorized("E-mail ou senha inválidos.");
        if (!usuario.Ativo) return Unauthorized("Usuário desativado. Procure um administrador.");

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, usuario.IdUsuario.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, usuario.Email),
            new Claim(ClaimTypes.Role, usuario.TipoUsuario),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var expiracao = DateTime.UtcNow.AddMinutes(_jwtSettings.ExpirationMinutes);
        var chave = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwtSettings.Key));

        var token = new JwtSecurityToken(
            issuer: _jwtSettings.Issuer,
            audience: _jwtSettings.Audience,
            claims: claims,
            expires: expiracao,
            signingCredentials: new SigningCredentials(chave, SecurityAlgorithms.HmacSha256)
            );

        return Ok(new
        {
            token = new JwtSecurityTokenHandler().WriteToken(token),
            expiracaoUtc = expiracao,
            usuario = UsuarioRespostaDTO.Converter(usuario)
        });
    }

    /// <summary>
    /// RF02 - Encerra a sessão: o token atual deixa de ser aceito.
    /// </summary>
    [HttpPost("Sair")]
    [Authorize]
    public IActionResult Sair()
    {
        var jti = User.FindFirstValue(JwtRegisteredClaimNames.Jti);
        var expTexto = User.FindFirstValue(JwtRegisteredClaimNames.Exp);

        if (!string.IsNullOrEmpty(jti) && long.TryParse(expTexto, out var exp))
            _tokenRevocation.Revogar(jti, DateTimeOffset.FromUnixTimeSeconds(exp).UtcDateTime);

        return NoContent();
    }

    /// <summary>
    /// Gera um código temporário de 6 dígitos para redefinição de senha de conta ativa.
    /// </summary>
    [HttpPost("SolicitarRedefinicao")]
    [AllowAnonymous]
    public async Task<IActionResult> SolicitarRedefinicao([FromBody] SolicitarRedefinicaoSenhaDTO dto)
    {
        var email = dto.Email.Trim();
        var usuario = await _usuarioRepository.BuscarPorEmail(email);

        if (usuario is null)
            return NotFound("Nenhuma conta encontrada para este e-mail.");

        if (!usuario.Ativo)
            return Unauthorized("Usuário desativado. Procure um administrador.");

        var codigo = _passwordReset.GerarCodigo(usuario.Email);

        return Ok(new
        {
            mensagem = "Código de verificação gerado com sucesso.",
            expiraEmMinutos = _passwordReset.MinutosExpiracao,
            codigoDesenvolvimento = _env.IsDevelopment() ? codigo : null
        });
    }

    /// <summary>
    /// Valida o código temporário e atualiza a senha do usuário com hash BCrypt.
    /// </summary>
    [HttpPost("RedefinirSenha")]
    [AllowAnonymous]
    public async Task<IActionResult> RedefinirSenha([FromBody] ConfirmarRedefinicaoSenhaDTO dto)
    {
        var email = dto.Email.Trim();
        var usuario = await _usuarioRepository.BuscarPorEmail(email);

        if (usuario is null)
            return NotFound("Nenhuma conta encontrada para este e-mail.");

        if (!usuario.Ativo)
            return Unauthorized("Usuário desativado. Procure um administrador.");

        if (!_passwordReset.ValidarEConsumir(usuario.Email, dto.Codigo))
            return BadRequest("Código de verificação inválido ou expirado. Solicite um novo código.");

        await _usuarioRepository.AtualizarSenha(usuario.IdUsuario, dto.NovaSenha);

        return Ok(new
        {
            mensagem = "Senha redefinida com sucesso."
        });
    }
}
