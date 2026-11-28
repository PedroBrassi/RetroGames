namespace RetroGames.WebApi.ApiModels;

public sealed record UsuarioLogadoResponseApiModel(
    int Id,
    string Nome,
    string Email,
    string Perfil);
