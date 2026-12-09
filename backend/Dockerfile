# Stage 1: Build & Publish .NET 8 Web API
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copy solution and project files first for Docker layer caching
COPY LearningEnglish.sln ./
COPY LearningEnglish.Core/LearningEnglish.Core.csproj LearningEnglish.Core/
COPY LearningEnglish.Infrastructure/LearningEnglish.Infrastructure.csproj LearningEnglish.Infrastructure/
COPY LearningEnglish.Api/LearningEnglish.Api.csproj LearningEnglish.Api/

RUN dotnet restore LearningEnglish.Api/LearningEnglish.Api.csproj

# Copy the rest of the backend source code
COPY . ./

RUN dotnet publish LearningEnglish.Api/LearningEnglish.Api.csproj \
    -c Release \
    -o /app/publish \
    --no-restore

# Stage 2: Runtime image
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app

COPY --from=build /app/publish ./

# Render injects the PORT environment variable (default 10000); fallback to 8080 locally
ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080

ENTRYPOINT ["sh", "-c", "ASPNETCORE_URLS=http://+:${PORT:-8080} dotnet LearningEnglish.Api.dll"]
