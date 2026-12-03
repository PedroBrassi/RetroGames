FROM node:24-bookworm-slim AS frontend
WORKDIR /src/retrogames.web
COPY retrogames.web/package.json retrogames.web/package-lock.json ./
RUN npm ci
COPY retrogames.web/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS backend
WORKDIR /src
COPY . .
RUN dotnet publish RetroGames.WebApi/RetroGames.WebApi.csproj \
    -c Release -o /out

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=backend /out/ ./
COPY --from=frontend /src/retrogames.web/dist/ ./wwwroot/
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "RetroGames.WebApi.dll"]