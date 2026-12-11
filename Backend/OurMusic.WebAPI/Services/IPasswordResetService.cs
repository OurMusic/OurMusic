namespace OurMusic.WebAPI.Services;

public interface IPasswordResetService
{
    int MinutosExpiracao { get; }
    string GerarCodigo(string email);
    bool ValidarEConsumir(string email, string codigoInformado);
}
