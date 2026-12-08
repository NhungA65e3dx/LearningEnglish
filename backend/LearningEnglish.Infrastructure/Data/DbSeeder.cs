using System.Text.Json;
using LearningEnglish.Core.Entities;
using Microsoft.EntityFrameworkCore;

namespace LearningEnglish.Infrastructure.Data;

public static class DbSeeder
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public static async Task SeedAsync(AppDbContext db, string seedDirectory)
    {
        if (!await db.ToeicTopics.AnyAsync())
        {
            var topicsJson = await File.ReadAllTextAsync(Path.Combine(seedDirectory, "toeic-topics.json"));
            var topicsDict = JsonSerializer.Deserialize<Dictionary<string, SeedTopic>>(topicsJson, JsonOptions) ?? new();
            var topics = topicsDict.Select(kv => new ToeicTopic
            {
                Key = kv.Key,
                Label = kv.Value.Label,
                Icon = kv.Value.Icon
            });
            await db.ToeicTopics.AddRangeAsync(topics);
            await db.SaveChangesAsync();
        }

        if (!await db.ToeicWords.AnyAsync())
        {
            var wordsJson = await File.ReadAllTextAsync(Path.Combine(seedDirectory, "toeic-vocab.json"));
            var words = JsonSerializer.Deserialize<List<SeedToeicWord>>(wordsJson, JsonOptions) ?? new();
            await db.ToeicWords.AddRangeAsync(words.Select(w => new ToeicWord
            {
                Id = w.Id,
                En = w.En,
                Phonetic = w.Phonetic,
                Pos = w.Pos,
                Vi = w.Vi,
                TopicKey = w.Topic,
                Level = w.Level,
                Example = w.Example,
                ExampleVi = w.ExampleVi
            }));
            await db.SaveChangesAsync();
        }

        if (!await db.G11Units.AnyAsync())
        {
            var unitsJson = await File.ReadAllTextAsync(Path.Combine(seedDirectory, "g11-units.json"));
            var unitsDict = JsonSerializer.Deserialize<Dictionary<string, SeedG11Unit>>(unitsJson, JsonOptions) ?? new();
            await db.G11Units.AddRangeAsync(unitsDict.Select(kv => new G11Unit
            {
                Key = kv.Key,
                Label = kv.Value.Label,
                ShortName = kv.Value.Short,
                ViTitle = kv.Value.ViTitle,
                Icon = kv.Value.Icon,
                GrammarLabel = kv.Value.GrammarLabel,
                Formula = kv.Value.Formula,
                Tip = kv.Value.Tip
            }));
            await db.SaveChangesAsync();
        }

        if (!await db.G11VocabItems.AnyAsync())
        {
            var g11VocabJson = await File.ReadAllTextAsync(Path.Combine(seedDirectory, "g11-vocab.json"));
            var items = JsonSerializer.Deserialize<List<SeedG11Vocab>>(g11VocabJson, JsonOptions) ?? new();
            await db.G11VocabItems.AddRangeAsync(items.Select(v => new G11Vocab
            {
                Id = v.Id,
                UnitKey = v.Unit,
                En = v.En,
                Phonetic = v.Phonetic,
                Pos = v.Pos,
                Vi = v.Vi,
                Level = string.IsNullOrWhiteSpace(v.Level) ? "standard" : v.Level,
                Example = v.Example,
                ExampleVi = v.ExampleVi
            }));
            await db.SaveChangesAsync();
        }

        if (!await db.G11ScrambleSentences.AnyAsync())
        {
            var scrambleJson = await File.ReadAllTextAsync(Path.Combine(seedDirectory, "g11-scramble.json"));
            var items = JsonSerializer.Deserialize<List<SeedScramble>>(scrambleJson, JsonOptions) ?? new();
            await db.G11ScrambleSentences.AddRangeAsync(items.Select(s => new G11ScrambleSentence
            {
                UnitKey = s.Unit,
                Level = string.IsNullOrWhiteSpace(s.Level) ? "standard" : s.Level,
                Vi = s.Vi,
                WordsJson = JsonSerializer.Serialize(s.Words),
                Explain = s.Explain
            }));
            await db.SaveChangesAsync();
        }

        if (!await db.G11QuizItems.AnyAsync())
        {
            var quizJson = await File.ReadAllTextAsync(Path.Combine(seedDirectory, "g11-quiz.json"));
            var items = JsonSerializer.Deserialize<List<SeedQuiz>>(quizJson, JsonOptions) ?? new();
            await db.G11QuizItems.AddRangeAsync(items.Select(q => new G11QuizItem
            {
                UnitKey = q.Unit,
                Level = string.IsNullOrWhiteSpace(q.Level) ? "standard" : q.Level,
                Sentence = q.Sentence,
                OptionsJson = JsonSerializer.Serialize(q.Options),
                Answer = q.Answer,
                Explain = q.Explain
            }));
            await db.SaveChangesAsync();
        }

        if (!await db.UserProfileStats.AnyAsync())
        {
            await db.UserProfileStats.AddAsync(new UserProfileStat
            {
                ProfileKey = "default",
                BestToeicScore = 0,
                Grade11Score = 0,
                UpdatedAtUtc = DateTime.UtcNow
            });
            await db.SaveChangesAsync();
        }
    }

    private sealed record SeedTopic(string Label, string Icon);
    private sealed record SeedToeicWord(string Id, string En, string Phonetic, string Pos, string Vi, string Topic, string Level, string Example, string ExampleVi);
    private sealed record SeedG11Unit(string Label, string Short, string ViTitle, string Icon, string GrammarLabel, string Formula, string Tip);
    private sealed record SeedG11Vocab(string Id, string Unit, string En, string Phonetic, string Pos, string Vi, string? Level, string Example, string ExampleVi);
    private sealed record SeedScramble(string Unit, string? Level, string Vi, List<string> Words, string Explain);
    private sealed record SeedQuiz(string Unit, string? Level, string Sentence, List<string> Options, string Answer, string Explain);
}
