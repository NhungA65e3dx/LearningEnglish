using LearningEnglish.Core.DTOs;
using LearningEnglish.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LearningEnglish.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ToeicController : ControllerBase
{
    private readonly AppDbContext _db;

    public ToeicController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet("topics")]
    public async Task<ActionResult<List<ToeicTopicDto>>> GetTopics(CancellationToken ct)
    {
        var topics = await _db.ToeicTopics
            .AsNoTracking()
            .OrderBy(t => t.Key)
            .Select(t => new ToeicTopicDto(t.Key, t.Label, t.Icon))
            .ToListAsync(ct);

        return Ok(topics);
    }

    [HttpGet("words")]
    public async Task<ActionResult<List<ToeicWordDto>>> GetWords(
        [FromQuery] string? topic,
        [FromQuery] string? level,
        [FromQuery] string? search,
        CancellationToken ct)
    {
        var query = _db.ToeicWords.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(topic) && topic != "all")
        {
            query = query.Where(w => w.TopicKey == topic);
        }

        if (!string.IsNullOrWhiteSpace(level) && level != "all")
        {
            query = query.Where(w => w.Level == level);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(w =>
                w.En.ToLower().Contains(term) ||
                w.Vi.ToLower().Contains(term) ||
                w.Example.ToLower().Contains(term));
        }

        var words = await query
            .OrderBy(w => w.Id)
            .Select(w => new ToeicWordDto(
                w.Id, w.En, w.Phonetic, w.Pos, w.Vi, w.TopicKey, w.Level, w.Example, w.ExampleVi))
            .ToListAsync(ct);

        return Ok(words);
    }
}
