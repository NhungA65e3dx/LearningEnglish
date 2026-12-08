namespace LearningEnglish.Core.Entities;

public class UserWordProgress
{
    public string WordId { get; set; } = string.Empty;
    public bool IsMastered { get; set; }
    public bool IsWeak { get; set; }
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
}

public class UserProfileStat
{
    public string ProfileKey { get; set; } = "default";
    public int BestToeicScore { get; set; }
    public int Grade11Score { get; set; }
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
}

public class GameSession
{
    public long Id { get; set; }
    public string GameMode { get; set; } = string.Empty;
    public int Score { get; set; }
    public int AccuracyPercent { get; set; }
    public int MaxCombo { get; set; }
    public int DurationSeconds { get; set; }
    public DateTime CompletedAtUtc { get; set; } = DateTime.UtcNow;
}
