using LearningEnglish.Core.DTOs;
using LearningEnglish.Core.Entities;
using LearningEnglish.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LearningEnglish.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProgressController : ControllerBase
{
    private const string DefaultProfile = "default";
    private readonly AppDbContext _db;

    public ProgressController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<ProgressResponseDto>> GetProgress(CancellationToken ct)
    {
        var stats = await _db.UserProfileStats
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.ProfileKey == DefaultProfile, ct);

        var wordStates = await _db.UserWordProgresses
            .AsNoTracking()
            .ToListAsync(ct);

        var mastered = wordStates.Where(w => w.IsMastered).Select(w => w.WordId).ToList();
        var weak = wordStates.Where(w => w.IsWeak).Select(w => w.WordId).ToList();

        return Ok(new ProgressResponseDto(
            stats?.BestToeicScore ?? 0,
            stats?.Grade11Score ?? 0,
            mastered,
            weak
        ));
    }

    [HttpPost("round-result")]
    public async Task<ActionResult<ProgressResponseDto>> SubmitRoundResult(
        [FromBody] SubmitRoundResultDto dto,
        CancellationToken ct)
    {
        var now = DateTime.UtcNow;

        var stats = await _db.UserProfileStats
            .FirstOrDefaultAsync(p => p.ProfileKey == DefaultProfile, ct);

        if (stats is null)
        {
            stats = new UserProfileStat
            {
                ProfileKey = DefaultProfile,
                BestToeicScore = dto.Score,
                Grade11Score = 0,
                UpdatedAtUtc = now
            };
            await _db.UserProfileStats.AddAsync(stats, ct);
        }
        else if (dto.Score > stats.BestToeicScore)
        {
            stats.BestToeicScore = dto.Score;
            stats.UpdatedAtUtc = now;
        }

        var allWordIds = dto.MasteredWordIds
            .Concat(dto.MistakeWordIds)
            .Distinct()
            .ToList();

        var existing = await _db.UserWordProgresses
            .Where(w => allWordIds.Contains(w.WordId))
            .ToDictionaryAsync(w => w.WordId, ct);

        foreach (var wordId in dto.MasteredWordIds)
        {
            if (!existing.TryGetValue(wordId, out var entry))
            {
                entry = new UserWordProgress { WordId = wordId };
                existing[wordId] = entry;
                await _db.UserWordProgresses.AddAsync(entry, ct);
            }
            entry.IsMastered = true;
            entry.IsWeak = false;
            entry.UpdatedAtUtc = now;
        }

        foreach (var wordId in dto.MistakeWordIds)
        {
            if (!existing.TryGetValue(wordId, out var entry))
            {
                entry = new UserWordProgress { WordId = wordId };
                existing[wordId] = entry;
                await _db.UserWordProgresses.AddAsync(entry, ct);
            }
            entry.IsWeak = true;
            entry.UpdatedAtUtc = now;
        }

        await _db.GameSessions.AddAsync(new GameSession
        {
            GameMode = dto.GameMode,
            Score = dto.Score,
            AccuracyPercent = dto.AccuracyPercent,
            MaxCombo = dto.MaxCombo,
            DurationSeconds = dto.DurationSeconds,
            CompletedAtUtc = now
        }, ct);

        await _db.SaveChangesAsync(ct);

        return await GetProgress(ct);
    }

    [HttpPost("grade11-score")]
    public async Task<ActionResult<ProgressResponseDto>> AddGrade11Score(
        [FromBody] AddGrade11ScoreDto dto,
        CancellationToken ct)
    {
        var stats = await _db.UserProfileStats
            .FirstOrDefaultAsync(p => p.ProfileKey == DefaultProfile, ct);

        if (stats is null)
        {
            stats = new UserProfileStat
            {
                ProfileKey = DefaultProfile,
                BestToeicScore = 0,
                Grade11Score = Math.Max(0, dto.Points),
                UpdatedAtUtc = DateTime.UtcNow
            };
            await _db.UserProfileStats.AddAsync(stats, ct);
        }
        else
        {
            stats.Grade11Score += Math.Max(0, dto.Points);
            stats.UpdatedAtUtc = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync(ct);
        return await GetProgress(ct);
    }
}
