namespace RetroGames.Repository;

public sealed class GeneroReferenciadoException(Exception causa)
    : Exception("O gênero possui jogos vinculados.", causa);
