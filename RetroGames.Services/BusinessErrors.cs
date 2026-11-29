using System.Net;

namespace RetroGames.Services;

public static class BusinessErrors
{
    public static BusinessError PlataformaNaoEncontrada { get; } =
        new(100, "Plataforma não encontrada.", HttpStatusCode.NotFound);

    public static BusinessError PlataformaNomeDuplicado { get; } =
        new(101, "Já existe uma plataforma com este nome.", HttpStatusCode.Conflict);

    public static BusinessError PlataformaPossuiJogos { get; } =
        new(102, "Não é possível excluir: existem jogos desta plataforma.", HttpStatusCode.Conflict);

    public static BusinessError JogoNaoEncontrado { get; } =
        new(103, "Jogo não encontrado.", HttpStatusCode.NotFound);

    public static BusinessError CondicaoNaoEncontrada { get; } =
        new(104, "A condição informada não existe.", HttpStatusCode.NotFound);

    public static BusinessError GeneroNaoEncontrado { get; } =
        new(105, "Um ou mais gêneros informados não existem.", HttpStatusCode.NotFound);

    public static BusinessError EMAIL_JA_CADASTRADO { get; } =
        new(106, "Já existe uma conta com este e-mail.", HttpStatusCode.Conflict);

    public static BusinessError GENERO_NOME_DUPLICADO { get; } =
        new(107, "Já existe um gênero com este nome.", HttpStatusCode.Conflict);

    public static BusinessError GENERO_POSSUI_JOGOS { get; } =
        new(108, "Não é possível excluir: existem jogos com este gênero.", HttpStatusCode.Conflict);

    public static BusinessError PEDIDO_NAO_ENCONTRADO { get; } =
        new(109, "Pedido não encontrado.", HttpStatusCode.NotFound);

    public static BusinessError JOGO_INDISPONIVEL { get; } =
        new(110, "Um ou mais jogos não estão disponíveis para venda.", HttpStatusCode.BadRequest);

    public static BusinessError ESTOQUE_INSUFICIENTE { get; } =
        new(111, "Estoque insuficiente.", HttpStatusCode.Conflict);

    public static BusinessError SITUACAO_NAO_ENCONTRADA { get; } =
        new(112, "Situação de pedido não encontrada.", HttpStatusCode.NotFound);

    public static BusinessError PEDIDO_DE_OUTRO_USUARIO { get; } =
        new(113, "Você não tem acesso a este pedido.", HttpStatusCode.Forbidden);
}
