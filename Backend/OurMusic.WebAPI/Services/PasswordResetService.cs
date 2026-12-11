using System.Collections.Concurrent;
using System.Security.Cryptography;
using System.Text;

namespace OurMusic.WebAPI.Services;

/// <summary>
/// Controle em memória de códigos temporários para redefinição de senha.
/// Códigos expiram em 10 minutos, possuem uso único e limite de tentativas.
/// </summary>
public class PasswordResetService : IPasswordResetService
{
    private const int MaximoTentativas = 5;
    private readonly ConcurrentDictionary<string, EntradaCodigo> _codigos = new();
    private readonly object _lock = new();

    public int MinutosExpiracao => 10;

    private sealed class EntradaCodigo
    {
        public required string Codigo { get; init; }
        public required DateTime ExpiracaoUtc { get; init; }
        public int Tentativas { get; set; }
    }

    public string GerarCodigo(string email)
    {
        var agora = DateTime.UtcNow;
        foreach (var item in _codigos.Where(c => c.Value.ExpiracaoUtc <= agora))
            _codigos.TryRemove(item.Key, out _);

        var chave = NormalizarEmail(email);
        var codigo = RandomNumberGenerator.GetInt32(100000, 1000000).ToString("D6");

        _codigos[chave] = new EntradaCodigo
        {
            Codigo = codigo,
            ExpiracaoUtc = agora.AddMinutes(MinutosExpiracao),
            Tentativas = 0
        };

        return codigo;
    }

    public bool ValidarEConsumir(string email, string codigoInformado)
    {
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(codigoInformado))
            return false;

        var chave = NormalizarEmail(email);

        lock (_lock)
        {
            if (!_codigos.TryGetValue(chave, out var entrada))
                return false;

            if (entrada.ExpiracaoUtc <= DateTime.UtcNow)
            {
                _codigos.TryRemove(chave, out _);
                return false;
            }

            var bytesEsperados = Encoding.UTF8.GetBytes(entrada.Codigo);
            var bytesInformados = Encoding.UTF8.GetBytes(codigoInformado.Trim());
            var valido = bytesEsperados.Length == bytesInformados.Length
                && CryptographicOperations.FixedTimeEquals(bytesEsperados, bytesInformados);

            if (valido)
            {
                _codigos.TryRemove(chave, out _);
                return true;
            }

            entrada.Tentativas++;
            if (entrada.Tentativas >= MaximoTentativas)
                _codigos.TryRemove(chave, out _);

            return false;
        }
    }

    private static string NormalizarEmail(string email) => email.Trim().ToLowerInvariant();
}
