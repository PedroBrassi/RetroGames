using RetroGames.WebApi.Configuration;
using RetroGames.WebApi.Middlewares;
using FluentValidation;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.HttpOverrides;
using RetroGames.WebApi.Filters;
using RetroGames.Services;
using RetroGames.WebApi.Services;

DotNetEnv.Env.TraversePath().Load();

var builder = WebApplication.CreateBuilder(args);

var usarProxyRailway = builder.Configuration.GetValue<bool>("Railway:UsarProxy");
if (usarProxyRailway)
{
    builder.Services.Configure<ForwardedHeadersOptions>(options =>
    {
        options.ForwardedHeaders = ForwardedHeaders.XForwardedProto;
        options.KnownIPNetworks.Clear();
        options.KnownProxies.Clear();
    });
}

var connectionString = builder.Configuration.GetConnectionString("Default");
if (string.IsNullOrWhiteSpace(connectionString))
{
    throw new InvalidOperationException(
        "Configure ConnectionStrings__Default no arquivo .env da raiz do repositório.");
}

builder.Services.AddRepositorios(connectionString);
builder.Services.AddServicosDeNegocio();
builder.Services.AddAutenticacao(builder.Environment);
builder.Services.AddAutorizacao();
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<IUsuarioAtualService, UsuarioAtualService>();
builder.Services.AddValidatorsFromAssemblyContaining<Program>();

builder.Services
    .AddControllersWithViews(opcoes =>
    {
        opcoes.Filters.Add(new AutoValidateAntiforgeryTokenAttribute());
        opcoes.Filters.Add<RespostaAntiforgeryFilter>();
        opcoes.Filters.Add<FluentValidationFilter>();
    })
    .ConfigureApiBehaviorOptions(opcoes =>
    {
        opcoes.InvalidModelStateResponseFactory = contexto =>
            FluentValidationFilter.CriarResposta(
                contexto.ModelState.SelectMany(campo =>
                    campo.Value!.Errors.Select(erro => (
                        Campo: campo.Key,
                        Mensagem: erro.Exception is null &&
                                  !string.IsNullOrWhiteSpace(erro.ErrorMessage)
                            ? erro.ErrorMessage
                            : "Valor inválido."))));
    });
builder.Services.AddAntiforgery(opcoes =>
{
    opcoes.HeaderName = "X-CSRF-TOKEN";
    opcoes.Cookie.SameSite = SameSiteMode.Strict;
    opcoes.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
        ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
});
builder.Services.AddOpenApi();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddProblemDetails();

var app = builder.Build();

if (usarProxyRailway)
{
    app.UseForwardedHeaders();
}

await using (var escopo = app.Services.CreateAsyncScope())
{
    var autenticacao = escopo.ServiceProvider
        .GetRequiredService<IAutenticacaoService>();

    await autenticacao.GarantirAdministradorInicialAsync(
        app.Configuration["AdminInicial:Email"],
        app.Configuration["AdminInicial:Senha"]);
}

app.UseExceptionHandler();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().AllowAnonymous();
    app.UseSwaggerUI(opcoes =>
    {
        opcoes.SwaggerEndpoint("/openapi/v1.json", "RetroGames v1");
    });
}

app.UseStaticFiles();

app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.MapFallback("/api/{**path}", () => Results.NotFound())
    .AllowAnonymous();

app.MapFallbackToFile("index.html")
    .AllowAnonymous();

app.Run();