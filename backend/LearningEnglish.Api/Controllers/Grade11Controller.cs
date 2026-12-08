using System.Text.Json;
using LearningEnglish.Core.DTOs;
using LearningEnglish.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LearningEnglish.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class Grade11Controller : ControllerBase
{
    private readonly AppDbContext _db;

    public Grade11Controller(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet("units")]
    public async Task<ActionResult<List<G11UnitDto>>> GetUnits(CancellationToken ct)
    {
        var units = await _db.G11Units
            .AsNoTracking()
            .OrderBy(u => u.Key)
            .Select(u => new G11UnitDto(
                u.Key, u.Label, u.ShortName, u.ViTitle, u.Icon, u.GrammarLabel, u.Formula, u.Tip))
            .ToListAsync(ct);

        return Ok(units);
    }

    [HttpGet("vocab")]
    public async Task<ActionResult<List<G11VocabDto>>> GetVocab(
        [FromQuery] string? unit,
        [FromQuery] string? level,
        CancellationToken ct)
    {
        var query = _db.G11VocabItems.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(unit) && unit != "all")
        {
            query = query.Where(v => v.UnitKey == unit);
        }

        if (!string.IsNullOrWhiteSpace(level) && level != "all")
        {
            query = query.Where(v => v.Level == level);
        }

        var items = await query
            .OrderBy(v => v.Id)
            .Select(v => new G11VocabDto(
                v.Id, v.UnitKey, v.En, v.Phonetic, v.Pos, v.Vi, v.Level, v.Example, v.ExampleVi))
            .ToListAsync(ct);

        return Ok(items);
    }

    [HttpGet("scramble")]
    public async Task<ActionResult<List<G11ScrambleDto>>> GetScrambleSentences(
        [FromQuery] string? unit,
        [FromQuery] string? level,
        CancellationToken ct)
    {
        var query = _db.G11ScrambleSentences.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(unit) && unit != "all")
        {
            query = query.Where(s => s.UnitKey == unit);
        }

        if (!string.IsNullOrWhiteSpace(level) && level != "all")
        {
            query = query.Where(s => s.Level == level);
        }

        var rows = await query.OrderBy(s => s.Id).ToListAsync(ct);
        var result = rows.Select(s => new G11ScrambleDto(
            s.Id,
            s.UnitKey,
            s.Level,
            s.Vi,
            JsonSerializer.Deserialize<List<string>>(s.WordsJson) ?? new List<string>(),
            s.Explain
        )).ToList();

        return Ok(result);
    }

    [HttpGet("quiz")]
    public async Task<ActionResult<List<G11QuizDto>>> GetQuizItems(
        [FromQuery] string? unit,
        [FromQuery] string? level,
        CancellationToken ct)
    {
        var query = _db.G11QuizItems.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(unit) && unit != "all")
        {
            query = query.Where(q => q.UnitKey == unit);
        }

        if (!string.IsNullOrWhiteSpace(level) && level != "all")
        {
            query = query.Where(q => q.Level == level);
        }

        var rows = await query.OrderBy(q => q.Id).ToListAsync(ct);
        var result = rows.Select(q => new G11QuizDto(
            q.Id,
            q.UnitKey,
            q.Level,
            q.Sentence,
            JsonSerializer.Deserialize<List<string>>(q.OptionsJson) ?? new List<string>(),
            q.Answer,
            q.Explain
        )).ToList();

        return Ok(result);
    }
}
